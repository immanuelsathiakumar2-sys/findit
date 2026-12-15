package com.findit.model;

import java.util.List;
import java.util.Map;

/**
 * A FindIt product: the shape the frontend renders (see findit-frontend/src/data/products.js),
 * with honest gaps: no rating, reviews, sentiment or price history, because the store APIs don't provide them.
 */
public record Product(
        String id,
        boolean live,
        String title,
        String brand,
        String category,
        String kind,
        List<String> color,
        Map<String, String> specs,
        String specSummary,
        List<Image> images,
        String image,
        List<Offer> offers,
        double bestPrice,
        String bestStore,
        double mrp,
        long discountPct,
        long match,
        List<String> tags,
        double rating,
        int reviewCount,
        Object sentiment,
        Object reviews,
        List<Object> priceHistory) {

    public record Image(String src, String alt, String store) {}

    public record Offer(String store, double price, double mrp, String url, boolean inStock, Object delivery, String storeItemId, String title) {}
}
