package com.example.booking.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("booking_order")
public class BookingOrder {
    @TableId
    private Long id;
    private String orderNo;
    private String tenantCode;
    private Long storeId;
    private Long roomId;
    private Long userId;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private Integer hours;
    private BigDecimal pricePerHour;
    private BigDecimal discountAmount;
    private String couponCode;
    private BigDecimal totalAmount;
    private String payMethod;
    private LocalDateTime payTime;
    private String status;
    private String remark;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long createdBy;
    private Long updatedBy;
}
