package com.ranjith.ecommerce.service;

import com.ranjith.ecommerce.entity.*;
import com.ranjith.ecommerce.enums.OrderStatus;
import com.ranjith.ecommerce.enums.ReturnRequestStatus;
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
                .orElseThrow(() ->
                        new IllegalArgumentException("Product not found."));

        User user = userRepo.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found."));

        if (reviewRepo.existsByUserIdAndProductId(userId, productId)) {
            throw new IllegalArgumentException(
                    "You have already reviewed this product.");
        }

        List<Order> orders = orderRepo.findAllByUser_IdAndStatus(
                userId, OrderStatus.DELIVERED);

        boolean eligible = orders.stream()
                .flatMap(order -> order.getOrderItems().stream())
                .filter(item -> item.getProduct().getId().equals(productId))
                .anyMatch(item -> !hasCompletedReturn(item));

        if (!eligible) {
            throw new IllegalArgumentException(
                    "You can only review delivered products that have not been returned.");
        }

        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        review.setRating(rating);
        review.setTitle(title.trim());
        review.setComment(comment.trim());

        return reviewRepo.save(review);
    }

    private boolean hasCompletedReturn(OrderItem orderItem) {

        return returnItemRepo.existsByOrderItem_IdAndReturnRequest_Status(
                orderItem.getId(),
                ReturnRequestStatus.COMPLETED
        );
    }
}
