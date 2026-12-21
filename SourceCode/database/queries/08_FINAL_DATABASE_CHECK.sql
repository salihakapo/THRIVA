-- THRIVA DATABASE
-- 08_FINAL_DATABASE_CHECK.sql
-- FINAL DATABASE AUDIT
-- PostgreSQL 17

-- 1. CHECK ALL TABLES AND ROW COUNTS (Databasedeki tüm tablolar ve kayıt sayıları)

SELECT
    schemaname,
    relname AS table_name,
    n_live_tup AS estimated_row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY relname;


-- 2. CHECK DATABASE STRUCTURE (Tablo ve sütun sayıları)

SELECT
    COUNT(DISTINCT table_name) AS total_tables,
    COUNT(*) AS total_columns
FROM information_schema.columns
WHERE table_schema = 'public';


-- 3. CHECK NULL VALUES IN IMPORTANT TABLES (NULL deger kontrolu)

SELECT
    'products' AS table_name,
    COUNT(*) FILTER (WHERE name IS NULL) AS null_names,
    COUNT(*) FILTER (WHERE price IS NULL) AS null_prices,
    COUNT(*) FILTER (WHERE stock IS NULL) AS null_stocks
FROM products

UNION ALL

SELECT
    'reviews',
    COUNT(*) FILTER (WHERE title IS NULL),
    COUNT(*) FILTER (WHERE rating IS NULL),
    COUNT(*) FILTER (WHERE comment IS NULL)
FROM reviews

UNION ALL

SELECT
    'product_questions',
    COUNT(*) FILTER (WHERE question IS NULL),
    COUNT(*) FILTER (WHERE product_id IS NULL),
    COUNT(*) FILTER (WHERE user_id IS NULL)
FROM product_questions;


-- 4. CHECK DUPLICATE PRIMARY IDS (Duplicate kayıt kontrolu)

SELECT
    'products' AS table_name,
    COUNT(*) AS total_records,
    COUNT(DISTINCT id) AS unique_ids
FROM products

UNION ALL

SELECT
    'users',
    COUNT(*),
    COUNT(DISTINCT id)
FROM users

UNION ALL

SELECT
    'orders',
    COUNT(*),
    COUNT(DISTINCT id)
FROM orders

UNION ALL

SELECT
    'reviews',
    COUNT(*),
    COUNT(DISTINCT id)
FROM reviews;


-- 5. CHECK DATABASE INDEXES (Index kontrolu)

SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;


-- 6. CHECK CONSTRAINT SUMMARY (Foreign Key ve Primary Key genel sayımı)

SELECT
    constraint_type,
    COUNT(*) AS total_constraints
FROM information_schema.table_constraints
WHERE constraint_schema = 'public'
GROUP BY constraint_type
ORDER BY constraint_type; 


-- 7. CHECK DATABASE SIZE (Database boyutu)

SELECT
    current_database() AS database_name,
    pg_size_pretty(
        pg_database_size(current_database())
