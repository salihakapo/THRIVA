package com.ranjith.ecommerce.repository;

import com.ranjith.ecommerce.entity.Review;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

public interface ReviewRepo extends JpaRepository<Review, Long> {

    @EntityGraph(attributePaths = "user")
    List<Review> findByProductIdOrderByCreatedAtDesc(Long productId);

    boolean existsByUserIdAndProductId(Long userId, Long productId);

    @EntityGraph(attributePaths = "user")
    List<Review> findByProductIdOrderByRatingDesc(Long productId);

    @EntityGraph(attributePaths = "user")
    List<Review> findByProductIdOrderByRatingAsc(Long productId);

    @EntityGraph(attributePaths = "user")
    List<Review> findAllByProductIdOrderByCreatedAtAsc(Long productId);
}
