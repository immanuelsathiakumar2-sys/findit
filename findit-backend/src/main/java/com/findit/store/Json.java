package com.findit.store;

import tools.jackson.databind.JsonNode;

/** Null-safe readers for store JSON, which is loosely typed (numbers sometimes arrive as strings). */
final class Json {
    private Json() {}

    static String str(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return null;
        if (n.isString()) return n.stringValue();
        if (n.isNumber() || n.isBoolean()) return n.asString();
        return null;
    }

    static Double num(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return null;
        if (n.isNumber()) return n.doubleValue();
        if (n.isString()) {
            try { return Double.parseDouble(n.stringValue().trim()); } catch (NumberFormatException e) { return null; }
        }
        return null;
    }

    static boolean present(String s) { return s != null && !s.isEmpty(); }
}
