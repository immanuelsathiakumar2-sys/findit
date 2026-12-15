package com.findit.store;

import com.findit.lib.Specs;
import com.findit.model.Listing;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * FINDIT_FIXTURES=1 (or the "sample" profile): answers searches from SAMPLE store responses in
 * resources/fixtures, run through the real Flipkart/Amazon parsers. Lets you try the live pipeline
 * before you have API keys. Prices in the samples are made up.
 */
public class FixtureStore implements StoreAdapter {
    private static final Set<String> GENERIC = Set.of("laptop", "laptops", "phone", "smartphone", "headphones", "gaming", "electronics");

    private final String id;
    private final List<Listing> data;
    private final long delayMs;

    private FixtureStore(String id, List<Listing> data, long delayMs) {
        this.id = id;
        this.data = data;
        this.delayMs = delayMs;
    }

    public static FixtureStore of(String id, JsonMapper json) {
        return switch (id) {
            case FlipkartStore.ID -> new FixtureStore(id, load(json, "flipkart-search.sample.json", n -> n.path("productInfoList"), FlipkartStore::normalize), 350);
            case AmazonStore.ID -> new FixtureStore(id, load(json, "amazon-search.sample.json", n -> n.path("searchResult").path("items"), AmazonStore::normalize), 700);
            default -> throw new IllegalArgumentException(id);
        };
    }

    private static List<Listing> load(JsonMapper json, String file, Function<JsonNode, JsonNode> list, Function<JsonNode, Listing> parse) {
        try (InputStream in = FixtureStore.class.getResourceAsStream("/fixtures/" + file)) {
            List<Listing> out = new ArrayList<>();
            for (JsonNode n : list.apply(json.readTree(in))) out.add(parse.apply(n));
            return out.stream().filter(Objects::nonNull).toList();
        } catch (Exception e) {
            throw new IllegalStateException("Cannot read fixture " + file, e);
        }
    }

    @Override public String id() { return id; }

    @Override public boolean isConfigured() { return true; }

    @Override
    public List<Listing> search(String query, String category) throws Exception {
        Thread.sleep(delayMs); // feel like a network call
        String q = query.toLowerCase();
        String cat = Specs.classify(q);
        List<String> words = List.of(q.split("\\s+")).stream().filter(w -> w.length() > 2 && !GENERIC.contains(w)).toList();
        return data.stream().filter(l -> {
            String text = (l.title() + " " + l.categoryHint()).toLowerCase();
            if (q.equals("electronics")) return true;
            if (cat != null && !cat.equals(Specs.classify(l.categoryHint() + " " + l.title()))) return false;
            return words.isEmpty() || words.stream().anyMatch(text::contains);
        }).toList();
    }
}
