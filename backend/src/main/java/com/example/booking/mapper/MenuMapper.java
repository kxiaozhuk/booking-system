package com.example.booking.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.booking.entity.Menu;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface MenuMapper extends BaseMapper<Menu> {
	@Select("SELECT DISTINCT m.* FROM menu m " +
			"JOIN role_menu rm ON rm.menu_id = m.id " +
			"JOIN user_role ur ON ur.role_id = rm.role_id " +
			"WHERE ur.user_id = #{userId} AND m.tenant_code = #{tenant} " +
			"AND ur.tenant_code = #{tenant} AND rm.tenant_code = #{tenant} " +
			"ORDER BY m.sort_order")
	java.util.List<Menu> selectMenusByUserId(@Param("tenant") String tenant, @Param("userId") Long userId);
}
