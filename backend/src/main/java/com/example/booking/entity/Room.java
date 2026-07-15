package com.example.booking.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@TableName("room")
public class Room {
    @TableId
    private Long id;
    private String tenantCode;
    private Long storeId;
    private String name;
    private String gameType;
    private Integer capacity;
    private BigDecimal hourlyPrice;
    private Integer status;
    private LocalTime availableStart;
    private LocalTime availableEnd;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long createdBy;
    private Long updatedBy;
    private String remark;
    private String description;
    private String equipment;
    @JsonProperty("image")
    private String roomImage;
}
