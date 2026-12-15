package com.findit;

import com.findit.http.HttpTransport;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

/** Store payloads and a fake HTTP transport shared by the tests. */
final class Samples {
    private Samples() {}

    static final String FK_ENTRY = """
        {"productBaseInfoV1": {
          "productId": "COMTEST123", "title": "ASUS Vivobook 16 Intel Core i5 13th Gen - (16 GB/512 GB SSD/Windows 11 Home) X1605VA", "productBrand": "ASUS",
          "imageUrls": {"200x200": "http://img.example/200.jpg", "800x800": "http://img.example/800.jpg"},
          "maximumRetailPrice": {"amount": 76990}, "flipkartSellingPrice": {"amount": 57990}, "flipkartSpecialPrice": {"amount": 55990},
          "productUrl": "http://dl.flipkart.com/dl/x?affid=me", "inStock": true, "categoryPath": "Computers>Laptops"},
         "categorySpecificInfoV1": {"keySpecs": ["Intel Core i5 Processor (13th Gen)", "16 GB DDR4 RAM", "512 GB SSD", "40.64 cm (16 inch) Display"]}}
        """;

    static final String AMZ_ITEM = """
        {"asin": "B0TEST0001", "detailPageURL": "https://www.amazon.in/dp/B0TEST0001?tag=me-21&linkCode=osi",
         "images": {"primary": {"large": {"url": "https://m.media-amazon.com/images/I/a.jpg"}}, "variants": [{"large": {"url": "https://m.media-amazon.com/images/I/b.jpg"}}]},
         "itemInfo": {"title": {"displayValue": "ASUS Vivobook 16, Intel Core i5-1335U, 16GB, 512GB SSD, 16\\" FHD+, Windows 11 (X1605VA)"},
                      "byLineInfo": {"brand": {"displayValue": "ASUS"}}, "features": {"displayValues": ["1.88 kg"]}},
         "offersV2": {"listings": [
           {"isBuyBoxWinner": false, "price": {"money": {"amount": 59990}}},
           {"isBuyBoxWinner": true, "availability": {"type": "IN_STOCK"}, "price": {"money": {"amount": 56490}, "savingBasis": {"money": {"amount": 76990}}}}]}}
        """;

    /** Answers every call with the given function and records the requests. */
    static class FakeTransport implements HttpTransport {
        final List<Request> calls = new ArrayList<>();
        Function<Request, Response> answer = r -> new Response(500, "");

        @Override
        public synchronized Response send(Request r) {
            calls.add(r);
            return answer.apply(r);
        }
    }
}
