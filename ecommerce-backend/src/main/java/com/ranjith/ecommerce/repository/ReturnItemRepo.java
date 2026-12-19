package com.ranjith.ecommerce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.ReturnItem;
import com.ranjith.ecommerce.enums.ReturnRequestStatus;

@Repository
public interface ReturnItemRepo extends JpaRepository<ReturnItem, Long> {

    // Bir iade talebine ait ürünleri getirir.
    List<ReturnItem> findByReturnRequest_Id(Long returnRequestId);

    // Bir sipariş kalemi için reddedilmemiş taleplerdeki
    // toplam iade adetini hesaplar.
    @Query("""
                SELECT COALESCE(SUM(ri.requestedQuantity), 0)
                FROM ReturnItem ri
                WHERE ri.orderItem.id = :orderItemId
                AND ri.returnRequest.status <>
                    com.ranjith.ecommerce.enums.ReturnRequestStatus.REJECTED
            """)
    Long getTotalRequestedQuantity(
            @Param("orderItemId") Long orderItemId);

    boolean existsByOrderItem_IdAndReturnRequest_Status(
            Long orderItemId,
            ReturnRequestStatus status);
}
