package com.ranjith.ecommerce.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.ProductVariant;

@Repository
public interface ProductVariantRepo
        extends JpaRepository<ProductVariant, Long> {

    List<ProductVariant> findByProductId(Long productId);

    Optional<ProductVariant> findByProductIdAndColorAndSize(
            Long productId,
            String color,
            String size
    );

    Optional<ProductVariant> findByProductIdAndColorIgnoreCaseAndSizeIgnoreCase(
            Long productId,
            String color,
            String size
    );

    int deleteByProductId(Long productId);
}
