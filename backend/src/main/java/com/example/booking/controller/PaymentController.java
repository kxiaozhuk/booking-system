package com.example.booking.controller;

import com.example.booking.entity.BookingOrder;
import com.example.booking.mapper.BookingOrderMapper;
import com.example.booking.service.BookingOrderService;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/pay")
public class PaymentController {

    private final BookingOrderMapper orderMapper;
    private final BookingOrderService bookingOrderService;

    public PaymentController(BookingOrderService bookingOrderService, BookingOrderMapper orderMapper) {
        this.bookingOrderService = bookingOrderService;
        this.orderMapper = orderMapper;
    }

    // 模拟创建支付
    @PostMapping("/create")
    public Map<String, Object> createPayment(@RequestBody Map<String, Object> body) {
        Object orderIdObj = body.get("orderId");
        if (orderIdObj == null) throw new IllegalArgumentException("orderId required");
        Long orderId = Long.valueOf(String.valueOf(orderIdObj));

        BookingOrder order = orderMapper.selectById(orderId);
        if (order == null) throw new IllegalArgumentException("order not found");

        String payMethod = String.valueOf(body.getOrDefault("payMethod", "WECHAT"));

        Map<String, Object> resp = new HashMap<>();
        resp.put("paymentId", "PAY" + System.currentTimeMillis());
        resp.put("orderId", orderId);
        resp.put("amount", order.getTotalAmount());
        resp.put("payMethod", payMethod);
        return resp;
    }

    // 模拟支付确认（通过状态机变更）
    @PostMapping("/confirm")
    @Transactional
    public Map<String, Object> confirmPayment(@RequestBody Map<String, Object> body) {
        Object orderIdObj = body.get("orderId");
        if (orderIdObj == null) throw new IllegalArgumentException("orderId required");
        Long orderId = Long.valueOf(String.valueOf(orderIdObj));

        BookingOrder order = bookingOrderService.changeStatus(orderId, "PAID");

        Object payMethodObj = body.get("payMethod");
        if (payMethodObj != null) {
            order.setPayMethod(String.valueOf(payMethodObj));
            orderMapper.updateById(order);
        }

        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("orderId", orderId);
        resp.put("status", order.getStatus());
        return resp;
    }

    // 模拟支付回调
    @PostMapping("/notify")
    @Transactional
    public Map<String, Object> notifyPayment(@RequestBody Map<String, Object> body) {
        Object orderIdObj = body.get("orderId");
        if (orderIdObj == null) throw new IllegalArgumentException("orderId required");
        Long orderId = Long.valueOf(String.valueOf(orderIdObj));

        BookingOrder order = bookingOrderService.changeStatus(orderId, "PAID");
        order.setPayMethod(String.valueOf(body.getOrDefault("payMethod", "WECHAT")));
        orderMapper.updateById(order);

        Map<String, Object> resp = new HashMap<>();
        resp.put("result", "OK");
        resp.put("orderId", orderId);
        return resp;
    }
}
