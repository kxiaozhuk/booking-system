package com.example.booking.controller;

import com.example.booking.entity.Role;
import com.example.booking.mapper.RoleMapper;
import com.example.booking.cache.MenuCache;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/roles")
public class RoleController {

    private final RoleMapper roleMapper;
    private final com.example.booking.mapper.RoleMenuMapper roleMenuMapper;
    private final com.example.booking.mapper.MenuMapper menuMapper;
    private final com.example.booking.mapper.UserRoleMapper userRoleMapper;

    public RoleController(RoleMapper roleMapper, com.example.booking.mapper.RoleMenuMapper roleMenuMapper, com.example.booking.mapper.MenuMapper menuMapper, com.example.booking.mapper.UserRoleMapper userRoleMapper) {
        this.roleMapper = roleMapper;
        this.roleMenuMapper = roleMenuMapper;
        this.menuMapper = menuMapper;
        this.userRoleMapper = userRoleMapper;
    }

    @GetMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<Role> list() {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        return roleMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Role>().eq("tenant_code", tenant));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Role get(@PathVariable Long id) {
        Role r = roleMapper.selectById(id);
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        if (r == null || !tenant.equals(r.getTenantCode())) throw new IllegalArgumentException("role not found");
        return r;
    }

    @PostMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Role create(@RequestBody Role role) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        role.setTenantCode(tenant);
        roleMapper.insert(role);
        // invalidate menu cache for this tenant since roles changed
        MenuCache.clearTenant(tenant);
        return role;
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Role update(@PathVariable Long id, @RequestBody Role role) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Role exist = roleMapper.selectById(id);
        if (exist == null || !tenant.equals(exist.getTenantCode())) throw new IllegalArgumentException("role not found");
        role.setId(id);
        role.setTenantCode(tenant);
        roleMapper.updateById(role);
        // invalidate menu cache for this tenant since roles changed
        MenuCache.clearTenant(tenant);
        return role;
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Role delete(@PathVariable Long id) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Role exist = roleMapper.selectById(id);
        if (exist == null || !tenant.equals(exist.getTenantCode())) throw new IllegalArgumentException("role not found");
        roleMapper.deleteById(id);
        // 清理关联的 role_menu 和 user_role 记录
        roleMenuMapper.delete(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.example.booking.entity.RoleMenu>().eq("role_id", id).eq("tenant_code", tenant));
        userRoleMapper.delete(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.example.booking.entity.UserRole>().eq("role_id", id).eq("tenant_code", tenant));
        MenuCache.clearTenant(tenant);
        return exist;
    }

    // 获取角色关联的菜单 id 列表
    @GetMapping("/{id}/menus")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<Long> getRoleMenus(@PathVariable Long id) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Role exist = roleMapper.selectById(id);
        if (exist == null || !tenant.equals(exist.getTenantCode())) throw new IllegalArgumentException("role not found");
        List<com.example.booking.entity.RoleMenu> rms = roleMenuMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.example.booking.entity.RoleMenu>().eq("role_id", id).eq("tenant_code", tenant));
        return rms.stream().map(com.example.booking.entity.RoleMenu::getMenuId).collect(Collectors.toList());
    }

    // 设置角色的菜单权限（覆盖式）
    @PostMapping("/{id}/menus")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public void setRoleMenus(@PathVariable Long id, @RequestBody java.util.Map<String,Object> body) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Role exist = roleMapper.selectById(id);
        if (exist == null || !tenant.equals(exist.getTenantCode())) throw new IllegalArgumentException("role not found");
        Object o = body.get("menuIds");
        java.util.List<Number> menuIds = new java.util.ArrayList<>();
        if (o instanceof java.util.List) {
            for (Object m : (java.util.List<?>) o) if (m instanceof Number) menuIds.add((Number)m);
        }
        // 删除旧的
        roleMenuMapper.delete(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.example.booking.entity.RoleMenu>().eq("role_id", id).eq("tenant_code", tenant));
        // 插入新的（校验 menuIds 属于同一租户）
        if (!menuIds.isEmpty()) {
            List<Long> midList = menuIds.stream().map(Number::longValue).collect(Collectors.toList());
            List<Long> validMenuIds = menuMapper.selectList(
                new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.example.booking.entity.Menu>()
                    .eq("tenant_code", tenant)
                    .in("id", midList)
            ).stream().map(com.example.booking.entity.Menu::getId).collect(Collectors.toList());
            for (Number mid : menuIds) {
                if (!validMenuIds.contains(mid.longValue())) continue;
                com.example.booking.entity.RoleMenu rm = new com.example.booking.entity.RoleMenu();
                rm.setRoleId(id);
                rm.setMenuId(mid.longValue());
                rm.setTenantCode(tenant);
                roleMenuMapper.insert(rm);
            }
        }
        // invalidate cache for this tenant because role-menu mappings changed
        MenuCache.clearTenant(tenant);
    }
}
