package com.findit;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings, read from application.properties, which maps them from the same environment
 * variables (or .env file) the old Node server used: FLIPKART_AFFILIATE_ID, AMAZON_PARTNER_TAG...
 */
@ConfigurationProperties("findit")
public record FinditProperties(Flipkart flipkart, Amazon amazon, Boolean fixtures, Long cacheTtlMs, String corsOrigin, String databaseUrl) {

    public record Flipkart(String affiliateId, String affiliateToken) {
        public boolean configured() { return notBlank(affiliateId) && notBlank(affiliateToken); }
    }

    public record Amazon(String credentialId, String credentialSecret, String credentialVersion, String partnerTag, String marketplace) {
        public boolean configured() { return notBlank(credentialId) && notBlank(credentialSecret) && notBlank(partnerTag); }
        public String version() { return notBlank(credentialVersion) ? credentialVersion.trim() : "3.2"; }
        public String market() { return notBlank(marketplace) ? marketplace.trim() : "amazon.in"; }
    }

    public FinditProperties {
        if (flipkart == null) flipkart = new Flipkart(null, null);
        if (amazon == null) amazon = new Amazon(null, null, null, null, null);
    }

    public boolean fixturesOn() { return Boolean.TRUE.equals(fixtures); }

    /** Results are kept for at most an hour by default (Amazon allows up to 24 h; prices should stay fresh). */
    public long cacheTtl() { return cacheTtlMs != null && cacheTtlMs > 0 ? cacheTtlMs : 60 * 60 * 1000L; }

    static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
