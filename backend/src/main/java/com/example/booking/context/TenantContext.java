package com.example.booking.context;

public class TenantContext {
    private static final ThreadLocal<String> tenantCodeHolder = new ThreadLocal<>();
    private static final ThreadLocal<Long> currentUserIdHolder = new ThreadLocal<>();

    public static void setTenantCode(String tenantCode) {
        tenantCodeHolder.set(tenantCode);
    }

    public static String getTenantCode() {
        return tenantCodeHolder.get();
    }

    public static void setCurrentUserId(Long userId) {
        currentUserIdHolder.set(userId);
    }

    public static Long getCurrentUserId() {
        return currentUserIdHolder.get();
    }

    public static void clear() {
        tenantCodeHolder.remove();
        currentUserIdHolder.remove();
    }
}