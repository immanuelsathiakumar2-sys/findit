package com.findit.db;

import com.findit.FinditProperties;
import java.util.Arrays;
import java.util.List;
import javax.sql.DataSource;

/** Test access to DatabaseConfig's package-private helpers. */
public class DatabaseConfigAccess {
    public static List<String> toJdbc(String url) {
        DatabaseConfig.Jdbc j = DatabaseConfig.toJdbc(url);
        return Arrays.asList(j.url(), j.user(), j.password());
    }

    public static DataSource dataSource(String url) {
        return DatabaseConfig.dataSource(url);
    }

    public PriceStore priceStore(String url) {
        DatabaseConfig c = new DatabaseConfig();
        return c.priceStore(c.database(new FinditProperties(null, null, false, null, null, url)));
    }
}
