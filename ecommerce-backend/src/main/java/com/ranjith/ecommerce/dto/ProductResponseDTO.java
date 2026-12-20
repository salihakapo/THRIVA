
package com.ranjith.ecommerce.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductResponseDTO {

    private Long id;
    private String name;
    private String description;
    private BigDecimal price;
    private Integer stock;
    private Long categoryId;
    private List<String> imageUrls;
    private List<Long> colorIds;
    private List<String> colors;
    private List<Long> activityIds;
    private List<String> activities;
    private List<ProductVariantDTO> variants;
}
