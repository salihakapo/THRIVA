package com.ranjith.ecommerce.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.ranjith.ecommerce.entity.Activity;

@Repository
public interface ActivityRepo extends JpaRepository<Activity, Long> {
}
