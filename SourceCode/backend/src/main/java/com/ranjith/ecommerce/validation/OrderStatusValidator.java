
package com.ranjith.ecommerce.validation;

import org.springframework.stereotype.Component;

import com.ranjith.ecommerce.enums.OrderStatus;

@Component
public class OrderStatusValidator {

    public void validateStatusTransition(
            OrderStatus current,
            OrderStatus next) {

        if (current == null || next == null) {
            throw new IllegalStateException(
                    "Order status cannot be null");
        }

        switch (current) {

            case CREATED:
                if (next != OrderStatus.PAYMENT_PENDING
                        && next != OrderStatus.CANCELLED) {
                    throw new IllegalStateException(
                            "Invalid transition from CREATED");
                }
                break;

            case PAYMENT_PENDING:
                if (next != OrderStatus.PAID
                        && next != OrderStatus.CANCELLED) {
                    throw new IllegalStateException(
                            "Invalid transition from PAYMENT_PENDING");
                }
                break;

            case PAID:
                if (next != OrderStatus.SHIPPED
                        && next != OrderStatus.CANCELLED
                        && next != OrderStatus.REFUND_INITIATED) {
                    throw new IllegalStateException(
                            "Invalid transition from PAID");
                }
                break;

            case SHIPPED:
                if (next != OrderStatus.DELIVERED) {
                    throw new IllegalStateException(
                            "Only DELIVERED transition is allowed from SHIPPED");
                }
                break;

            case DELIVERED:
                if (next != OrderStatus.REFUND_INITIATED) {
                    throw new IllegalStateException(
                            "Only refund initiation is allowed from DELIVERED");
                }
                break;

            case REFUND_INITIATED:
                if (next != OrderStatus.REFUNDED) {
                    throw new IllegalStateException(
                            "Only REFUNDED transition is allowed from REFUND_INITIATED");
                }
                break;

            case CANCELLED:
            case REFUNDED:
                throw new IllegalStateException(
                        "Order is already closed");

            default:
                throw new IllegalStateException(
                        "Invalid order status");
        }
    }
}
