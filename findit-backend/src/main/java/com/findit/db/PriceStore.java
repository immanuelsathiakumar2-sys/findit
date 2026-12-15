package com.findit.db;

import com.findit.model.Product;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * What FindIt keeps in its database: daily prices (for real price history) and the search cache.
 * {@link #NONE} is used when no DATABASE_URL is set: nothing is stored and history stays empty.
 */
public interface PriceStore {
    record Point(String date, double price) {}

    boolean enabled();

    /** Records today's best price for each live product (keeps the lowest of the day). */
    void record(List<Product> items);

    /** Daily lowest prices for these products, oldest first, for the last {@code days} days. */
    Map<String, List<Point>> history(Collection<String> productIds, int days);

    Optional<String> cacheGet(String key);

    void cachePut(String key, String json, long ttlMs);

    PriceStore NONE = new PriceStore() {
        public boolean enabled() { return false; }
        public void record(List<Product> items) {}
        public Map<String, List<Point>> history(Collection<String> ids, int days) { return Map.of(); }
        public Optional<String> cacheGet(String key) { return Optional.empty(); }
        public void cachePut(String key, String json, long ttlMs) {}
    };
}
