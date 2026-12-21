package com.ranjith.ecommerce.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReturnItemRequestDTO {

    @NotNull(message = "Order item ID is required")
    private Long orderItemId;

    @Min(value = 1, message = "Return quantity must be at least 1")
    private int quantity;
}
