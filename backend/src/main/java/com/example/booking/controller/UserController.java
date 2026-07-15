package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.entity.Role;
import com.example.booking.entity.UserAccount;
import com.example.booking.entity.UserRole;
import com.example.booking.mapper.RoleMapper;
import com.example.booking.mapper.UserAccountMapper;
import com.example.booking.mapper.UserRoleMapper;
import com.example.booking.context.TenantContext;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserAccountMapper userAccountMapper;
    private final UserRoleMapper userRoleMapper;
    private final RoleMapper roleMapper;

    public UserController(UserAccountMapper userAccountMapper, UserRoleMapper userRoleMapper, RoleMapper roleMapper) {
        this.userAccountMapper = userAccountMapper;
        this.userRoleMapper = userRoleMapper;
        this.roleMapper = roleMapper;
    }

    @GetMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public List<Map<String, Object>> list(@RequestParam(required = false) String phone) {
        String tenantCode = TenantContext.getTenantCode();
        QueryWrapper<UserAccount> qw = new QueryWrapper<>();
        qw.eq("tenant_code", tenantCode);
        if (phone != null && !phone.isEmpty()) {
            qw.eq("phone", phone);
        }
        List<UserAccount> users = userAccountMapper.selectList(qw);
        List<Map<String, Object>> result = new ArrayList<>();
        for (UserAccount ua : users) {
            result.add(buildUserMap(ua, tenantCode));
        }
        return result;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Map<String, Object> get(@PathVariable Long id) {
        UserAccount ua = userAccountMapper.selectById(id);
        if (ua == null) throw new IllegalArgumentException("用户不存在");
        return buildUserMap(ua, ua.getTenantCode());
    }

    @PostMapping
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        String tenantCode = TenantContext.getTenantCode();
        String name = (String) body.get("name");
        String phone = (String) body.get("phone");
        String roleName = (String) body.getOrDefault("role", "CUSTOMER");

        if (name == null || phone == null) throw new IllegalArgumentException("姓名和手机号不能为空");

        // 检查手机号是否已存在
        UserAccount existing = userAccountMapper.selectOne(new QueryWrapper<UserAccount>()
                .eq("tenant_code", tenantCode).eq("phone", phone));
        if (existing != null) throw new IllegalArgumentException("该手机号已注册");

        UserAccount ua = new UserAccount();
        ua.setTenantCode(tenantCode);
        ua.setName(name);
        ua.setPhone(phone);
        ua.setAvatar("👤");
        ua.setStatus(0);
        ua.setCreatedAt(LocalDateTime.now());
        userAccountMapper.insert(ua);

        // 分配角色
        assignRole(tenantCode, ua.getId(), roleName);

        return buildUserMap(ua, tenantCode);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        String tenantCode = TenantContext.getTenantCode();
        UserAccount ua = userAccountMapper.selectById(id);
        if (ua == null) throw new IllegalArgumentException("用户不存在");

        if (body.containsKey("name")) ua.setName((String) body.get("name"));
        if (body.containsKey("phone")) ua.setPhone((String) body.get("phone"));
        if (body.containsKey("avatar")) ua.setAvatar((String) body.get("avatar"));
        ua.setUpdatedAt(LocalDateTime.now());
        userAccountMapper.updateById(ua);

        // 更新角色
        if (body.containsKey("role")) {
            String roleName = (String) body.get("role");
            updateRole(tenantCode, ua.getId(), roleName);
        }

        return buildUserMap(ua, tenantCode);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public Map<String, Object> delete(@PathVariable Long id) {
        String tenantCode = TenantContext.getTenantCode();
        UserAccount ua = userAccountMapper.selectById(id);
        if (ua == null) throw new IllegalArgumentException("用户不存在");

        // 删除用户角色关联
        userRoleMapper.delete(new QueryWrapper<UserRole>()
                .eq("tenant_code", tenantCode).eq("user_id", id));
        // 删除用户
        userAccountMapper.deleteById(id);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("id", id);
        return result;
    }

    // 构建包含角色信息的用户 Map
    private Map<String, Object> buildUserMap(UserAccount ua, String tenantCode) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", ua.getId());
        map.put("tenantCode", ua.getTenantCode());
        map.put("storeId", ua.getStoreId());
        map.put("phone", ua.getPhone());
        map.put("name", ua.getName());
        map.put("avatar", ua.getAvatar());
        map.put("status", ua.getStatus());
        map.put("role", getPrimaryRole(tenantCode, ua.getId()));
        return map;
    }

    // 获取用户主要角色
    private String getPrimaryRole(String tenantCode, Long userId) {
        List<UserRole> urs = userRoleMapper.selectList(new QueryWrapper<UserRole>()
                .eq("tenant_code", tenantCode).eq("user_id", userId));
        if (urs == null || urs.isEmpty()) return "CUSTOMER";

        List<Long> roleIds = new ArrayList<>();
        for (UserRole ur : urs) roleIds.add(ur.getRoleId());
        List<Role> roles = roleMapper.selectList(new QueryWrapper<Role>()
                .eq("tenant_code", tenantCode).in("id", roleIds));
        for (Role r : roles) {
            if ("TENANT_ADMIN".equals(r.getName())) return "TENANT_ADMIN";
        }
        for (Role r : roles) {
            if ("STORE_MANAGER".equals(r.getName())) return "STORE_MANAGER";
        }
        return "CUSTOMER";
    }

    // 分配角色（创建用户时）
    private void assignRole(String tenantCode, Long userId, String roleName) {
        Role role = roleMapper.selectOne(new QueryWrapper<Role>()
                .eq("tenant_code", tenantCode).eq("name", roleName.toUpperCase()));
        if (role == null) {
            role = roleMapper.selectOne(new QueryWrapper<Role>()
                    .eq("tenant_code", tenantCode).eq("name", "CUSTOMER"));
        }
        if (role != null) {
            UserRole ur = new UserRole();
            ur.setTenantCode(tenantCode);
            ur.setUserId(userId);
            ur.setRoleId(role.getId());
            ur.setStatus(0);
            ur.setCreatedAt(LocalDateTime.now());
            userRoleMapper.insert(ur);
        }
    }

    // 更新角色（编辑用户时）
    private void updateRole(String tenantCode, Long userId, String roleName) {
        Role role = roleMapper.selectOne(new QueryWrapper<Role>()
                .eq("tenant_code", tenantCode).eq("name", roleName.toUpperCase()));
        if (role == null) return;

        // 删除现有角色
        userRoleMapper.delete(new QueryWrapper<UserRole>()
                .eq("tenant_code", tenantCode).eq("user_id", userId));
        // 分配新角色
        UserRole ur = new UserRole();
        ur.setTenantCode(tenantCode);
        ur.setUserId(userId);
        ur.setRoleId(role.getId());
        ur.setStatus(0);
        ur.setCreatedAt(LocalDateTime.now());
        userRoleMapper.insert(ur);
    }
}
