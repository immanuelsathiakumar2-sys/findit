package com.findit.db;

import com.findit.FinditProperties;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.flywaydb.core.Flyway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Connects to Postgres (Neon) when DATABASE_URL is set, and creates the tables with Flyway.
 * Accounts, saved products and price alerts need it; without DATABASE_URL, or if the database can't be reached at startup, FindIt runs without one.
 */
@Configuration
public class DatabaseConfig {
    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    /** The connection, shared by the price store and the account store. */
    public record Database(JdbcTemplate jdbc) {
        public static final Database NONE = new Database(null);
        public boolean enabled() { return jdbc != null; }
    }

    @Bean(destroyMethod = "")
    Database database(FinditProperties props) {
        String url = props.databaseUrl();
        if (url == null || url.isBlank()) {
            log.info("No DATABASE_URL: price history, the shared search cache and accounts are off.");
            return Database.NONE;
        }
        try {
            HikariDataSource ds = dataSource(url.trim());
            Flyway.configure().dataSource(ds).load().migrate();
            log.info("Database connected ({}).", ds.getJdbcUrl().replaceAll("\\?.*", ""));
            return new Database(new JdbcTemplate(ds));
        } catch (RuntimeException e) {
            log.error("Database unavailable, running without it: {}", e.getMessage());
            return Database.NONE;
        }
    }

    @Bean
    PriceStore priceStore(Database db) {
        return db.enabled() ? new JdbcPriceStore(db.jdbc()) : PriceStore.NONE;
    }

    @Bean
    AccountStore accountStore(Database db) {
        return new AccountStore(db.jdbc());
    }

    /** Accepts Neon's connection string (postgresql://user:password@host/db?sslmode=require) or a jdbc:postgresql:// URL. */
    static HikariDataSource dataSource(String url) {
        Jdbc j = toJdbc(url);
        HikariConfig c = new HikariConfig();
        c.setJdbcUrl(j.url());
        if (j.user() != null) c.setUsername(j.user());
        if (j.password() != null) c.setPassword(j.password());
        // Neon suspends idle databases; keep the pool small and short-lived so stale connections are replaced.
        c.setMaximumPoolSize(3);
        c.setMinimumIdle(0);
        c.setIdleTimeout(120_000);
        c.setMaxLifetime(300_000);
        c.setConnectionTimeout(15_000);
        c.setPoolName("findit-db");
        return new HikariDataSource(c);
    }

    record Jdbc(String url, String user, String password) {}

    static Jdbc toJdbc(String url) {
        if (url.startsWith("jdbc:")) return new Jdbc(url, null, null);
        URI u = URI.create(url.replaceFirst("^postgres(ql)?://", "http://"));
        String user = null, password = null;
        if (u.getRawUserInfo() != null) {
            String[] up = u.getRawUserInfo().split(":", 2);
            user = URLDecoder.decode(up[0], StandardCharsets.UTF_8);
            if (up.length > 1) password = URLDecoder.decode(up[1], StandardCharsets.UTF_8);
        }
        List<String> params = new ArrayList<>();
        boolean ssl = false;
        if (u.getRawQuery() != null) {
            for (String p : u.getRawQuery().split("&")) {
                if (p.startsWith("channel_binding=")) continue; // libpq-only name; pgjdbc negotiates SCRAM itself
                if (p.startsWith("sslmode=")) ssl = true;
                params.add(p);
            }
        }
        boolean local = "localhost".equals(u.getHost()) || "127.0.0.1".equals(u.getHost());
        if (!ssl && !local) params.add("sslmode=require");
        String jdbc = "jdbc:postgresql://" + u.getHost() + (u.getPort() > 0 ? ":" + u.getPort() : "") + u.getRawPath()
            + (params.isEmpty() ? "" : "?" + String.join("&", params));
        return new Jdbc(jdbc, user, password);
    }
}
