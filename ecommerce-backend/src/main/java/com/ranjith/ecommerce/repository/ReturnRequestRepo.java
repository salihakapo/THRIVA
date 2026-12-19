package com.ranjith.ecommerce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.ReturnRequest;

@Repository
public interface ReturnRequestRepo
        extends JpaRepository<ReturnRequest, Long> {

    List<ReturnRequest> findByOrder_Id(Long orderId);

    List<ReturnRequest> findByOrder_IdOrderByCreatedAtDesc(Long orderId);

    // Admin: Bütün iade taleplerini en yeniden eskiye listeler.
    List<ReturnRequest> findAllByOrderByCreatedAtDesc();
}