package com.ranjith.ecommerce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.ranjith.ecommerce.enums.OrderStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AdminOrderSummaryDTO {

    private Long orderId;
    private Long userId;
    private BigDecimal subtotalAmount;
    private BigDecimal totalAmount;
    private BigDecimal shippingFee;
    private BigDecimal refundedAmount;
    private OrderStatus status;
    private int totalItems;

    private boolean refundRequested;
    private boolean returnReceived;
    private boolean returnInspected;
    private boolean returnRestockable;

    private LocalDateTime createdAt;
    private ShippingAddressDTO shippingAddressDTO;
    private UserBasicDTO userBasicDTO;
    private List<AdminOrderItemDTO> items;
}
