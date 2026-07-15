package com.example.booking.service;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.entity.BookingOrder;
import com.example.booking.entity.BookingOrderStatus;
import com.example.booking.entity.Room;
import com.example.booking.mapper.BookingOrderMapper;
import com.example.booking.mapper.RoomMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class BookingOrderService {

    private final BookingOrderMapper orderMapper;
    private final RoomMapper roomMapper;

    public BookingOrderService(BookingOrderMapper orderMapper, RoomMapper roomMapper) {
        this.orderMapper = orderMapper;
        this.roomMapper = roomMapper;
    }

    // 创建订单前做冲突检测，并设置初始状态
    @Transactional
    public BookingOrder createOrder(BookingOrder order) {
        if (order.getStartTime() == null || order.getEndTime() == null)
            throw new IllegalArgumentException("startTime and endTime required");
        if (!order.getEndTime().isAfter(order.getStartTime()))
            throw new IllegalArgumentException("endTime must be after startTime");

        // 锁住房间行以防并发重复预订
        Room room = roomMapper.selectIdAndStatusForUpdate(order.getRoomId());
        if (room == null) throw new IllegalArgumentException("room not found");
        // 检查房间是否可用（status=4 表示不可订）
        if (room.getStatus() != null && room.getStatus() == 4) {
            throw new IllegalStateException("该房间当前不可预订");
        }

        // 二次确认：在有锁情况下再次检查冲突
        // 冲突状态：已提交且可能占用时段的状态
        List<String> blocking = Arrays.asList(
                BookingOrderStatus.PENDING_PAYMENT.name(),
                BookingOrderStatus.PENDING_CONFIRM.name(),
                BookingOrderStatus.PAID.name(),
                BookingOrderStatus.CONFIRMED.name(),
                BookingOrderStatus.IN_USE.name(),
                BookingOrderStatus.PENDING_REFUND.name()
        );

        // 冲突检测：查找时间上有重叠的阻塞订单
        // 条件：end_time > order.startTime AND start_time < order.endTime（即时间段重叠）
        QueryWrapper<BookingOrder> qw = new QueryWrapper<>();
        qw.eq("room_id", order.getRoomId())
                .in("status", blocking)
                .gt("end_time", order.getStartTime())
                .lt("start_time", order.getEndTime());

        int cnt = orderMapper.selectCount(qw);
        if (cnt > 0) throw new IllegalStateException("所选时间段已被占用，请选择其他时间");

        order.setStatus(BookingOrderStatus.PENDING_PAYMENT.name());
        String tenantCode = com.example.booking.context.TenantContext.getTenantCode();
        if (tenantCode == null || tenantCode.isEmpty()) {
            throw new IllegalStateException("租户信息缺失，无法创建订单");
        }
        order.setTenantCode(tenantCode);
        order.setCreatedBy(com.example.booking.context.TenantContext.getCurrentUserId());
        order.setCreatedAt(java.time.LocalDateTime.now());

        // 自动生成订单号：BO + 年月日 + 随机序号
        if (order.getOrderNo() == null || order.getOrderNo().isEmpty()) {
            String datePart = java.time.LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
            String seqPart = String.format("%04d", (int)(Math.random() * 9000 + 1000));
            order.setOrderNo("BO" + datePart + seqPart);
        }

        orderMapper.insert(order);
        return order;
    }

    // 状态机：进行合法状态转换（状态机移到 BookingOrderStatus enum）
    @Transactional
    public BookingOrder changeStatus(Long id, String newStatus) {
        BookingOrder o = orderMapper.selectById(id);
        if (o == null) throw new IllegalArgumentException("order not found");
        BookingOrderStatus cur;
        BookingOrderStatus next;
        try {
            cur = BookingOrderStatus.valueOf(o.getStatus());
            next = BookingOrderStatus.valueOf(newStatus);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("未知的状态值");
        }

        if (!cur.allowedNext().contains(next)) {
            throw new IllegalStateException("不允许的状态转换: " + cur + " -> " + next);
        }

        o.setStatus(next.name());
        o.setUpdatedBy(com.example.booking.context.TenantContext.getCurrentUserId());
        if (BookingOrderStatus.PAID.equals(next)) {
            o.setPayTime(java.time.LocalDateTime.now());
        }
        orderMapper.updateById(o);
        return o;
    }
}
