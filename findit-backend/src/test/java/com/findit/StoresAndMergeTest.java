package com.findit;

import static org.junit.jupiter.api.Assertions.*;

import com.findit.http.HttpTransport.Response;
import com.findit.http.JsonHttp;
import com.findit.lib.Merge;
import com.findit.lib.Specs;
import com.findit.model.Listing;
import com.findit.model.Product;
import com.findit.store.AmazonStore;
import com.findit.store.FlipkartStore;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class StoresAndMergeTest {
    final JsonMapper json = JsonMapper.builder().build();
    final Samples.FakeTransport fake = new Samples.FakeTransport();
    final JsonHttp http = new JsonHttp(fake, json);

    Listing fk() { return FlipkartStore.normalize(json.readTree(Samples.FK_ENTRY)); }
    Listing amz() { return AmazonStore.normalize(json.readTree(Samples.AMZ_ITEM)); }

    @Test
    void flipkartNormalizesPrefersSpecialPriceAndLargestHttpsImage() {
        Listing l = fk();
        assertEquals(55990, l.price());
        assertEquals(76990, l.mrp());
        assertEquals(List.of("https://img.example/800.jpg"), l.images());
        assertEquals("https://dl.flipkart.com/dl/x?affid=me", l.url());
        assertNull(FlipkartStore.normalize(json.readTree("{\"productBaseInfoV1\":{\"title\":\"x\"}}")), "no price -> skipped");
    }

    @Test
    void flipkartSendsAffiliateHeaders() throws Exception {
        fake.answer = r -> new Response(200, "{\"productInfoList\":[" + Samples.FK_ENTRY + "]}");
        var store = new FlipkartStore(new FinditProperties.Flipkart("me", "tok"), http);
        assertEquals(1, store.search("asus vivobook", "laptops").size());
        var call = fake.calls.get(0);
        assertTrue(call.url().endsWith("search.json?query=asus%20vivobook&resultCount=10"), call.url());
        assertEquals("me", call.headers().get("Fk-Affiliate-Id"));
        assertEquals("tok", call.headers().get("Fk-Affiliate-Token"));
    }

    @Test
    void amazonGetsTokenOnceThenSearchesWithBearerAndMarketplace() throws Exception {
        fake.answer = r -> r.url().contains("/auth/o2/token")
            ? new Response(200, "{\"access_token\":\"AT\",\"expires_in\":3600,\"token_type\":\"bearer\"}")
            : new Response(200, "{\"searchResult\":{\"items\":[" + Samples.AMZ_ITEM + "]}}");
        var store = new AmazonStore(new FinditProperties.Amazon("id", "s", null, "me-21", null), http);
        List<Listing> a = store.search("vivobook", "laptops");
        store.search("vivobook 2", null);
        assertEquals(1, fake.calls.stream().filter(c -> c.url().contains("token")).count(), "token cached");
        var tokenCall = fake.calls.get(0);
        assertEquals("https://api.amazon.co.uk/auth/o2/token", tokenCall.url());
        assertEquals("creatorsapi::default", json.readTree(tokenCall.body()).path("scope").asString());
        var s = fake.calls.get(1);
        assertEquals("https://creatorsapi.amazon/catalog/v1/searchItems", s.url());
        assertEquals("Bearer AT", s.headers().get("Authorization"));
        assertEquals("amazon.in", s.headers().get("x-marketplace"));
        var body = json.readTree(s.body());
        assertEquals("me-21", body.path("partnerTag").asString());
        assertEquals("Computers", body.path("searchIndex").asString());
        assertEquals(56490, a.get(0).price(), "buy box price");
        assertEquals(76990, a.get(0).mrp());
        assertEquals(2, a.get(0).images().size());
    }

    @Test
    void amazonNoResultsErrorBecomesEmptyList() throws Exception {
        fake.answer = r -> r.url().contains("token") ? new Response(200, "{\"access_token\":\"AT\",\"expires_in\":3600}")
            : new Response(404, "{\"errors\":[{\"code\":\"ResourceNotFoundException\"}]}");
        var store = new AmazonStore(new FinditProperties.Amazon("i", "s", null, "t", null), http);
        assertEquals(List.of(), store.search("zzzz", null));
    }

    @Test
    void sameModelOnBothStoresBecomesOneProductWithTwoOffers() {
        List<Product> items = Merge.mergeListings(List.of(fk(), amz()), "asus vivobook");
        assertEquals(1, items.size());
        Product p = items.get(0);
        assertEquals(List.of("flipkart", "amazon"), p.offers().stream().map(Product.Offer::store).toList());
        assertEquals(55990, p.bestPrice());
        assertEquals(27, p.discountPct());
        assertEquals("flipkart-comtest123", p.id());
        assertEquals("laptops", p.category());
        assertEquals("16 GB", p.specs().get("RAM"));
        assertEquals(3, p.images().size());
        assertNull(p.sentiment());
        assertEquals(List.of(), p.priceHistory());
    }

    @Test
    void differentMemorySizesStaySeparate() {
        Listing a = amz();
        Listing other = new Listing(a.store(), a.storeItemId(), "ASUS Vivobook 16, Intel Core i5-1335U, 8GB, 512GB SSD (X1605VA)", a.brand(),
            a.categoryHint(), a.images(), a.price(), a.mrp(), a.url(), a.inStock(), a.specTexts());
        assertEquals(2, Merge.mergeListings(List.of(fk(), other), "").size());
    }

    @Test
    void phoneSpecs() {
        Map<String, String> s = Specs.extract(List.of("Samsung Galaxy S24 Ultra 5G (12 GB RAM, 256 GB Storage)", "17.27 cm (6.8 inch) Display", "Snapdragon 8 Gen 3 Processor"), "smartphones");
        assertEquals("Snapdragon 8 Gen 3", s.get("Chipset"));
        assertEquals("6.8\"", s.get("Display"));
        assertEquals("12 GB", s.get("RAM"));
    }
}
