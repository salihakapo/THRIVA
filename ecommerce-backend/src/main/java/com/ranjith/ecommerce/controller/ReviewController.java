package com.ranjith.ecommerce.controller;

import com.ranjith.ecommerce.entity.Review;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.exception.UserNotFoundException;
import com.ranjith.ecommerce.repository.UserRepo;
import com.ranjith.ecommerce.service.ReviewService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;
    private final UserRepo userRepo;

    public ReviewController(
            ReviewService reviewService,
            UserRepo userRepo) {
        this.reviewService = reviewService;
        this.userRepo = userRepo;
    }

    // Ürünün yorumlarını listeler.
    @PreAuthorize("permitAll()")
    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ReviewResponse>> getProductReviews(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "newest") String sort) {

        List<ReviewResponse> reviews = reviewService
                .getProductReviews(productId, sort)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(reviews);
    }

    // Giriş yapan kullanıcı yorum oluşturur.
    @PostMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ReviewResponse> createReview(
            @PathVariable Long productId,
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ReviewRequest request) {

        User user = userRepo.findByUsername(userDetails.getUsername())
                .orElseThrow(() ->
                        new UserNotFoundException("User not found"));

        Review review = reviewService.createReview(
                productId,
                user.getId(),
                request.rating(),
                request.title(),
                request.comment()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(review));
    }

    private ReviewResponse toResponse(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getUser().getUsername(),
                review.getRating(),
                review.getTitle(),
                review.getComment(),
                review.getCreatedAt()
        );
    }

    public record ReviewRequest(
            @NotNull
            @Min(1)
            @Max(5)
            Integer rating,

            @NotBlank
            String title,

            @NotBlank
            String comment
    ) {}

    public record ReviewResponse(
            Long id,
            String username,
            Integer rating,
            String title,
            String comment,
            LocalDateTime createdAt
    ) {}
}
