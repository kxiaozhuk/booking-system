package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.entity.BookingOrder;
import com.example.booking.mapper.BookingOrderMapper;
import com.example.booking.mapper.UserAccountMapper;
import com.example.booking.entity.UserAccount;
import com.example.booking.service.BookingOrderService;
import com.example.booking.context.TenantContext;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Collection;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class BookingOrderController {
    @Autowired
    private BookingOrderMapper orderMapper;

    @Autowired
    private UserAccountMapper userAccountMapper;

    private final BookingOrderService bookingOrderService;

    public BookingOrderController(BookingOrderService bookingOrderService) {
        this.bookingOrderService = bookingOrderService;
    }

    @GetMapping
    public List<BookingOrder> list(@RequestParam(required = false) Long storeId,
                                   @RequestParam(required = false) Long userId) {
        QueryWrapper<BookingOrder> qw = new QueryWrapper<>();

        // 非管理员用户只能看自己的订单
        if (!isAdmin()) {
            Long currentUserId = getCurrentUserId();
            if (currentUserId != null) {
                qw.eq("user_id", currentUserId);
            }
        } else if (userId != null) {
            qw.eq("user_id", userId);
        }

        if (storeId != null) {
            qw.eq("store_id", storeId);
        }

        qw.orderByDesc("created_at");
        return orderMapper.selectList(qw);
    }

    @GetMapping("/{id}")
    public BookingOrder get(@PathVariable Long id) {
        BookingOrder order = orderMapper.selectById(id);
        if (order == null) {
            throw new IllegalArgumentException("订单不存在");
        }
        return order;
    }

    @PostMapping
    public BookingOrder create(@RequestBody BookingOrder order) {
        Duration dur = Duration.between(order.getStartTime(), order.getEndTime());
        long hours = dur.toHours();
        if (hours <= 0) throw new IllegalArgumentException("结束时间必须晚于开始时间并至少1小时");
        order.setHours((int) hours);

        // 如果未传 userId，尝试从当前登录用户关联
        if (order.getUserId() == null) {
            Long currentUserId = getCurrentUserId();
            if (currentUserId != null) {
                order.setUserId(currentUserId);
            } else {
                Object principal = SecurityContextHolder.getContext().getAuthentication() == null
                    ? null : SecurityContextHolder.getContext().getAuthentication().getPrincipal();
                if (principal instanceof String) {
                    String phone = (String) principal;
                    UserAccount ua = userAccountMapper.selectOne(new QueryWrapper<UserAccount>()
                            .eq("tenant_code", TenantContext.getTenantCode())
                            .eq("phone", phone));
                    if (ua != null) order.setUserId(ua.getId());
                }
            }
        }

        return bookingOrderService.createOrder(order);
    }

    @PutMapping("/{id}/status")
    public BookingOrder updateStatus(@PathVariable Long id, @RequestParam String status) {
        return bookingOrderService.changeStatus(id, status);
    }

    private boolean isAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        Collection<? extends GrantedAuthority> authorities = auth.getAuthorities();
        if (authorities == null) return false;
        return authorities.stream().anyMatch(a ->
            a.getAuthority().equals("ROLE_TENANT_ADMIN") || a.getAuthority().equals("ROLE_STORE_MANAGER"));
    }

    private Long getCurrentUserId() {
        return TenantContext.getCurrentUserId();
    }
}
