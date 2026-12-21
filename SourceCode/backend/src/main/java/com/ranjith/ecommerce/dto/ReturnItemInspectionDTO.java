package com.ranjith.ecommerce.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReturnItemInspectionDTO {

    @NotNull(message = "Return item ID is required")
    private Long returnItemId;

    @NotNull(message = "Restockable decision is required")
    private Boolean restockable;
}
