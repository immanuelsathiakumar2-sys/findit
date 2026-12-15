package com.findit.lib;

import com.findit.model.Listing;
import com.findit.model.Product;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Turns store listings into FindIt products: listings that look like the same model are merged
 * into one product with an offer per store.
 */
public final class Merge {
    private Merge() {}

    private static final Set<String> NOISE = Set.of("with", "and", "the", "for", "new", "latest", "edition", "laptop", "notebook", "thin", "light", "windows", "win", "home", "office", "ms", "mso", "2021", "2024", "os", "inch", "cm", "display", "black", "silver", "grey", "gray", "blue", "white", "gold", "green", "pink", "midnight", "starlight", "space", "graphite", "titanium", "natural", "colour", "color", "gb", "tb", "ram", "ssd", "rom", "storage", "memory", "gen", "th", "processor", "intel", "amd", "core", "backlit", "keyboard", "fhd", "hd", "ips");

    private static final List<List<String>> PALETTE = List.of(
        List.of("#D9DDE3", "#7A8594"), List.of("#C9D6E3", "#6E8BA8"), List.of("#E4DED6", "#8C8172"), List.of("#DADDE8", "#5E6680"));
    private static final Map<String, String> KIND = Map.of("laptops", "laptop", "smartphones", "phone", "audio", "audio");

    public static Set<String> tokens(String title) {
        String t = title.toLowerCase()
            .replaceAll("\\((.*?)\\)", " $1 ")
            .replaceAll("(\\d+)\\s*(gb|tb)", "$1$2");
        Set<String> out = new LinkedHashSet<>();
        for (String w : t.split("[^a-z0-9.+]+")) if (w.length() > 1 && !NOISE.contains(w)) out.add(w);
        return out;
    }

    static double similarity(Set<String> a, Set<String> b) {
        int inter = 0;
        for (String t : a) if (b.contains(t)) inter++;
        return (double) inter / Math.min(a.size(), b.isEmpty() ? 1 : b.size());
    }

    private record Item(Listing l, Set<String> tok) {}

    private static String sizes(Set<String> tok) {
        return tok.stream().filter(w -> w.matches("\\d+(gb|tb)")).sorted().collect(Collectors.joining(","));
    }

    /** Two listings are the same model when brand agrees, memory/storage numbers agree and most title words overlap. */
    private static boolean sameModel(Item x, Item y) {
        if (x.l().store().equals(y.l().store())) return false;
        String bx = x.l().brand() == null ? "" : x.l().brand().toLowerCase();
        String by = y.l().brand() == null ? "" : y.l().brand().toLowerCase();
        if (!bx.isEmpty() && !by.isEmpty() && !bx.equals(by)) return false;
        String sx = sizes(x.tok()), sy = sizes(y.tok());
        if (!sx.isEmpty() && !sy.isEmpty() && !sx.equals(sy)) return false;
        return similarity(x.tok(), y.tok()) >= 0.6;
    }

    static String slug(String s) {
        String out = s.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return out.length() > 60 ? out.substring(0, 60) : out;
    }

    public static List<Product> mergeListings(List<Listing> listings, String query) {
        List<List<Item>> groups = new ArrayList<>();
        for (Listing l : listings) {
            Item item = new Item(l, tokens(l.title()));
            List<Item> found = null;
            for (List<Item> g : groups) {
                boolean storeFree = g.stream().noneMatch(m -> m.l().store().equals(l.store()));
                if (storeFree && g.stream().anyMatch(m -> sameModel(m, item))) { found = g; break; }
            }
            if (found != null) found.add(item); else groups.add(new ArrayList<>(List.of(item)));
        }

        Set<String> qTok = tokens(query == null ? "" : query);
        List<Product> out = new ArrayList<>();
        for (int i = 0; i < groups.size(); i++) {
            List<Item> group = groups.get(i);
            List<Product.Offer> offers = group.stream()
                .map(it -> it.l())
                .map(l -> new Product.Offer(l.store(), l.price(), l.mrp(), l.url(), l.inStock(), null, l.storeItemId(), l.title()))
                .sorted(Comparator.comparing((Product.Offer o) -> !o.inStock()).thenComparingDouble(Product.Offer::price))
                .toList();
            Product.Offer best = offers.get(0);
            Item lead = group.stream().filter(it -> it.l().store().equals(best.store())).findFirst().orElseThrow();
            String category = Objects.requireNonNullElse(
                firstNonNull(Specs.classify(lead.l().categoryHint() + " " + lead.l().title()), Specs.classify(query)), "mixed");
            Map<String, String> specs = Specs.extract(group.stream().flatMap(it -> it.l().specTexts().stream()).toList(), category);
            String brand = group.stream().map(it -> it.l().brand()).filter(b -> b != null && !b.isEmpty()).findFirst()
                .orElse(lead.l().title().split(" ")[0]);
            specs.put("Brand", brand);
            String specSummary = specs.entrySet().stream()
                .filter(e -> !e.getKey().equals("Brand") && !e.getKey().equals("Weight"))
                .limit(4).map(Map.Entry::getValue).collect(Collectors.joining(" · "));
            List<Product.Image> images = group.stream()
                .flatMap(it -> it.l().images().stream().map(src -> new Product.Image(src, it.l().title(), it.l().store())))
                .toList();
            double overlap = qTok.isEmpty() ? 1 : similarity(qTok, lead.tok());
            // stable id: keyed on the Flipkart listing when there is one, so saved items survive price changes
            Listing anchor = List.of("flipkart", "amazon").stream()
                .map(s -> group.stream().filter(it -> it.l().store().equals(s)).map(Item::l).findFirst().orElse(null))
                .filter(Objects::nonNull).findFirst().orElse(lead.l());
            String anchorKey = anchor.storeItemId() != null && !anchor.storeItemId().isEmpty() ? anchor.storeItemId() : anchor.title();
            long discount = best.mrp() > best.price() ? Math.round((1 - best.price() / best.mrp()) * 100) : 0;
            // relevance: store rank order + query overlap + a bonus for being sold in more stores
            long match = Math.round(100 * (0.6 * overlap
                + 0.25 * (1 - (double) i / Math.max(groups.size(), 1))
                + 0.15 * Math.min(offers.size() - 1, 2) / 2.0));
            out.add(new Product(
                anchor.store() + "-" + slug(anchorKey),
                true,
                lead.l().title(),
                brand,
                category,
                KIND.getOrDefault(category, "laptop"),
                PALETTE.get(i % PALETTE.size()),
                specs,
                specSummary,
                images,
                images.isEmpty() ? null : images.get(0).src(),
                offers,
                best.price(),
                best.store(),
                best.mrp(),
                discount,
                match,
                offers.size() > 1 ? List.of("multi-store") : List.of(),
                0, 0, null, null, List.of()));
        }
        return out;
    }

    /** Category of the whole result set, for the filter facets. */
    public static String resultCategory(List<Product> products, String query) {
        Set<String> cats = products.stream().map(Product::category).collect(Collectors.toCollection(LinkedHashSet::new));
        if (cats.size() == 1) return cats.iterator().next();
        return Objects.requireNonNullElse(Specs.classify(query), "mixed");
    }

    private static String firstNonNull(String a, String b) { return a != null ? a : b; }

}
