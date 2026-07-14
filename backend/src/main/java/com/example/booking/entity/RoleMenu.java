package com.example.booking.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("role_menu")
public class RoleMenu {
    @TableId
    private Long id;
    private String tenantCode;
    private Long roleId;
    private Long menuId;
    private LocalDateTime createdAt;
}
