package com.findit.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * The website uses real paths (/search, /product/abc...), so when the built site is served from here
 * a reload or a shared link on one of those pages gets index.html, and the React router takes over.
 */
@Controller
public class SiteController {
    @GetMapping({"/search", "/deals", "/alerts", "/account", "/login", "/about", "/how-it-works", "/disclosure", "/privacy", "/product/{id}"})
    public String page() {
        return "forward:/index.html";
    }
}
