package com.findit;

import com.findit.http.HttpTransport;
import com.findit.http.JdkHttpTransport;
import com.findit.http.JsonHttp;
import com.findit.store.AmazonStore;
import com.findit.store.FixtureStore;
import com.findit.store.FlipkartStore;
import com.findit.store.StoreAdapter;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class StoreConfig {

    @Bean
    HttpTransport httpTransport() {
        return new JdkHttpTransport();
    }

    @Bean
    JsonHttp jsonHttp(HttpTransport transport, JsonMapper json) {
        return new JsonHttp(transport, json);
    }

    @Bean
    FlipkartStore flipkartStore(FinditProperties props, JsonHttp http) {
        return new FlipkartStore(props.flipkart(), http);
    }

    @Bean
    AmazonStore amazonStore(FinditProperties props, JsonHttp http) {
        return new AmazonStore(props.amazon(), http);
    }

    /** The stores searched: sample data in fixture mode, otherwise every store that has keys. */
    @Bean
    Stores stores(FinditProperties props, FlipkartStore flipkart, AmazonStore amazon, JsonMapper json) {
        List<StoreAdapter> all = List.of(flipkart, amazon);
        if (props.fixturesOn()) return new Stores(all.stream().map(a -> (StoreAdapter) FixtureStore.of(a.id(), json)).toList());
        return new Stores(all.stream().filter(StoreAdapter::isConfigured).toList());
    }

    public record Stores(List<StoreAdapter> active) {
        public List<String> ids() { return active.stream().map(StoreAdapter::id).toList(); }
    }

    /** CORS_ORIGIN: the website's address(es) when it is served from a different domain than the API (Vercel). */
    @Bean
    WebMvcConfigurer cors(FinditProperties props) {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                if (FinditProperties.notBlank(props.corsOrigin())) {
                    // comma-separated; * wildcards allowed, e.g. https://findit*.vercel.app for Vercel previews
                    String[] origins = java.util.Arrays.stream(props.corsOrigin().split(",")).map(String::trim).filter(o -> !o.isEmpty()).toArray(String[]::new);
                    registry.addMapping("/api/**").allowedOriginPatterns(origins)
                        .allowedMethods("GET", "POST", "PUT", "DELETE").allowedHeaders("Authorization", "Content-Type", "Accept");
                }
            }
        };
    }
}
