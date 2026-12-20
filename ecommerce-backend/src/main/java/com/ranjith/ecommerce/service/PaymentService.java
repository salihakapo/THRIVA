
package com.ranjith.ecommerce.service;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ranjith.ecommerce.dto.PaymentResponseDTO;
import com.ranjith.ecommerce.entity.Order;
import com.ranjith.ecommerce.entity.OrderItem;
import com.ranjith.ecommerce.entity.Payment;
import com.ranjith.ecommerce.entity.Product;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.enums.OrderStatus;
import com.ranjith.ecommerce.enums.PaymentStatus;
import com.ranjith.ecommerce.exception.OrderNotFoundException;
import com.ranjith.ecommerce.exception.PaymentAlreadyDoneException;
import com.ranjith.ecommerce.exception.PaymentNotFoundException;
import com.ranjith.ecommerce.exception.UnauthorizedUserException;
import com.ranjith.ecommerce.repository.OrderRepo;
import com.ranjith.ecommerce.repository.PaymentRepo;
import com.ranjith.ecommerce.repository.ProductRepo;
import com.ranjith.ecommerce.validation.OrderStatusValidator;
import com.ranjith.ecommerce.entity.ProductVariant;
import com.ranjith.ecommerce.repository.ProductVariantRepo;

@Service
public class PaymentService {

        @Autowired
        private OrderRepo orderRepo;

        @Autowired
        private PaymentRepo paymentRepo;

        @Autowired
        private ProductRepo productRepo;

        @Autowired
        private OrderStatusValidator orderStatusValidator;

        @Autowired
        private ProductVariantRepo productVariantRepo;

        // Ürünün toplam stoğunu varyant stoklarına göre güncelle
        private void updateProductTotalStock(Product product) {

                var variants = productVariantRepo.findByProductId(product.getId());

                if (!variants.isEmpty()) {

                        int totalStock = variants.stream()
                                        .mapToInt(ProductVariant::getStock)
                                        .sum();

                        product.setStock(totalStock);
                        productRepo.save(product);
                }
        }

        // İptal veya tam iadede siparişin varyant stoğunu geri yükle
        private void restoreOrderItemStock(OrderItem item) {

                Product product = item.getProduct();

                ProductVariant variant = productVariantRepo
                                .findByProductIdAndColorAndSize(
                                                product.getId(),
                                                item.getSelectedColor(),
                                                item.getSelectedSize())
                                .orElse(null);

                if (variant != null) {

                        variant.setStock(variant.getStock() + item.getQuantity());
                        productVariantRepo.save(variant);

                        updateProductTotalStock(product);

                } else {

                        // Eski varyantsız siparişleri koru
                        product.setStock(product.getStock() + item.getQuantity());
                        productRepo.save(product);
                }
        }

        public Page<PaymentResponseDTO> getPayments(
                        User user,
                        PaymentStatus status,
                        BigDecimal minAmount,
                        BigDecimal maxAmount,
                        Pageable pageable) {

                return paymentRepo.findUserPayments(
                                user, status, minAmount, maxAmount, pageable)
                                .map(this::mapToPaymentResponseDTO);
        }

        public Page<PaymentResponseDTO> getAllPayments(
                        Long userId,
                        PaymentStatus status,
                        BigDecimal minAmount,
                        BigDecimal maxAmount,
                        Pageable pageable) {

                return paymentRepo.findAllPayments(
                                userId, status, minAmount, maxAmount, pageable)
                                .map(this::mapToPaymentResponseDTO);
        }

        @Transactional
        public PaymentResponseDTO initiatePayment(Long orderId, User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to pay this order");
                }

                if (order.getStatus() == OrderStatus.CANCELLED
                                || order.getStatus() == OrderStatus.SHIPPED
                                || order.getStatus() == OrderStatus.DELIVERED
                                || order.getStatus() == OrderStatus.REFUND_INITIATED
                                || order.getStatus() == OrderStatus.REFUNDED) {

                        throw new IllegalStateException(
                                        "Order already closed. Payment not allowed.");
                }

                if (order.getStatus() == OrderStatus.PAID) {
                        throw new IllegalStateException("Order already PAID");
                }

                Optional<Payment> existingPaymentOpt = paymentRepo.findByOrder(order);

