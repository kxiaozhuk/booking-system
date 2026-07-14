package com.example.booking.security;

import com.example.booking.context.TenantContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    public JwtAuthenticationFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        try {
            String header = request.getHeader("Authorization");
            if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
                String token = header.substring(7);
                if (jwtUtil.validateToken(token)) {
                    String subject = jwtUtil.getSubject(token);
                    java.util.List<String> roles = jwtUtil.getRoles(token);
                    String tenantCode = jwtUtil.getTenantCode(token);
                    Long userId = jwtUtil.getUserId(token);

                    java.util.List<SimpleGrantedAuthority> auths = new java.util.ArrayList<>();
                    if (roles != null) {
                        for (String r : roles) auths.add(new SimpleGrantedAuthority("ROLE_" + r));
                    }
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(subject, null, auths);
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);

                    TenantContext.setTenantCode(tenantCode);
                    TenantContext.setCurrentUserId(userId);
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            // 清除 ThreadLocal，防止线程池复用时的数据泄漏
            TenantContext.clear();
        }
    }
}
