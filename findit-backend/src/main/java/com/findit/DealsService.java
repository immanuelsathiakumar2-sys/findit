package com.findit;

import com.findit.model.Product;
import com.findit.store.StoreAdapter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import org.springframework.stereotype.Service;

/**
 * Electronics deals for the home page: runs the category searches (sharing the search cache, so the
 * stores are asked at most once per cache period per category), keeps products selling at least
 * MIN_DISCOUNT % below MRP and sorts them biggest discount first.
 */
@Service
public class DealsService {
    public record Section(String id, String label, String query) {}

    /** What the home page's deal sections are built from: one store search per category. */
    public static final List<Section> SECTIONS = List.of(
        new Section("laptops", "Laptops", "laptop"),
        new Section("smartphones", "Smartphones", "smartphone"),
        new Section("audio", "Audio", "headphones"));
    static final int MIN_DISCOUNT = 5;

    private final SearchService search;
    private CompletableFuture<Map<String, Object>> inFlight;

    public DealsService(SearchService search) {
        this.search = search;
    }

    /** Many visitors opening the home page at once share one build. */
    public Map<String, Object> deals(List<StoreAdapter> stores) {
        CompletableFuture<Map<String, Object>> mine;
        boolean owner = false;
        synchronized (this) {
            if (inFlight == null) { inFlight = new CompletableFuture<>(); owner = true; }
            mine = inFlight;
        }
        if (owner) {
            try {
                mine.complete(build(stores));
            } catch (RuntimeException e) {
                mine.completeExceptionally(e);
            } finally {
                synchronized (this) { inFlight = null; }
            }
        }
        return mine.join();
    }

    private Map<String, Object> build(List<StoreAdapter> stores) {
        List<Map<String, Object>> sections = new ArrayList<>();
        Set<String> failed = new LinkedHashSet<>();
        long updatedAt = 0;
        for (Section sec : SECTIONS) { // one category at a time: Amazon allows ~1 request/s
            SearchService.Result done = search.search(sec.query(), stores, r -> {});
            done.report().stream().filter(r -> !r.ok()).forEach(r -> failed.add(r.store()));
            updatedAt = Math.max(updatedAt, done.updatedAt());
            List<Product> items = done.items().stream()
                .filter(p -> p.category().equals(sec.id()) && p.offers().stream().anyMatch(Product.Offer::inStock) && p.discountPct() >= MIN_DISCOUNT)
                .sorted(Comparator.comparingLong(Product::discountPct).reversed()
                    .thenComparing(Comparator.comparingDouble((Product p) -> p.mrp() - p.bestPrice()).reversed()))
                .toList();
            Map<String, Object> s = new LinkedHashMap<>();
            s.put("id", sec.id());
            s.put("label", sec.label());
            s.put("query", sec.query());
            s.put("items", items);
            sections.add(s);
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("stores", stores.stream().map(StoreAdapter::id).toList());
        body.put("failed", List.copyOf(failed));
        body.put("updatedAt", updatedAt > 0 ? updatedAt : System.currentTimeMillis());
        body.put("sections", sections);
        return body;
    }
}
