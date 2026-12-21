-- THRIVA DATABASE
-- 07_RELATIONSHIP_CONSTRAINT_AUDIT.sql
-- RELATIONSHIP AND CONSTRAINT AUDIT
-- PostgreSQL 17


-- 1. CHECK ALL FOREIGN KEY RELATIONSHIPS (Tum foreign key baglantilarini listele)

SELECT
    tc.table_name AS source_table,
    kcu.column_name AS source_column,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column,
    tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
    AND tc.constraint_schema = ccu.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_name;


-- 2. CHECK FOREIGN KEY DELETE / UPDATE RULES (ON DELETE ve ON UPDATE davranislari)

SELECT
    conrelid::regclass AS source_table,
    confrelid::regclass AS referenced_table,
    conname AS constraint_name,
    CASE confdeltype
        WHEN 'a' THEN 'NO ACTION'
        WHEN 'r' THEN 'RESTRICT'
        WHEN 'c' THEN 'CASCADE'
        WHEN 'n' THEN 'SET NULL'
        WHEN 'd' THEN 'SET DEFAULT'
    END AS on_delete_rule,
    CASE confupdtype
        WHEN 'a' THEN 'NO ACTION'
        WHEN 'r' THEN 'RESTRICT'
        WHEN 'c' THEN 'CASCADE'
        WHEN 'n' THEN 'SET NULL'
        WHEN 'd' THEN 'SET DEFAULT'
    END AS on_update_rule
FROM pg_constraint
WHERE contype = 'f'
    AND connamespace = 'public'::regnamespace
ORDER BY conrelid::regclass::text;


-- 3. CHECK PRIMARY KEY CONSTRAINTS (Primary key kontrolleri)

SELECT
    tc.table_name,
    kcu.column_name,
    tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.constraint_schema = kcu.constraint_schema
WHERE tc.constraint_type = 'PRIMARY KEY'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name;


-- 4. CHECK UNIQUE CONSTRAINTS (Unique alan kontrolleri)

SELECT
    tc.table_name,
    kcu.column_name,
    tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.constraint_schema = kcu.constraint_schema
WHERE tc.constraint_type = 'UNIQUE'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name;


-- 5. CHECK CHECK CONSTRAINTS (Tablo seviyesindeki CHECK kurallari)

SELECT
    tc.table_name,
    tc.constraint_name,
    cc.check_clause
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc
    ON tc.constraint_name = cc.constraint_name
    AND tc.constraint_schema = cc.constraint_schema
WHERE tc.constraint_type = 'CHECK'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name;


-- 6. CHECK UNVALIDATED CONSTRAINTS (Henuz dogrulanmamis constraint kontrolu)

SELECT
    conrelid::regclass AS table_name,
    conname AS constraint_name,
    contype AS constraint_type,
    convalidated AS is_validated
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
    AND convalidated = FALSE
ORDER BY conrelid::regclass::text;


-- 7. CHECK ORPHAN RECORDS (Foreign key karsiligi olmayan kayitlari bul)
-- Bu sorgu tum foreign key iliskilerini dinamik inceler.

CREATE TEMP TABLE IF NOT EXISTS relationship_orphan_audit (
    constraint_name TEXT,
    source_table TEXT,
    referenced_table TEXT,
    orphan_count BIGINT
);

TRUNCATE TABLE relationship_orphan_audit;

DO $$
DECLARE
    fk RECORD;
    join_condition TEXT;
    null_condition TEXT;
BEGIN
    FOR fk IN
        SELECT
            c.oid,
            c.conname,
            c.conrelid,
            c.confrelid,
            c.conkey,
            c.confkey,
            child_ns.nspname AS child_schema,
            child_table.relname AS child_table,
            parent_ns.nspname AS parent_schema,
            parent_table.relname AS parent_table
        FROM pg_constraint c
        JOIN pg_class child_table
            ON child_table.oid = c.conrelid
        JOIN pg_namespace child_ns
            ON child_ns.oid = child_table.relnamespace
        JOIN pg_class parent_table
            ON parent_table.oid = c.confrelid
        JOIN pg_namespace parent_ns
            ON parent_ns.oid = parent_table.relnamespace
        WHERE c.contype = 'f'
            AND child_ns.nspname = 'public'
    LOOP

        SELECT
            string_agg(
                format('child.%I = parent.%I',
                    child_col.attname,
                    parent_col.attname
                ),
                ' AND ' ORDER BY keys.i
            ),
            string_agg(
                format('child.%I IS NOT NULL',
                    child_col.attname
                ),
                ' AND ' ORDER BY keys.i
            )
        INTO join_condition, null_condition
        FROM generate_subscripts(fk.conkey, 1) AS keys(i)
        JOIN pg_attribute child_col
            ON child_col.attrelid = fk.conrelid
            AND child_col.attnum = fk.conkey[keys.i]
        JOIN pg_attribute parent_col
            ON parent_col.attrelid = fk.confrelid
            AND parent_col.attnum = fk.confkey[keys.i];

        EXECUTE format(
            'INSERT INTO pg_temp.relationship_orphan_audit
            SELECT %L, %L, %L, COUNT(*)
            FROM %I.%I child
            WHERE %s
            AND NOT EXISTS (
                SELECT 1
                FROM %I.%I parent
                WHERE %s
            )',
            fk.conname,
            fk.child_table,
            fk.parent_table,
            fk.child_schema,
            fk.child_table,
            null_condition,
            fk.parent_schema,
            fk.parent_table,
            join_condition
        );

    END LOOP;
END $$;

SELECT *
FROM relationship_orphan_audit
ORDER BY source_table, constraint_name;

-- END OF RELATIONSHIP AND CONSTRAINT AUDIT
