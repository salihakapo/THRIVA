package com.ranjith.ecommerce.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "return_items")
public class ReturnItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "return_request_id", nullable = false)
    private ReturnRequest returnRequest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_item_id", nullable = false)
    private OrderItem orderItem;

    // Müşterinin iade etmek istediği adet.
    @Column(nullable = false)
    private int requestedQuantity;

    // Gerçekleşen iade tutarı.
    @Column(precision = 12, scale = 2)
    private BigDecimal refundAmount;

    // Ürün depoya ulaştı mı?
    private boolean received = false;

    // Ürün yeniden satılabilir mi?
    private Boolean restockable;

    // İnceleme tarihi.
    private LocalDateTime inspectedAt;

    // İade tamamlandı mı?
    private boolean completed = false;
}
