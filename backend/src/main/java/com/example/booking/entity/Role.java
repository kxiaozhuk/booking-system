package com.example.booking.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("role")
public class Role {
    @TableId
    private Long id;
    private String tenantCode;
    private String name;
    private String description;
    private Integer status;
    private String remark;
    private String menuList; // JSON array or comma-separated menu codes/ids
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long createdBy;
    private Long updatedBy;
}
