package com.ranjith.ecommerce.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReturnRequestDTO {

    @NotEmpty(message = "At least one item must be selected")
    @Valid
    private List<ReturnItemRequestDTO> items;
}
