package com.findit.store;

import com.findit.FinditProperties;
import com.findit.http.JsonHttp;
import com.findit.http.StoreException;
import com.findit.model.Listing;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;

/**
 * Amazon Creators API adapter (successor of PA-API 5).
 * Docs: https://affiliate-program.amazon.in/creatorsapi/docs/en-us/introduction
 * Needs AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET, AMAZON_CREDENTIAL_VERSION (3.2 for India),
 * AMAZON_PARTNER_TAG (yourtag-21) and optionally AMAZON_MARKETPLACE (default amazon.in).
 * Access opens only after your Associates account has 10 qualifying sales in 30 days.
 * The API does not return customer review text.
 */
public class AmazonStore implements StoreAdapter {
    public static final String ID = "amazon";
    static final String API = "https://creatorsapi.amazon/catalog/v1/searchItems";
    static final Map<String, String> TOKEN_ENDPOINTS = Map.of(
        "3.1", "https://api.amazon.com/auth/o2/token",
        "3.2", "https://api.amazon.co.uk/auth/o2/token",
        "3.3", "https://api.amazon.co.jp/auth/o2/token",
        "2.1", "https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token",
        "2.2", "https://creatorsapi.auth.eu-south-2.amazoncognito.com/oauth2/token",
        "2.3", "https://creatorsapi.auth.us-west-2.amazoncognito.com/oauth2/token");
    static final List<String> RESOURCES = List.of(
        "images.primary.large", "images.variants.large",
        "itemInfo.title", "itemInfo.byLineInfo", "itemInfo.features", "itemInfo.classifications",
        "offersV2.listings.price", "offersV2.listings.availability", "offersV2.listings.isBuyBoxWinner");
    private static final Map<String, String> SEARCH_INDEX = Map.of("laptops", "Computers", "smartphones", "Electronics", "audio", "Electronics");
    private static final Pattern NO_RESULTS = Pattern.compile("ResourceNotFound|NoResults", Pattern.CASE_INSENSITIVE);
    private static final Pattern IN_STOCK = Pattern.compile("IN_STOCK|AVAILABLE", Pattern.CASE_INSENSITIVE);
    private static final long GAP_MS = 1100; // the API starts you at 1 request/second

    private final FinditProperties.Amazon cfg;
    private final JsonHttp http;
    private final Object queue = new Object();
    private long lastCall = 0;
    private String token;
    private long tokenExp;

    public AmazonStore(FinditProperties.Amazon cfg, JsonHttp http) {
        this.cfg = cfg;
        this.http = http;
    }

    @Override public String id() { return ID; }

    @Override public boolean isConfigured() { return cfg.configured(); }

    public synchronized void resetToken() { token = null; }

