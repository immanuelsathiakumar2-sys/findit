package com.findit.web;

import com.findit.DealsService;
import com.findit.FinditProperties;
import com.findit.SearchService;
import com.findit.StoreConfig;
import com.findit.db.PriceStore;
import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import tools.jackson.databind.json.JsonMapper;

@RestController
@RequestMapping("/api")
public class ApiController {
    static final MediaType NDJSON = MediaType.parseMediaType("application/x-ndjson;charset=UTF-8");
    private static final String NO_STORES = "No store API keys are configured on the server.";

    private final StoreConfig.Stores stores;
    private final SearchService search;
    private final DealsService deals;
    private final FinditProperties props;
    private final JsonMapper json;
    private final PriceStore db;

    public ApiController(StoreConfig.Stores stores, SearchService search, DealsService deals, FinditProperties props, JsonMapper json, PriceStore db) {
        this.db = db;
        this.stores = stores;
        this.search = search;
        this.deals = deals;
        this.props = props;
        this.json = json;
    }

    /** Which stores are configured, and whether the database is connected. */
    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ok", true);
        m.put("stores", stores.ids());
        m.put("fixtures", props.fixturesOn());
        m.put("database", db.enabled());
        m.put("accounts", db.enabled());
        return m;
    }

    /** NDJSON stream: "start", one "store" line per store as it answers, then "done" with the merged results. */
    @GetMapping("/search")
    public ResponseEntity<StreamingResponseBody> search(@RequestParam(name = "q", defaultValue = "") String rawQ) {
        String trimmed = rawQ.trim();
        String q = trimmed.length() > 120 ? trimmed.substring(0, 120) : trimmed;
        StreamingResponseBody body = out -> {
            if (q.isEmpty()) {
                Map<String, Object> done = new LinkedHashMap<>();
                done.put("type", "done");
                done.put("query", q);
                done.put("category", "mixed");
                done.put("items", List.of());
                done.put("stores", List.of());
                send(out, done);
                return;
            }
            if (stores.active().isEmpty()) {
                send(out, Map.of("type", "error", "code", "no-stores", "message", NO_STORES));
                return;
            }
            Map<String, Object> start = new LinkedHashMap<>();
            start.put("type", "start");
            start.put("query", q);
            start.put("stores", stores.ids());
            send(out, start);
            SearchService.Result done = search.search(q, stores.active(), line -> send(out, line));
            send(out, done.doneLine());
        };
        return ResponseEntity.ok().contentType(NDJSON).cacheControl(CacheControl.noStore()).body(body);
    }

    /** Electronics deals below MRP, per category, biggest cut first. */
    @GetMapping("/deals")
    public ResponseEntity<Map<String, Object>> deals() {
        if (stores.active().isEmpty()) {
            return ResponseEntity.status(503).cacheControl(CacheControl.noStore())
                .body(Map.of("ok", false, "code", "no-stores", "message", NO_STORES));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(deals.deals(stores.active()));
    }

    private void send(OutputStream out, Object line) {
        try {
            synchronized (out) {
                out.write(json.writeValueAsString(line).getBytes(StandardCharsets.UTF_8));
                out.write('\n');
                out.flush();
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
