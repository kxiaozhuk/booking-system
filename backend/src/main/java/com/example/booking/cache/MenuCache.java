package com.example.booking.cache;

import com.example.booking.entity.Menu;

import java.util.Iterator;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

public final class MenuCache {
    private static final ConcurrentHashMap<String, CacheEntry> CACHE = new ConcurrentHashMap<>();
    private static final long DEFAULT_TTL_MS = 30 * 60 * 1000; // 30分钟

    private MenuCache() {}

    public static CacheEntry get(String key) {
        CacheEntry entry = CACHE.get(key);
        if (entry != null && entry.isExpired(DEFAULT_TTL_MS)) {
            CACHE.remove(key);
            return null;
        }
        return entry;
    }

    public static void put(String key, CacheEntry entry) {
        CACHE.put(key, entry);
        // 惰性清理：每次 put 时清理过期条目
        evictExpired();
    }

    public static void clearTenant(String tenant) {
        for (String k : CACHE.keySet()) {
            if (k != null && k.startsWith(tenant + ":")) CACHE.remove(k);
        }
    }

    public static void clearUsers(String tenant, List<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) return;
        for (Long uid : userIds) {
            CACHE.remove(tenant + ":" + uid);
        }
    }

    private static void evictExpired() {
        Iterator<String> it = CACHE.keySet().iterator();
        int count = 0;
        while (it.hasNext() && count < 10) { // 每次最多清理10个
            String key = it.next();
            CacheEntry entry = CACHE.get(key);
            if (entry != null && entry.isExpired(DEFAULT_TTL_MS)) {
                CACHE.remove(key);
            }
            count++;
        }
    }

    public static final class CacheEntry {
        public final long ts;
        public final List<Menu> menus;
        public CacheEntry(long ts, List<Menu> menus) { this.ts = ts; this.menus = menus; }

        public boolean isExpired(long ttlMs) {
            return System.currentTimeMillis() - ts > ttlMs;
        }
    }
}
