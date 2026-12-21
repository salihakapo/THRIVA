package com.ranjith.ecommerce.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.ranjith.ecommerce.entity.Color;

@Repository
public interface ColorRepo extends JpaRepository<Color, Long> {
}
