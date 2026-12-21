package com.ranjith.ecommerce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReturnItemResponseDTO {

    private Long returnItemId;
    private Long orderItemId;
    private Long productId;
    private String productName;
    private String imageUrl;

    private String selectedColor;
    private String selectedSize;

    private int requestedQuantity;
    private BigDecimal refundAmount;

    private boolean received;
    private Boolean restockable;
    private LocalDateTime inspectedAt;
    private boolean completed;
}
