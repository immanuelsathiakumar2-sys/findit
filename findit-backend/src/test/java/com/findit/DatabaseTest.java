package com.findit;

import static org.junit.jupiter.api.Assertions.*;

import com.findit.db.DatabaseConfigAccess;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

class DatabaseTest {

    @Test
    void readsNeonConnectionStrings() {
        var j = DatabaseConfigAccess.toJdbc("postgresql://neondb_owner:p%40ss@ep-cool-1234.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
        assertEquals("jdbc:postgresql://ep-cool-1234.ap-southeast-1.aws.neon.tech/neondb?sslmode=require", j.get(0));
        assertEquals("neondb_owner", j.get(1));
        assertEquals("p@ss", j.get(2));

        assertEquals("jdbc:postgresql://db.example.com:6543/x?sslmode=require", DatabaseConfigAccess.toJdbc("postgres://u:p@db.example.com:6543/x").get(0));
        assertEquals("jdbc:postgresql://localhost:5432/findit", DatabaseConfigAccess.toJdbc("postgresql://u:p@localhost:5432/findit").get(0));
        assertEquals("jdbc:postgresql://h/db", DatabaseConfigAccess.toJdbc("jdbc:postgresql://h/db").get(0));
    }

    @Test
    void unreachableDatabaseDoesNotStopTheServer() {
        var store = new com.findit.db.DatabaseConfigAccess().priceStore("postgresql://u:p@127.0.0.1:1/nothing");
        assertFalse(store.enabled());
    }

    /** Runs against a real Postgres: FINDIT_TEST_DATABASE_URL=postgresql://postgres:pw@localhost:5432/findit mvn test */
    @Nested
    @EnabledIfEnvironmentVariable(named = "FINDIT_TEST_DATABASE_URL", matches = ".+")
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = {FinditApplication.class, ServerTest.FakeStores.class},
        properties = {"spring.main.allow-bean-definition-overriding=true", "FLIPKART_AFFILIATE_ID=me", "FLIPKART_AFFILIATE_TOKEN=t",
            "AMAZON_CREDENTIAL_ID=", "FINDIT_FIXTURES=0", "DATABASE_URL=${FINDIT_TEST_DATABASE_URL}"})
    class WithPostgres {
        @Autowired Environment env;

        @Test
        void recordsDailyPricesAndSendsThemAsHistory() throws Exception {
            var jdbc = new JdbcTemplate(DatabaseConfigAccess.dataSource(System.getenv("FINDIT_TEST_DATABASE_URL")));
            jdbc.update("delete from price_point");
            jdbc.update("delete from search_cache");
            assertTrue(ServerTest.JSON.readTree(ServerTest.get(env, "/api/health").body()).path("database").asBoolean());

            List<JsonNode> first = ServerTest.stream(env, "asus vivobook");
            JsonNode p = first.get(first.size() - 1).path("items").get(0);
            String id = p.path("id").asString();
            assertEquals(1, jdbc.queryForObject("select count(*) from price_point where product_id = ?", Integer.class, id));
            assertEquals(1, jdbc.queryForObject("select count(*) from search_cache", Integer.class));
            assertEquals(1, p.path("priceHistory").size(), "today's price");

            // two earlier days, as if FindIt had been running
            LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
            for (int d = 1; d <= 2; d++) {
                jdbc.update("insert into price_point (product_id, day, price, store) values (?, ?, ?, 'flipkart')", id, java.sql.Date.valueOf(today.minusDays(d)), 60000 + d * 1000);
            }
            List<JsonNode> again = ServerTest.stream(env, "asus vivobook");
            JsonNode done = again.get(again.size() - 1);
            assertTrue(done.path("cached").asBoolean());
            JsonNode h = done.path("items").get(0).path("priceHistory");
            assertEquals(3, h.size());
            assertEquals(today.minusDays(2).toString(), h.get(0).path("date").asString());
            assertEquals(62000, h.get(0).path("price").asDouble());
            assertEquals(p.path("bestPrice").asDouble(), h.get(2).path("price").asDouble());
        }
    }
}
