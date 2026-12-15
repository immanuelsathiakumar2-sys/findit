package com.findit.store;

import com.findit.model.Listing;
import java.util.List;

/** One store's product search. */
public interface StoreAdapter {
    String id();

    boolean isConfigured();

    /** @param category laptops | smartphones | audio, or null when the query doesn't say */
    List<Listing> search(String query, String category) throws Exception;
}
