package com.findit.lib;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Pulls comparable specs (RAM, storage, processor...) out of store text: titles, Flipkart key specs,
 * Amazon feature bullets. Stores don't share a spec schema, so this is best effort.
 */
public final class Specs {
    private Specs() {}

    private record Rule(String key, Pattern re, Function<Matcher, String> fmt) {}

    private static Rule rule(String key, String re, Function<Matcher, String> fmt) {
        return new Rule(key, Pattern.compile(re, Pattern.CASE_INSENSITIVE), fmt);
    }

    private static String squash(String s) { return s.replaceAll("\\s+", " "); }

    private static final List<Rule> RULES = List.of(
        rule("RAM", "(\\d{1,3})\\s*GB\\s*(?:LP)?(?:DDR\\dX?\\s*)?(?:Unified\\s*)?(?:RAM|Memory)\\b", m -> m.group(1) + " GB"),
        rule("RAM", "\\b(\\d{1,2})\\s*GB\\s*/\\s*\\d{2,4}\\s*(?:GB|TB)\\b", m -> m.group(1) + " GB"),
        rule("Storage", "(\\d{1,4})\\s*(GB|TB)\\s*(?:PCIe\\s*|NVMe\\s*|M\\.2\\s*)*(SSD|HDD|eMMC|UFS)", m -> m.group(1) + " " + m.group(2).toUpperCase() + " " + m.group(3).toUpperCase()),
        rule("Storage", "\\b\\d{1,2}\\s*GB\\s*/\\s*(\\d{2,4})\\s*(GB|TB)\\b", m -> m.group(1) + " " + m.group(2).toUpperCase()),
        rule("Storage", "(\\d{2,4})\\s*(GB|TB)\\s*(?:ROM|Storage)\\b", m -> m.group(1) + " " + m.group(2).toUpperCase()),
        rule("Processor", "\\b(Apple\\s*M\\d(?:\\s*(?:Pro|Max|Ultra))?)\\b", m -> squash(m.group(1))),
        rule("Processor", "\\b(?:Intel\\s*)?(Core\\s*(?:Ultra\\s*)?i?[3579](?:[-\\s]\\d{4,5}[A-Z]{0,2})?)\\b", m -> "Intel " + squash(m.group(1))),
        rule("Processor", "\\b(?:AMD\\s*)?(Ryzen\\s*[3579](?:\\s*\\d{4}[A-Z]{0,2})?)\\b", m -> "AMD " + squash(m.group(1))),
        rule("Processor", "\\b(Snapdragon\\s*X\\s*(?:Elite|Plus)?)\\b", m -> m.group(1)),
        rule("Chipset", "\\b(Snapdragon\\s*(?:\\d{3}\\w?|\\d\\+?\\s*(?:s\\s*)?(?:Gen\\s*\\d)?)|Dimensity\\s*\\d{3,4}\\w*|Exynos\\s*\\d{3,4}|A1\\d\\s*(?:Bionic|Pro)?|Tensor\\s*G\\d)\\b", m -> m.group(1).trim()),
        rule("GPU", "\\b((?:NVIDIA\\s*)?(?:GeForce\\s*)?RTX\\s*\\d{4}\\w*)", m -> squash(m.group(1).replaceAll("(?i)NVIDIA\\s*GeForce\\s*", ""))),
        rule("Display", "(\\d{1,2}(?:\\.\\d{1,2})?)\\s*(?:-?inch|in\\b|\")", m -> m.group(1) + "\""),
        rule("Weight", "(\\d(?:\\.\\d{1,2})?)\\s*kg\\b", m -> m.group(1) + " kg"),
        rule("Battery", "(\\d{1,2})\\s*(?:hrs?|hours?)\\s*(?:of\\s*)?(?:battery|playback|playtime)", m -> "Up to " + m.group(1) + " h"),
        rule("Noise Cancelling", "\\b(ANC|active noise cancell?ation|noise cancell?ing)\\b", m -> "Yes"));

    private static final Pattern EARBUDS = Pattern.compile("\\b(earbuds?|tws|in-ear|airpods)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern OVER_EAR = Pattern.compile("\\bover-ear\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern ON_EAR = Pattern.compile("\\bon-ear\\b", Pattern.CASE_INSENSITIVE);

    public static Map<String, String> extract(List<String> texts, String category) {
        String text = texts.stream().filter(Objects::nonNull).filter(s -> !s.isEmpty()).collect(Collectors.joining(" \n "));
        Map<String, String> specs = new LinkedHashMap<>();
        for (Rule r : RULES) {
            if (specs.containsKey(r.key())) continue;
            Matcher m = r.re().matcher(text);
            if (m.find()) specs.put(r.key(), r.fmt().apply(m));
        }
        if (!"laptops".equals(category)) { specs.remove("Processor"); specs.remove("GPU"); }
        if (!"smartphones".equals(category)) specs.remove("Chipset");
        if ("laptops".equals(category) && !specs.containsKey("GPU") && specs.containsKey("Processor")) specs.put("GPU", "Integrated");
        if (!"audio".equals(category)) {
            specs.remove("Noise Cancelling");
        } else {
            specs.remove("RAM"); specs.remove("Storage"); specs.remove("Display");
            specs.put("Type", EARBUDS.matcher(text).find() ? "Earbuds" : OVER_EAR.matcher(text).find() ? "Over-ear" : ON_EAR.matcher(text).find() ? "On-ear" : "Headphones");
        }
        return specs;
    }

    private static final Pattern LAPTOP = Pattern.compile("\\b(laptop|notebook|macbook|chromebook|ultrabook|thinkpad|vivobook|zenbook|ideapad|inspiron|pavilion|legion|victus|nitro|aspire)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern AUDIO = Pattern.compile("\\b(headphones?|earbuds?|earphones?|tws|airpods|neckband|headset|speaker)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PHONE = Pattern.compile("\\b(smartphone|mobile|phone|iphone|galaxy\\s*[asmz]\\d|pixel\\s*\\d|redmi|oneplus\\s*\\d|5g)\\b", Pattern.CASE_INSENSITIVE);

    /** laptops | smartphones | audio | null. Audio is checked before phones ("headphones" contains "phone"). */
    public static String classify(String text) {
        if (text == null) return null;
        if (LAPTOP.matcher(text).find()) return "laptops";
        if (AUDIO.matcher(text).find()) return "audio";
        if (PHONE.matcher(text).find()) return "smartphones";
        return null;
    }
}
