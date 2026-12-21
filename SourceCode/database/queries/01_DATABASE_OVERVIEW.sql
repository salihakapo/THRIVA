-- THRIVA DATABASE
-- 01_DATABASE_OVERVIEW.sql
-- Existing Database Overview
-- Database: sportswear_db
-- PostgreSQL 17

-- 1. Existing database tables
SELECT
    table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2. Products
SELECT
    id,
    name,
    price,
    stock,
    category_id,
    active
FROM products
ORDER BY id;

-- 3. Categories
SELECT
    id,
    name
FROM categories
ORDER BY id;

-- 4. Colors
SELECT
    id,
    name
FROM colors
ORDER BY id;

-- 5. Activities
SELECT
    id,
    name
FROM activities
ORDER BY id;

-- END OF FILE
