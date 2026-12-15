package com.findit.http;

import java.util.Map;

/** The one place the server talks to the store APIs. Swapped for a fake in tests. */
public interface HttpTransport {
    record Request(String method, String url, Map<String, String> headers, String body) {}
    record Response(int status, String body) {}

    Response send(Request request) throws Exception;
}