    private synchronized String getToken() throws Exception {
        if (token != null && tokenExp > System.currentTimeMillis() + 30_000) return token;
        String version = cfg.version();
        String endpoint = TOKEN_ENDPOINTS.get(version);
        if (endpoint == null) throw new IllegalStateException("Unknown AMAZON_CREDENTIAL_VERSION " + version);
        boolean legacy = version.startsWith("2.");
        String body;
        if (legacy) {
            body = "grant_type=client_credentials&client_id=" + enc(cfg.credentialId()) + "&client_secret=" + enc(cfg.credentialSecret()) + "&scope=" + enc("creatorsapi/default");
        } else {
            Map<String, String> m = new LinkedHashMap<>();
            m.put("grant_type", "client_credentials");
            m.put("client_id", cfg.credentialId());
            m.put("client_secret", cfg.credentialSecret());
            m.put("scope", "creatorsapi::default");
            body = http.mapper().writeValueAsString(m);
        }
        JsonNode res = http.send("POST", endpoint,
            Map.of("Content-Type", legacy ? "application/x-www-form-urlencoded" : "application/json"), body);
        String access = Json.str(res.path("access_token"));
        Double expiresIn = Json.num(res.path("expires_in"));
        token = legacy ? "Bearer " + access + ", Version " + version : "Bearer " + access;
        tokenExp = System.currentTimeMillis() + (long) ((expiresIn != null && expiresIn > 0 ? expiresIn : 3600) * 1000);
        return token;
    }

    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }

    @Override
    public List<Listing> search(String query, String category) throws Exception {
        String marketplace = cfg.market();
        String auth = getToken();
        Map<String, Object> req = new LinkedHashMap<>();
        req.put("keywords", query);
        req.put("searchIndex", SEARCH_INDEX.getOrDefault(category == null ? "" : category, "All"));
        req.put("itemCount", 10);
        req.put("partnerTag", cfg.partnerTag());
        req.put("marketplace", marketplace);
        req.put("resources", RESOURCES);
        String body = http.mapper().writeValueAsString(req);
        JsonNode res;
        try {
            res = throttled(() -> http.send("POST", API,
                Map.of("Authorization", auth, "Content-Type", "application/json", "x-marketplace", marketplace), body));
        } catch (StoreException e) {
            // A search with no matches comes back as an error; treat it as empty
            if (e.status() == 404 || NO_RESULTS.matcher(e.body()).find()) return List.of();
            if (e.status() == 401) resetToken();
            throw e;
        }
        List<Listing> out = new ArrayList<>();
        for (JsonNode item : res.path("searchResult").path("items")) {
            Listing l = normalize(item);
            if (l != null) out.add(l);
        }
        return out;
    }

    private interface Call { JsonNode run() throws Exception; }

    /** Runs calls one at a time, at most one per GAP_MS. */
    private JsonNode throttled(Call call) throws Exception {
        synchronized (queue) {
            long wait = lastCall + GAP_MS - System.currentTimeMillis();
            if (wait > 0) Thread.sleep(wait);
            lastCall = System.currentTimeMillis();
            return call.run();
        }
    }

    public static Listing normalize(JsonNode item) {
        if (item == null || !item.isObject()) return null;
        JsonNode info = item.path("itemInfo");
        String title = Json.str(info.path("title").path("displayValue"));
        JsonNode listings = item.path("offersV2").path("listings");
        JsonNode listing = null;
        for (JsonNode l : listings) if (l.path("isBuyBoxWinner").asBoolean(false)) { listing = l; break; }
        if (listing == null && listings.size() > 0) listing = listings.get(0);
        Double amount = listing == null ? null : Json.num(listing.path("price").path("money").path("amount"));
        if (!Json.present(title) || amount == null || amount == 0) return null;
        double price = amount;
        Double basis = Json.num(listing.path("price").path("savingBasis").path("money").path("amount"));
        Set<String> imgs = new LinkedHashSet<>();
        String primary = Json.str(item.path("images").path("primary").path("large").path("url"));
        if (Json.present(primary)) imgs.add(primary);
        for (JsonNode v : item.path("images").path("variants")) {
            String u = Json.str(v.path("large").path("url"));
            if (Json.present(u)) imgs.add(u);
        }
        String brand = Json.str(info.path("byLineInfo").path("brand").path("displayValue"));
        if (!Json.present(brand)) brand = Json.str(info.path("byLineInfo").path("manufacturer").path("displayValue"));
        List<String> hints = new ArrayList<>();
        for (String k : List.of("productGroup", "binding")) {
            String h = Json.str(info.path("classifications").path(k).path("displayValue"));
            if (Json.present(h)) hints.add(h);
        }
        String availability = Json.str(listing.path("availability").path("type"));
        List<String> specTexts = new ArrayList<>();
        specTexts.add(title);
        for (JsonNode f : info.path("features").path("displayValues")) specTexts.add(Json.str(f));
        return new Listing(
            ID,
            Json.str(item.path("asin")),
            title.trim(),
            Json.present(brand) ? brand : null,
            String.join(" ", hints),
            imgs.stream().limit(6).toList(),
            price,
            Math.max(basis != null && basis != 0 ? basis : price, price),
            Json.str(item.path("detailPageURL")), // already carries your partner tag
            !Json.present(availability) || IN_STOCK.matcher(availability).find(),
            specTexts);
    }
}
