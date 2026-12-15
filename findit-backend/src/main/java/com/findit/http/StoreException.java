package com.findit.http;

/** A store API answered with an error status. */
public class StoreException extends RuntimeException {
    private final int status;
    private final String body;

    public StoreException(int status, String body) {
        super("HTTP " + status);
        this.status = status;
        this.body = body == null ? "" : body;
    }

    public int status() { return status; }
    public String body() { return body; }
}
