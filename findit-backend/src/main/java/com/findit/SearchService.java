package com.findit;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.findit.db.PriceStore;
import com.findit.http.StoreException;
import com.findit.lib.Merge;
import com.findit.lib.Specs;
import com.findit.lib.TtlCache;
import com.findit.model.Listing;
import com.findit.model.Product;
import com.findit.store.StoreAdapter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

/** Searches every store in parallel, reports each store as it answers, merges and caches the result. */
@Service
public class SearchService {
    private static final Logger log = LoggerFactory.getLogger(SearchService.class);

    /** One "store" line of the NDJSON stream ("error" only when the store failed). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record StoreReport(String type, String store, boolean ok, int count, String error) {
        static StoreReport ok(String store, int count) { return new StoreReport("store", store, true, count, null); }
        static StoreReport failed(String store, String error) { return new StoreReport("store", store, false, 0, error); }
    }

    public record Result(String query, String category, List<Product> items, long updatedAt, List<StoreReport> report, boolean cached) {
        /** The final "done" line of the stream. */
        public Map<String, Object> doneLine() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("type", "done");
            m.put("query", query);
            m.put("category", category);
            m.put("items", items);
            m.put("updatedAt", updatedAt);
            if (cached) m.put("cached", true);
            return m;
        }
    }

    /** Days of price history sent with each product (the chart offers 1, 2 and 3 months). */
    static final int HISTORY_DAYS = 90;

    private final TtlCache<Result> cache;
    private final ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor();
    private final FinditProperties props;
    private final PriceStore db;
    private final JsonMapper json;

    public SearchService(FinditProperties props, PriceStore db, JsonMapper json) {
        this.cache = new TtlCache<>(props.cacheTtl(), 500);
        this.props = props;
        this.db = db;
        this.json = json;
    }

    public Result search(String q, List<StoreAdapter> stores, Consumer<StoreReport> onStore) {
        String key = stores.stream().map(StoreAdapter::id).collect(Collectors.joining(",")) + "|" + q.toLowerCase();
        Result hit = cache.get(key);
        if (hit == null) hit = fromDatabase(key);
        if (hit != null) {
            hit.report().forEach(onStore);
            return withHistory(new Result(hit.query(), hit.category(), hit.items(), hit.updatedAt(), hit.report(), true));
        }
        return withHistory(fresh(key, q, stores, onStore));
    }

    /** Results another instance (or this one before a restart) cached in the database. */
    private Result fromDatabase(String key) {
        return db.cacheGet(key).map(body -> {
            try {
                Result r = json.readValue(body, Result.class);
                cache.put(key, r);
                return r;
            } catch (RuntimeException e) {
                return null;
            }
        }).orElse(null);
    }

    /** Adds the daily prices recorded in the database to each product. */
    private Result withHistory(Result r) {
        if (!db.enabled() || r.items().isEmpty()) return r;
        Map<String, List<PriceStore.Point>> h = db.history(r.items().stream().map(Product::id).toList(), HISTORY_DAYS);
        List<Product> items = r.items().stream()
            .map(p -> p.withPriceHistory(List.copyOf(h.getOrDefault(p.id(), List.of()))))
            .toList();
        return new Result(r.query(), r.category(), items, r.updatedAt(), r.report(), r.cached());
    }

    private Result fresh(String key, String q, List<StoreAdapter> stores, Consumer<StoreReport> onStore) {
        String category = Specs.classify(q);
        List<StoreReport> report = new ArrayList<>();
        List<CompletableFuture<List<Listing>>> calls = stores.stream().map(s -> CompletableFuture.supplyAsync(() -> {
            StoreReport line;
            List<Listing> listings;
            try {
                listings = s.search(q, category);
                line = StoreReport.ok(s.id(), listings.size());
            } catch (Exception err) {
                int status = err instanceof StoreException se ? se.status() : 0;
                log.error("[{}] search failed: {} {}", s.id(), status == 0 ? "" : status, err.getMessage());
                listings = List.of();
                line = StoreReport.failed(s.id(), status == 401 || status == 403 ? "auth" : "unavailable");
            }
            synchronized (report) {
                report.add(line);
                onStore.accept(line);
            }
            return listings;
        }, pool)).toList();
        List<Listing> all = calls.stream().flatMap(c -> c.join().stream()).toList();
        List<Product> items = Merge.mergeListings(all, q);
        Result done = new Result(q, Merge.resultCategory(items, q), items, System.currentTimeMillis(), List.copyOf(report), false);
        if (report.stream().anyMatch(StoreReport::ok)) {
            cache.put(key, done);
            db.cachePut(key, json.writeValueAsString(done), props.cacheTtl());
            if (!props.fixturesOn()) db.record(items); // sample prices are made up: never record them
        }
        return done;
    }
}
