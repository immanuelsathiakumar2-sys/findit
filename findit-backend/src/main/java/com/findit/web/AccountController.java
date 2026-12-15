package com.findit.web;

import com.findit.db.AccountStore;
import com.findit.db.AccountStore.Alert;
import com.findit.db.AccountStore.User;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Accounts for the website's sign-in page, and each member's saved products and price alerts.
 * The browser gets a token at sign-in and sends it back as "Authorization: Bearer ...".
 *
 * <pre>
 * POST /api/auth/signup   {name, email, password, remember}  -> {ok, token, user}
 * POST /api/auth/login    {email, password, remember}        -> {ok, token, user}
 * GET  /api/auth/me                                          -> {ok, user}
 * POST /api/auth/logout
 * GET  /api/me/saved   PUT /api/me/saved  {ids: [...]}
 * GET  /api/me/alerts  PUT /api/me/alerts {alerts: [...]}
 * </pre>
 *
 * Without a database every call answers 503 with code "no-database"; the website then keeps the account in the browser only.
 */
@RestController
@RequestMapping("/api")
public class AccountController {
    static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    static final Duration REMEMBER = Duration.ofDays(30);
    static final Duration SHORT = Duration.ofDays(1);
    static final int MAX_SAVED = 500;
    static final int MAX_ALERTS = 200;
    static final int MAX_FAILURES = 10;
    static final long FAILURE_WINDOW_MS = 15 * 60 * 1000L;

    public record SignupRequest(String name, String email, String password, Boolean remember) {}

    public record LoginRequest(String email, String password, Boolean remember) {}

    public record SavedRequest(List<String> ids) {}

    public record AlertsRequest(List<Alert> alerts) {}

    private final AccountStore accounts;
    /** Failed sign-ins per email: [count, window start]. Slows down password guessing. */
    private final Map<String, long[]> failures = new ConcurrentHashMap<>();

