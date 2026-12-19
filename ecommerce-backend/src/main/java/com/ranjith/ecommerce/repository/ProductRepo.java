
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

    @Query("""
        SELECT oi.product
        FROM OrderItem oi
        JOIN oi.order o
        WHERE o.status IN (
            com.ranjith.ecommerce.enums.OrderStatus.PAID,
            com.ranjith.ecommerce.enums.OrderStatus.SHIPPED,
            com.ranjith.ecommerce.enums.OrderStatus.DELIVERED
        )
        AND oi.product.active = true
        GROUP BY oi.product
        ORDER BY SUM(oi.quantity) DESC
    """)
    List<Product> findBestSellers(Pageable pageable);
}
