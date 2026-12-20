package com.ranjith.ecommerce.service;

import com.ranjith.ecommerce.entity.*;
import com.ranjith.ecommerce.enums.OrderStatus;
import com.ranjith.ecommerce.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepo reviewRepo;
    private final ProductRepo productRepo;
    private final UserRepo userRepo;
    private final OrderRepo orderRepo;
    private final ReturnItemRepo returnItemRepo;

    public ReviewService(
            ReviewRepo reviewRepo,
            ProductRepo productRepo,
            UserRepo userRepo,
            OrderRepo orderRepo,
            ReturnItemRepo returnItemRepo) {

        this.reviewRepo = reviewRepo;
        this.productRepo = productRepo;
        this.userRepo = userRepo;
        this.orderRepo = orderRepo;
        this.returnItemRepo = returnItemRepo;
    }

    public List<Review> getProductReviews(Long productId, String sort) {

        if (!productRepo.existsById(productId)) {
            throw new IllegalArgumentException("Product not found.");
        }

        switch (sort == null ? "newest" : sort.toLowerCase()) {

            case "oldest":
                return reviewRepo.findAllByProductIdOrderByCreatedAtAsc(productId);

            case "highest":
                return reviewRepo.findByProductIdOrderByRatingDesc(productId);

            case "lowest":
                return reviewRepo.findByProductIdOrderByRatingAsc(productId);

            default:
                return reviewRepo.findByProductIdOrderByCreatedAtDesc(productId);
        }
    }

    // Admin tüm yorumları görüntüler.
    @Transactional(readOnly = true)
    public List<Review> getAllReviewsForAdmin() {
        return reviewRepo.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Review createReview(
            Long productId,
            Long userId,
            Integer rating,
            String title,
            String comment) {

        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5.");
        }

        if (title == null || title.isBlank()
                || comment == null || comment.isBlank()) {
            throw new IllegalArgumentException(
                    "Title and comment are required.");
        }

        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found."));

        User user = userRepo.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        if (reviewRepo.existsByUserIdAndProductId(userId, productId)) {
            throw new IllegalArgumentException(
                    "You have already reviewed this product.");
        }

        List<Order> orders = orderRepo.findAllByUser_IdAndStatus(
                userId, OrderStatus.DELIVERED);

        boolean eligible = orders.stream()
                .flatMap(order -> order.getOrderItems().stream())
                .filter(item -> item.getProduct().getId().equals(productId))
                .anyMatch(this::isEligibleForReview);

        if (!eligible) {
            throw new IllegalArgumentException(
                    "You can only review delivered products that have not been returned or are not currently being returned.");
        }

        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        review.setRating(rating);
        review.setTitle(title.trim());
        review.setComment(comment.trim());

        return reviewRepo.save(review);
    }

    // Kullanıcının kendi yorumunu düzenlemesi.
    @Transactional
    public Review updateReview(
            Long reviewId,
            Long userId,
            Integer rating,
            String title,
            String comment) {

        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5.");
        }

        if (title == null || title.isBlank()
                || comment == null || comment.isBlank()) {
            throw new IllegalArgumentException(
                    "Title and comment are required.");
        }

        Review review = reviewRepo.findByIdAndUserId(reviewId, userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Review not found or you are not allowed to edit it."));

        review.setRating(rating);
        review.setTitle(title.trim());
        review.setComment(comment.trim());

        return reviewRepo.save(review);
    }

    // Kullanıcının kendi yorumunu silmesi.
    @Transactional
    public void deleteReview(Long reviewId, Long userId) {

        Review review = reviewRepo.findByIdAndUserId(reviewId, userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Review not found or you are not allowed to delete it."));

        reviewRepo.delete(review);
    }

    // Admin herhangi bir müşterinin yorumunu silebilir.
    @Transactional
    public void deleteReviewAsAdmin(Long reviewId) {

        Review review = reviewRepo.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Review not found."));

        reviewRepo.delete(review);
    }

    private boolean isEligibleForReview(OrderItem orderItem) {

        // Devam eden iade talebi varsa yorum yazılamaz.
        if (returnItemRepo.hasActiveReturn(orderItem.getId())) {
            return false;
        }

        // Tamamlanmış iadelerde iade edilen toplam adet.
        Long returnedQuantity = returnItemRepo.getTotalCompletedReturnQuantity(
                orderItem.getId());

        if (returnedQuantity == null) {
            returnedQuantity = 0L;
        }

        // İade edilmeyen en az bir adet kalmış olmalı.
        return returnedQuantity < orderItem.getQuantity();
    }
}
