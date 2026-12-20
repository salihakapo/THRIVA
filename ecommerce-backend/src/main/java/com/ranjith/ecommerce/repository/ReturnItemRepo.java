package com.ranjith.ecommerce.repository;

import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.ReturnItem;
import com.ranjith.ecommerce.enums.ReturnRequestStatus;

@Repository
public interface ReturnItemRepo extends JpaRepository<ReturnItem, Long> {

    List<ReturnItem> findByReturnRequest_Id(Long returnRequestId);

    // Tamamlanmış iadelerde iade edilen toplam adet.
    @Query("""
            SELECT COALESCE(SUM(ri.requestedQuantity), 0)
            FROM ReturnItem ri
            WHERE ri.orderItem.id = :orderItemId
            AND ri.returnRequest.status =
                com.ranjith.ecommerce.enums.ReturnRequestStatus.COMPLETED
            """)
    Long getTotalCompletedReturnQuantity(
            @Param("orderItemId") Long orderItemId);

    // Ürün için devam eden bir iade talebi var mı?
    @Query("""
            SELECT COUNT(ri) > 0
            FROM ReturnItem ri
            WHERE ri.orderItem.id = :orderItemId
            AND ri.returnRequest.status IN (
                com.ranjith.ecommerce.enums.ReturnRequestStatus.REQUESTED,
                com.ranjith.ecommerce.enums.ReturnRequestStatus.APPROVED,
                com.ranjith.ecommerce.enums.ReturnRequestStatus.RECEIVED
            )
            """)
    boolean hasActiveReturn(
            @Param("orderItemId") Long orderItemId);

    // Mevcut sipariş/iade işlemlerinin kullandığı metot.
    @Query("""
            SELECT COALESCE(SUM(ri.requestedQuantity), 0)
            FROM ReturnItem ri
            WHERE ri.orderItem.id = :orderItemId
            AND ri.returnRequest.status <>
                com.ranjith.ecommerce.enums.ReturnRequestStatus.REJECTED
            """)
    Long getTotalRequestedQuantity(
            @Param("orderItemId") Long orderItemId);

    // Devam eden iade talebi var mı?
    boolean existsByOrderItem_IdAndReturnRequest_StatusIn(
            Long orderItemId,
            Collection<ReturnRequestStatus> statuses);
}