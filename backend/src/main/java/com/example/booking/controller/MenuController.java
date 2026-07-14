package com.example.booking.controller;

import com.example.booking.entity.Menu;
import com.example.booking.mapper.MenuMapper;
import com.example.booking.cache.MenuCache;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/menus")
public class MenuController {

    private final MenuMapper menuMapper;

    public MenuController(MenuMapper menuMapper) {
        this.menuMapper = menuMapper;
    }

    @GetMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<Menu> list() {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        return menuMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Menu>().eq("tenant_code", tenant));
    }

    @PostMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Menu create(@RequestBody Menu menu) {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        menu.setTenantCode(tenant);
        menuMapper.insert(menu);
        // clear cached menus for the tenant so changes reflect immediately
        MenuCache.clearTenant(tenant);
        return menu;
    }

    // 返回当前用户基于其角色所能访问的菜单列表
    @GetMapping("/my")
    public java.util.List<Menu> myMenus() {
        String tenant = com.example.booking.context.TenantContext.getTenantCode();
        Long userId = com.example.booking.context.TenantContext.getCurrentUserId();
        if (userId == null) return java.util.Collections.emptyList();
        final long TTL_MS = 60_000L;
        String cacheKey = tenant + ":" + userId;
        MenuCache.CacheEntry entry = MenuCache.get(cacheKey);
        long now = System.currentTimeMillis();
        if (entry != null && now - entry.ts < TTL_MS) {
            return entry.menus;
        }

        java.util.List<Menu> menus = menuMapper.selectMenusByUserId(tenant, userId);
        MenuCache.put(cacheKey, new MenuCache.CacheEntry(now, menus));
        return menus;
    }
}
