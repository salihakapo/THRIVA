-- THRIVA DATABASE
-- 04_USER_CART_ORDER_AUDIT.sql
-- USER - CART - ORDER AUDIT
-- PostgreSQL 17


-- 1. RETRIEVE RELATED TABLES

SELECT
    table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND (
      table_name ILIKE '%user%'
      OR table_name ILIKE '%cart%'
      OR table_name ILIKE '%order%'
      OR table_name ILIKE '%address%'
  )
ORDER BY table_name;


-- 2. INSPECT TABLE STRUCTURES

SELECT
    table_name,
    ordinal_position,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
      table_name ILIKE '%user%'
      OR table_name ILIKE '%cart%'
      OR table_name ILIKE '%order%'
      OR table_name ILIKE '%address%'
  )
ORDER BY table_name, ordinal_position;


-- 3. CHECK FOREIGN KEY RELATIONSHIPS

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
  AND (
      tc.table_name ILIKE '%user%'
      OR tc.table_name ILIKE '%cart%'
      OR tc.table_name ILIKE '%order%'
      OR tc.table_name ILIKE '%address%'
  )
ORDER BY tc.table_name, tc.constraint_name;


-- 4. CHECK PRIMARY KEY CONSTRAINTS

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
  AND (
      tc.table_name ILIKE '%user%'
      OR tc.table_name ILIKE '%cart%'
      OR tc.table_name ILIKE '%order%'
      OR tc.table_name ILIKE '%address%'
  )
ORDER BY tc.table_name;


-- 5. CHECK TABLE RECORD COUNTS

SELECT
    schemaname,
    relname AS table_name,
    n_live_tup AS estimated_row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
  AND (
      relname ILIKE '%user%'
      OR relname ILIKE '%cart%'
      OR relname ILIKE '%order%'
      OR relname ILIKE '%address%'
  )
ORDER BY relname;


-- END OF FILE