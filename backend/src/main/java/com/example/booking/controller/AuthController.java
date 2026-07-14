package com.example.booking.controller;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.example.booking.dto.LoginRequest;
import com.example.booking.dto.LoginResponse;
import com.example.booking.entity.UserAccount;
import com.example.booking.entity.UserRole;
import com.example.booking.entity.Role;
import com.example.booking.mapper.UserAccountMapper;
import com.example.booking.mapper.UserRoleMapper;
import com.example.booking.mapper.RoleMapper;
import com.example.booking.security.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserAccountMapper userAccountMapper;
    private final UserRoleMapper userRoleMapper;
    private final RoleMapper roleMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthController(UserAccountMapper userAccountMapper, UserRoleMapper userRoleMapper, RoleMapper roleMapper, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userAccountMapper = userAccountMapper;
        this.userRoleMapper = userRoleMapper;
        this.roleMapper = roleMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest req) {
        if (req.getPhone() == null || req.getPassword() == null) throw new IllegalArgumentException("phone and password required");
        UserAccount ua = userAccountMapper.selectOne(new QueryWrapper<UserAccount>()
                .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode())
                .eq("phone", req.getPhone()));
        if (ua == null) throw new IllegalArgumentException("用户不存在");
        if (ua.getPassword() == null || !passwordEncoder.matches(req.getPassword(), ua.getPassword())) {
            throw new IllegalArgumentException("手机号或密码错误");
        }
        return buildLoginResult(ua);
    }

    @PostMapping("/send-code")
    public Map<String, Object> sendCode(@RequestBody Map<String, String> body) {
        String phone = body.get("phone");
        if (phone == null) throw new IllegalArgumentException("phone required");
        // 模拟发送验证码，固定验证码为 123456
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "验证码已发送（测试验证码: 123456）");
        return result;
    }

    @PostMapping("/phone-login")
    public Map<String, Object> phoneLogin(@RequestBody Map<String, String> body) {
        String phone = body.get("phone");
        String code = body.get("code");
        String tenantCode = body.get("tenantCode");
        if (tenantCode == null || tenantCode.isEmpty()) {
            tenantCode = com.example.booking.context.TenantContext.getTenantCode();
        }
        if (tenantCode == null || tenantCode.isEmpty()) {
            tenantCode = "SZ000001";
        }

        if (phone == null) throw new IllegalArgumentException("phone required");

        // 模拟验证码校验
        if (code != null && !"123456".equals(code)) {
            throw new IllegalArgumentException("验证码错误");
        }

        UserAccount ua = userAccountMapper.selectOne(new QueryWrapper<UserAccount>()
                .eq("tenant_code", tenantCode)
                .eq("phone", phone));
        if (ua == null) {
            // 新用户注册
            ua = new UserAccount();
            ua.setTenantCode(tenantCode);
            ua.setPhone(phone);
            ua.setName("用户" + phone.substring(phone.length() - 4));
            ua.setAvatar("👤");
            ua.setStatus(0);
            userAccountMapper.insert(ua);
            // 分配 CUSTOMER 角色
            assignDefaultRole(tenantCode, ua.getId());
        }
        return buildLoginResultWithTenant(ua, tenantCode);
    }

    @PostMapping("/wx-login")
    public Map<String, Object> wxLogin(@RequestBody Map<String, String> body) {
        String openid = body.get("openid");
        if (openid == null) throw new IllegalArgumentException("openid required");
        String tenantCode = body.get("tenantCode");
        if (tenantCode == null || tenantCode.isEmpty()) {
            tenantCode = com.example.booking.context.TenantContext.getTenantCode();
        }
        if (tenantCode == null || tenantCode.isEmpty()) {
            tenantCode = "SZ000001";
        }

        UserAccount ua = userAccountMapper.selectOne(new QueryWrapper<UserAccount>()
                .eq("tenant_code", tenantCode)
                .eq("wx_openid", openid));
        if (ua == null) {
            String phone = body.get("phone");
            ua = new UserAccount();
            ua.setTenantCode(tenantCode);
            ua.setWxOpenid(openid);
            ua.setPhone(phone);
            ua.setName("微信用户");
            ua.setAvatar("👤");
            ua.setStatus(0);
            userAccountMapper.insert(ua);
            assignDefaultRole(tenantCode, ua.getId());
        }
        return buildLoginResultWithTenant(ua, tenantCode);
    }

    private Map<String, Object> buildLoginResult(UserAccount ua) {
        return buildLoginResultWithTenant(ua, ua.getTenantCode());
    }

    private Map<String, Object> buildLoginResultWithTenant(UserAccount ua, String tenantCode) {
        List<String> roleNames = loadRolesForUser(tenantCode, ua.getId());
        String token = jwtUtil.generateToken(ua.getPhone(), roleNames, tenantCode, ua.getId());

        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("expiresIn", 3600);
        result.put("user", buildUserInfo(ua, roleNames));
        return result;
    }

    private Map<String, Object> buildUserInfo(UserAccount ua, List<String> roles) {
        Map<String, Object> userInfo = new HashMap<>();
        userInfo.put("id", ua.getId());
        userInfo.put("phone", ua.getPhone());
        userInfo.put("name", ua.getName());
        userInfo.put("avatar", ua.getAvatar());
        userInfo.put("tenantCode", ua.getTenantCode());
        userInfo.put("storeId", ua.getStoreId());

        // 确定主要角色
        String primaryRole = "CUSTOMER";
        if (roles.contains("TENANT_ADMIN")) primaryRole = "TENANT_ADMIN";
        else if (roles.contains("STORE_MANAGER")) primaryRole = "STORE_MANAGER";
        else if (roles.contains("CUSTOMER")) primaryRole = "CUSTOMER";
        userInfo.put("role", primaryRole);
        userInfo.put("roles", roles);

        return userInfo;
    }

    private List<String> loadRolesForUser(String tenantCode, Long userId) {
        List<String> names = new ArrayList<>();
        if (userId == null) return Collections.singletonList("CUSTOMER");
        List<UserRole> urs = userRoleMapper.selectList(new QueryWrapper<UserRole>()
                .eq("tenant_code", tenantCode)
                .eq("user_id", userId));
        if (urs == null || urs.isEmpty()) return Collections.singletonList("CUSTOMER");
        List<Long> roleIds = new ArrayList<>();
        for (UserRole ur : urs) roleIds.add(ur.getRoleId());
        if (roleIds.isEmpty()) return Collections.singletonList("CUSTOMER");
        List<Role> roles = roleMapper.selectList(new QueryWrapper<Role>()
                .eq("tenant_code", tenantCode)
                .in("id", roleIds));
        for (Role r : roles) names.add(r.getName());
        if (names.isEmpty()) names.add("CUSTOMER");
        return names;
    }

    private void assignDefaultRole(String tenantCode, Long userId) {
        Role r = roleMapper.selectOne(new QueryWrapper<Role>()
                .eq("tenant_code", tenantCode)
                .eq("name", "CUSTOMER"));
        if (r != null) {
            UserRole ur = new UserRole();
            ur.setTenantCode(tenantCode);
            ur.setUserId(userId);
            ur.setRoleId(r.getId());
            ur.setStatus(0);
            userRoleMapper.insert(ur);
        }
    }
}
