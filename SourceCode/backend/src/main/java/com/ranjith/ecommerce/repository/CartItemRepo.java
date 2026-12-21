
package com.ranjith.ecommerce.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ranjith.ecommerce.entity.Cart;
import com.ranjith.ecommerce.entity.CartItem;
import com.ranjith.ecommerce.entity.Product;

@Repository
public interface CartItemRepo extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByCartAndProductAndSelectedColorAndSelectedSize(
            Cart cart,
            Product product,
            String selectedColor,
            String selectedSize
    );

    List<CartItem> findByCart(Cart cart);

    Optional<CartItem> findByIdAndCart(Long id, Cart cart);

    void deleteByCart(Cart cart);
}
