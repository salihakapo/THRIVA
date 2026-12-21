
package com.ranjith.ecommerce.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ranjith.ecommerce.dto.CartItemResponseDTO;
import com.ranjith.ecommerce.entity.Cart;
import com.ranjith.ecommerce.entity.CartItem;
import com.ranjith.ecommerce.entity.Product;
import com.ranjith.ecommerce.entity.ProductVariant;
import com.ranjith.ecommerce.exception.CartItemNotFoundException;
import com.ranjith.ecommerce.exception.InsufficientStockException;
import com.ranjith.ecommerce.exception.ProductNotFoundException;
import com.ranjith.ecommerce.repository.CartItemRepo;
import com.ranjith.ecommerce.repository.ProductRepo;
import com.ranjith.ecommerce.repository.ProductVariantRepo;

@Service
public class CartItemService {

    @Autowired
    private CartItemRepo cartItemRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private ProductVariantRepo productVariantRepo;

    @Autowired
    private CartService cartService;

    // Seçilen renk ve bedene ait stok miktarını getir
    private int getVariantStock(Product product, String color, String size) {

        List<ProductVariant> variants =
                productVariantRepo.findByProductId(product.getId());

        // Eski ürünlerde varyant yoksa mevcut ürün stoğunu kullan
        if (variants.isEmpty()) {
            return product.getStock();
        }

        return productVariantRepo
                .findByProductIdAndColorAndSize(
                        product.getId(),
                        color,
                        size
                )
                .map(ProductVariant::getStock)
                .orElse(0);
    }

    @Transactional
    public CartItemResponseDTO addToCart(
            Long productId,
            int quantity,
            String selectedColor,
            String selectedSize) {

        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }

        if (selectedColor == null || selectedColor.isBlank()) {
            throw new IllegalArgumentException("Please select a color");
        }

        if (selectedSize == null || selectedSize.isBlank()) {
            throw new IllegalArgumentException("Please select a size");
        }

        Cart cart = cartService.getOrCreateCartForCurrentUser();

        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Product not found"));

        CartItem cartItem = cartItemRepo
                .findByCartAndProductAndSelectedColorAndSelectedSize(
                        cart,
                        product,
                        selectedColor,
                        selectedSize)
                .orElse(null);

        int existingQty = cartItem != null ? cartItem.getQuantity() : 0;
        int totalQty = existingQty + quantity;

        // Seçilen varyantın stok kontrolü
        int availableStock = getVariantStock(
                product,
                selectedColor,
                selectedSize
        );

        if (totalQty > availableStock) {
            throw new InsufficientStockException(
                    "Only " + availableStock + " is available in stock for this variant");
        }

        if (cartItem == null) {
            cartItem = new CartItem();
            cartItem.setCart(cart);
            cartItem.setProduct(product);
            cartItem.setQuantity(quantity);
            cartItem.setSelectedColor(selectedColor);
            cartItem.setSelectedSize(selectedSize);
        } else {
            cartItem.setQuantity(totalQty);
        }

        return mapToDto(cartItemRepo.save(cartItem));
    }

    @Transactional(readOnly = true)
    public List<CartItemResponseDTO> getMyCart() {

        Cart cart = cartService.getOrCreateCartForCurrentUser();

        return cartItemRepo.findByCart(cart)
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    @Transactional
    public CartItemResponseDTO updateCartItem(Long cartItemId, int quantity) {

        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }

        Cart cart = cartService.getOrCreateCartForCurrentUser();

        CartItem cartItem = cartItemRepo.findByIdAndCart(cartItemId, cart)
                .orElseThrow(() -> new CartItemNotFoundException("Cart item not found"));

        Product product = cartItem.getProduct();

        // Güncellenen adet için seçilen varyantın stok kontrolü
        int availableStock = getVariantStock(
                product,
                cartItem.getSelectedColor(),
                cartItem.getSelectedSize()
        );

        if (quantity > availableStock) {
            throw new InsufficientStockException(
                    "Only " + availableStock + " is available in stock for this variant");
        }

        cartItem.setQuantity(quantity);

        return mapToDto(cartItemRepo.save(cartItem));
    }

    @Transactional
    public void deleteCartItem(Long cartItemId) {

        Cart cart = cartService.getOrCreateCartForCurrentUser();

        CartItem cartItem = cartItemRepo.findByIdAndCart(cartItemId, cart)
                .orElseThrow(() -> new CartItemNotFoundException("Cart item not found"));

        cartItemRepo.delete(cartItem);
    }

    @Transactional
    public void clearCart(Cart cart) {
        cartItemRepo.deleteByCart(cart);
    }

    private CartItemResponseDTO mapToDto(CartItem cartItem) {

        Product product = cartItem.getProduct();

        CartItemResponseDTO dto = new CartItemResponseDTO();

        dto.setId(cartItem.getId());
        dto.setProductId(product.getId());
        dto.setImageUrl(getColorImage(product, cartItem.getSelectedColor()));
        dto.setProductName(product.getName());

        // Sepette seçilen varyantın stok miktarını göster
        dto.setStock(
                getVariantStock(
                        product,
                        cartItem.getSelectedColor(),
                        cartItem.getSelectedSize()
                )
        );

        dto.setQuantity(cartItem.getQuantity());
        dto.setPrice(product.getPrice());
        dto.setSelectedColor(cartItem.getSelectedColor());
        dto.setSelectedSize(cartItem.getSelectedSize());

        return dto;
    }

    private String getColorImage(Product product, String color) {

        List<String> imageUrls = product.getImageUrls();

        if (imageUrls == null || imageUrls.isEmpty()) {
            return null;
        }

        String colorKey = "-" + color.toLowerCase() + "-";

        return imageUrls.stream()
                .filter(url -> url != null
                        && url.toLowerCase().contains(colorKey))
                .filter(url -> url.toLowerCase().contains("-front.")
                        || url.toLowerCase().contains("-full."))
                .findFirst()
                .orElseGet(() -> imageUrls.stream()
                        .filter(url -> url != null
                                && url.toLowerCase().contains(colorKey))
                        .findFirst()
                        .orElse(imageUrls.get(0)));
    }

    public List<CartItem> getCartItems(Cart cart) {
        return cartItemRepo.findByCart(cart);
    }
}
