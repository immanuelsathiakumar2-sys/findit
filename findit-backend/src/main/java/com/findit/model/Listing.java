package com.findit.model;

import java.util.List;

/** One product as one store lists it, before listings from different stores are merged. */
public record Listing(
        String store,
        String storeItemId,
        String title,
        String brand,
        String categoryHint,
        List<String> images,
        double price,
        double mrp,
        String url,
        boolean inStock,
        List<String> specTexts) {}
