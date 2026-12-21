-- THRIVA DATABASE
-- 06_REVIEW_QUESTION_AUDIT.sql
-- REVIEW AND QUESTION AUDIT
-- PostgreSQL 17


-- 1. RETRIEVE REVIEW AND QUESTION TABLES

SELECT
    table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND (
      table_name ILIKE '%review%'
      OR table_name ILIKE '%question%'
      OR table_name ILIKE '%answer%'
  )
ORDER BY table_name;


-- 2. INSPECT REVIEW AND QUESTION TABLE COLUMNS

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
      table_name ILIKE '%review%'
      OR table_name ILIKE '%question%'
      OR table_name ILIKE '%answer%'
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
      tc.table_name ILIKE '%review%'
      OR tc.table_name ILIKE '%question%'
      OR tc.table_name ILIKE '%answer%'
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
      tc.table_name ILIKE '%review%'
      OR tc.table_name ILIKE '%question%'
      OR tc.table_name ILIKE '%answer%'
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
      relname ILIKE '%review%'
      OR relname ILIKE '%question%'
      OR relname ILIKE '%answer%'
  )
ORDER BY relname;

-- END OF STRUCTURAL INSPECTION

-- 6. CHECK INVALID REVIEW RATINGS (Geçersiz puan kontrolü)

SELECT
    id AS review_id,
    product_id,
    user_id,
    rating
FROM reviews
WHERE rating < 1
   OR rating > 5
   OR rating IS NULL
ORDER BY id;


-- 7. CHECK EMPTY REVIEW CONTENT (Bos degerlendirme kontrolu)

SELECT
    id AS review_id,
    product_id,
    user_id,
    title,
    comment
FROM reviews
WHERE TRIM(title) = ''
   OR TRIM(comment) = ''
   OR title IS NULL
   OR comment IS NULL
ORDER BY id;


-- 8. CHECK DUPLICATE REVIEWS (Aynı kullanıcının aynı ürüne birden fazla değerlendirme yapması)

SELECT
    product_id,
    user_id,
    COUNT(*) AS review_count
FROM reviews
GROUP BY product_id, user_id
HAVING COUNT(*) > 1
ORDER BY product_id, user_id;


-- 9. CHECK EMPTY PRODUCT QUESTIONS (Bos ürün soruları kontrolu)

SELECT
    id AS question_id,
    product_id,
    user_id,
    question
FROM product_questions
WHERE question IS NULL
   OR TRIM(question) = ''
ORDER BY id;


-- 10. CHECK QUESTION ANSWER CONSISTENCY (Cevaplanma bilgisi tutarlılıgı)

SELECT
    id AS question_id,
    question,
    answer,
    answered_by,
    answered_at
FROM product_questions
WHERE (
    answer IS NULL
    AND (answered_by IS NOT NULL OR answered_at IS NOT NULL)
)
OR (
    answer IS NOT NULL
    AND (answered_by IS NULL OR answered_at IS NULL)
)
ORDER BY id;


-- 11. CHECK REVIEW RATING DISTRIBUTION (Degerlendirme puan dagılımı)

SELECT
    rating,
    COUNT(*) AS total_reviews
FROM reviews
GROUP BY rating
ORDER BY rating;

-- END OF REVIEW AND QUESTION AUDIT
