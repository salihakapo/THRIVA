package com.ranjith.ecommerce.repository;

import com.ranjith.ecommerce.entity.Review;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;
import java.util.Optional;

public interface ReviewRepo extends JpaRepository<Review, Long> {

    @EntityGraph(attributePaths = {"user", "product"})
    List<Review> findByProductIdOrderByCreatedAtDesc(Long productId);

    boolean existsByUserIdAndProductId(Long userId, Long productId);

    @EntityGraph(attributePaths = {"user", "product"})
    List<Review> findByProductIdOrderByRatingDesc(Long productId);

    @EntityGraph(attributePaths = {"user", "product"})
    List<Review> findByProductIdOrderByRatingAsc(Long productId);

    @EntityGraph(attributePaths = {"user", "product"})
    List<Review> findAllByProductIdOrderByCreatedAtAsc(Long productId);

    @EntityGraph(attributePaths = {"user", "product"})
    Optional<Review> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"user", "product"})
    List<Review> findAllByOrderByCreatedAtDesc();
}
