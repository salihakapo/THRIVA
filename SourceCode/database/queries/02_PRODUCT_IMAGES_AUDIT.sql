-- THRIVA DATABASE
-- 02_PRODUCT_IMAGE_AUDIT.sql
-- Product Image Audit
-- Database: sportswear_db
-- PostgreSQL 17

-- 1. All product image records
SELECT
    p.id AS product_id,
    p.name AS product_name,
    pi.image_url
FROM products p
LEFT JOIN product_images pi
    ON pi.product_id = p.id
ORDER BY
    p.id,
    pi.image_url;


-- 2. Image count for each product
SELECT
    p.id AS product_id,
    p.name AS product_name,
    COUNT(pi.image_url) AS image_count
FROM products p
LEFT JOIN product_images pi
    ON pi.product_id = p.id
GROUP BY
    p.id,
    p.name
ORDER BY p.id;


-- 3. Products without images
SELECT
    p.id,
    p.name
FROM products p
LEFT JOIN product_images pi
    ON pi.product_id = p.id
WHERE pi.product_id IS NULL
ORDER BY p.id;


-- 4. Duplicate image records
SELECT
    product_id,
    image_url,
    COUNT(*) AS duplicate_count
FROM product_images
GROUP BY
    product_id,
    image_url
HAVING COUNT(*) > 1
ORDER BY product_id;


-- 5. Image paths that do not start with /images/
SELECT
    product_id,
    image_url
FROM product_images
WHERE image_url NOT LIKE '/images/%'
ORDER BY product_id;


-- 6. Total number of image records
SELECT
    COUNT(*) AS total_image_records
FROM product_images;


-- 7. Number of products with and without images
SELECT
    COUNT(*) FILTER (
        WHERE image_count > 0
    ) AS products_with_images,
    COUNT(*) FILTER (
        WHERE image_count = 0
    ) AS products_without_images
FROM (
    SELECT
        p.id,
        COUNT(pi.image_url) AS image_count
    FROM products p
    LEFT JOIN product_images pi
        ON pi.product_id = p.id
    GROUP BY p.id
) AS image_summary;

-- Fix incorrect image path for product 23
UPDATE product_images
SET image_url = REPLACE(image_url, '5/images/', '/images/')
WHERE product_id = 23
  AND image_url LIKE '5/images/%'
RETURNING product_id, image_url;

-- Remove orphaned image records of deleted test product
DELETE FROM product_images
WHERE product_id = 22
RETURNING product_id, image_url;

-- Check for incorrect image paths
SELECT
    product_id,
    image_url
FROM product_images
WHERE image_url NOT LIKE '/images/%'
ORDER BY product_id;

-- END OF FILE
