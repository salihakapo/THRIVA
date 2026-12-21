
package com.ranjith.ecommerce.repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.Product;

@Repository
public interface ProductRepo extends JpaRepository<Product, Long> {

    @Query("""
        SELECT p FROM Product p
        WHERE p.active = true
          AND (:name IS NULL OR LOWER(p.name) LIKE CONCAT('%', LOWER(CAST(:name AS string)), '%'))
          AND (:categoryId IS NULL OR p.category.id = :categoryId)
          AND (:minPrice IS NULL OR p.price >= :minPrice)
          AND (:maxPrice IS NULL OR p.price <= :maxPrice)
          AND (:inStock IS NULL OR (:inStock = true AND p.stock > 0) OR (:inStock = false AND p.stock = 0))
    """)
    Page<Product> findWithFilters(
            @Param("categoryId") Long categoryId,
            @Param("name") String name,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("inStock") Boolean inStock,
            Pageable pageable
    );

    @Query(value = """
        SELECT p.*
        FROM products p

        INNER JOIN (
            SELECT
                oi.product_id,
                SUM(oi.quantity) AS sold_quantity
            FROM order_items oi
            INNER JOIN orders o ON o.id = oi.order_id
            WHERE o.status IN ('PAID', 'SHIPPED', 'DELIVERED')
            GROUP BY oi.product_id
        ) sales ON sales.product_id = p.id

        LEFT JOIN (
            SELECT
                oi.product_id,
                SUM(ri.requested_quantity) AS returned_quantity
            FROM return_items ri
            INNER JOIN return_requests rr
                ON rr.id = ri.return_request_id
            INNER JOIN order_items oi
                ON oi.id = ri.order_item_id
            WHERE rr.status = 'COMPLETED'
            GROUP BY oi.product_id
        ) returns ON returns.product_id = p.id

        WHERE p.active = true
          AND (
              sales.sold_quantity -
              COALESCE(returns.returned_quantity, 0)
          ) > 0

        ORDER BY
            sales.sold_quantity -
            COALESCE(returns.returned_quantity, 0) DESC,
            p.id ASC
        """, nativeQuery = true)
    List<Product> findBestSellers(Pageable pageable);
}
