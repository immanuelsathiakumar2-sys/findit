package com.findit.lib;

import java.util.LinkedHashMap;
import java.util.Map;

/** Small in-memory TTL cache, oldest entry evicted first. Amazon's Associates terms cap product-data caching at 24 h. */
public class TtlCache<V> {
    private record Entry<V>(V value, long exp) {}

    private final long ttlMs;
    private final int max;
    private final Map<String, Entry<V>> map = new LinkedHashMap<>();

    public TtlCache(long ttlMs, int max) {
        this.ttlMs = ttlMs;
        this.max = max;
    }

    public synchronized V get(String key) {
        Entry<V> hit = map.get(key);
        if (hit == null) return null;
        if (hit.exp() < System.currentTimeMillis()) { map.remove(key); return null; }
        return hit.value();
    }

    public synchronized void put(String key, V value) {
        map.remove(key);
        if (map.size() >= max) map.remove(map.keySet().iterator().next());
        map.put(key, new Entry<>(value, System.currentTimeMillis() + ttlMs));
    }
}
