package com.findit;

import static org.junit.jupiter.api.Assertions.*;

import com.findit.http.HttpTransport;
import com.findit.http.HttpTransport.Response;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Starts the real server on a random port, with store HTTP calls faked. */
class ServerTest {
    static final JsonMapper JSON = JsonMapper.builder().build();
    static final HttpClient CLIENT = HttpClient.newHttpClient();

    static HttpResponse<String> get(Environment env, String path) throws Exception {
        String port = env.getProperty("local.server.port");
        return CLIENT.send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).build(), HttpResponse.BodyHandlers.ofString());
    }

    static List<JsonNode> stream(Environment env, String q) throws Exception {
        HttpResponse<String> res = get(env, "/api/search?q=" + URLEncoder.encode(q, StandardCharsets.UTF_8));
        assertTrue(res.headers().firstValue("Content-Type").orElse("").startsWith("application/x-ndjson"));
        List<JsonNode> lines = new ArrayList<>();
        for (String l : res.body().trim().split("\n")) lines.add(JSON.readTree(l));
        return lines;
    }

    @TestConfiguration
    static class FakeStores {
        @Bean
        @Primary
        HttpTransport fakeTransport() {
            Samples.FakeTransport t = new Samples.FakeTransport();
            t.answer = r -> r.url().contains("flipkart")
                ? new Response(200, "{\"productInfoList\":[" + Samples.FK_ENTRY + "]}")
                : new Response(403, "{\"message\":\"denied\"}"); // Amazon keys not approved yet
            return t;
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = {FinditApplication.class, FakeStores.class},
        properties = {"spring.main.allow-bean-definition-overriding=true", "FLIPKART_AFFILIATE_ID=me", "FLIPKART_AFFILIATE_TOKEN=t",
            "AMAZON_CREDENTIAL_ID=i", "AMAZON_CREDENTIAL_SECRET=s", "AMAZON_PARTNER_TAG=x", "FINDIT_FIXTURES=0"})
    class WithKeys {
        @Autowired Environment env;

        @Test
        void streamsStoreProgressThenMergedResultsAndSurvivesOneFailingStore() throws Exception {
            List<JsonNode> lines = stream(env, "asus vivobook");
            assertEquals("start", lines.get(0).path("type").asString());
            assertEquals("[\"flipkart\",\"amazon\"]", lines.get(0).path("stores").toString());
            JsonNode amazon = lines.stream().filter(l -> l.path("store").asString("").equals("amazon")).findFirst().orElseThrow();
            assertEquals(JSON.readTree("{\"type\":\"store\",\"store\":\"amazon\",\"ok\":false,\"count\":0,\"error\":\"auth\"}"), amazon);
            JsonNode done = lines.get(lines.size() - 1);
            assertEquals("done", done.path("type").asString());
            assertEquals(1, done.path("items").size());
            assertEquals("laptops", done.path("category").asString());

            JsonNode health = JSON.readTree(get(env, "/api/health").body());
            assertEquals("[\"flipkart\",\"amazon\"]", health.path("stores").toString());
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {"FINDIT_FIXTURES=0",
        "FLIPKART_AFFILIATE_ID=", "FLIPKART_AFFILIATE_TOKEN=", "AMAZON_CREDENTIAL_ID=", "AMAZON_CREDENTIAL_SECRET=", "AMAZON_PARTNER_TAG="})
    class NoKeys {
        @Autowired Environment env;

        @Test
        void searchSaysSoWhenNoKeysAreConfigured() throws Exception {
            List<JsonNode> lines = stream(env, "laptop");
            assertEquals("error", lines.get(0).path("type").asString());
            assertEquals("no-stores", lines.get(0).path("code").asString());
        }

        @Test
        void dealsSaySoWhenNoKeysAreConfigured() throws Exception {
            HttpResponse<String> res = get(env, "/api/deals");
            assertEquals(503, res.statusCode());
            assertEquals("no-stores", JSON.readTree(res.body()).path("code").asString());
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "FINDIT_FIXTURES=1")
    class Fixtures {
        @Autowired Environment env;

        @Test
        void mergesSampleFlipkartAndAmazonData() throws Exception {
            List<JsonNode> lines = stream(env, "laptop");
            JsonNode done = lines.get(lines.size() - 1);
            assertEquals(4, done.path("items").size());
            boolean multi = false;
            for (JsonNode p : done.path("items")) multi |= p.path("offers").size() == 2;
            assertTrue(multi);
        }

        @Test
        void dealsReturnDiscountedElectronicsPerCategoryBiggestCutFirst() throws Exception {
            HttpResponse<String> res = get(env, "/api/deals");
            assertEquals(200, res.statusCode());
            JsonNode body = JSON.readTree(res.body());
            assertTrue(body.path("ok").asBoolean());
            List<String> ids = new ArrayList<>();
            for (JsonNode sec : body.path("sections")) {
                ids.add(sec.path("id").asString());
                assertTrue(sec.path("items").size() > 0, sec.path("id") + " has deals");
                long prev = Long.MAX_VALUE;
                for (JsonNode p : sec.path("items")) {
                    assertEquals(sec.path("id").asString(), p.path("category").asString());
                    long pct = p.path("discountPct").asLong();
                    assertTrue(pct >= 5);
                    assertTrue(pct <= prev, "sorted biggest cut first");
                    prev = pct;
                }
            }
            assertEquals(List.of("laptops", "smartphones", "audio"), ids);
            assertTrue(body.path("updatedAt").asLong() > 0);
        }
    }
}
