package com.ranjith.ecommerce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.ProductQuestion;

@Repository
public interface ProductQuestionRepo extends JpaRepository<ProductQuestion, Long> {

    List<ProductQuestion> findByProductIdOrderByCreatedAtDesc(Long productId);

    List<ProductQuestion> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<ProductQuestion> findAllByOrderByCreatedAtDesc();

    List<ProductQuestion> findByAnswerIsNullOrderByCreatedAtDesc();
}
