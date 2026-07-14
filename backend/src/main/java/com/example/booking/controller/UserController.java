package com.example.booking.controller;

import com.example.booking.entity.UserAccount;
import com.example.booking.mapper.UserAccountMapper;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserAccountMapper userAccountMapper;

    public UserController(UserAccountMapper userAccountMapper) {
        this.userAccountMapper = userAccountMapper;
    }

    @GetMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<UserAccount> list(@RequestParam(required = false) String phone) {
        if (phone != null) {
            return userAccountMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserAccount>()
                    .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode())
                    .eq("phone", phone));
        }
        return userAccountMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserAccount>()
                .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public UserAccount get(@PathVariable Long id) {
        return userAccountMapper.selectById(id);
    }
}
