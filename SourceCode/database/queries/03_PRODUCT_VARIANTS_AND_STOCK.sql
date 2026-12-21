-- THRIVA DATABASE
-- 03_PRODUCT_VARIANTS_AND_STOCK.sql
-- Product Variants and Stock Audit
-- Database: sportswear_db
-- PostgreSQL 17


-- 1. All product variants
-- Lists every product variant with its color, size and stock.

SELECT
    pv.id AS variant_id,
    p.id AS product_id,
    p.name AS product_name,
    pv.color,
    pv.size,
    pv.stock
FROM product_variants pv
JOIN products p
    ON pv.product_id = p.id
ORDER BY
    p.id,
    pv.color,
    pv.size;


-- 2. Variant count for each product
-- Shows how many variants each product has.

SELECT
    p.id AS product_id,
    p.name AS product_name,
    COUNT(pv.id) AS variant_count
FROM products p
LEFT JOIN product_variants pv
    ON pv.product_id = p.id
GROUP BY
    p.id,
    p.name
ORDER BY p.id;


-- 3. Products without variants
-- Identifies products that do not have size/color variants.

SELECT
    p.id,
    p.name,
    p.stock
FROM products p
LEFT JOIN product_variants pv
    ON pv.product_id = p.id
WHERE pv.id IS NULL
ORDER BY p.id;


-- 4. Duplicate product variants
-- Checks whether the same product has duplicate color-size combinations.

SELECT
    product_id,
    color,
    size,
    COUNT(*) AS duplicate_count
FROM product_variants
GROUP BY
    product_id,
    color,
    size
HAVING COUNT(*) > 1
ORDER BY product_id;


-- 5. Variants with zero or negative stock
-- Lists unavailable variants.

SELECT
    pv.id AS variant_id,
    p.name AS product_name,
    pv.color,
    pv.size,
    pv.stock
FROM product_variants pv
JOIN products p
    ON pv.product_id = p.id
WHERE pv.stock <= 0
ORDER BY
    p.id,
    pv.color,
    pv.size;


-- 6. Products with variant stock totals
-- Compares product stock with the sum of its variant stocks.

SELECT
    p.id AS product_id,
    p.name AS product_name,
    p.stock AS product_stock,
    COALESCE(SUM(pv.stock), 0) AS variant_stock_total,
    p.stock - COALESCE(SUM(pv.stock), 0) AS stock_difference
FROM products p
JOIN product_variants pv
    ON pv.product_id = p.id
GROUP BY
    p.id,
    p.name,
    p.stock
ORDER BY p.id;


-- 7. Products with stock differences
-- Only lists products that have variants but whose total stock
-- does not match the product-level stock.

SELECT
    p.id AS product_id,
    p.name AS product_name,
    p.stock AS product_stock,
    SUM(pv.stock) AS variant_stock_total,
    p.stock - SUM(pv.stock) AS stock_difference
FROM products p
JOIN product_variants pv
    ON pv.product_id = p.id
GROUP BY
    p.id,
    p.name,
    p.stock
HAVING p.stock <> SUM(pv.stock)
ORDER BY p.id;


-- 8. Total number of variants

SELECT
    COUNT(*) AS total_variant_records
FROM product_variants;


-- 9. Total stock across all variants

SELECT
    COALESCE(SUM(stock), 0) AS total_variant_stock
FROM product_variants;


-- 10. Stock summary by size

SELECT
    size,
    COUNT(*) AS variant_count,
    SUM(stock) AS total_stock
FROM product_variants
GROUP BY size
ORDER BY size;


-- 11. Stock summary by color

SELECT
    color,
    COUNT(*) AS variant_count,
    SUM(stock) AS total_stock
FROM product_variants
GROUP BY color
ORDER BY color;

-- END OF FILE
