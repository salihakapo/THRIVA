package com.ranjith.ecommerce.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductQuestionResponseDTO {

    private Long id;
    private Long productId;
    private String productName;
    private Long userId;
    private String username;
    private String question;
    private String answer;
    private Long answeredById;
    private String answeredByUsername;
    private LocalDateTime createdAt;
    private LocalDateTime answeredAt;
}
