package com.example.booking.controller;

import com.example.booking.entity.UserRole;
import com.example.booking.entity.Role;
import com.example.booking.mapper.UserRoleMapper;
import com.example.booking.mapper.RoleMapper;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/user-roles")
public class UserRoleController {

    private final UserRoleMapper userRoleMapper;
    private final RoleMapper roleMapper;

    public UserRoleController(UserRoleMapper userRoleMapper, RoleMapper roleMapper) {
        this.userRoleMapper = userRoleMapper;
        this.roleMapper = roleMapper;
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<Role> getUserRoles(@PathVariable Long userId) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        List<com.example.booking.entity.UserRole> urs = userRoleMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserRole>().eq("user_id", userId).eq("tenant_code", tenant));
        List<Long> roleIds = new java.util.ArrayList<>();
        for (com.example.booking.entity.UserRole ur : urs) roleIds.add(ur.getRoleId());
        if (roleIds.isEmpty()) return java.util.Collections.emptyList();
        return roleMapper.selectBatchIds(roleIds);
    }

    @PostMapping("/user/{userId}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public void assignRole(@PathVariable Long userId, @RequestBody java.util.Map<String, Long> body) {
        Long roleId = body.get("roleId");
        if (roleId == null) throw new IllegalArgumentException("roleId required");
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Role role = roleMapper.selectById(roleId);
        if (role == null || !tenant.equals(role.getTenantCode())) throw new IllegalArgumentException("role not found");
        UserRole ur = new UserRole();
        ur.setUserId(userId);
        ur.setRoleId(roleId);
        ur.setTenantCode(tenant);
        userRoleMapper.insert(ur);
    }

    @DeleteMapping("/user/{userId}/{roleId}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public void removeRole(@PathVariable Long userId, @PathVariable Long roleId) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        userRoleMapper.delete(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserRole>().eq("user_id", userId).eq("role_id", roleId).eq("tenant_code", tenant));
    }
}
