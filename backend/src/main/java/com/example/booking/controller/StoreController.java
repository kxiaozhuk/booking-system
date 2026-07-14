package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.dto.StoreAlbumUpdateRequest;
import com.example.booking.entity.Store;
import com.example.booking.mapper.StoreMapper;
import com.example.booking.context.TenantContext;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/stores")
public class StoreController {

    private final StoreMapper storeMapper;

    public StoreController(StoreMapper storeMapper) {
        this.storeMapper = storeMapper;
    }

    @GetMapping
    public List<Store> list(@RequestParam(required = false) String tenantCode) {
        String tenant = tenantCode != null && !tenantCode.isEmpty() ? tenantCode : TenantContext.getTenantCode();
        QueryWrapper<Store> qw = new QueryWrapper<>();
        if (tenant != null) {
            qw.eq("tenant_code", tenant);
        }
        return storeMapper.selectList(qw);
    }

    @GetMapping("/{id}")
    public Store get(@PathVariable Long id) {
        Store store = storeMapper.selectById(id);
        if (store == null) {
            throw new IllegalArgumentException("店铺不存在");
        }
        return store;
    }

    @PostMapping
    public Store create(@RequestBody Store store) {
        if (store.getTenantCode() == null || store.getTenantCode().isEmpty()) {
            store.setTenantCode(TenantContext.getTenantCode());
        }
        store.setCreatedAt(LocalDateTime.now());
        storeMapper.insert(store);
        return store;
    }

    @PutMapping("/{id}")
    public Store update(@PathVariable Long id, @RequestBody Store store) {
        Store existing = storeMapper.selectById(id);
        if (existing == null) {
            throw new IllegalArgumentException("店铺不存在");
        }
        store.setId(id);
        store.setUpdatedAt(LocalDateTime.now());
        storeMapper.updateById(store);
        return store;
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        storeMapper.deleteById(id);
    }

    @PostMapping("/{id}/album")
    public Store updateAlbumDir(@PathVariable Long id, @RequestBody StoreAlbumUpdateRequest request) {
        Store store = storeMapper.selectById(id);
        if (store == null) {
            throw new IllegalArgumentException("店铺不存在");
        }
        if (request.getAlbumDir() != null) {
            store.setAlbumDir(request.getAlbumDir());
            storeMapper.updateById(store);
        }
        return store;
    }

    @GetMapping("/{id}/album")
    public String getAlbumDir(@PathVariable Long id) {
        Store store = storeMapper.selectById(id);
        if (store == null) {
            throw new IllegalArgumentException("店铺不存在");
        }
        return store.getAlbumDir();
    }
}
