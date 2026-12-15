package com.findit;

import static org.junit.jupiter.api.Assertions.*;

import com.findit.db.DatabaseConfigAccess;
import com.findit.lib.Passwords;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

class AccountTest {

    static HttpResponse<String> call(Environment env, String method, String path, String token, String body) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + env.getProperty("local.server.port") + path))
            .header("Content-Type", "application/json")
            .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (token != null) b.header("Authorization", "Bearer " + token);
        return ServerTest.CLIENT.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    static JsonNode json(HttpResponse<String> res) {
        return ServerTest.JSON.readTree(res.body());
    }

    @Test
    void passwordsAreHashedWithSaltAndChecked() {
        String h = Passwords.hash("secret1");
        assertTrue(h.startsWith("pbkdf2$"));
        assertFalse(h.contains("secret1"));
        assertNotEquals(h, Passwords.hash("secret1"), "salted");
        assertTrue(Passwords.matches("secret1", h));
        assertFalse(Passwords.matches("secret2", h));
        assertFalse(Passwords.matches("secret1", "garbage"));
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {"FINDIT_FIXTURES=1", "DATABASE_URL="})
    class WithoutDatabase {
        @Autowired Environment env;

        @Test
        void accountsSaySoWhenThereIsNoDatabase() throws Exception {
            HttpResponse<String> res = call(env, "POST", "/api/auth/login", null, "{\"email\":\"a@b.co\",\"password\":\"secret1\"}");
            assertEquals(503, res.statusCode());
            assertEquals("no-database", json(res).path("code").asString());
            assertFalse(json(ServerTest.get(env, "/api/health")).path("accounts").asBoolean());
        }
    }

    /** Runs against a real Postgres: FINDIT_TEST_DATABASE_URL=postgresql://postgres:pw@localhost:5432/findit mvn test */
    @Nested
    @EnabledIfEnvironmentVariable(named = "FINDIT_TEST_DATABASE_URL", matches = ".+")
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {"FINDIT_FIXTURES=1", "DATABASE_URL=${FINDIT_TEST_DATABASE_URL}"})
    class WithPostgres {
        @Autowired Environment env;

        @Test
        void signUpSignInSyncSavedAndAlertsThenSignOut() throws Exception {
            var jdbc = new JdbcTemplate(DatabaseConfigAccess.dataSource(System.getenv("FINDIT_TEST_DATABASE_URL")));
            jdbc.update("delete from app_user");

            HttpResponse<String> res = call(env, "POST", "/api/auth/signup", null,
                "{\"name\":\"  Asha   Rao \",\"email\":\" Asha@Example.com \",\"password\":\"secret1\",\"remember\":true}");
            assertEquals(201, res.statusCode(), res.body());
            JsonNode body = json(res);
            assertEquals("Asha Rao", body.path("user").path("name").asString());
            assertEquals("asha@example.com", body.path("user").path("email").asString());
            String hash = jdbc.queryForObject("select password_hash from app_user", String.class);
            assertFalse(hash.contains("secret1"));

            assertEquals(409, call(env, "POST", "/api/auth/signup", null, "{\"name\":\"Asha\",\"email\":\"asha@example.com\",\"password\":\"other12\"}").statusCode());
            assertEquals(400, call(env, "POST", "/api/auth/signup", null, "{\"name\":\"B\",\"email\":\"b@example.com\",\"password\":\"secret1\"}").statusCode());
            assertEquals(400, call(env, "POST", "/api/auth/signup", null, "{\"name\":\"Bo\",\"email\":\"b@example.com\",\"password\":\"123\"}").statusCode());

            res = call(env, "POST", "/api/auth/login", null, "{\"email\":\"asha@example.com\",\"password\":\"wrong12\"}");
            assertEquals(401, res.statusCode());
            assertEquals("bad-login", json(res).path("code").asString());

            res = call(env, "POST", "/api/auth/login", null, "{\"email\":\"ASHA@example.com\",\"password\":\"secret1\"}");
            assertEquals(200, res.statusCode());
            String token = json(res).path("token").asString();
            assertEquals(0, jdbc.queryForObject("select count(*) from user_session where token_hash = ?", Integer.class, token), "only the hash is stored");

            assertEquals("asha@example.com", json(call(env, "GET", "/api/auth/me", token, null)).path("user").path("email").asString());
            assertEquals(401, call(env, "GET", "/api/auth/me", "not-a-token", null).statusCode());
            assertEquals(401, call(env, "GET", "/api/me/saved", null, null).statusCode());

            res = call(env, "PUT", "/api/me/saved", token, "{\"ids\":[\"fk-1\",\"amz-2\",\"fk-1\"]}");
            assertEquals(200, res.statusCode(), res.body());
            assertEquals("[\"fk-1\",\"amz-2\"]", json(call(env, "GET", "/api/me/saved", token, null)).path("ids").toString());

            res = call(env, "PUT", "/api/me/alerts", token, """
                {"alerts":[{"id":"fk-1","title":"ASUS Vivobook","target":49999,"anyStore":true,"store":"flipkart","priceWhenSet":54990,"createdAt":1765000000000}]}
                """);
            assertEquals(200, res.statusCode(), res.body());
            JsonNode alert = json(call(env, "GET", "/api/me/alerts", token, null)).path("alerts").get(0);
            assertEquals("fk-1", alert.path("id").asString());
            assertEquals(49999, alert.path("target").asDouble());
            assertTrue(alert.path("anyStore").asBoolean());
            assertEquals(1765000000000L, alert.path("createdAt").asLong());
            assertEquals(400, call(env, "PUT", "/api/me/alerts", token, "{\"alerts\":[{\"id\":\"x\",\"target\":0}]}").statusCode());

            assertEquals(200, call(env, "POST", "/api/auth/logout", token, null).statusCode());
            assertEquals(401, call(env, "GET", "/api/auth/me", token, null).statusCode());
        }
    }
}
