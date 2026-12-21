
package com.ranjith.ecommerce.service;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.PageRequest;

import com.ranjith.ecommerce.dto.ProductRequestDTO;
import com.ranjith.ecommerce.dto.ProductResponseDTO;
import com.ranjith.ecommerce.dto.ProductUpdateDTO;
import com.ranjith.ecommerce.dto.ProductVariantDTO;
import com.ranjith.ecommerce.entity.Product;
import com.ranjith.ecommerce.entity.Category;
import com.ranjith.ecommerce.entity.Color;
import com.ranjith.ecommerce.entity.Activity;
import com.ranjith.ecommerce.entity.ProductVariant;
import com.ranjith.ecommerce.exception.CategoryNotFoundException;
import com.ranjith.ecommerce.exception.ProductNotFoundException;
import com.ranjith.ecommerce.repository.CategoryRepo;
import com.ranjith.ecommerce.repository.ProductRepo;
import com.ranjith.ecommerce.repository.ColorRepo;
import com.ranjith.ecommerce.repository.ActivityRepo;
import com.ranjith.ecommerce.repository.ProductVariantRepo;

@Service
public class ProductService {

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private CategoryRepo categoryRepo;

    @Autowired
    private ColorRepo colorRepo;

    @Autowired
    private ActivityRepo activityRepo;

    @Autowired
    private ProductVariantRepo productVariantRepo;

    // Varyantları kaydet ve mevcut olanları güncelle
    private void saveVariants(Product product, List<ProductVariantDTO> variants) {

        if (variants == null) {
            return;
        }

        for (ProductVariantDTO variantDTO : variants) {

            ProductVariant variant = productVariantRepo
                    .findByProductIdAndColorAndSize(
                            product.getId(),
                            variantDTO.getColor(),
                            variantDTO.getSize()
                    )
                    .orElseGet(ProductVariant::new);

            variant.setProduct(product);
            variant.setColor(variantDTO.getColor());
            variant.setSize(variantDTO.getSize());
            variant.setStock(variantDTO.getStock());

            productVariantRepo.save(variant);
        }
    }

    private ProductResponseDTO toResponseDTO(Product product) {

        ProductResponseDTO dto = new ProductResponseDTO();

        dto.setId(product.getId());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setStock(product.getStock());

        dto.setCategoryId(
                product.getCategory() != null
                        ? product.getCategory().getId()
                        : null
        );

        dto.setImageUrls(product.getImageUrls());

        Set<Color> colors = product.getColors() != null
                ? product.getColors()
                : new HashSet<>();

        dto.setColorIds(
                colors.stream()
                        .map(Color::getId)
                        .collect(Collectors.toList())
        );

        dto.setColors(
                colors.stream()
                        .map(Color::getName)
                        .collect(Collectors.toList())
        );

        Set<Activity> activities = product.getActivities() != null
                ? product.getActivities()
                : new HashSet<>();

        dto.setActivityIds(
                activities.stream()
                        .map(Activity::getId)
                        .collect(Collectors.toList())
        );

        dto.setActivities(
                activities.stream()
                        .map(Activity::getName)
                        .collect(Collectors.toList())
        );

        // Ürünün renk, beden ve stok bilgilerini getir
        dto.setVariants(
                productVariantRepo.findByProductId(product.getId())
                        .stream()
                        .map(variant -> {
                            ProductVariantDTO variantDTO = new ProductVariantDTO();
                            variantDTO.setColor(variant.getColor());
                            variantDTO.setSize(variant.getSize());
                            variantDTO.setStock(variant.getStock());
                            return variantDTO;
                        })
                        .collect(Collectors.toList())
        );

        return dto;
    }

    @Transactional
    public ProductResponseDTO createProduct(ProductRequestDTO dto) {

        Category category = categoryRepo.findById(dto.getCategoryId())
                .orElseThrow(() -> new CategoryNotFoundException("Category not found"));

        Product product = new Product();

        product.setName(dto.getName());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setStock(dto.getStock());
        product.setImageUrls(dto.getImageUrls());
        product.setCategory(category);

        // Renkleri bul ve ürüne bağla
        List<Long> colorIds = dto.getColorIds() != null
                ? dto.getColorIds()
                : List.of();

        List<Color> colors = colorRepo.findAllById(colorIds);

        if (colors.size() != new HashSet<>(colorIds).size()) {
            throw new IllegalArgumentException("One or more colors were not found");
        }

        product.setColors(new HashSet<>(colors));

        // Aktiviteleri bul ve ürüne bağla
        List<Long> activityIds = dto.getActivityIds() != null
                ? dto.getActivityIds()
                : List.of();

        List<Activity> activities = activityRepo.findAllById(activityIds);

        if (activities.size() != new HashSet<>(activityIds).size()) {
            throw new IllegalArgumentException("One or more activities were not found");
        }

        product.setActivities(new HashSet<>(activities));

        // Önce ürünü kaydet, ardından varyantlarını kaydet
        Product savedProduct = productRepo.save(product);

        saveVariants(savedProduct, dto.getVariants());

        return toResponseDTO(savedProduct);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponseDTO> getAllProducts(
            Pageable pageable,
            Long categoryId,
            String name,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean inStock) {

        return productRepo.findWithFilters(
                categoryId,
                name,
                minPrice,
                maxPrice,
                inStock,
                pageable
        ).map(this::toResponseDTO);
    }

    @Transactional(readOnly = true)
    public ProductResponseDTO getProductById(Long id) {

        Product product = productRepo.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(
                        "Product not found with id " + id
                ));

        return toResponseDTO(product);
    }

    @Transactional
    public ProductResponseDTO updateProduct(ProductUpdateDTO dto, Long id) {

        Product product = productRepo.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(
                        "Product not found with id " + id
                ));

        if (dto.getName() != null)
            product.setName(dto.getName());

        if (dto.getDescription() != null)
            product.setDescription(dto.getDescription());

        if (dto.getPrice() != null)
            product.setPrice(dto.getPrice());

        if (dto.getStock() != null)
            product.setStock(dto.getStock());

        if (dto.getCategoryId() != null) {
            Category category = categoryRepo.findById(dto.getCategoryId())
                    .orElseThrow(() -> new CategoryNotFoundException("Category not found"));

            product.setCategory(category);
        }

        if (dto.getImageUrls() != null) {
            product.setImageUrls(dto.getImageUrls());
        }

        if (dto.getColorIds() != null) {
            List<Color> colors = colorRepo.findAllById(dto.getColorIds());

            if (colors.size() != new HashSet<>(dto.getColorIds()).size()) {
                throw new IllegalArgumentException("One or more colors were not found");
            }

            product.setColors(new HashSet<>(colors));
        }

        if (dto.getActivityIds() != null) {
            List<Activity> activities = activityRepo.findAllById(dto.getActivityIds());

            if (activities.size() != new HashSet<>(dto.getActivityIds()).size()) {
                throw new IllegalArgumentException("One or more activities were not found");
            }

            product.setActivities(new HashSet<>(activities));
        }

        // Varyant bilgileri gönderilmişse stokları güncelle
        if (dto.getVariants() != null) {
            saveVariants(product, dto.getVariants());
        }

        return toResponseDTO(productRepo.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {

        Product product = productRepo.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found"));

        product.setActive(false);
        productRepo.save(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDTO> getBestSellers(int limit) {

        int safeLimit = Math.max(1, Math.min(limit, 20));

        return productRepo.findBestSellers(PageRequest.of(0, safeLimit))
                .stream()
                .map(this::toResponseDTO)
                .collect(Collectors.toList());
    }
}
