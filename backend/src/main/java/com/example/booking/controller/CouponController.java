package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.entity.Coupon;
import com.example.booking.mapper.CouponMapper;
import com.example.booking.context.TenantContext;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponMapper couponMapper;

    public CouponController(CouponMapper couponMapper) {
        this.couponMapper = couponMapper;
    }

    @GetMapping
    public List<Coupon> list() {
        QueryWrapper<Coupon> qw = new QueryWrapper<>();
        qw.eq("tenant_code", TenantContext.getTenantCode());
        qw.eq("status", 0);
        qw.ge("valid_to", LocalDateTime.now());
        return couponMapper.selectList(qw);
    }

    @PostMapping
    public Coupon create(@RequestBody Coupon coupon) {
        coupon.setTenantCode(TenantContext.getTenantCode());
        couponMapper.insert(coupon);
        return coupon;
    }

    @PutMapping("/{id}")
    public Coupon update(@PathVariable Long id, @RequestBody Coupon coupon) {
        coupon.setId(id);
        couponMapper.updateById(coupon);
        return coupon;
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        couponMapper.deleteById(id);
    }

    @PostMapping("/validate")
    public Map<String, Object> validate(@RequestBody Map<String, String> body) {
        String code = body.get("code");
        if (code == null || code.trim().isEmpty()) {
            Map<String, Object> result = new HashMap<>();
            result.put("valid", false);
            result.put("message", "请输入优惠券码");
            return result;
        }
        QueryWrapper<Coupon> qw = new QueryWrapper<>();
        qw.eq("tenant_code", TenantContext.getTenantCode());
        qw.eq("code", code);
        qw.eq("status", 0);
        Coupon coupon = couponMapper.selectOne(qw);

        Map<String, Object> result = new HashMap<>();
        if (coupon == null) {
            result.put("valid", false);
            result.put("message", "优惠券不存在或已失效");
        } else if (coupon.getValidTo() != null && coupon.getValidTo().isBefore(LocalDateTime.now())) {
            result.put("valid", false);
            result.put("message", "优惠券已过期");
        } else if (coupon.getValidFrom() != null && coupon.getValidFrom().isAfter(LocalDateTime.now())) {
            result.put("valid", false);
            result.put("message", "优惠券尚未生效");
        } else {
            result.put("valid", true);
            result.put("code", coupon.getCode());
            result.put("discountAmount", coupon.getDiscountAmount());
            result.put("minAmount", coupon.getMinAmount());
            result.put("remark", coupon.getRemark());
        }
        return result;
    }
}