                if (existingPaymentOpt.isPresent()) {

                        Payment payment = existingPaymentOpt.get();

                        if (payment.getStatus() == PaymentStatus.SUCCESS) {
                                throw new PaymentAlreadyDoneException(
                                                "Payment has already been completed");
                        }

                        if (payment.getStatus() == PaymentStatus.INITIATED) {
                                return mapToPaymentResponseDTO(payment);
                        }

                        if (payment.getStatus() == PaymentStatus.FAILED) {

                                payment.setStatus(PaymentStatus.INITIATED);
                                payment.setPaymentReference(UUID.randomUUID().toString());
                                payment.setAmount(order.getTotalAmount());

                                if (order.getStatus() == OrderStatus.CREATED) {

                                        orderStatusValidator.validateStatusTransition(
                                                        OrderStatus.CREATED,
                                                        OrderStatus.PAYMENT_PENDING);

                                        order.setStatus(OrderStatus.PAYMENT_PENDING);
                                        orderRepo.saveAndFlush(order);
                                }

                                paymentRepo.saveAndFlush(payment);

                                return mapToPaymentResponseDTO(payment);
                        }

                        throw new PaymentAlreadyDoneException(
                                        "Payment cannot be initiated in its current status");
                }

                orderStatusValidator.validateStatusTransition(
                                order.getStatus(),
                                OrderStatus.PAYMENT_PENDING);

                order.setStatus(OrderStatus.PAYMENT_PENDING);

                Payment payment = new Payment();
                payment.setOrder(order);
                payment.setAmount(order.getTotalAmount());
                payment.setStatus(PaymentStatus.INITIATED);
                payment.setPaymentReference(UUID.randomUUID().toString());

                paymentRepo.saveAndFlush(payment);
                orderRepo.saveAndFlush(order);

