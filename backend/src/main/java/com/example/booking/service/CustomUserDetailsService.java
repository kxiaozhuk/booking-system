package com.example.booking.service;

import com.example.booking.entity.UserAccount;
import com.example.booking.entity.UserRole;
import com.example.booking.entity.Role;
import com.example.booking.mapper.UserAccountMapper;
import com.example.booking.mapper.UserRoleMapper;
import com.example.booking.mapper.RoleMapper;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserAccountMapper userAccountMapper;
        private final UserRoleMapper userRoleMapper; // Added UserRoleMapper
        private final RoleMapper roleMapper; // Added RoleMapper

        public CustomUserDetailsService(UserAccountMapper userAccountMapper, UserRoleMapper userRoleMapper, RoleMapper roleMapper) {
            this.userAccountMapper = userAccountMapper;
            this.userRoleMapper = userRoleMapper;
            this.roleMapper = roleMapper;
    }

    @Override
    public UserDetails loadUserByUsername(String phone) throws UsernameNotFoundException {
        UserAccount ua = userAccountMapper.selectOne(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserAccount>()
                .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode())
                .eq("phone", phone));
        if (ua == null) throw new UsernameNotFoundException("User not found: " + phone);
            // 查询用户角色映射
            java.util.List<UserRole> urs = userRoleMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<UserRole>()
                    .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode())
                    .eq("user_id", ua.getId()));
            java.util.List<String> roleNames = new java.util.ArrayList<>();
            if (urs != null && !urs.isEmpty()) {
                java.util.List<Long> roleIds = new java.util.ArrayList<>();
                for (UserRole ur : urs) roleIds.add(ur.getRoleId());
                java.util.List<Role> roles = roleMapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Role>()
                        .eq("tenant_code", com.example.booking.context.TenantContext.getTenantCode())
                        .in("id", roleIds));
                for (Role r : roles) roleNames.add(r.getName());
            }
            if (roleNames.isEmpty()) roleNames.add("CUSTOMER");

            org.springframework.security.core.userdetails.User.UserBuilder ub = org.springframework.security.core.userdetails.User.withUsername(ua.getPhone())
                    .password(ua.getPassword() == null ? "" : ua.getPassword());
            // set roles
            ub.roles(roleNames.toArray(new String[0]));
            return ub.build();
    }
}
