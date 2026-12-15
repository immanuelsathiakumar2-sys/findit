package com.findit.db;

import com.findit.lib.Passwords;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;

/**
 * Members of the website: accounts, sign-in sessions, saved products and price alerts (tables in V2__accounts.sql).
 * Built with a null JdbcTemplate when there is no database: then {@link #enabled()} is false and nothing else may be called.
 */
public class AccountStore {
    public record User(long id, String email, String name, long createdAt) {}

    public record Alert(String id, String title, double target, boolean anyStore, String store, Double priceWhenSet, long createdAt) {}

    public static final class EmailTaken extends RuntimeException {
        EmailTaken() { super("email taken"); }
    }

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public AccountStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.tx = jdbc == null ? null : new TransactionTemplate(new DataSourceTransactionManager(jdbc.getDataSource()));
    }

    public boolean enabled() { return jdbc != null; }

    public User create(String email, String name, String password) {
        try {
            return jdbc.queryForObject(
                "insert into app_user (email, name, password_hash) values (?, ?, ?) returning id, email, name, created_at",
                (rs, i) -> new User(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).getTime()),
                email, name, Passwords.hash(password));
        } catch (DuplicateKeyException e) {
            throw new EmailTaken();
        }
    }

    /** The user, if the email exists and the password is right. */
    public Optional<User> check(String email, String password) {
        record Row(User user, String hash) {}
        Optional<Row> row = jdbc.query("select id, email, name, created_at, password_hash from app_user where email = ?",
            (rs, i) -> new Row(new User(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).getTime()), rs.getString(5)),
            email).stream().findFirst();
        if (row.isEmpty()) {
            Passwords.hash(password); // same work as a real check, so timing doesn't reveal which emails exist
            return Optional.empty();
        }
        return Passwords.matches(password, row.get().hash()) ? Optional.of(row.get().user()) : Optional.empty();
    }

    /** Starts a session and returns its token. */
    public String startSession(long userId, Duration ttl) {
        String token = Passwords.newToken();
        jdbc.update("insert into user_session (token_hash, user_id, expires_at) values (?, ?, ?)",
            Passwords.sha256(token), userId, Timestamp.from(Instant.now().plus(ttl)));
        jdbc.update("delete from user_session where expires_at < now()");
        return token;
    }

    public Optional<User> sessionUser(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        return jdbc.query("""
            select u.id, u.email, u.name, u.created_at from user_session s join app_user u on u.id = s.user_id
            where s.token_hash = ? and s.expires_at > now()
            """, (rs, i) -> new User(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).getTime()),
            Passwords.sha256(token)).stream().findFirst();
    }

    public void endSession(String token) {
        if (token != null) jdbc.update("delete from user_session where token_hash = ?", Passwords.sha256(token));
    }

    public List<String> saved(long userId) {
        return jdbc.queryForList("select product_id from saved_product where user_id = ? order by saved_at, product_id", String.class, userId);
    }

    /** Replaces the member's saved list (kept in the given order). */
    public void replaceSaved(long userId, List<String> ids) {
        tx.executeWithoutResult(s -> {
            jdbc.update("delete from saved_product where user_id = ?", userId);
            List<Object[]> rows = new ArrayList<>();
            long t = System.currentTimeMillis();
            for (int i = 0; i < ids.size(); i++) rows.add(new Object[] {userId, ids.get(i), new Timestamp(t + i)});
            if (!rows.isEmpty()) jdbc.batchUpdate("insert into saved_product (user_id, product_id, saved_at) values (?, ?, ?) on conflict do nothing", rows);
        });
    }

    public List<Alert> alerts(long userId) {
        return jdbc.query("""
            select product_id, title, target, any_store, store, price_when_set, created_at from price_alert
            where user_id = ? order by created_at desc
            """, (rs, i) -> {
                BigDecimal when = rs.getBigDecimal(6);
                return new Alert(rs.getString(1), rs.getString(2), rs.getBigDecimal(3).doubleValue(), rs.getBoolean(4), rs.getString(5),
                    when == null ? null : when.doubleValue(), rs.getTimestamp(7).getTime());
            }, userId);
    }

    public void replaceAlerts(long userId, List<Alert> alerts) {
        tx.executeWithoutResult(s -> {
            jdbc.update("delete from price_alert where user_id = ?", userId);
            List<Object[]> rows = alerts.stream().map(a -> new Object[] {userId, a.id(), a.title(), a.target(), a.anyStore(), a.store(),
                a.priceWhenSet(), new Timestamp(a.createdAt() > 0 ? a.createdAt() : System.currentTimeMillis())}).toList();
            if (!rows.isEmpty()) jdbc.batchUpdate("""
                insert into price_alert (user_id, product_id, title, target, any_store, store, price_when_set, created_at)
                values (?, ?, ?, ?, ?, ?, ?, ?) on conflict do nothing
                """, rows);
        });
    }
}
