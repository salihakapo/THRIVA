
package com.ranjith.ecommerce.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.HashSet;
import java.util.Set;

import com.ranjith.ecommerce.dto.ReturnRequestDTO;
import com.ranjith.ecommerce.dto.ReturnItemRequestDTO;
import com.ranjith.ecommerce.dto.ReturnItemResponseDTO;
import com.ranjith.ecommerce.entity.ReturnRequest;
import com.ranjith.ecommerce.entity.ReturnItem;
import com.ranjith.ecommerce.enums.ReturnRequestStatus;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ranjith.ecommerce.dto.AdminOrderItemDTO;
import com.ranjith.ecommerce.dto.AdminOrderSummaryDTO;
import com.ranjith.ecommerce.dto.OrderDetailDTO;
import com.ranjith.ecommerce.dto.OrderItemResponseDTO;
import com.ranjith.ecommerce.dto.OrderRequestDTO;
import com.ranjith.ecommerce.dto.ReturnItemInspectionDTO;
import com.ranjith.ecommerce.dto.ShippingAddressDTO;
import com.ranjith.ecommerce.dto.UserBasicDTO;
import com.ranjith.ecommerce.dto.UserOrderSummaryDTO;
import com.ranjith.ecommerce.entity.Cart;
import com.ranjith.ecommerce.entity.CartItem;
import com.ranjith.ecommerce.entity.Order;
import com.ranjith.ecommerce.entity.OrderItem;
import com.ranjith.ecommerce.entity.Product;
import com.ranjith.ecommerce.entity.ShippingAddress;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.enums.OrderStatus;
import com.ranjith.ecommerce.exception.CannotCancelOrderException;
import com.ranjith.ecommerce.exception.InsufficientCartException;
import com.ranjith.ecommerce.exception.InsufficientStockException;
import com.ranjith.ecommerce.exception.OrderNotFoundException;
import com.ranjith.ecommerce.exception.ProductNotFoundException;
import com.ranjith.ecommerce.exception.UnauthorizedUserException;
import com.ranjith.ecommerce.repository.OrderItemRepo;
import com.ranjith.ecommerce.repository.OrderRepo;
import com.ranjith.ecommerce.repository.ProductRepo;
import com.ranjith.ecommerce.repository.ShippingAddressRepo;
import com.ranjith.ecommerce.validation.OrderStatusValidator;
import com.ranjith.ecommerce.dto.ReturnRequestResponseDTO;
import com.ranjith.ecommerce.repository.ReturnRequestRepo;
import com.ranjith.ecommerce.repository.ReturnItemRepo;
import com.ranjith.ecommerce.entity.Payment;
import com.ranjith.ecommerce.repository.PaymentRepo;
import com.ranjith.ecommerce.entity.ProductVariant;
import com.ranjith.ecommerce.repository.ProductVariantRepo;

@Service
public class OrderService {

        @Autowired
        private OrderRepo orderRepo;

        @Autowired
        private OrderItemRepo orderItemRepo;

        @Autowired
        private ProductRepo productRepo;

        @Autowired
        private CartService cartService;

        @Autowired
        private CartItemService cartItemService;

        @Autowired
        private OrderStatusValidator orderStatusValidator;

        @Autowired
        private ShippingAddressRepo shippingAddressRepo;

        @Autowired
        private PaymentService paymentService;

        @Autowired
        private PaymentRepo paymentRepo;

        @Autowired
        private ReturnRequestRepo returnRequestRepo;

        @Autowired
        private ReturnItemRepo returnItemRepo;

        @Autowired
        private ProductVariantRepo productVariantRepo;

