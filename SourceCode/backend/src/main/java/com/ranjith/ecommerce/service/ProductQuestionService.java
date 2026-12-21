package com.ranjith.ecommerce.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ranjith.ecommerce.dto.ProductQuestionRequestDTO;
import com.ranjith.ecommerce.dto.ProductQuestionResponseDTO;
import com.ranjith.ecommerce.entity.Product;
import com.ranjith.ecommerce.entity.ProductQuestion;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.repository.ProductQuestionRepo;
import com.ranjith.ecommerce.repository.ProductRepo;
import com.ranjith.ecommerce.repository.UserRepo;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProductQuestionService {

    private final ProductQuestionRepo productQuestionRepo;
    private final ProductRepo productRepo;
    private final UserRepo userRepo;

    // CUSTOMER: Ask a question
    @Transactional
    public ProductQuestionResponseDTO createQuestion(
            ProductQuestionRequestDTO dto,
            Long userId) {

        Product product = productRepo.findById(dto.getProductId())
                .orElseThrow(() -> new RuntimeException("Product not found"));

        User user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        ProductQuestion question = new ProductQuestion();
        question.setProduct(product);
        question.setUser(user);
        question.setQuestion(dto.getQuestion().trim());

        return toResponseDTO(productQuestionRepo.save(question));
    }

    // PUBLIC: Get questions for a product
    @Transactional(readOnly = true)
    public List<ProductQuestionResponseDTO> getProductQuestions(Long productId) {
        return productQuestionRepo
                .findByProductIdOrderByCreatedAtDesc(productId)
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    // CUSTOMER: Get own questions
    @Transactional(readOnly = true)
    public List<ProductQuestionResponseDTO> getMyQuestions(Long userId) {
        return productQuestionRepo
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    // ADMIN: Get all questions
    @Transactional(readOnly = true)
    public List<ProductQuestionResponseDTO> getAllQuestions() {
        return productQuestionRepo.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    // ADMIN: Answer a question
    @Transactional
    public ProductQuestionResponseDTO answerQuestion(Long questionId, String answer, Long adminId) {

        if (answer == null || answer.isBlank()) {
            throw new RuntimeException("Answer cannot be empty");
        }

        ProductQuestion question = productQuestionRepo.findById(questionId)
                .orElseThrow(() -> new RuntimeException("Question not found"));

        User admin = userRepo.findById(adminId)
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        question.setAnswer(answer.trim());
        question.setAnsweredBy(admin);
        question.setAnsweredAt(LocalDateTime.now());

        return toResponseDTO(productQuestionRepo.save(question));
    }

    // Convert Entity to Response DTO
    private ProductQuestionResponseDTO toResponseDTO(ProductQuestion question) {
        return new ProductQuestionResponseDTO(
                question.getId(),
                question.getProduct().getId(),
                question.getProduct().getName(),
                question.getUser().getId(),
                question.getUser().getUsername(),
                question.getQuestion(),
                question.getAnswer(),
                question.getAnsweredBy() != null
                        ? question.getAnsweredBy().getId()
                        : null,
                question.getAnsweredBy() != null
                        ? question.getAnsweredBy().getUsername()
                        : null,
                question.getCreatedAt(),
                question.getAnsweredAt());
    }

}
