package com.findit.http;

import java.util.Map;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Sends a request, parses the JSON answer and turns error statuses into {@link StoreException}. */
public class JsonHttp {
    private final HttpTransport transport;
    private final JsonMapper json;

    public JsonHttp(HttpTransport transport, JsonMapper json) {
        this.transport = transport;
        this.json = json;
    }

    public JsonNode send(String method, String url, Map<String, String> headers, String body) throws Exception {
        HttpTransport.Response res = transport.send(new HttpTransport.Request(method, url, headers, body));
        if (res.status() < 200 || res.status() >= 300) throw new StoreException(res.status(), res.body());
        String text = res.body();
        if (text == null || text.isBlank()) return json.createObjectNode();
        try {
            return json.readTree(text);
        } catch (Exception e) {
            return json.createObjectNode().put("raw", text.substring(0, Math.min(300, text.length())));
        }
    }

    public JsonMapper mapper() { return json; }
}