        @Transactional
        public OrderDetailDTO placeOrder(User user, OrderRequestDTO orderRequest) {

                Cart cart = cartService.getOrCreateCartForCurrentUser();
                List<CartItem> cartItems = cartItemService.getCartItems(cart);

                if (cartItems.isEmpty()) {
                        throw new InsufficientCartException("Cart is empty");
                }

                Order order = new Order();
                order.setUser(user);
                order.setStatus(OrderStatus.CREATED);
                order.setRefundRequested(false);

                BigDecimal subtotalAmount = BigDecimal.ZERO;
                List<OrderItem> orderItems = new ArrayList<>();

                BigDecimal shippingThreshold = new BigDecimal("2500");
                BigDecimal shippingFeeAmount = new BigDecimal("80");

                for (CartItem cartItem : cartItems) {

                        Product product = cartItem.getProduct();

                        if (!product.isActive()) {
                                throw new ProductNotFoundException(
                                                "Product is no longer available: " + product.getName());
                        }

                        // Seçilen renk ve bedenin stok miktarını kontrol et
                        List<ProductVariant> variants = productVariantRepo.findByProductId(product.getId());

                        if (variants.isEmpty()) {

                                // Eski varyantsız ürünler için mevcut stok kontrolü
                                if (cartItem.getQuantity() > product.getStock()) {
                                        throw new InsufficientStockException(
                                                        "Insufficient stock for product: " + product.getName());
                                }

                                product.setStock(product.getStock() - cartItem.getQuantity());
                                productRepo.save(product);

                        } else {

                                ProductVariant variant = productVariantRepo
                                                .findByProductIdAndColorAndSize(
                                                                product.getId(),
                                                                cartItem.getSelectedColor(),
                                                                cartItem.getSelectedSize())
                                                .orElseThrow(() -> new InsufficientStockException(
                                                                "Selected color and size are not available"));

                                if (cartItem.getQuantity() > variant.getStock()) {
                                        throw new InsufficientStockException(
                                                        "Insufficient stock for selected variant: "
                                                                        + cartItem.getSelectedColor() + " / "
                                                                        + cartItem.getSelectedSize());
                                }

                                variant.setStock(variant.getStock() - cartItem.getQuantity());
                                productVariantRepo.save(variant);

                                updateProductTotalStock(product);
                        }

                        OrderItem orderItem = new OrderItem();
                        orderItem.setOrder(order);
                        orderItem.setProduct(product);
                        orderItem.setQuantity(cartItem.getQuantity());
                        orderItem.setPriceAtPurchase(product.getPrice());
                        orderItem.setSelectedColor(cartItem.getSelectedColor());
                        orderItem.setSelectedSize(cartItem.getSelectedSize());

                        BigDecimal itemTotal = product.getPrice()
                                        .multiply(BigDecimal.valueOf(cartItem.getQuantity()));

                        subtotalAmount = subtotalAmount.add(itemTotal);
                        orderItems.add(orderItem);
                }

                BigDecimal shippingFee = subtotalAmount.compareTo(shippingThreshold) >= 0
                                ? BigDecimal.ZERO
                                : shippingFeeAmount;

                BigDecimal totalAmount = subtotalAmount.add(shippingFee);

                order.setTotalAmount(totalAmount);
                order.setShippingFee(shippingFee);
                order.setOrderItems(orderItems);

                ShippingAddress shippingAddress = new ShippingAddress();
                ShippingAddressDTO addressDTO = orderRequest.getShippingAddress();

                shippingAddress.setOrder(order);
                shippingAddress.setFullName(addressDTO.getFullName());
                shippingAddress.setPhoneNumber(addressDTO.getPhoneNumber());
                shippingAddress.setStreetAddress(addressDTO.getStreetAddress());
                shippingAddress.setCity(addressDTO.getCity());
                shippingAddress.setState(addressDTO.getState());
                shippingAddress.setPostalCode(addressDTO.getPostalCode());
                shippingAddress.setCountry(addressDTO.getCountry());
                shippingAddress.setDeliveryInstructions(
                                addressDTO.getDeliveryInstructions());

                List<ShippingAddress> addresses = new ArrayList<>();
                addresses.add(shippingAddress);
                order.setShippingAddresses(addresses);

                Order savedOrder = orderRepo.save(order);
                orderItemRepo.saveAll(orderItems);

                cartItemService.clearCart(cart);

                return mapToDetailDto(savedOrder);
        }

        @Transactional(readOnly = true)
        public Page<UserOrderSummaryDTO> getOrdersByUser(
                        Long userId,
                        OrderStatus status,
                        BigDecimal minTotalAmount,
                        BigDecimal maxTotalAmount,
                        Pageable pageable) {

                return orderRepo.findOrdersByUser(
                                userId, status, minTotalAmount, maxTotalAmount, pageable)
                                .map(this::mapToUserSummaryDto);
        }

