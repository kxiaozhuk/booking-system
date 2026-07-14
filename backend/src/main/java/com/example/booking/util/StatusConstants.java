package com.example.booking.util;

/**
 * 全局 status 常量。
 * 说明：已将 "正常" 值改为 0；禁用为 1；逻辑删除为 -1。
 */
public final class StatusConstants {
    private StatusConstants() {}

    public static final int NORMAL = 0;
    public static final int DISABLED = 1;
    public static final int DELETED = -1;
}
