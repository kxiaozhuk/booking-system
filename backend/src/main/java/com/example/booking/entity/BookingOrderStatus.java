package com.example.booking.entity;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public enum BookingOrderStatus {
    PENDING_SUBMIT,
    PENDING_PAYMENT,
    PAID,
    PENDING_CONFIRM,
    CONFIRMED,
    IN_USE,
    COMPLETED,
    CANCELLED,
    PENDING_REFUND,
    REFUNDED;

    public List<BookingOrderStatus> allowedNext() {
        switch (this) {
            case PENDING_SUBMIT:
                return Arrays.asList(PENDING_PAYMENT, CANCELLED);
            case PENDING_PAYMENT:
                return Arrays.asList(PAID, CANCELLED);
            case PAID:
                return Arrays.asList(PENDING_CONFIRM, CONFIRMED, CANCELLED, PENDING_REFUND);
            case PENDING_CONFIRM:
                return Arrays.asList(CONFIRMED, CANCELLED);
            case CONFIRMED:
                return Arrays.asList(IN_USE, CANCELLED, PENDING_REFUND);
            case IN_USE:
                return Arrays.asList(COMPLETED, CANCELLED);
            case CANCELLED:
                return Arrays.asList(PENDING_REFUND);
            case PENDING_REFUND:
                return Arrays.asList(REFUNDED, CANCELLED);
            default:
                return Collections.emptyList();
        }
    }
}
