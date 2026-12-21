
-- =====================================================
-- THRIVA DATABASE
-- 05_PAYMENT_REFUND_AUDIT.sql
-- PAYMENT AND REFUND AUDIT
-- PostgreSQL 17
-- =====================================================


-- 1. RETRIEVE PAYMENT AND REFUND TABLES

SELECT
    table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND (
      table_name ILIKE '%payment%'
      OR table_name ILIKE '%refund%'
      OR table_name ILIKE '%return%'
      OR table_name ILIKE '%order%'
  )
ORDER BY table_name;


-- 2. INSPECT PAYMENT AND REFUND TABLE COLUMNS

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
      table_name ILIKE '%payment%'
      OR table_name ILIKE '%refund%'
      OR table_name ILIKE '%return%'
      OR table_name ILIKE '%order%'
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
      tc.table_name ILIKE '%payment%'
      OR tc.table_name ILIKE '%refund%'
      OR tc.table_name ILIKE '%return%'
      OR tc.table_name ILIKE '%order%'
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
      tc.table_name ILIKE '%payment%'
      OR tc.table_name ILIKE '%refund%'
      OR tc.table_name ILIKE '%return%'
      OR tc.table_name ILIKE '%order%'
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
      relname ILIKE '%payment%'
      OR relname ILIKE '%refund%'
      OR relname ILIKE '%return%'
      OR relname ILIKE '%order%'
  )
ORDER BY relname;


-- END OF STRUCTURAL INSPECTION


-- 6. CHECK PAYMENT RECORDS (Geçersiz ödeme tutarları)

SELECT
    p.id AS payment_id,
    p.order_id,
    p.amount,
    p.refunded_amount,
    p.status
FROM payments p
WHERE p.amount IS NULL
   OR p.amount <= 0
   OR p.refunded_amount < 0
   OR p.refunded_amount > p.amount
ORDER BY p.id;


-- 7. CHECK PAYMENT AND ORDER AMOUNT CONSISTENCY (Ödeme–siparis tutar farkı)

SELECT
    p.id AS payment_id,
    p.order_id,
    p.amount AS payment_amount,
    o.total_amount AS order_total,
    o.shipping_fee,
    p.amount - o.total_amount AS amount_difference
FROM payments p
JOIN orders o ON o.id = p.order_id
WHERE p.amount IS NOT NULL
  AND o.total_amount IS NOT NULL
  AND ABS(p.amount - o.total_amount) > 0.01
ORDER BY p.order_id;


-- 8. CHECK MULTIPLE PAYMENTS PER ORDER (Birden fazla ödeme)

SELECT
    order_id,
    COUNT(*) AS payment_count,
    SUM(amount) AS total_payment_amount,
    SUM(refunded_amount) AS total_refunded_amount
FROM payments
GROUP BY order_id
HAVING COUNT(*) > 1
ORDER BY order_id;


-- 9. CHECK RETURN REQUESTS WITHOUT RETURN ITEMS (Ürünsüz iade talepleri)

SELECT
    rr.id AS return_request_id,
    rr.order_id,
    rr.status,
    rr.created_at
FROM return_requests rr
LEFT JOIN return_items ri
    ON ri.return_request_id = rr.id
WHERE ri.id IS NULL
ORDER BY rr.id;


-- 10. CHECK INVALID RETURN ITEM QUANTITIES (Geçersiz iade miktarı)

SELECT
    ri.id AS return_item_id,
    ri.order_item_id,
    ri.requested_quantity,
    oi.quantity AS ordered_quantity
FROM return_items ri
JOIN order_items oi
    ON oi.id = ri.order_item_id
WHERE ri.requested_quantity <= 0
   OR ri.requested_quantity > oi.quantity
ORDER BY ri.id;


-- 11. CHECK INVALID RETURN ITEM REFUND AMOUNTS (Geçersiz iade tutarı)

SELECT
    ri.id AS return_item_id,
    ri.order_item_id,
    ri.requested_quantity,
    ri.refund_amount,
    oi.price_at_purchase,
    ri.requested_quantity * oi.price_at_purchase
        AS maximum_item_refund
FROM return_items ri
JOIN order_items oi
    ON oi.id = ri.order_item_id
WHERE ri.refund_amount < 0
   OR (
       ri.refund_amount IS NOT NULL
       AND oi.price_at_purchase IS NOT NULL
       AND ri.refund_amount >
           ri.requested_quantity * oi.price_at_purchase
   )
ORDER BY ri.id;


-- 12. CHECK REFUNDED AMOUNT AGAINST RETURN ITEM TOTAL (İade tutarı uyusmazlıgı)

WITH return_totals AS (
    SELECT
        rr.order_id,
        SUM(ri.refund_amount) AS return_item_refund_total
    FROM return_requests rr
    JOIN return_items ri
        ON ri.return_request_id = rr.id
    GROUP BY rr.order_id
),
payment_totals AS (
    SELECT
        order_id,
        SUM(refunded_amount) AS payment_refund_total
    FROM payments
    GROUP BY order_id
)
SELECT
    rt.order_id,
    rt.return_item_refund_total,
    pt.payment_refund_total,
    rt.return_item_refund_total - pt.payment_refund_total
        AS refund_difference
FROM return_totals rt
JOIN payment_totals pt
    ON pt.order_id = rt.order_id
WHERE ABS(
    rt.return_item_refund_total - pt.payment_refund_total
) > 0.01
ORDER BY rt.order_id;


-- 13. CHECK REFUNDS AGAINST PRODUCT SUBTOTAL
-- SHIPPING FEES MUST NOT BE REFUNDED (Fazla iade / kargo kontrolü)

WITH product_totals AS (
    SELECT
        order_id,
        SUM(price_at_purchase * quantity) AS product_subtotal
    FROM order_items
    WHERE price_at_purchase IS NOT NULL
    GROUP BY order_id
),
refund_totals AS (
    SELECT
        order_id,
        SUM(refunded_amount) AS total_refunded
    FROM payments
    GROUP BY order_id
)
SELECT
    o.id AS order_id,
    o.shipping_fee,
    pt.product_subtotal,
    rt.total_refunded,
    rt.total_refunded - pt.product_subtotal
        AS excess_refund
FROM orders o
JOIN product_totals pt
    ON pt.order_id = o.id
JOIN refund_totals rt
    ON rt.order_id = o.id
WHERE rt.total_refunded > pt.product_subtotal + 0.01
ORDER BY o.id;


-- 14. CHECK RETURN REQUEST STATUS DISTRIBUTION (İade durum dagılımı)

SELECT
    status,
    COUNT(*) AS total_requests
FROM return_requests
GROUP BY status
ORDER BY status;


-- 15. CHECK PAYMENT STATUS DISTRIBUTION (Ödeme durum dagılımı)

SELECT
    status,
    COUNT(*) AS total_payments
FROM payments
GROUP BY status
ORDER BY status;


-- 16. CHECK MISSING REFUND AMOUNTS

SELECT
    id AS payment_id,
    order_id,
    status,
    amount,
    refunded_amount
FROM payments
WHERE status IN ('REFUNDED', 'PARTIALLY_REFUNDED')
  AND refunded_amount IS NULL
ORDER BY id;

-- END OF PAYMENT AND REFUND AUDIT
