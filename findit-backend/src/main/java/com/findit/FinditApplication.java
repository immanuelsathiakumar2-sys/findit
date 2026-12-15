package com.findit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * FindIt API server.
 *
 * <pre>
 * GET /api/health          which stores are configured
 * GET /api/search?q=...    NDJSON stream: one line per store as it answers, then the merged results
 * GET /api/deals           JSON: electronics deals (laptops, phones, audio) below MRP, biggest cut first
 * /api/auth/*, /api/me/*   accounts, saved products and price alerts (needs DATABASE_URL), see AccountController
 * </pre>
 *
 * It also serves the built frontend (../findit-frontend/dist) when that folder exists.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class FinditApplication {
    public static void main(String[] args) {
        SpringApplication.run(FinditApplication.class, args);
    }
}
