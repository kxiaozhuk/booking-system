package com.example.booking.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Component
public class JwtUtil {

    private final Key key;
    private final long expirationMillis;

    public JwtUtil(@Value("${jwt.secret}") String secret, @Value("${jwt.expiration}") long expirationMillis) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes());
        this.expirationMillis = expirationMillis;
    }

    public String generateToken(String subject, java.util.List<String> roles, String tenantCode, Long userId) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + expirationMillis);
        io.jsonwebtoken.JwtBuilder b = Jwts.builder()
                .setSubject(subject)
                .setIssuedAt(now)
                .setExpiration(exp)
                .signWith(key, SignatureAlgorithm.HS256);
        if (roles != null && !roles.isEmpty()) b.claim("roles", roles);
        if (tenantCode != null) b.claim("tenantCode", tenantCode);
        if (userId != null) b.claim("userId", userId);
        return b.compact();
    }

    public String getSubject(String token) {
        return parseClaims(token).getSubject();
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .setSigningKey(key)
                .parseClaimsJws(token)
                .getBody();
    }

    @SuppressWarnings("unchecked")
    public java.util.List<String> getRoles(String token) {
        Claims c = parseClaims(token);
        Object r = c.get("roles");
        if (r instanceof java.util.List) return (java.util.List<String>) r;
        return java.util.Collections.emptyList();
    }

    public String getTenantCode(String token) {
        Claims c = parseClaims(token);
        Object t = c.get("tenantCode");
        if (t != null) return t.toString();
        return null;
    }

    public Long getUserId(String token) {
        Claims c = parseClaims(token);
        Object u = c.get("userId");
        if (u instanceof Number) return ((Number) u).longValue();
        return null;
    }
}
