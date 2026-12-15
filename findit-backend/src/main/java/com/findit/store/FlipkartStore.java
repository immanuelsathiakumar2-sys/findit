package com.findit.store;

import com.findit.FinditProperties;
import com.findit.http.JsonHttp;
import com.findit.model.Listing;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import tools.jackson.databind.JsonNode;

/**
 * Flipkart Affiliate API adapter.
 * Docs: https://affiliate.flipkart.com/api-docs/af_prod_ref.html
 * Needs FLIPKART_AFFILIATE_ID (your tracking id) and FLIPKART_AFFILIATE_TOKEN.
 * Product URLs come back already tagged with your affiliate id.
 */
public class FlipkartStore implements StoreAdapter {
    public static final String ID = "flipkart";
    static final String BASE = "https://affiliate-api.flipkart.net/affiliate/1.0/search.json";

    private final FinditProperties.Flipkart cfg;
    private final JsonHttp http;

    public FlipkartStore(FinditProperties.Flipkart cfg, JsonHttp http) {
        this.cfg = cfg;
        this.http = http;
    }

    @Override public String id() { return ID; }

    @Override public boolean isConfigured() { return cfg.configured(); }

    @Override
    public List<Listing> search(String query, String category) throws Exception {
        String url = BASE + "?query=" + URLEncoder.encode(query, StandardCharsets.UTF_8).replace("+", "%20") + "&resultCount=10";
        JsonNode body = http.send("GET", url, Map.of(
            "Fk-Affiliate-Id", cfg.affiliateId(),
            "Fk-Affiliate-Token", cfg.affiliateToken(),
            "Accept", "application/json"), null);
        JsonNode list = body.has("productInfoList") ? body.get("productInfoList") : body.path("products");
        List<Listing> out = new ArrayList<>();
        for (JsonNode e : list) {
            Listing l = normalize(e);
            if (l != null) out.add(l);
        }
        return out;
    }

    private static String https(String u) { return u == null ? null : u.replaceFirst("^http://", "https://"); }

    private static Double amount(JsonNode x) { return x == null ? null : Json.num(x.path("amount")); }

    /** Biggest image first; Flipkart keys images by size ("200x200", "400x400", "800x800", "unknown" = original). */
    private static List<String> pickImages(JsonNode imageUrls) {
        if (imageUrls == null || !imageUrls.isObject()) return List.of();
        for (String k : List.of("800x800", "unknown", "400x400", "200x200")) {
            String u = Json.str(imageUrls.get(k));
            if (Json.present(u)) return List.of(https(u));
        }
        for (var e : imageUrls.properties()) {
            String u = Json.str(e.getValue());
            if (Json.present(u)) return List.of(https(u));
        }
        return List.of();
    }

    public static Listing normalize(JsonNode entry) {
        if (entry == null || !entry.isObject()) return null;
        JsonNode b = entry.has("productBaseInfoV1") ? entry.get("productBaseInfoV1") : entry.path("productBaseInfo").path("productAttributes");
        String title = Json.str(b.path("title"));
        if (!Json.present(title)) return null;
        Double special = amount(b.get("flipkartSpecialPrice"));
        Double selling = amount(b.get("flipkartSellingPrice"));
        Double price = special != null && special != 0 ? special : selling;
        if (price == null || price == 0) return null;
        Double mrpRaw = amount(b.get("maximumRetailPrice"));
        double mrp = Math.max(mrpRaw != null && mrpRaw != 0 ? mrpRaw : price, price);
        List<String> specTexts = new ArrayList<>();
        specTexts.add(title);
        for (JsonNode s : entry.path("categorySpecificInfoV1").path("keySpecs")) specTexts.add(Json.str(s));
        specTexts.add(Json.str(b.path("productDescription")));
        return new Listing(
            ID,
            Json.str(b.path("productId")),
            title.trim(),
            Json.str(b.path("productBrand")),
            Objects.requireNonNullElse(Json.str(b.path("categoryPath")), ""),
            pickImages(b.get("imageUrls")),
            price,
            mrp,
            https(Json.str(b.path("productUrl"))),
            !(b.path("inStock").isBoolean() && !b.path("inStock").booleanValue()),
            specTexts);
    }
}