                return mapToPaymentResponseDTO(payment);
        }

        @Transactional
        public void markPaymentSuccess(String paymentRef, User user) {

                Payment payment = paymentRepo.findByPaymentReference(paymentRef)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                Order order = orderRepo.findById(payment.getOrder().getId())
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to process this payment");
                }

                if (payment.getStatus() == PaymentStatus.SUCCESS
                                && order.getStatus() == OrderStatus.PAID) {
                        return;
                }

                if (payment.getStatus() != PaymentStatus.INITIATED) {
                        throw new PaymentAlreadyDoneException(
                                        "Payment is not in an initiated state");
                }

                if (order.getStatus() == OrderStatus.CANCELLED
                                || order.getStatus() == OrderStatus.SHIPPED
                                || order.getStatus() == OrderStatus.DELIVERED
                                || order.getStatus() == OrderStatus.REFUND_INITIATED
                                || order.getStatus() == OrderStatus.REFUNDED) {

                        throw new IllegalStateException(
                                        "Cannot mark payment success for closed order");
                }

                if (order.getStatus() != OrderStatus.PAYMENT_PENDING
                                && order.getStatus() != OrderStatus.CREATED) {
                        throw new IllegalStateException(
                                        "Order is not in a valid state for payment");
                }

                payment.setStatus(PaymentStatus.SUCCESS);
                paymentRepo.saveAndFlush(payment);

                if (order.getStatus() == OrderStatus.CREATED) {

                        orderStatusValidator.validateStatusTransition(
                                        OrderStatus.CREATED,
                                        OrderStatus.PAYMENT_PENDING);

                        order.setStatus(OrderStatus.PAYMENT_PENDING);
                }

                orderStatusValidator.validateStatusTransition(
                                OrderStatus.PAYMENT_PENDING,
                                OrderStatus.PAID);

                order.setStatus(OrderStatus.PAID);

                orderRepo.saveAndFlush(order);
        }

        @Transactional
        public void markPaymentFailure(String paymentRef, User user) {

                Payment payment = paymentRepo.findByPaymentReference(paymentRef)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                Order order = orderRepo.findById(payment.getOrder().getId())
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to process this payment");
                }

                if (payment.getStatus() == PaymentStatus.FAILED) {
                        return;
                }

                if (payment.getStatus() == PaymentStatus.SUCCESS) {
                        throw new IllegalStateException(
                                        "Cannot mark failure after success");
                }

                if (payment.getStatus() != PaymentStatus.INITIATED) {
                        throw new PaymentAlreadyDoneException(
                                        "Payment already processed");
                }

                payment.setStatus(PaymentStatus.FAILED);
                paymentRepo.saveAndFlush(payment);
        }

        // Ödemesiz sipariş iptal edildiğinde bekleyen ödeme girişimini kapatır.
        @Transactional
        public void cancelUnpaidOrderPayment(Order order) {

                Optional<Payment> paymentOptional = paymentRepo.findByOrder(order);

                if (paymentOptional.isEmpty()) {
                        return;
                }

                Payment payment = paymentOptional.get();

                if (payment.getStatus() == PaymentStatus.INITIATED) {
                        payment.setStatus(PaymentStatus.FAILED);
                        paymentRepo.saveAndFlush(payment);
                }

                if (payment.getStatus() == PaymentStatus.SUCCESS
                                || payment.getStatus() == PaymentStatus.REFUND_INITIATED
                                || payment.getStatus() == PaymentStatus.REFUNDED) {

                        throw new IllegalStateException(
                                        "A paid or refunded payment cannot be cancelled as unpaid");
                }
        }

        // Kargolanmamış, ödemesi alınmış siparişin iptalinde kullanılır.
        @Transactional
        public void initiateCancellationRefund(Order order) {

                if (order.getStatus() != OrderStatus.PAID) {
                        throw new IllegalStateException(
                                        "Only PAID orders can use cancellation refund");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                if (payment.getStatus() != PaymentStatus.SUCCESS) {
                        throw new IllegalStateException(
                                        "Only successful payments can be refunded");
                }

                orderStatusValidator.validateStatusTransition(
                                OrderStatus.PAID,
                                OrderStatus.REFUND_INITIATED);

                payment.setStatus(PaymentStatus.REFUND_INITIATED);
                order.setStatus(OrderStatus.REFUND_INITIATED);

                paymentRepo.saveAndFlush(payment);
                orderRepo.saveAndFlush(order);
        }

        // Teslim edilmiş sipariş için adminin iade talebini kabul etmesi.
        @Transactional
        public void initiateRefund(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.DELIVERED) {
                        throw new IllegalStateException(
                                        "Refund initiation is allowed only for delivered orders");
                }

                if (!order.isRefundRequested()) {
                        throw new IllegalStateException(
                                        "Refund not requested by user");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                if (payment.getStatus() != PaymentStatus.SUCCESS) {
                        throw new IllegalStateException(
                                        "Only successful payments can be refunded");
                }

                orderStatusValidator.validateStatusTransition(
                                OrderStatus.DELIVERED,
                                OrderStatus.REFUND_INITIATED);

                payment.setStatus(PaymentStatus.REFUND_INITIATED);
                order.setStatus(OrderStatus.REFUND_INITIATED);

                paymentRepo.saveAndFlush(payment);
                orderRepo.saveAndFlush(order);
        }

        // Kargoya verilmeden iptal edilen siparişin para iadesini tamamlar.
        @Transactional
        public void completeCancellationRefund(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.REFUND_INITIATED) {
                        throw new IllegalStateException("Cancellation refund not initiated");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                if (payment.getStatus() != PaymentStatus.REFUND_INITIATED) {
                        throw new IllegalStateException(
                                        "Payment is not in refund initiated state");
                }

                BigDecimal productSubtotal = BigDecimal.ZERO;

                for (OrderItem item : order.getOrderItems()) {
                        BigDecimal itemTotal = item.getPriceAtPurchase()
                                        .multiply(BigDecimal.valueOf(item.getQuantity()));

                        productSubtotal = productSubtotal.add(itemTotal);
                }

                // İptal edilen siparişin varyant stoklarını geri yükle.
                for (OrderItem item : order.getOrderItems()) {
                        restoreOrderItemStock(item);
                }

                orderStatusValidator.validateStatusTransition(
                                OrderStatus.REFUND_INITIATED,
                                OrderStatus.REFUNDED);

                payment.setRefundedAmount(productSubtotal);
                payment.setStatus(PaymentStatus.REFUNDED);

                order.setStatus(OrderStatus.REFUNDED);
                order.setRefundRequested(false);

                paymentRepo.saveAndFlush(payment);
                orderRepo.saveAndFlush(order);
        }

        // İade ancak ürün depoya ulaşıp kontrol edildikten sonra tamamlanır.
        @Transactional
        public void completeRefund(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.REFUND_INITIATED) {
                        throw new IllegalStateException("Refund not initiated");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                if (payment.getStatus() != PaymentStatus.REFUND_INITIATED) {
                        throw new IllegalStateException(
                                        "Payment is not in refund initiated state");
                }

                if (!order.isReturnReceived()) {
                        throw new IllegalStateException(
                                        "Returned product has not been received");
                }

                if (!order.isReturnInspected()) {
                        throw new IllegalStateException(
                                        "Returned product has not been inspected");
                }

                // Yalnızca tekrar satılabilir ürünlerin varyant stoklarını geri yükle.
                if (order.isReturnRestockable()) {

                        for (OrderItem item : order.getOrderItems()) {
                                restoreOrderItemStock(item);
                        }
                }

                orderStatusValidator.validateStatusTransition(
                                OrderStatus.REFUND_INITIATED,
                                OrderStatus.REFUNDED);

                // Yalnızca ürün bedellerini iade et; kargo ücretini dahil etme.
                BigDecimal productSubtotal = BigDecimal.ZERO;

                for (OrderItem item : order.getOrderItems()) {
                        BigDecimal itemTotal = item.getPriceAtPurchase()
                                        .multiply(BigDecimal.valueOf(item.getQuantity()));

                        productSubtotal = productSubtotal.add(itemTotal);
                }

                payment.setRefundedAmount(productSubtotal);
                payment.setStatus(PaymentStatus.REFUNDED);

                order.setStatus(OrderStatus.REFUNDED);
                order.setRefundRequested(false);
                paymentRepo.saveAndFlush(payment);
                orderRepo.saveAndFlush(order);
        }

        @Transactional
        public void recordPartialRefund(
                        Order order,
                        BigDecimal refundAmount,
                        BigDecimal productSubtotal) {

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException(
                                                "Payment not found"));

                if (payment.getStatus() != PaymentStatus.SUCCESS
                                && payment.getStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
                        throw new IllegalStateException(
                                        "Payment cannot be refunded in its current status");
                }

                if (refundAmount == null
                                || refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new IllegalArgumentException(
                                        "Refund amount must be greater than zero");
                }

                BigDecimal refundedSoFar = payment.getRefundedAmount() == null
                                ? BigDecimal.ZERO
                                : payment.getRefundedAmount();

                BigDecimal newRefundedAmount = refundedSoFar.add(refundAmount);

                // Kargo ücreti değil, yalnızca ürün toplamı sınırdır.
                if (newRefundedAmount.compareTo(productSubtotal) > 0) {
                        throw new IllegalStateException(
                                        "Refund amount exceeds the product subtotal");
                }

                payment.setRefundedAmount(newRefundedAmount);

                if (newRefundedAmount.compareTo(productSubtotal) == 0) {
                        payment.setStatus(PaymentStatus.REFUNDED);
                } else {
                        payment.setStatus(PaymentStatus.PARTIALLY_REFUNDED);
                }

                paymentRepo.saveAndFlush(payment);
        }

        // Admin iade talebini reddederse sipariş DELIVERED olarak kalır.
        @Transactional
        public void rejectRefund(Long orderId) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (order.getStatus() != OrderStatus.DELIVERED) {
                        throw new IllegalStateException(
                                        "Only delivered orders can have refund requests rejected");
                }

                if (!order.isRefundRequested()) {
                        throw new IllegalStateException(
                                        "No refund request exists for this order");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException("Payment not found"));

                if (payment.getStatus() != PaymentStatus.SUCCESS) {
                        throw new IllegalStateException(
                                        "Only successful payments can have refund requests rejected");
                }

                order.setRefundRequested(false);
                order.setReturnReceived(false);
                order.setReturnInspected(false);
                order.setReturnRestockable(false);

                orderRepo.saveAndFlush(order);
        }

        @Transactional(readOnly = true)
        public PaymentResponseDTO getPaymentByOrderId(
                        Long orderId,
                        User user) {

                Order order = orderRepo.findById(orderId)
                                .orElseThrow(() -> new OrderNotFoundException("Order not found"));

                if (!order.getUser().getId().equals(user.getId())) {
                        throw new UnauthorizedUserException(
                                        "You are not authorized to access this payment");
                }

                Payment payment = paymentRepo.findByOrder(order)
                                .orElseThrow(() -> new PaymentNotFoundException(
                                                "Payment not found for this order"));

                return mapToPaymentResponseDTO(payment);
        }

        private PaymentResponseDTO mapToPaymentResponseDTO(Payment payment) {

                PaymentResponseDTO dto = new PaymentResponseDTO();

                dto.setOrderId(payment.getOrder().getId());
                dto.setAmount(payment.getAmount());
                dto.setStatus(payment.getStatus());
                dto.setPaymentReference(payment.getPaymentReference());
                dto.setCreatedAt(payment.getCreatedAt());
                dto.setUpdatedAt(payment.getUpdatedAt());

                return dto;
        }
}
