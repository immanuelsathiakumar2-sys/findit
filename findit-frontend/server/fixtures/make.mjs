// Generates SAMPLE store API responses (made-up prices, no images) used by FINDIT_FIXTURES=1 and the tests.
import { writeFileSync } from 'node:fs';
const P = [
  // [title, brand, category, fkPrice, fkMrp, amzPrice, amzBasis, specs[]]
  ['Apple MacBook Air M3 (16 GB/512 GB SSD/macOS Sonoma) MXCU3HN/A', 'Apple', 'laptop', 114990, 134900, 113990, 134900, ['Apple M3 Processor', '16 GB Unified Memory RAM', '512 GB SSD', '34.54 cm (13.6 inch) Display', '1.24 kg']],
  ['ASUS Vivobook 16 Intel Core i5 13th Gen 1335U - (16 GB/512 GB SSD/Windows 11 Home) X1605VA-MB541WS Thin and Light Laptop', 'ASUS', 'laptop', 55990, 76990, 56490, 76990, ['Intel Core i5 Processor (13th Gen)', '16 GB DDR4 RAM', '512 GB SSD', '40.64 cm (16 inch) Display', '1.88 kg']],
  ['Lenovo LOQ Intel Core i7 13th Gen 13650HX - (16 GB/512 GB SSD/Windows 11 Home/6 GB Graphics/NVIDIA GeForce RTX 4050) Gaming Laptop', 'Lenovo', 'laptop', 89990, 124990, null, null, ['Intel Core i7 Processor (13th Gen)', '16 GB DDR5 RAM', '512 GB SSD', 'NVIDIA GeForce RTX 4050', '39.62 cm (15.6 inch) Display', '2.4 kg']],
  ['HP 15s Intel Core i3 12th Gen 1215U - (8 GB/512 GB SSD/Windows 11 Home) fy5003TU Thin and Light Laptop', 'HP', 'laptop', null, null, 38990, 52624, ['Intel Core i3 Processor (12th Gen)', '8 GB DDR4 RAM', '512 GB SSD', '39.62 cm (15.6 inch) Display', '1.69 kg']],
  ['Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12 GB RAM, 256 GB Storage)', 'Samsung', 'phone', 109999, 131999, 108999, 134999, ['12 GB RAM | 256 GB ROM', '17.27 cm (6.8 inch) Display', 'Snapdragon 8 Gen 3 Processor']],
  ['Apple iPhone 16 (Black, 128 GB)', 'Apple', 'phone', 69900, 79900, 70900, 79900, ['128 GB ROM', '15.49 cm (6.1 inch) Display', 'A18 Chip Processor']],
  ['Sony WH-1000XM5 Wireless Active Noise Cancelling Over-Ear Headphones with 30 Hours Battery', 'Sony', 'audio', 26990, 34990, 25990, 34990, ['Over-ear', 'Active noise cancellation', '30 hours battery']],
  ['boAt Airdopes 141 TWS Earbuds with 42 Hours Playback, ENx Tech', 'boAt', 'audio', 1099, 4490, 999, 4490, ['In-ear', '42 hours playback']],
];
const fk = { productInfoList: [] };
const amz = { searchResult: { items: [], totalResultCount: 0 } };
P.forEach(([title, brand, kind, fp, fm, ap, ab, specs], i) => {
  if (fp) fk.productInfoList.push({
    productBaseInfoV1: {
      productId: `SAMPLE${String(i).padStart(10, '0')}`, title, productBrand: brand, productDescription: '', inStock: true,
      categoryPath: kind === 'laptop' ? 'Computers>Laptops' : kind === 'phone' ? 'Mobiles>Smartphones' : 'Audio>Headphones',
      imageUrls: {}, maximumRetailPrice: { amount: fm, currency: 'INR' }, flipkartSellingPrice: { amount: fp + 1000, currency: 'INR' },
      flipkartSpecialPrice: { amount: fp, currency: 'INR' }, productUrl: `https://www.flipkart.com/sample/p/sample${i}?affid=SAMPLE`,
    },
    categorySpecificInfoV1: { keySpecs: specs },
  });
  if (ap) amz.searchResult.items.push({
    asin: `B0SAMPLE${String(i).padStart(2, '0')}`, detailPageURL: `https://www.amazon.in/dp/B0SAMPLE${String(i).padStart(2, '0')}?tag=sample-21&linkCode=osi`,
    images: {},
    itemInfo: { title: { displayValue: title.replace(/ - \(/, ' (') }, byLineInfo: { brand: { displayValue: brand } }, features: { displayValues: specs },
      classifications: { productGroup: { displayValue: kind === 'laptop' ? 'Personal Computer' : kind === 'phone' ? 'Wireless' : 'Electronics' } } },
    offersV2: { listings: [{ isBuyBoxWinner: true, availability: { type: 'IN_STOCK' }, price: { money: { amount: ap, currency: 'INR', displayAmount: `₹${ap}` }, savingBasis: { money: { amount: ab, currency: 'INR' } } } }] },
  });
});
amz.searchResult.totalResultCount = amz.searchResult.items.length;
writeFileSync(new URL('./flipkart-search.sample.json', import.meta.url), JSON.stringify(fk, null, 1));
writeFileSync(new URL('./amazon-search.sample.json', import.meta.url), JSON.stringify(amz, null, 1));