    public AccountController(AccountStore accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/auth/signup")
    public ResponseEntity<Map<String, Object>> signup(@RequestBody(required = false) SignupRequest req) {
        if (!accounts.enabled()) return noDatabase();
        if (req == null) return fail(400, "bad-request", "Missing details.");
        String name = req.name() == null ? "" : req.name().trim().replaceAll("\\s+", " ");
        String email = cleanEmail(req.email());
        if (name.length() < 2 || name.length() > 80) return fail(400, "bad-name", "Please enter your name (2 to 80 characters).");
        if (email == null) return fail(400, "bad-email", "Please enter a valid email address.");
        if (req.password() == null || req.password().length() < 6 || req.password().length() > 200) {
            return fail(400, "bad-password", "Password must be at least 6 characters.");
        }
        User user;
        try {
            user = accounts.create(email, name, req.password());
        } catch (AccountStore.EmailTaken e) {
            return fail(409, "email-taken", "An account with this email already exists. Sign in instead.");
        }
        return signedIn(201, user, Boolean.TRUE.equals(req.remember()));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody(required = false) LoginRequest req) {
        if (!accounts.enabled()) return noDatabase();
        String email = req == null ? null : cleanEmail(req.email());
        if (email == null || req.password() == null) return fail(400, "bad-request", "Enter your email and password.");
        if (tooManyFailures(email)) return fail(429, "too-many", "Too many wrong passwords. Try again in 15 minutes.");
        Optional<User> user = accounts.check(email, req.password());
        if (user.isEmpty()) {
            failures.merge(email, new long[] {1, System.currentTimeMillis()}, (a, b) -> new long[] {a[0] + 1, a[1]});
            return fail(401, "bad-login", "Wrong email or password.");
        }
        failures.remove(email);
        return signedIn(200, user.get(), req.remember() == null || req.remember());
    }

    @GetMapping("/auth/me")
    public ResponseEntity<Map<String, Object>> me(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        if (!accounts.enabled()) return noDatabase();
        return withUser(auth, u -> ok(Map.of("user", userJson(u))));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Map<String, Object>> logout(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        if (!accounts.enabled()) return noDatabase();
        accounts.endSession(token(auth));
        return ok(Map.of());
    }

    @GetMapping("/me/saved")
    public ResponseEntity<Map<String, Object>> saved(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        if (!accounts.enabled()) return noDatabase();
        return withUser(auth, u -> ok(Map.of("ids", accounts.saved(u.id()))));
    }

    @PutMapping("/me/saved")
    public ResponseEntity<Map<String, Object>> putSaved(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth,
                                                        @RequestBody(required = false) SavedRequest req) {
        if (!accounts.enabled()) return noDatabase();
        return withUser(auth, u -> {
            if (req == null || req.ids() == null) return fail(400, "bad-request", "Missing ids.");
            Set<String> ids = new LinkedHashSet<>();
            for (String id : req.ids()) if (id != null && !id.isBlank() && id.length() <= 200) ids.add(id);
            if (ids.size() > MAX_SAVED) return fail(400, "too-many-saved", "You can save up to " + MAX_SAVED + " products.");
            accounts.replaceSaved(u.id(), new ArrayList<>(ids));
            return ok(Map.of("ids", new ArrayList<>(ids)));
        });
    }

    @GetMapping("/me/alerts")
    public ResponseEntity<Map<String, Object>> alerts(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        if (!accounts.enabled()) return noDatabase();
        return withUser(auth, u -> ok(Map.of("alerts", accounts.alerts(u.id()))));
    }

    @PutMapping("/me/alerts")
    public ResponseEntity<Map<String, Object>> putAlerts(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth,
                                                         @RequestBody(required = false) AlertsRequest req) {
        if (!accounts.enabled()) return noDatabase();
        return withUser(auth, u -> {
            if (req == null || req.alerts() == null) return fail(400, "bad-request", "Missing alerts.");
            if (req.alerts().size() > MAX_ALERTS) return fail(400, "too-many-alerts", "You can keep up to " + MAX_ALERTS + " alerts.");
            Map<String, Alert> byId = new LinkedHashMap<>();
            for (Alert a : req.alerts()) {
                if (a == null || a.id() == null || a.id().isBlank() || a.id().length() > 200 || !(a.target() > 0)) {
                    return fail(400, "bad-alert", "Each alert needs a product id and a target price above 0.");
                }
                String title = a.title() == null ? "" : a.title().length() > 300 ? a.title().substring(0, 300) : a.title();
                String store = a.store() == null ? "" : a.store();
                byId.putIfAbsent(a.id(), new Alert(a.id(), title, a.target(), a.anyStore(), store, a.priceWhenSet(), a.createdAt()));
            }
            accounts.replaceAlerts(u.id(), new ArrayList<>(byId.values()));
            return ok(Map.of("alerts", accounts.alerts(u.id())));
        });
    }

    private ResponseEntity<Map<String, Object>> signedIn(int status, User user, boolean remember) {
        String token = accounts.startSession(user.id(), remember ? REMEMBER : SHORT);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("token", token);
        body.put("user", userJson(user));
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(body);
    }

    private ResponseEntity<Map<String, Object>> withUser(String auth, java.util.function.Function<User, ResponseEntity<Map<String, Object>>> then) {
        Optional<User> u = accounts.sessionUser(token(auth));
        return u.isPresent() ? then.apply(u.get()) : fail(401, "signed-out", "Please sign in again.");
    }

    private boolean tooManyFailures(String email) {
        long[] f = failures.get(email);
        if (f == null) return false;
        if (System.currentTimeMillis() - f[1] > FAILURE_WINDOW_MS) {
            failures.remove(email);
            return false;
        }
        return f[0] >= MAX_FAILURES;
    }

    static Map<String, Object> userJson(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", u.name());
        m.put("email", u.email());
        m.put("createdAt", u.createdAt());
        m.put("signedInAt", System.currentTimeMillis());
        return m;
    }

    static String cleanEmail(String email) {
        if (email == null) return null;
        String e = email.trim().toLowerCase(Locale.ROOT);
        return e.length() <= 254 && EMAIL.matcher(e).matches() ? e : null;
    }

    static String token(String auth) {
        if (auth == null || !auth.regionMatches(true, 0, "Bearer ", 0, 7)) return null;
        String t = auth.substring(7).trim();
        return t.isEmpty() ? null : t;
    }

    private static ResponseEntity<Map<String, Object>> ok(Map<String, Object> extra) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.putAll(extra);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    private static ResponseEntity<Map<String, Object>> fail(int status, String code, String message) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Map.of("ok", false, "code", code, "message", message));
    }

    private static ResponseEntity<Map<String, Object>> noDatabase() {
        return fail(503, "no-database", "Accounts aren't switched on: the server has no database.");
    }
}
