package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.dto.RoomImageUpdateRequest;
import com.example.booking.entity.Room;
import com.example.booking.mapper.RoomMapper;
import com.example.booking.context.TenantContext;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final RoomMapper roomMapper;

    public RoomController(RoomMapper roomMapper) {
        this.roomMapper = roomMapper;
    }

    @GetMapping
    public List<Room> list(@RequestParam(required = false) Long storeId) {
        QueryWrapper<Room> qw = new QueryWrapper<>();
        if (storeId != null) {
            qw.eq("store_id", storeId);
        }
        return roomMapper.selectList(qw);
    }

    @GetMapping("/{id}")
    public Room get(@PathVariable Long id) {
        Room room = roomMapper.selectById(id);
        if (room == null) {
            throw new IllegalArgumentException("房间不存在");
        }
        return room;
    }

    @PostMapping
    public Room create(@RequestBody Room room) {
        if (room.getTenantCode() == null || room.getTenantCode().isEmpty()) {
            room.setTenantCode(TenantContext.getTenantCode());
        }
        room.setCreatedAt(LocalDateTime.now());
        roomMapper.insert(room);
        return room;
    }

    @PutMapping("/{id}")
    public Room update(@PathVariable Long id, @RequestBody Room room) {
        Room existing = roomMapper.selectById(id);
        if (existing == null) {
            throw new IllegalArgumentException("房间不存在");
        }
        room.setId(id);
        room.setUpdatedAt(LocalDateTime.now());
        roomMapper.updateById(room);
        return room;
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        roomMapper.deleteById(id);
    }

    @PostMapping("/{id}/image")
    public Room updateRoomImage(@PathVariable Long id, @RequestBody RoomImageUpdateRequest request) {
        Room room = roomMapper.selectById(id);
        if (room == null) {
            throw new IllegalArgumentException("房间不存在");
        }
        if (request.getRoomImage() != null) {
            room.setRoomImage(request.getRoomImage());
            roomMapper.updateById(room);
        }
        return room;
    }

    @GetMapping("/{id}/image")
    public String getRoomImage(@PathVariable Long id) {
        Room room = roomMapper.selectById(id);
        if (room == null) {
            throw new IllegalArgumentException("房间不存在");
        }
        return room.getRoomImage();
    }
}
