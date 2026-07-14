package com.example.booking.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.booking.entity.Room;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface RoomMapper extends BaseMapper<Room> {

	/**
	 * 在 XML 中实现：整行 FOR UPDATE（兼容旧行为）
	 */
	Room selectByIdForUpdate(@Param("id") Long id);

	/**
	 * 只选取 `id` 与 `status` 并对行加锁，用于将锁粒度降到最小（虽然 InnoDB 仍为行级锁）。
	 */
	Room selectIdAndStatusForUpdate(@Param("id") Long id);
}
