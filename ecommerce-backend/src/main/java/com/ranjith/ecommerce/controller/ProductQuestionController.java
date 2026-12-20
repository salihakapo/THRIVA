package com.ranjith.ecommerce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import com.ranjith.ecommerce.dto.ProductQuestionRequestDTO;
import com.ranjith.ecommerce.dto.ProductQuestionResponseDTO;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.repository.UserRepo;
import com.ranjith.ecommerce.service.ProductQuestionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/questions")
@RequiredArgsConstructor
public class ProductQuestionController {

    private final ProductQuestionService productQuestionService;
    private final UserRepo userRepo;

    // Ürüne ait soruları görüntüleme
    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ProductQuestionResponseDTO>> getProductQuestions(
            @PathVariable Long productId) {

        return ResponseEntity.ok(
                productQuestionService.getProductQuestions(productId)
        );
    }

    // Giriş yapan kullanıcının ürün hakkında soru sorması
    @PostMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ProductQuestionResponseDTO> createQuestion(
            @Valid @RequestBody ProductQuestionRequestDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = userRepo.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        ProductQuestionResponseDTO response =
                productQuestionService.createQuestion(dto, user.getId());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Admin: Tüm ürün sorularını görüntüleme
    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<ProductQuestionResponseDTO>> getAllQuestions() {

        return ResponseEntity.ok(
                productQuestionService.getAllQuestions()
        );
    }

    // Admin: Ürün sorusunu cevaplama
    @PutMapping("/admin/{questionId}/answer")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProductQuestionResponseDTO> answerQuestion(
            @PathVariable Long questionId,
            @RequestBody String answer,
            @AuthenticationPrincipal UserDetails userDetails) {

        User admin = userRepo.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        return ResponseEntity.ok(
                productQuestionService.answerQuestion(
                        questionId,
                        answer,
                        admin.getId()
                )
        );
    }
}
