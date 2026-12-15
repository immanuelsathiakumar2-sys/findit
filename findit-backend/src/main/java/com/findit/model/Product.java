package com.findit.model;

import java.util.List;
import java.util.Map;

/**
 * A FindIt product: the shape the frontend renders (see findit-frontend/src/data/products.js),
 * with honest gaps: no rating, reviews or sentiment, because the store APIs don't provide them.
 * Price history is what FindIt itself recorded in its database (empty without one).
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

    /** The same product with its recorded daily prices ([{date, price}], oldest first). */
    public Product withPriceHistory(List<Object> history) {
        return new Product(id, live, title, brand, category, kind, color, specs, specSummary, images, image, offers,
            bestPrice, bestStore, mrp, discountPct, match, tags, rating, reviewCount, sentiment, reviews, history);
    }

    public record Image(String src, String alt, String store) {}

    public record Offer(String store, double price, double mrp, String url, boolean inStock, Object delivery, String storeItemId, String title) {}
}
