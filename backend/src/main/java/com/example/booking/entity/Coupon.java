package com.example.booking.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("coupon")
public class Coupon {
    @TableId
    private Long id;
    private String tenantCode;
    private String code;
    private BigDecimal discountAmount;
    private BigDecimal minAmount;
    private LocalDateTime validFrom;
    private LocalDateTime validTo;
    private Integer status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long createdBy;
    private Long updatedBy;
    private String remark;
}