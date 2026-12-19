package com.ranjith.ecommerce.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.ranjith.ecommerce.enums.PaymentStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Entity
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    // Siparişin başlangıçta ödenen toplam tutarı.
    // Kısmi iadelerde bu alan değiştirilmeyecek.
    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    // Müşteriye şimdiye kadar iade edilen toplam tutar.
    @Column(
        name = "refunded_amount",
        precision = 12,
        scale = 2,
        nullable = false,
        columnDefinition = "NUMERIC(12,2) NOT NULL DEFAULT 0.00"
    )
    private BigDecimal refundedAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(length = 50)
    private PaymentStatus status;

    private String paymentReference;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();

        if (refundedAmount == null) {
            refundedAmount = BigDecimal.ZERO;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();

        if (refundedAmount == null) {
            refundedAmount = BigDecimal.ZERO;
        }
    }

    // Henüz iade edilmemiş tutarı hesaplar.
    public BigDecimal getRemainingRefundableAmount() {
        BigDecimal originalAmount =
            amount == null ? BigDecimal.ZERO : amount;

        BigDecimal refunded =
            refundedAmount == null ? BigDecimal.ZERO : refundedAmount;

        BigDecimal remaining = originalAmount.subtract(refunded);

        return remaining.compareTo(BigDecimal.ZERO) < 0
            ? BigDecimal.ZERO
            : remaining;
    }
}