        @Transactional(readOnly = true)
        public OrderDetailDTO getOrderById(Long orderId, User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to view this order");
                }

                return mapToDetailDto(order);
        }

        // Kullanıcı: Siparişine ait iade taleplerini listeler.
        @Transactional(readOnly = true)
        public List<ReturnRequestResponseDTO> getReturnRequestsByOrder(
                        Long orderId,
                        User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to view this order's return requests");
                }

                return returnRequestRepo.findByOrder_IdOrderByCreatedAtDesc(orderId)
                                .stream()
                                .map(this::mapToReturnRequestResponseDTO)
                                .toList();
        }

        @Transactional
        public UserOrderSummaryDTO cancelOrder(Long orderId, User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new CannotCancelOrderException(
                                        "You cannot cancel this order");
                }

                return cancelOrderInternal(order);
        }

        private UserOrderSummaryDTO cancelOrderInternal(Order order) {

                if (order.getStatus() == OrderStatus.SHIPPED
                                || order.getStatus() == OrderStatus.DELIVERED
                                || order.getStatus() == OrderStatus.CANCELLED
                                || order.getStatus() == OrderStatus.REFUND_INITIATED
                                || order.getStatus() == OrderStatus.REFUNDED) {

                        throw new CannotCancelOrderException(
                                        "Order cannot be cancelled in current status: "
                                                        + order.getStatus());
                }

                if (order.getStatus() == OrderStatus.PAID) {

                        // Ödeme yapılmış siparişin para iadesini başlat.
                        // Ürün henüz kargolanmadığı için depoda kabul edilir.
                        paymentService.initiateCancellationRefund(order);

                        order.setReturnReceived(true);
                        order.setReturnInspected(true);
                        order.setReturnRestockable(true);

                        return mapToUserSummaryDto(orderRepo.save(order));
                }

                // Ödeme yapılmamış siparişte stok hemen geri yüklenebilir.
                paymentService.cancelUnpaidOrderPayment(order);
                restoreStock(order);

                orderStatusValidator.validateStatusTransition(
                                order.getStatus(),
                                OrderStatus.CANCELLED);

                order.setStatus(OrderStatus.CANCELLED);

                return mapToUserSummaryDto(orderRepo.save(order));
        }

        @Transactional
        public UserOrderSummaryDTO refundRequest(Long orderId, User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new CannotCancelOrderException(
                                        "This is not your order");
                }

                if (order.getStatus() != OrderStatus.DELIVERED) {
                        throw new CannotCancelOrderException(
                                        "Refund allowed only for DELIVERED orders");
                }

                if (order.isRefundRequested()) {
                        throw new CannotCancelOrderException(
                                        "A refund request already exists");
                }

                order.setRefundRequested(true);
                order.setReturnReceived(false);
                order.setReturnInspected(false);
                order.setReturnRestockable(false);

                return mapToUserSummaryDto(orderRepo.save(order));
        }

        @Transactional
        public ReturnRequestResponseDTO createReturnRequest(
                        Long orderId,
                        User user,
                        ReturnRequestDTO requestDTO) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to return this order");
                }

                if (order.getStatus() != OrderStatus.DELIVERED) {
                        throw new IllegalStateException(
                                        "Returns are allowed only for delivered orders");
                }

                if (requestDTO.getItems() == null || requestDTO.getItems().isEmpty()) {
                        throw new IllegalArgumentException(
                                        "At least one item must be selected");
                }

                Set<Long> processedOrderItemIds = new HashSet<>();

                ReturnRequest returnRequest = new ReturnRequest();
                returnRequest.setOrder(order);
                returnRequest.setStatus(ReturnRequestStatus.REQUESTED);

                for (ReturnItemRequestDTO itemDTO : requestDTO.getItems()) {

                        if (itemDTO.getOrderItemId() == null
                                        || itemDTO.getQuantity() < 1) {
                                throw new IllegalArgumentException(
                                                "Invalid return item or quantity");
                        }

                        if (!processedOrderItemIds.add(itemDTO.getOrderItemId())) {
                                throw new IllegalArgumentException(
                                                "The same order item cannot be added twice");
                        }

                        OrderItem orderItem = order.getOrderItems()
                                        .stream()
                                        .filter(item -> item.getId().equals(itemDTO.getOrderItemId()))
                                        .findFirst()
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "The selected item does not belong to this order"));

                        Long previouslyRequested = returnItemRepo.getTotalRequestedQuantity(orderItem.getId());

                        int alreadyRequested = previouslyRequested == null
                                        ? 0
                                        : previouslyRequested.intValue();

                        int remainingQuantity = orderItem.getQuantity() - alreadyRequested;

                        if (itemDTO.getQuantity() > remainingQuantity) {
                                throw new IllegalArgumentException(
                                                "Return quantity exceeds the remaining eligible quantity");
                        }

                        ReturnItem returnItem = new ReturnItem();
                        returnItem.setReturnRequest(returnRequest);
                        returnItem.setOrderItem(orderItem);
                        returnItem.setRequestedQuantity(itemDTO.getQuantity());

                        returnRequest.getReturnItems().add(returnItem);
                }

                ReturnRequest savedRequest = returnRequestRepo.save(returnRequest);

                return mapToReturnRequestResponseDTO(savedRequest);
        }

        @Transactional
        public ReturnRequestResponseDTO approveReturnRequest(Long returnRequestId) {

                ReturnRequest returnRequest = returnRequestRepo.findById(returnRequestId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return request not found"));

                if (returnRequest.getStatus() != ReturnRequestStatus.REQUESTED) {
                        throw new IllegalStateException(
                                        "Only requested returns can be approved");
                }

                returnRequest.setStatus(ReturnRequestStatus.APPROVED);

                ReturnRequest savedRequest = returnRequestRepo.save(returnRequest);

                return mapToReturnRequestResponseDTO(savedRequest);
        }

        @Transactional
        public ReturnRequestResponseDTO rejectReturnRequest(Long returnRequestId) {

                ReturnRequest returnRequest = returnRequestRepo.findById(returnRequestId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return request not found"));

                if (returnRequest.getStatus() != ReturnRequestStatus.REQUESTED) {
                        throw new IllegalStateException(
                                        "Only requested returns can be rejected");
                }

                returnRequest.setStatus(ReturnRequestStatus.REJECTED);

                ReturnRequest savedRequest = returnRequestRepo.save(returnRequest);

                return mapToReturnRequestResponseDTO(savedRequest);
        }

        @Transactional
        public ReturnRequestResponseDTO markReturnItemReceived(Long returnItemId) {

                ReturnItem returnItem = returnItemRepo.findById(returnItemId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return item not found"));

                ReturnRequest returnRequest = returnItem.getReturnRequest();

                if (returnRequest.getStatus() != ReturnRequestStatus.APPROVED
                                && returnRequest.getStatus() != ReturnRequestStatus.RECEIVED) {
                        throw new IllegalStateException(
                                        "Return request must be approved first");
                }

                if (returnItem.isReceived()) {
                        throw new IllegalStateException(
                                        "This return item has already been received");
                }

                returnItem.setReceived(true);
                returnItemRepo.save(returnItem);

                boolean allReceived = returnRequest.getReturnItems()
                                .stream()
                                .allMatch(ReturnItem::isReceived);

                if (allReceived) {
                        returnRequest.setStatus(ReturnRequestStatus.RECEIVED);
                }

                returnRequestRepo.save(returnRequest);

                return mapToReturnRequestResponseDTO(returnRequest);
        }

        @Transactional
        public ReturnRequestResponseDTO inspectReturnItem(
                        ReturnItemInspectionDTO dto) {

                ReturnItem returnItem = returnItemRepo.findById(dto.getReturnItemId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return item not found"));

                if (!returnItem.isReceived()) {
                        throw new IllegalStateException(
                                        "Return item must be received before inspection");
                }

                if (returnItem.getRestockable() != null) {
                        throw new IllegalStateException(
                                        "This return item has already been inspected");
                }

                returnItem.setRestockable(dto.getRestockable());
                returnItem.setInspectedAt(LocalDateTime.now());

                // Ürün yeniden satılabilecek durumdaysa seçilen varyantın stoğuna ekle.
                if (Boolean.TRUE.equals(dto.getRestockable())) {

                        OrderItem orderItem = returnItem.getOrderItem();

                        restoreVariantStock(
                                        orderItem.getProduct(),
                                        orderItem.getSelectedColor(),
                                        orderItem.getSelectedSize(),
                                        returnItem.getRequestedQuantity());
                }

                returnItemRepo.save(returnItem);

                return mapToReturnRequestResponseDTO(
                                returnItem.getReturnRequest());
        }

        @Transactional
        public ReturnRequestResponseDTO completeReturnRequest(Long returnRequestId) {

                ReturnRequest returnRequest = returnRequestRepo.findById(returnRequestId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return request not found"));

                if (returnRequest.getStatus() != ReturnRequestStatus.RECEIVED) {
                        throw new IllegalStateException(
                                        "All returned items must be received first");
                }

                List<ReturnItem> returnItems = returnRequest.getReturnItems();

                if (returnItems.isEmpty()) {
                        throw new IllegalStateException("Return request has no items");
                }

                // Her ürünün incelemesi tamamlanmış olmalı.
                boolean allInspected = returnItems.stream()
                                .allMatch(item -> item.getRestockable() != null);

                if (!allInspected) {
                        throw new IllegalStateException(
                                        "All returned items must be inspected first");
                }

                Order order = returnRequest.getOrder();

                BigDecimal refundAmount = BigDecimal.ZERO;

                for (ReturnItem item : returnItems) {

                        BigDecimal itemRefund = item.getOrderItem()
                                        .getPriceAtPurchase()
                                        .multiply(BigDecimal.valueOf(item.getRequestedQuantity()));

                        item.setRefundAmount(itemRefund);
                        item.setCompleted(true);

                        refundAmount = refundAmount.add(itemRefund);
                }

                // Siparişteki ürünlerin toplamı; kargo ücreti dahil değildir.
                BigDecimal productSubtotal = order.getOrderItems()
                                .stream()
                                .map(item -> item.getPriceAtPurchase()
                                                .multiply(BigDecimal.valueOf(item.getQuantity())))
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                paymentService.recordPartialRefund(
                                order,
                                refundAmount,
                                productSubtotal);

                returnItemRepo.saveAll(returnItems);

                returnRequest.setStatus(ReturnRequestStatus.COMPLETED);

                ReturnRequest savedRequest = returnRequestRepo.save(returnRequest);

                return mapToReturnRequestResponseDTO(savedRequest);
        }

        // Admin: Bütün iade taleplerini en yeniden eskiye listeler.
        @Transactional(readOnly = true)
        public List<ReturnRequestResponseDTO> getAllReturnRequests() {

                return returnRequestRepo.findAllByOrderByCreatedAtDesc()
                                .stream()
                                .map(this::mapToReturnRequestResponseDTO)
                                .toList();
        }

        @Transactional(readOnly = true)
        public Page<AdminOrderSummaryDTO> getAllOrders(
                        Long userId,
                        OrderStatus status,
                        BigDecimal minTotalAmount,
                        BigDecimal maxTotalAmount,
                        Boolean refundRequested,
                        Pageable pageable) {

                return orderRepo.findAllOrders(
                                userId, status, minTotalAmount,
                                maxTotalAmount, refundRequested, pageable)
                                .map(this::mapToAdminSummaryDto);
        }

        @Transactional(readOnly = true)
        public AdminOrderSummaryDTO getAdminOrderById(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                return mapToAdminSummaryDto(order);
        }

        @Transactional
        public void cancelOrderByAdmin(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() == OrderStatus.SHIPPED
                                || order.getStatus() == OrderStatus.DELIVERED
                                || order.getStatus() == OrderStatus.CANCELLED
                                || order.getStatus() == OrderStatus.REFUND_INITIATED
                                || order.getStatus() == OrderStatus.REFUNDED) {

                        throw new CannotCancelOrderException(
                                        "Admin cannot cancel order in status: " + order.getStatus());
                }

                cancelOrderInternal(order);
        }

        // Admin: İade edilen ürünün depoya ulaştığını kaydeder.
        @Transactional
        public void markReturnReceived(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.REFUND_INITIATED
                                || !order.isRefundRequested()) {
                        throw new IllegalStateException(
                                        "There is no accepted return request for this order");
                }

                if (order.isReturnReceived()) {
                        throw new IllegalStateException(
                                        "Returned product has already been received");
                }

                order.setReturnReceived(true);
                orderRepo.save(order);
        }

        // Admin: Ürün kontrolünü kaydeder.
        @Transactional
        public void inspectReturnedProduct(Long orderId, boolean restockable) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.REFUND_INITIATED) {
                        throw new IllegalStateException(
                                        "Refund must be initiated before product inspection");
                }

                if (!order.isReturnReceived()) {
                        throw new IllegalStateException(
                                        "Product must be received before inspection");
                }

                if (order.isReturnInspected()) {
                        throw new IllegalStateException(
                                        "Product has already been inspected");
                }

                order.setReturnInspected(true);
                order.setReturnRestockable(restockable);

                orderRepo.save(order);
        }

        @Transactional
        public UserOrderSummaryDTO updateOrderStatus(
                        Long orderId,
                        OrderStatus newStatus) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (newStatus == OrderStatus.REFUND_INITIATED
                                || newStatus == OrderStatus.REFUNDED) {
                        throw new IllegalStateException(
                                        "Refund status must be managed through PaymentService");
                }

                if (newStatus == OrderStatus.CANCELLED) {
                        throw new IllegalStateException(
                                        "Cancellation must be handled through the cancellation process");
                }

                orderStatusValidator.validateStatusTransition(
                                order.getStatus(), newStatus);

                // YENİ DURUMU SİPARİŞE ATA
                order.setStatus(newStatus);

                return mapToUserSummaryDto(orderRepo.save(order));
        }

        // Ürünün toplam stoğunu varyant stoklarına göre güncelle
        private void updateProductTotalStock(Product product) {

                List<ProductVariant> variants = productVariantRepo.findByProductId(product.getId());

                if (!variants.isEmpty()) {
                        int totalStock = variants.stream()
                                        .mapToInt(ProductVariant::getStock)
                                        .sum();

                        product.setStock(totalStock);
                        productRepo.save(product);
                }
        }

        // Sipariş kaleminin seçilen varyantını bul
        private ProductVariant findOrderVariant(OrderItem item) {

                return productVariantRepo
                                .findByProductIdAndColorAndSize(
                                                item.getProduct().getId(),
                                                item.getSelectedColor(),
                                                item.getSelectedSize())
                                .orElse(null);
        }

        // İade edilen ürünün stoğunu doğru renk ve bedene geri ekle
        private void restoreVariantStock(
                        Product product,
                        String color,
                        String size,
                        int quantity) {

                ProductVariant variant = productVariantRepo
                                .findByProductIdAndColorAndSize(
                                                product.getId(),
                                                color,
                                                size)
                                .orElse(null);

                if (variant != null) {

                        variant.setStock(variant.getStock() + quantity);
                        productVariantRepo.save(variant);

                        updateProductTotalStock(product);

                } else {

                        // Eski varyantsız ürünler için mevcut stok sistemini koru
                        product.setStock(product.getStock() + quantity);
                        productRepo.save(product);
                }
        }

        private void restoreStock(Order order) {

                for (OrderItem item : order.getOrderItems()) {

                        Product product = item.getProduct();

                        // Siparişin seçilen renk ve beden varyantını bul
                        ProductVariant variant = findOrderVariant(item);

                        if (variant != null) {

                                variant.setStock(variant.getStock() + item.getQuantity());
                                productVariantRepo.save(variant);

                                updateProductTotalStock(product);

                        } else {

                                // Eski siparişler için mevcut stok sistemini koru
                                product.setStock(product.getStock() + item.getQuantity());
                                productRepo.save(product);
                        }
                }
        }

        private ReturnRequestResponseDTO mapToReturnRequestResponseDTO(
                        ReturnRequest returnRequest) {

                ReturnRequestResponseDTO dto = new ReturnRequestResponseDTO();

                dto.setId(returnRequest.getId());
                dto.setOrderId(returnRequest.getOrder().getId());
                dto.setStatus(returnRequest.getStatus());
                dto.setCreatedAt(returnRequest.getCreatedAt());
                dto.setUpdatedAt(returnRequest.getUpdatedAt());

                List<ReturnItemResponseDTO> items = returnRequest.getReturnItems()
                                .stream()
                                .map(returnItem -> {

                                        OrderItem orderItem = returnItem.getOrderItem();
                                        Product product = orderItem.getProduct();

                                        ReturnItemResponseDTO itemDTO = new ReturnItemResponseDTO();

                                        itemDTO.setReturnItemId(returnItem.getId());
                                        itemDTO.setOrderItemId(orderItem.getId());
                                        itemDTO.setProductId(product.getId());
                                        itemDTO.setProductName(product.getName());

                                        itemDTO.setImageUrl(
                                                        getColorImage(product, orderItem.getSelectedColor()));

                                        itemDTO.setSelectedColor(orderItem.getSelectedColor());
                                        itemDTO.setSelectedSize(orderItem.getSelectedSize());

                                        itemDTO.setRequestedQuantity(
                                                        returnItem.getRequestedQuantity());

                                        itemDTO.setRefundAmount(returnItem.getRefundAmount());
                                        itemDTO.setReceived(returnItem.isReceived());
                                        itemDTO.setRestockable(returnItem.getRestockable());
                                        itemDTO.setInspectedAt(returnItem.getInspectedAt());
                                        itemDTO.setCompleted(returnItem.isCompleted());

                                        return itemDTO;
                                })
                                .toList();

                dto.setItems(items);

                return dto;
        }

        /* ====================== DTO MAPPING ====================== */

        private OrderDetailDTO mapToDetailDto(Order order) {

                OrderDetailDTO dto = new OrderDetailDTO();
                dto.setOrderId(order.getId());
                dto.setTotalAmount(order.getTotalAmount());
                dto.setShippingFee(order.getShippingFee());
                dto.setRefundedAmount(
                                paymentRepo.findByOrder(order)
                                                .map(Payment::getRefundedAmount)
                                                .orElse(BigDecimal.ZERO));
                dto.setStatus(order.getStatus());
                dto.setCreatedAt(order.getCreatedAt());
                dto.setUpdatedAt(order.getUpdatedAt());

                ShippingAddressDTO shipDto = null;

                if (order.getShippingAddresses() != null
                                && !order.getShippingAddresses().isEmpty()) {

                        ShippingAddress s = order.getShippingAddresses().get(0);

                        shipDto = new ShippingAddressDTO(
                                        s.getFullName(),
                                        s.getPhoneNumber(),
                                        s.getStreetAddress(),
                                        s.getCity(),
                                        s.getState(),
                                        s.getPostalCode(),
                                        s.getCountry(),
                                        s.getDeliveryInstructions());
                }

                dto.setShippingAddress(shipDto);

                List<OrderItemResponseDTO> items = order.getOrderItems()
                                .stream()
                                .map(item -> {

                                        OrderItemResponseDTO itemDto = new OrderItemResponseDTO();

                                        itemDto.setOrderItemId(item.getId());

                                        itemDto.setProductId(item.getProduct().getId());
                                        itemDto.setProductName(item.getProduct().getName());
                                        itemDto.setQuantity(item.getQuantity());
                                        itemDto.setPriceAtPurchase(item.getPriceAtPurchase());
                                        itemDto.setSelectedColor(item.getSelectedColor());
                                        itemDto.setSelectedSize(item.getSelectedSize());

                                        itemDto.setImageUrl(
                                                        getColorImage(
                                                                        item.getProduct(),
                                                                        item.getSelectedColor()));

                                        BigDecimal itemTotal = item.getPriceAtPurchase()
                                                        .multiply(BigDecimal.valueOf(item.getQuantity()));

                                        itemDto.setItemTotal(itemTotal);

                                        return itemDto;
                                })
                                .toList();

                dto.setItems(items);

                return dto;
        }

        private UserOrderSummaryDTO mapToUserSummaryDto(Order order) {

                int totalItems = order.getOrderItems()
                                .stream()
                                .mapToInt(OrderItem::getQuantity)
                                .sum();

                BigDecimal subtotalAmount = order.getOrderItems()
                                .stream()
                                .map(item -> item.getPriceAtPurchase()
                                                .multiply(BigDecimal.valueOf(item.getQuantity())))
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                UserOrderSummaryDTO dto = new UserOrderSummaryDTO();

                dto.setOrderId(order.getId());
                dto.setSubtotalAmount(subtotalAmount);
                dto.setShippingFee(order.getShippingFee());
                dto.setTotalAmount(order.getTotalAmount());
                dto.setStatus(order.getStatus());
                dto.setTotalItems(totalItems);
                dto.setCreatedAt(order.getCreatedAt());
                dto.setUpdatedAt(order.getUpdatedAt());

                return dto;
        }

        private AdminOrderSummaryDTO mapToAdminSummaryDto(Order order) {

                int totalItems = order.getOrderItems()
                                .stream()
                                .mapToInt(OrderItem::getQuantity)
                                .sum();

                BigDecimal subtotalAmount = order.getOrderItems()
                                .stream()
                                .map(item -> item.getPriceAtPurchase()
                                                .multiply(BigDecimal.valueOf(item.getQuantity())))
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                AdminOrderSummaryDTO dto = new AdminOrderSummaryDTO();

                dto.setItems(order.getOrderItems()
                                .stream()
                                .map(i -> new AdminOrderItemDTO(
                                                i.getId(),
                                                i.getProduct().getId(),
                                                i.getProduct().getName(),
                                                i.getQuantity(),
                                                i.getPriceAtPurchase(),
                                                getColorImage(i.getProduct(), i.getSelectedColor()),
                                                i.getSelectedColor(),
                                                i.getSelectedSize()))
                                .toList());

                dto.setOrderId(order.getId());
                dto.setUserId(order.getUser().getId());
                dto.setSubtotalAmount(subtotalAmount);
                dto.setTotalAmount(order.getTotalAmount());
                dto.setShippingFee(order.getShippingFee());
                dto.setRefundedAmount(
                                paymentRepo.findByOrder(order)
                                                .map(Payment::getRefundedAmount)
                                                .orElse(BigDecimal.ZERO));
                dto.setStatus(order.getStatus());
                dto.setTotalItems(totalItems);

                // İade durumları
                dto.setRefundRequested(order.isRefundRequested());
                dto.setReturnReceived(order.isReturnReceived());
                dto.setReturnInspected(order.isReturnInspected());
                dto.setReturnRestockable(order.isReturnRestockable());

                dto.setCreatedAt(order.getCreatedAt());

                dto.setUserBasicDTO(
                                new UserBasicDTO(order.getUser().getUsername()));

                List<ShippingAddress> addresses = shippingAddressRepo.findByOrderId(order.getId());

                if (addresses != null && !addresses.isEmpty()) {

                        ShippingAddress s = addresses.get(0);

                        ShippingAddressDTO shippingDTO = new ShippingAddressDTO(
                                        s.getFullName(),
                                        s.getPhoneNumber(),
                                        s.getStreetAddress(),
                                        s.getCity(),
                                        s.getState(),
                                        s.getPostalCode(),
                                        s.getCountry(),
                                        s.getDeliveryInstructions());

                        dto.setShippingAddressDTO(shippingDTO);

                } else {
                        dto.setShippingAddressDTO(null);
                }

                return dto;
        }

        private String getColorImage(Product product, String color) {

                if (product.getImageUrls() == null
                                || product.getImageUrls().isEmpty()
                                || color == null
                                || color.isBlank()) {
                        return null;
                }

                String colorKey = "-" + color.toLowerCase() + "-";

                return product.getImageUrls()
                                .stream()
                                .filter(url -> url != null
                                                && url.toLowerCase().contains(colorKey))
                                .sorted((a, b) -> {

                                        boolean aPreferred = a.toLowerCase().contains("-front.")
                                                        || a.toLowerCase().contains("-full.");

                                        boolean bPreferred = b.toLowerCase().contains("-front.")
                                                        || b.toLowerCase().contains("-full.");

                                        return Boolean.compare(bPreferred, aPreferred);
                                })
                                .findFirst()
                                .orElse(null);
        }
}
