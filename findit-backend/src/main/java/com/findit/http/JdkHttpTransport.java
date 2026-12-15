package com.findit.http;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/** java.net.http client with an 8 second timeout per call. */
public class JdkHttpTransport implements HttpTransport {
    private static final Duration TIMEOUT = Duration.ofSeconds(8);
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(TIMEOUT).followRedirects(HttpClient.Redirect.NORMAL).build();

    @Override
    public Response send(Request r) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(r.url())).timeout(TIMEOUT);
        r.headers().forEach(b::header);
        b.method(r.method(), r.body() == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(r.body()));
        HttpResponse<String> res = client.send(b.build(), HttpResponse.BodyHandlers.ofString());
        return new Response(res.statusCode(), res.body());
    }
}
