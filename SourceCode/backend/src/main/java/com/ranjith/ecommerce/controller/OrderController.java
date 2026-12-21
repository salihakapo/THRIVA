
package com.ranjith.ecommerce.controller;

import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import com.ranjith.ecommerce.dto.ApiResponseDTO;
import com.ranjith.ecommerce.dto.OrderDetailDTO;
import com.ranjith.ecommerce.dto.OrderRequestDTO;
import com.ranjith.ecommerce.dto.UserOrderSummaryDTO;
import com.ranjith.ecommerce.entity.User;
import com.ranjith.ecommerce.enums.OrderStatus;
import com.ranjith.ecommerce.exception.UserNotFoundException;
import com.ranjith.ecommerce.repository.UserRepo;
import com.ranjith.ecommerce.service.OrderService;
import com.ranjith.ecommerce.dto.ReturnRequestDTO;
import com.ranjith.ecommerce.dto.ReturnRequestResponseDTO;
import com.ranjith.ecommerce.dto.ReturnItemInspectionDTO;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

        @Autowired
        private OrderService orderService;

        @Autowired
        private UserRepo userRepo;

        @PostMapping("/checkout")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<OrderDetailDTO> checkout(
                        @AuthenticationPrincipal UserDetails userDetails,
                        @Valid @RequestBody OrderRequestDTO request) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(orderService.placeOrder(user, request));
        }

        @GetMapping
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<Page<UserOrderSummaryDTO>> getMyOrders(
                        @AuthenticationPrincipal UserDetails userDetails,
                        @RequestParam(required = false) OrderStatus status,
                        @RequestParam(required = false) BigDecimal minTotalAmount,
                        @RequestParam(required = false) BigDecimal maxTotalAmount,
                        Pageable pageable) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.ok(
                                orderService.getOrdersByUser(
                                                user.getId(),
                                                status,
                                                minTotalAmount,
                                                maxTotalAmount,
                                                pageable));
        }

        @GetMapping("/{orderId}")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<OrderDetailDTO> getOrderById(
                        @PathVariable Long orderId,
                        @AuthenticationPrincipal UserDetails userDetails) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.ok(
                                orderService.getOrderById(orderId, user));
        }

        // Kullanıcı: Siparişine ait iade taleplerini listeler.
        @GetMapping("/{orderId}/return-requests")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<java.util.List<ReturnRequestResponseDTO>> getMyReturnRequests(
                        @PathVariable Long orderId,
                        @AuthenticationPrincipal UserDetails userDetails) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.ok(
                                orderService.getReturnRequestsByOrder(orderId, user));
        }

        @PostMapping("/{orderId}/cancel")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<UserOrderSummaryDTO> cancelOrder(
                        @PathVariable Long orderId,
                        @AuthenticationPrincipal UserDetails userDetails) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.ok(
                                orderService.cancelOrder(orderId, user));
        }

        @PostMapping("/{orderId}/refund-request")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<UserOrderSummaryDTO> refundRequest(
                        @PathVariable Long orderId,
                        @AuthenticationPrincipal UserDetails userDetails) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.ok(
                                orderService.refundRequest(orderId, user));
        }

        // Admin: Ödemesi yapılmış siparişleri de iptal edebilir.
        @PostMapping("/admin/{orderId}/cancel")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ApiResponseDTO> cancelOrderByAdmin(
                        @PathVariable Long orderId) {

                orderService.cancelOrderByAdmin(orderId);

                return ResponseEntity.ok(
                                new ApiResponseDTO("Order cancelled successfully"));
        }

        // Admin: İade edilen ürünün depoya ulaştığını kaydeder.
        @PostMapping("/admin/{orderId}/return-received")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ApiResponseDTO> markReturnReceived(
                        @PathVariable Long orderId) {

                orderService.markReturnReceived(orderId);

                return ResponseEntity.ok(
                                new ApiResponseDTO("Returned product received"));
        }

        // Admin: Ürün kontrolünü kaydeder.
        // restockable=true ise ürün tekrar stoğa alınabilir.
        // restockable=false ise ürün stoğa alınmaz.
        @PostMapping("/admin/{orderId}/return-inspection")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ApiResponseDTO> inspectReturnedProduct(
                        @PathVariable Long orderId,
                        @RequestParam boolean restockable) {

                orderService.inspectReturnedProduct(orderId, restockable);

                return ResponseEntity.ok(
                                new ApiResponseDTO("Returned product inspection completed"));
        }

        // Kullanıcı: Siparişteki belirli ürünler için kısmi iade talebi oluşturur.
        @PostMapping("/{orderId}/return-requests")
        @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> createReturnRequest(
                        @PathVariable Long orderId,
                        @AuthenticationPrincipal UserDetails userDetails,
                        @Valid @RequestBody ReturnRequestDTO request) {

                User user = userRepo.findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new UserNotFoundException("User not found"));

                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(orderService.createReturnRequest(orderId, user, request));
        }

        // Admin: İade talebini onaylar.
        @PostMapping("/admin/return-requests/{returnRequestId}/approve")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> approveReturnRequest(
                        @PathVariable Long returnRequestId) {

                return ResponseEntity.ok(
                                orderService.approveReturnRequest(returnRequestId));
        }

        // Admin: İade talebini reddeder.
        @PostMapping("/admin/return-requests/{returnRequestId}/reject")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> rejectReturnRequest(
                        @PathVariable Long returnRequestId) {

                return ResponseEntity.ok(
                                orderService.rejectReturnRequest(returnRequestId));
        }

        // Admin: İade edilen ürünü teslim aldı olarak işaretler.
        @PostMapping("/admin/return-items/{returnItemId}/received")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> markReturnItemReceived(
                        @PathVariable Long returnItemId) {

                return ResponseEntity.ok(
                                orderService.markReturnItemReceived(returnItemId));
        }

        // Admin: Teslim alınan ürünü inceler ve stoğa alınıp alınmayacağını belirler.
        @PostMapping("/admin/return-items/inspection")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> inspectReturnItem(
                        @Valid @RequestBody ReturnItemInspectionDTO request) {

                return ResponseEntity.ok(
                                orderService.inspectReturnItem(request));
        }

        // Admin: İade işlemini tamamlar ve ürün bedelinin iadesini gerçekleştirir.
        @PostMapping("/admin/return-requests/{returnRequestId}/complete")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnRequestResponseDTO> completeReturnRequest(
                        @PathVariable Long returnRequestId) {

                return ResponseEntity.ok(
                                orderService.completeReturnRequest(returnRequestId));
        }
}
