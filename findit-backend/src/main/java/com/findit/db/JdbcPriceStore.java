package com.findit.db;

import com.findit.model.Product;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;

/** {@link PriceStore} on Postgres (Neon). Database errors are logged, never shown to visitors. */
public class JdbcPriceStore implements PriceStore {
    private static final Logger log = LoggerFactory.getLogger(JdbcPriceStore.class);
    static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final JdbcTemplate jdbc;

    public JdbcPriceStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean enabled() { return true; }

    @Override
    public void record(List<Product> items) {
        List<Object[]> rows = items.stream().filter(p -> p.live() && p.bestPrice() > 0)
            .map(p -> new Object[] {p.id(), java.sql.Date.valueOf(LocalDate.now(INDIA)), p.bestPrice(), p.bestStore(), p.mrp() > 0 ? p.mrp() : null, p.title()})
            .toList();
        if (rows.isEmpty()) return;
        try {
            jdbc.batchUpdate("""
                insert into price_point (product_id, day, price, store, mrp, title) values (?, ?, ?, ?, ?, ?)
                on conflict (product_id, day) do update set
                  store = case when excluded.price < price_point.price then excluded.store else price_point.store end,
                  price = least(price_point.price, excluded.price),
                  mrp = coalesce(excluded.mrp, price_point.mrp),
                  title = excluded.title
                """, rows);
        } catch (RuntimeException e) {
            log.warn("Couldn't record prices: {}", e.getMessage());
        }
    }

    @Override
    public Map<String, List<Point>> history(Collection<String> productIds, int days) {
        Map<String, List<Point>> out = new LinkedHashMap<>();
        if (productIds.isEmpty()) return out;
        try {
            String marks = String.join(",", productIds.stream().map(id -> "?").toList());
            List<Object> args = new ArrayList<>(productIds);
            args.add(java.sql.Date.valueOf(LocalDate.now(INDIA).minusDays(days)));
            jdbc.query("select product_id, day, price from price_point where product_id in (" + marks + ") and day >= ? order by product_id, day",
                rs -> {
                    out.computeIfAbsent(rs.getString(1), k -> new ArrayList<>())
                        .add(new Point(rs.getDate(2).toLocalDate().toString(), rs.getDouble(3)));
                }, args.toArray());
        } catch (RuntimeException e) {
            log.warn("Couldn't read price history: {}", e.getMessage());
        }
        return out;
    }

    @Override
    public Optional<String> cacheGet(String key) {
        try {
            return jdbc.query("select body::text from search_cache where cache_key = ? and expires_at > now()",
                (rs, i) -> rs.getString(1), key).stream().findFirst();
        } catch (RuntimeException e) {
            log.warn("Couldn't read the search cache: {}", e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public void cachePut(String key, String json, long ttlMs) {
        try {
            jdbc.update("""
                insert into search_cache (cache_key, body, expires_at) values (?, ?::jsonb, ?)
                on conflict (cache_key) do update set body = excluded.body, expires_at = excluded.expires_at
                """, key, json, new Timestamp(System.currentTimeMillis() + ttlMs));
            jdbc.update("delete from search_cache where expires_at < now()");
        } catch (RuntimeException e) {
            log.warn("Couldn't write the search cache: {}", e.getMessage());
        }
    }
}
