package com.ranjith.ecommerce.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.ranjith.ecommerce.enums.ReturnRequestStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReturnRequestResponseDTO {

    private Long id;
    private Long orderId;
    private ReturnRequestStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<ReturnItemResponseDTO> items;
}
