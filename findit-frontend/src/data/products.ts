import { PRODUCT_IMAGES } from './productImages';
import { buildReviews } from './reviews';
import type {
  CategoryId,
  CategoryMeta,
  PricePoint,
  Product,
  ProductKind,
  ResultCategory,
  Sentiment,
  StoreId,
  TagId,
} from '../types';

interface RawOffer {
  store: StoreId;
  price: number;
  mrp: number;
  delivery?: string;
}

interface RawProductInput {
  id: string;
  screen?: string;
  title: string;
  color: [string, string];
  specs: Record<string, string>;
  rating: number;
  reviewCount: number;
  match: number;
  sentiment: Sentiment;
  tags: TagId[];
  offers: RawOffer[];
}

interface RawProduct extends RawProductInput {
  category: Exclude<CategoryId, 'electronics'>;
  kind: ProductKind;
}

function rng(seed: string): () => number {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function history(id: string, current: number, drop: boolean): PricePoint[] {
  const r = rng(id);
  const days = 90;
  const start = current * (1 + (drop ? 0.1 + r() * 0.08 : 0.02 + r() * 0.05));
  const out: PricePoint[] = [];
  let noise = 0;
  let sale = 0;
  for (let i = days; i >= 0; i--) {
    const t = (days - i) / days;
    const trend = start + ((current - start) * Math.round(t * 6)) / 6;
    noise = noise * 0.7 + (r() - 0.5) * current * 0.006;
    if (!sale && r() > 0.965) sale = 3 + Math.floor(r() * 4);
    const dip = sale ? current * 0.045 : 0;
    if (sale) sale--;
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ date: d.toISOString().slice(0, 10), price: Math.round((trend + noise - dip) / 10) * 10 });
  }
  out[out.length - 1].price = current;
  return out;
}

const L = (o: RawProductInput): RawProduct => ({ category: 'laptops', kind: 'laptop', ...o });
const P = (o: RawProductInput): RawProduct => ({ category: 'smartphones', kind: 'phone', ...o });
const A = (o: RawProductInput): RawProduct => ({ category: 'audio', kind: 'audio', ...o });

const RAW: RawProduct[] = [
  L({
    id: 'mbair-m3-13',
    screen: '#5b4bb3',
    title: 'Apple MacBook Air 13" (M3, 2024)',
    color: ['#C9D6E3', '#6E8BA8'],
    specs: {
      Brand: 'Apple',
      RAM: '16 GB',
      Processor: 'Apple M3',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '13.6" Liquid Retina',
      Weight: '1.24 kg',
      Battery: 'Up to 18 h',
    },
    rating: 4.8,
    reviewCount: 18420,
    match: 99,
    sentiment: {
      positive: 96,
      verdict: 'Praised for battery life',
      pros: ['All-day battery', 'Silent fanless design', 'Sharp display'],
      cons: ['Only one external display lid-open', 'Pricey upgrades'],
    },
    tags: ['highest-rated', 'verified'],
    offers: [
      { store: 'amazon', price: 114990, mrp: 134900, delivery: 'Tomorrow' },
      { store: 'croma', price: 116490, mrp: 134900, delivery: '2 days' },
      { store: 'flipkart', price: 117999, mrp: 134900, delivery: '3 days' },
    ],
  }),
  L({
    id: 'asus-vivobook-16',
    title: 'ASUS Vivobook 16 (Core i5-1335U)',
    color: ['#D9DDE3', '#7A8594'],
    specs: {
      Brand: 'ASUS',
      RAM: '16 GB',
      Processor: 'Intel Core i5',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '16" FHD+',
      Weight: '1.88 kg',
      Battery: 'Up to 7 h',
    },
    rating: 4.3,
    reviewCount: 9210,
    match: 94,
    sentiment: {
      positive: 88,
      verdict: 'Praised for value for money',
      pros: ['Big screen', 'Great price', 'Backlit keyboard'],
      cons: ['Average battery', 'Plastic build'],
    },
    tags: ['best-value', 'price-drop', 'verified'],
    offers: [
      { store: 'flipkart', price: 52990, mrp: 70990, delivery: 'Tomorrow' },
      { store: 'amazon', price: 54490, mrp: 70990, delivery: 'Tomorrow' },
      { store: 'croma', price: 56990, mrp: 70990, delivery: '3 days' },
    ],
  }),
  L({
    id: 'hp-victus-15',
    screen: '#0f8a6a',
    title: 'HP Victus 15 Gaming (Ryzen 5 7535HS, RTX 3050)',
    color: ['#2B3442', '#0E1219'],
    specs: {
      Brand: 'HP',
      RAM: '16 GB',
      Processor: 'AMD Ryzen 5',
      Storage: '512 GB SSD',
      GPU: 'NVIDIA RTX 3050',
      Display: '15.6" FHD 144Hz',
      Weight: '2.29 kg',
      Battery: 'Up to 6 h',
    },
    rating: 4.4,
    reviewCount: 12880,
    match: 92,
    sentiment: {
      positive: 89,
      verdict: 'Praised for 1080p gaming performance',
      pros: ['Solid FPS', '144Hz panel', 'Upgradeable RAM'],
      cons: ['Gets warm', 'Heavy'],
    },
    tags: ['best-value', 'verified'],
    offers: [
      { store: 'amazon', price: 61990, mrp: 78446, delivery: '2 days' },
      { store: 'flipkart', price: 62490, mrp: 78446, delivery: 'Tomorrow' },
      { store: 'bestbuy', price: 64990, mrp: 78446, delivery: '5 days' },
    ],
  }),
  L({
    id: 'dell-xps-14',
    screen: '#b5532f',
    title: 'Dell XPS 14 (Core Ultra 7 155H, OLED)',
    color: ['#E7E3DD', '#8C857B'],
    specs: {
      Brand: 'Dell',
      RAM: '32 GB',
      Processor: 'Intel Core Ultra 7',
      Storage: '1 TB SSD',
      GPU: 'NVIDIA RTX 4050',
      Display: '14.5" 3.2K OLED',
      Weight: '1.68 kg',
      Battery: 'Up to 12 h',
    },
    rating: 4.5,
    reviewCount: 2310,
    match: 90,
    sentiment: {
      positive: 91,
      verdict: 'Praised for OLED display & build',
      pros: ['Stunning OLED', 'Premium aluminium', 'Great speakers'],
      cons: ['Haptic touch row divisive', 'Expensive'],
    },
    tags: ['highest-rated'],
    offers: [
      { store: 'bestbuy', price: 189990, mrp: 219990, delivery: '4 days' },
      { store: 'amazon', price: 194990, mrp: 219990, delivery: '2 days' },
      { store: 'croma', price: 199990, mrp: 219990, delivery: '3 days' },
    ],
  }),
  L({
    id: 'lenovo-ideapad-slim5',
    title: 'Lenovo IdeaPad Slim 5 (Ryzen 7 8845HS)',
    color: ['#C5CBD3', '#5B6573'],
    specs: {
      Brand: 'Lenovo',
      RAM: '16 GB',
      Processor: 'AMD Ryzen 7',
      Storage: '1 TB SSD',
      GPU: 'Integrated',
      Display: '14" 2.2K',
      Weight: '1.46 kg',
      Battery: 'Up to 14 h',
    },
    rating: 4.5,
    reviewCount: 7604,
    match: 91,
    sentiment: {
      positive: 93,
      verdict: 'Praised for performance per rupee',
      pros: ['Fast Ryzen 7', '1 TB storage', 'Light'],
      cons: ['Glossy-ish screen', 'Soldered RAM'],
    },
    tags: ['best-value', 'highest-rated', 'price-drop', 'verified'],
    offers: [
      { store: 'amazon', price: 67990, mrp: 89890, delivery: 'Tomorrow' },
      { store: 'flipkart', price: 68490, mrp: 89890, delivery: '2 days' },
      { store: 'croma', price: 71990, mrp: 89890, delivery: '3 days' },
    ],
  }),
  L({
    id: 'acer-aspire-lite',
    title: 'Acer Aspire Lite (Core i3-1215U)',
    color: ['#D3D6DA', '#8B9097'],
    specs: {
      Brand: 'Acer',
      RAM: '8 GB',
      Processor: 'Intel Core i3',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '15.6" FHD',
      Weight: '1.59 kg',
      Battery: 'Up to 6 h',
    },
    rating: 4.0,
    reviewCount: 15420,
    match: 84,
    sentiment: {
      positive: 79,
      verdict: 'Praised for low price, mixed on speed',
      pros: ['Affordable', 'Metal lid'],
      cons: ['8 GB RAM feels tight', 'Dim display'],
    },
    tags: ['best-value', 'price-drop'],
    offers: [
      { store: 'flipkart', price: 30990, mrp: 47999, delivery: 'Tomorrow' },
      { store: 'amazon', price: 31490, mrp: 47999, delivery: '2 days' },
      { store: 'walmart', price: 33990, mrp: 47999, delivery: '7 days' },
    ],
  }),
  L({
    id: 'asus-rog-g14',
    screen: '#b02a4f',
    title: 'ASUS ROG Zephyrus G14 (Ryzen 9, RTX 4070)',
    color: ['#3A3F47', '#15181C'],
    specs: {
      Brand: 'ASUS',
      RAM: '32 GB',
      Processor: 'AMD Ryzen 9',
      Storage: '1 TB SSD',
      GPU: 'NVIDIA RTX 4070',
      Display: '14" 3K OLED 120Hz',
      Weight: '1.50 kg',
      Battery: 'Up to 10 h',
    },
    rating: 4.7,
    reviewCount: 3988,
    match: 88,
    sentiment: {
      positive: 94,
      verdict: 'Praised for power in a thin chassis',
      pros: ['Desktop-class GPU', 'OLED 120Hz', 'Portable'],
      cons: ['Fan noise under load', 'Premium price'],
    },
    tags: ['highest-rated', 'verified'],
    offers: [
      { store: 'croma', price: 184990, mrp: 219990, delivery: '2 days' },
      { store: 'amazon', price: 186990, mrp: 219990, delivery: 'Tomorrow' },
      { store: 'bestbuy', price: 189990, mrp: 219990, delivery: '5 days' },
    ],
  }),
  L({
    id: 'hp-pavilion-plus-14',
    title: 'HP Pavilion Plus 14 (Core Ultra 5, OLED)',
    color: ['#E0D7CF', '#8D7F72'],
    specs: {
      Brand: 'HP',
      RAM: '16 GB',
      Processor: 'Intel Core Ultra 5',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '14" 2.8K OLED',
      Weight: '1.44 kg',
      Battery: 'Up to 10 h',
    },
    rating: 4.3,
    reviewCount: 1874,
    match: 86,
    sentiment: {
      positive: 87,
      verdict: 'Praised for display, mixed on thermals',
      pros: ['OLED panel', '5MP webcam'],
      cons: ['Runs warm', 'Bloatware'],
    },
    tags: ['price-drop'],
    offers: [
      { store: 'amazon', price: 78990, mrp: 96224, delivery: '2 days' },
      { store: 'flipkart', price: 79990, mrp: 96224, delivery: '2 days' },
    ],
  }),
  L({
    id: 'mbpro-m4-14',
    screen: '#6b3fa0',
    title: 'Apple MacBook Pro 14" (M4 Pro)',
    color: ['#3B3D42', '#1A1B1E'],
    specs: {
      Brand: 'Apple',
      RAM: '24 GB',
      Processor: 'Apple M4 Pro',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '14.2" XDR',
      Weight: '1.60 kg',
      Battery: 'Up to 22 h',
    },
    rating: 4.9,
    reviewCount: 4120,
    match: 87,
    sentiment: {
      positive: 97,
      verdict: 'Praised for battery life & XDR screen',
      pros: ['Class-leading battery', 'Mini-LED XDR', 'Ports galore'],
      cons: ['Expensive', 'Heavier than Air'],
    },
    tags: ['highest-rated', 'verified'],
    offers: [
      { store: 'croma', price: 189900, mrp: 199900, delivery: 'Tomorrow' },
      { store: 'amazon', price: 191900, mrp: 199900, delivery: 'Tomorrow' },
      { store: 'flipkart', price: 193990, mrp: 199900, delivery: '2 days' },
    ],
  }),
  L({
    id: 'lenovo-legion-5',
    screen: '#1f6fb2',
    title: 'Lenovo Legion 5i (Core i7-14650HX, RTX 4060)',
    color: ['#4B5563', '#1F2937'],
    specs: {
      Brand: 'Lenovo',
      RAM: '16 GB',
      Processor: 'Intel Core i7',
      Storage: '1 TB SSD',
      GPU: 'NVIDIA RTX 4060',
      Display: '16" WQXGA 165Hz',
      Weight: '2.40 kg',
      Battery: 'Up to 6 h',
    },
    rating: 4.6,
    reviewCount: 5530,
    match: 89,
    sentiment: {
      positive: 92,
      verdict: 'Praised for cooling & keyboard',
      pros: ['Excellent thermals', 'Great keyboard', '165Hz'],
      cons: ['Bulky charger', 'Short battery'],
    },
    tags: ['highest-rated', 'price-drop', 'verified'],
    offers: [
      { store: 'flipkart', price: 124990, mrp: 155890, delivery: 'Tomorrow' },
      { store: 'amazon', price: 126490, mrp: 155890, delivery: '2 days' },
      { store: 'bestbuy', price: 129990, mrp: 155890, delivery: '5 days' },
    ],
  }),
  L({
    id: 'dell-inspiron-15',
    title: 'Dell Inspiron 15 3530 (Core i5-1334U)',
    color: ['#1E2A3A', '#0B1320'],
    specs: {
      Brand: 'Dell',
      RAM: '8 GB',
      Processor: 'Intel Core i5',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '15.6" FHD 120Hz',
      Weight: '1.62 kg',
      Battery: 'Up to 7 h',
    },
    rating: 4.1,
    reviewCount: 6730,
    match: 85,
    sentiment: {
      positive: 82,
      verdict: 'Praised for reliability',
      pros: ['Dependable', '120Hz screen'],
      cons: ['Upgrade RAM early', 'Plain design'],
    },
    tags: ['verified'],
    offers: [
      { store: 'amazon', price: 49990, mrp: 66892, delivery: 'Tomorrow' },
      { store: 'walmart', price: 51990, mrp: 66892, delivery: '6 days' },
      { store: 'croma', price: 52490, mrp: 66892, delivery: '2 days' },
    ],
  }),
  L({
    id: 'samsung-galaxy-book4',
    screen: '#3d5ab8',
    title: 'Samsung Galaxy Book4 (Core 5 120U)',
    color: ['#BFC5CC', '#69717B'],
    specs: {
      Brand: 'Samsung',
      RAM: '16 GB',
      Processor: 'Intel Core 5',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '15.6" FHD',
      Weight: '1.55 kg',
      Battery: 'Up to 10 h',
    },
    rating: 4.2,
    reviewCount: 2140,
    match: 83,
    sentiment: {
      positive: 85,
      verdict: 'Praised for Galaxy ecosystem features',
      pros: ['Phone integration', 'Slim'],
      cons: ['Average speakers'],
    },
    tags: ['price-drop'],
    offers: [
      { store: 'flipkart', price: 58990, mrp: 82999, delivery: '2 days' },
      { store: 'amazon', price: 60990, mrp: 82999, delivery: 'Tomorrow' },
    ],
  }),
  L({
    id: 'msi-thin-gf63',
    title: 'MSI Thin GF63 (Core i5-12450H, RTX 2050)',
    color: ['#2A2E33', '#101215'],
    specs: {
      Brand: 'MSI',
      RAM: '8 GB',
      Processor: 'Intel Core i5',
      Storage: '512 GB SSD',
      GPU: 'NVIDIA RTX 2050',
      Display: '15.6" FHD 144Hz',
      Weight: '1.86 kg',
      Battery: 'Up to 5 h',
    },
    rating: 3.9,
    reviewCount: 8820,
    match: 80,
    sentiment: {
      positive: 74,
      verdict: 'Mixed: cheap entry to gaming, weak battery',
      pros: ['Low price for a GPU laptop'],
      cons: ['Poor battery', '8 GB RAM'],
    },
    tags: ['best-value'],
    offers: [
      { store: 'amazon', price: 44990, mrp: 62990, delivery: '2 days' },
      { store: 'flipkart', price: 45490, mrp: 62990, delivery: '2 days' },
      { store: 'walmart', price: 47990, mrp: 62990, delivery: '7 days' },
    ],
  }),
  L({
    id: 'ms-surface-laptop-7',
    screen: '#2b78c4',
    title: 'Microsoft Surface Laptop 7 (Snapdragon X Elite)',
    color: ['#D8D2C8', '#9D9384'],
    specs: {
      Brand: 'Microsoft',
      RAM: '16 GB',
      Processor: 'Snapdragon X Elite',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '13.8" PixelSense 120Hz',
      Weight: '1.34 kg',
      Battery: 'Up to 20 h',
    },
    rating: 4.4,
    reviewCount: 980,
    match: 82,
    sentiment: {
      positive: 86,
      verdict: 'Praised for battery, some app-compat gripes',
      pros: ['Huge battery life', 'Great touchscreen'],
      cons: ['Some x86 apps lag'],
    },
    tags: [],
    offers: [
      { store: 'bestbuy', price: 129990, mrp: 149999, delivery: '4 days' },
      { store: 'amazon', price: 134990, mrp: 149999, delivery: '2 days' },
    ],
  }),
  L({
    id: 'acer-nitro-v15',
    screen: '#2f8f3a',
    title: 'Acer Nitro V 15 (Core i5-13420H, RTX 4050)',
    color: ['#30343A', '#121417'],
    specs: {
      Brand: 'Acer',
      RAM: '16 GB',
      Processor: 'Intel Core i5',
      Storage: '512 GB SSD',
      GPU: 'NVIDIA RTX 4050',
      Display: '15.6" FHD 144Hz',
      Weight: '2.10 kg',
      Battery: 'Up to 6 h',
    },
    rating: 4.3,
    reviewCount: 6402,
    match: 87,
    sentiment: {
      positive: 88,
      verdict: 'Praised for RTX 4050 at this price',
      pros: ['Strong GPU value', 'Easy upgrades'],
      cons: ['Dim panel', 'Loud fans'],
    },
    tags: ['best-value', 'price-drop', 'verified'],
    offers: [
      { store: 'flipkart', price: 69990, mrp: 99999, delivery: 'Tomorrow' },
      { store: 'amazon', price: 71990, mrp: 99999, delivery: 'Tomorrow' },
      { store: 'croma', price: 73490, mrp: 99999, delivery: '2 days' },
    ],
  }),
  L({
    id: 'lenovo-thinkpad-e14',
    title: 'Lenovo ThinkPad E14 Gen 5 (Core i7-1355U)',
    color: ['#26282B', '#0D0E10'],
    specs: {
      Brand: 'Lenovo',
      RAM: '16 GB',
      Processor: 'Intel Core i7',
      Storage: '512 GB SSD',
      GPU: 'Integrated',
      Display: '14" WUXGA',
      Weight: '1.41 kg',
      Battery: 'Up to 9 h',
    },
    rating: 4.4,
    reviewCount: 3310,
    match: 85,
    sentiment: {
      positive: 90,
      verdict: 'Praised for keyboard & durability',
      pros: ['Best-in-class keyboard', 'MIL-STD tested'],
      cons: ['Basic speakers'],
    },
    tags: ['verified'],
    offers: [
      { store: 'amazon', price: 82990, mrp: 104890, delivery: '2 days' },
      { store: 'croma', price: 84990, mrp: 104890, delivery: '3 days' },
      { store: 'walmart', price: 86490, mrp: 104890, delivery: '6 days' },
    ],
  }),

  // ---- Smartphones ----
  P({
    id: 'galaxy-s24-ultra',
    title: 'Samsung Galaxy S24 Ultra (12GB | 256GB)',
    color: ['#3D4A3F', '#1A221C'],
    specs: {
      Brand: 'Samsung',
      RAM: '12 GB',
      Storage: '256 GB',
      Chipset: 'Snapdragon 8 Gen 3',
      Display: '6.8" QHD+ 120Hz',
      Battery: '5000 mAh',
    },
    rating: 4.7,
    reviewCount: 21450,
    match: 96,
    sentiment: {
      positive: 94,
      verdict: 'Praised for 200MP camera & S Pen',
      pros: ['Camera zoom', 'S Pen', '7 yrs updates'],
      cons: ['Heavy', 'Pricey'],
    },
    tags: ['highest-rated', 'price-drop', 'verified'],
    offers: [
      { store: 'amazon', price: 104999, mrp: 131999, delivery: 'Tomorrow' },
      { store: 'flipkart', price: 105999, mrp: 131999, delivery: 'Tomorrow' },
      { store: 'croma', price: 109999, mrp: 131999, delivery: '2 days' },
    ],
  }),
  P({
    id: 'iphone-16',
    title: 'Apple iPhone 16 (128GB)',
    color: ['#A9C4D9', '#4E6B83'],
    specs: {
      Brand: 'Apple',
      RAM: '8 GB',
      Storage: '128 GB',
      Chipset: 'A18',
      Display: '6.1" OLED 60Hz',
      Battery: '3561 mAh',
    },
    rating: 4.6,
    reviewCount: 30110,
    match: 95,
    sentiment: {
      positive: 92,
      verdict: 'Praised for camera & smoothness',
      pros: ['Camera Control', 'Great video'],
      cons: ['60Hz display'],
    },
    tags: ['highest-rated', 'verified'],
    offers: [
      { store: 'flipkart', price: 69999, mrp: 79900, delivery: 'Tomorrow' },
      { store: 'amazon', price: 71499, mrp: 79900, delivery: 'Tomorrow' },
      { store: 'croma', price: 72990, mrp: 79900, delivery: '2 days' },
    ],
  }),
  P({
    id: 'pixel-9',
    title: 'Google Pixel 9 (12GB | 256GB)',
    color: ['#E6D9C9', '#9E8C76'],
    specs: {
      Brand: 'Google',
      RAM: '12 GB',
      Storage: '256 GB',
      Chipset: 'Tensor G4',
      Display: '6.3" OLED 120Hz',
      Battery: '4700 mAh',
    },
    rating: 4.4,
    reviewCount: 5220,
    match: 90,
    sentiment: {
      positive: 89,
      verdict: 'Praised for AI features & photos',
      pros: ['Best-in-class photos', 'Clean Android'],
      cons: ['Runs warm'],
    },
    tags: ['price-drop'],
    offers: [
      { store: 'flipkart', price: 64999, mrp: 79999, delivery: '2 days' },
      { store: 'amazon', price: 66999, mrp: 79999, delivery: '2 days' },
    ],
  }),
  P({
    id: 'redmi-note-14-pro',
    title: 'Redmi Note 14 Pro 5G (8GB | 256GB)',
    color: ['#6E5A9E', '#2F2550'],
    specs: {
      Brand: 'Xiaomi',
      RAM: '8 GB',
      Storage: '256 GB',
      Chipset: 'Dimensity 7300 Ultra',
      Display: '6.67" AMOLED 120Hz',
      Battery: '5500 mAh',
    },
    rating: 4.2,
    reviewCount: 41280,
    match: 88,
    sentiment: {
      positive: 84,
      verdict: 'Praised for value and battery',
      pros: ['Huge battery', 'Bright AMOLED'],
      cons: ['Bloatware'],
    },
    tags: ['best-value', 'verified'],
    offers: [
      { store: 'amazon', price: 23999, mrp: 28999, delivery: 'Tomorrow' },
      { store: 'flipkart', price: 24499, mrp: 28999, delivery: 'Tomorrow' },
    ],
  }),

  // ---- Audio ----
  A({
    id: 'sony-wh1000xm5',
    title: 'Sony WH-1000XM5 Wireless ANC Headphones',
    color: ['#2E2E30', '#0F0F10'],
    specs: {
      Brand: 'Sony',
      Type: 'Over-ear',
      'Noise Cancelling': 'Yes',
      Battery: '30 h',
      Connectivity: 'Bluetooth 5.2',
    },
    rating: 4.6,
    reviewCount: 25640,
    match: 95,
    sentiment: {
      positive: 93,
      verdict: 'Praised for best-in-class ANC',
      pros: ['Excellent ANC', 'Comfort'],
      cons: ['Does not fold'],
    },
    tags: ['highest-rated', 'price-drop', 'verified'],
    offers: [
      { store: 'amazon', price: 26990, mrp: 34990, delivery: 'Tomorrow' },
      { store: 'croma', price: 27990, mrp: 34990, delivery: '2 days' },
      { store: 'flipkart', price: 28490, mrp: 34990, delivery: '2 days' },
    ],
  }),
  A({
    id: 'airpods-pro-2',
    title: 'Apple AirPods Pro (2nd gen, USB-C)',
    color: ['#F2F2F2', '#BDBDBD'],
    specs: {
      Brand: 'Apple',
      Type: 'In-ear',
      'Noise Cancelling': 'Yes',
      Battery: '6 h (30 h case)',
      Connectivity: 'Bluetooth 5.3',
    },
    rating: 4.7,
    reviewCount: 38200,
    match: 93,
    sentiment: {
      positive: 95,
      verdict: 'Praised for ANC & transparency mode',
      pros: ['Seamless iPhone pairing', 'Transparency'],
      cons: ['Ecosystem lock-in'],
    },
    tags: ['highest-rated', 'verified'],
    offers: [
      { store: 'flipkart', price: 20990, mrp: 24900, delivery: 'Tomorrow' },
      { store: 'amazon', price: 21490, mrp: 24900, delivery: 'Tomorrow' },
    ],
  }),
  A({
    id: 'jbl-tune-770nc',
    title: 'JBL Tune 770NC Wireless Headphones',
    color: ['#3A5BA0', '#1A2A4F'],
    specs: {
      Brand: 'JBL',
      Type: 'Over-ear',
      'Noise Cancelling': 'Yes',
      Battery: '70 h',
      Connectivity: 'Bluetooth 5.3',
    },
    rating: 4.2,
    reviewCount: 11030,
    match: 87,
    sentiment: {
      positive: 86,
      verdict: 'Praised for 70-hour battery',
      pros: ['Massive battery', 'Punchy bass'],
      cons: ['ANC is average'],
    },
    tags: ['best-value', 'price-drop'],
    offers: [
      { store: 'amazon', price: 5999, mrp: 9999, delivery: 'Tomorrow' },
      { store: 'flipkart', price: 6299, mrp: 9999, delivery: '2 days' },
      { store: 'walmart', price: 6999, mrp: 9999, delivery: '6 days' },
    ],
  }),
  A({
    id: 'boat-airdopes-141',
    title: 'boAt Airdopes 141 ANC Earbuds',
    color: ['#2B2B2B', '#000000'],
    specs: {
      Brand: 'boAt',
      Type: 'In-ear',
      'Noise Cancelling': 'Yes',
      Battery: '42 h total',
      Connectivity: 'Bluetooth 5.3',
    },
    rating: 3.9,
    reviewCount: 98500,
    match: 80,
    sentiment: {
      positive: 76,
      verdict: 'Mixed: great price, average mic',
      pros: ['Cheap', 'Long playtime'],
      cons: ['Weak call quality'],
    },
    tags: ['best-value'],
    offers: [
      { store: 'flipkart', price: 1299, mrp: 4490, delivery: 'Tomorrow' },
      { store: 'amazon', price: 1399, mrp: 4490, delivery: 'Tomorrow' },
    ],
  }),
];

const PRODUCT_URLS: Record<string, Partial<Record<StoreId, string>>> = {
  'mbair-m3-13': {
    amazon: 'https://www.amazon.in/Apple-2024-MacBook-Laptop-chip/dp/B0CX22C2CT',
    croma: 'https://www.croma.com/apple-macbook-air-2024-13-6-inch-m3-16gb-512gb-macos-sequoia-midnight-/p/305420',
  },
  'asus-vivobook-16': {
    flipkart: 'https://www.flipkart.com/asus-vivobook-16-2023-intel-h-series-core-i5-13th-gen-16-gb-512-gb-ssd-windows-11-home-x1605va-mb541ws-laptop/p/itmccda6bc83df1f',
    croma: 'https://www.croma.com/asus-vivobook-16-x1605va-mb1627ws-intel-core-i5-13th-gen-thin-light-laptop-16gb-512gb-ssd-windows-11-home-16-inch-wuxga-ips-display-ms-office-2024-cool-silver-1-88-kg-/p/315070',
  },
  'dell-xps-14': {
    amazon: 'https://www.amazon.in/Dell-Enabled-Processor-36-83cm-Platinum/dp/B0DSFRV9YM',
    croma: 'https://www.croma.com/dell-xps-14-intel-core-ultra-7-touchscreen-thin-and-light-laptop-32gb-1tb-ssd-windows-11-home-6gb-graphics-14-5-inch-oled-display-ms-office-2021-platinum-silver-1-69-kg-/p/306603',
  },
  'acer-aspire-lite': {
    flipkart: 'https://www.flipkart.com/acer-aspire-lite-intel-core-i3-12th-gen-1215u-8-gb-512-gb-ssd-windows-11-home-al15-52-thin-light-laptop/p/itmd6e8da57441ab',
  },
  'asus-rog-g14': { amazon: 'https://www.amazon.in/ASUS-ROG-Zephyrus-G14-GA403UV-QS085WS/dp/B0D59PYPFX' },
  'mbpro-m4-14': {
    amazon: 'https://www.amazon.in/Apple-MacBook-Laptop-12%E2%80%91core-16%E2%80%91core/dp/B0DLHQC28P',
    flipkart: 'https://www.flipkart.com/apple-m4-pro-24-gb-512-gb-ssd-macos-sequoia-mx2h3hn-a/p/itm7b4bd88849560',
  },
  'lenovo-legion-5': {
    amazon: 'https://www.amazon.in/Lenovo-GenCore-i7-14650HX-40-64cm-83DG00LFIN/dp/B0DPQTM3HQ',
    flipkart: 'https://www.flipkart.com/lenovo-legion-5-intel-core-i7-14th-gen-14650hx-16-gb-1-tb-ssd-windows-11-home-8-gb-graphics-nvidia-geforce-rtx-4060-16irx9-gaming-laptop/p/itm14a28adcc7b96',
  },
  'dell-inspiron-15': { amazon: 'https://www.amazon.in/Dell-Inspiron-3530-i5-1334U-15/dp/B0F92Y6S6G' },
  'samsung-galaxy-book4': { amazon: 'https://www.amazon.in/Samsung-Processor-Windows-Fingerprint-Graphics/dp/B0CX4VRZJT' },
  'acer-nitro-v15': { amazon: 'https://www.amazon.in/Acer-i5-13420H-Graphics-Display-ANV15-51/dp/B0CHJJZ9G8' },
  'galaxy-s24-ultra': {
    amazon: 'https://www.amazon.in/Samsung-Galaxy-Smartphone-Titanium-Storage/dp/B0CS5XW6TN',
    flipkart: 'https://www.flipkart.com/samsung-galaxy-s24-ultra-5g-titanium-gray-256-gb/p/itm12ef5ea0212ed',
    croma: 'https://www.croma.com/samsung-galaxy-s24-ultra-5g-12gb-ram-256gb-titanium-black-/p/303840',
  },
  'iphone-16': {
    amazon: 'https://www.amazon.in/iPhone-16-128-GB-Control/dp/B0DGJHBX5Y',
    croma: 'https://www.croma.com/apple-iphone-16-128gb-teal-/p/309695',
  },
  'sony-wh1000xm5': {
    amazon: 'https://www.amazon.in/Sony-WH-1000XM5-Wireless-Cancelling-Headphones/dp/B09XS7JWHH',
    croma: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headphone-with-mic-auto-noise-cancellation-optimizer-over-ear-black-/p/262565',
    flipkart: 'https://www.flipkart.com/sony-wh-1000xm5-wireless-industry-leading-active-noise-cancelling-headphones-mic-bluetooth-wired/p/itmb7d860129eb21',
  },
  'jbl-tune-770nc': {
    flipkart: 'https://www.flipkart.com/jbl-tune-770nc-active-noise-cancelling-70hr-playtime-fast-pair-multi-connect-bluetooth-gaming/p/itmdf5c83684df50',
  },
  'boat-airdopes-141': {
    amazon: 'https://www.amazon.in/boAt-Launched-Airdopes-141-ANC/dp/B0C7QS9M38',
    flipkart: 'https://www.flipkart.com/boat-airdopes-141-anc-bluetooth/p/itm06ead082b1c78',
  },
};

const STORE_SEARCH: Record<StoreId, string> = {
  amazon: 'https://www.amazon.in/s?k=',
  flipkart: 'https://www.flipkart.com/search?q=',
  croma: 'https://www.croma.com/searchB?q=',
  bestbuy: 'https://www.bestbuy.com/site/searchpage.jsp?st=',
  walmart: 'https://www.walmart.com/search?q=',
};

const storeSearchUrl = (store: StoreId, title: string): string =>
  `${STORE_SEARCH[store]}${encodeURIComponent(title.replace(/[(),]/g, ' ').replace(/\s+/g, ' ').trim())}`;

/** Compute derived fields the backend would normally send. */
export const PRODUCTS: Product[] = RAW.map((p) => {
  const offers = [...p.offers]
    .sort((a, b) => a.price - b.price)
    .map((o) => ({
      ...o,
      inStock: true,
      url: PRODUCT_URLS[p.id]?.[o.store] || storeSearchUrl(o.store, p.title),
    }));
  const best = offers[0];
  const specSummary = Object.entries(p.specs)
    .filter(([k]) => k !== 'Brand' && k !== 'Weight')
    .slice(0, 4)
    .map(([, v]) => v)
    .join(' · ');
  const images = (PRODUCT_IMAGES[p.id] || []).map((im) => ({ ...im, alt: p.title }));
  return {
    ...p,
    images,
    image: images[0]?.src || null,
    reviews: buildReviews(p, offers),
    brand: p.specs.Brand,
    offers,
    bestPrice: best.price,
    bestStore: best.store,
    mrp: best.mrp,
    discountPct: Math.round((1 - best.price / best.mrp) * 100),
    specSummary,
    priceHistory: history(p.id, best.price, p.tags.includes('price-drop')),
  };
});

export const CATEGORIES: CategoryMeta[] = [
  { id: 'electronics', label: 'Electronics', query: 'electronics' },
  { id: 'laptops', label: 'Laptops', query: 'laptop' },
  { id: 'smartphones', label: 'Smartphones', query: 'smartphone' },
  { id: 'audio', label: 'Audio', query: 'headphones' },
];

/** Which spec facets the sidebar shows per category. `electronics` mixes categories. */
export const FACETS_BY_CATEGORY: Record<ResultCategory, string[]> = {
  laptops: ['Brand', 'RAM', 'Processor', 'Storage', 'GPU'],
  smartphones: ['Brand', 'RAM', 'Storage', 'Chipset'],
  audio: ['Brand', 'Type', 'Noise Cancelling'],
  mixed: ['Brand'],
};

export const SUGGESTIONS: string[] = [
  'laptop',
  'gaming laptop',
  'laptop under 60000',
  'macbook air m3',
  'laptop 16gb ram',
  'smartphone',
  'samsung galaxy s24 ultra',
  'iphone 16',
  'headphones',
  'noise cancelling headphones',
  'earbuds',
  'electronics',
];

const LAPTOP_WORDS = [
  'laptop',
  'notebook',
  'macbook',
  'gaming',
  'ultrabook',
  'thinkpad',
  'vivobook',
  'legion',
  'rog',
  'xps',
  'surface',
  'nitro',
  'victus',
  'inspiron',
  'ideapad',
  'pavilion',
  'galaxy book',
];
const PHONE_WORDS = ['phone', 'smartphone', 'mobile', 'iphone', 'galaxy s', 'pixel', 'redmi'];
const AUDIO_WORDS = ['headphone', 'earbud', 'audio', 'airpods', 'earphone', 'anc', 'noise', 'speaker', 'sony', 'jbl', 'boat'];

/** Very small "search engine": resolves a free-text query into a category + matches. */
export function searchProducts(query: string): { category: ResultCategory; items: Product[] } {
  const q = query.trim().toLowerCase();
  if (!q) return { category: 'mixed', items: [] };
  if (q === 'electronics') return { category: 'mixed', items: PRODUCTS };
  const has = (words: string[]) => words.some((w) => q.includes(w));
  let category: ResultCategory | null = null;
  if (has(LAPTOP_WORDS)) category = 'laptops';
  else if (has(AUDIO_WORDS)) category = 'audio';
  else if (has(PHONE_WORDS)) category = 'smartphones';

  let items = category ? PRODUCTS.filter((p) => p.category === category) : [];

  const tokens = q
    .split(/\s+/)
    .filter((t) => t.length > 2 && !['laptop', 'laptops', 'gaming', 'smartphone', 'phone', 'headphones', 'under', 'with', 'ram', 'and', 'the'].includes(t));
  const byText = PRODUCTS.filter((p) => tokens.some((t) => `${p.title} ${p.brand}`.toLowerCase().includes(t)));
  if (byText.length) {
    const scoped = category ? byText.filter((p) => p.category === category) : byText;
    if (scoped.length) items = scoped;
    if (!category) {
      category = scoped.every((p) => p.category === scoped[0].category) ? scoped[0]?.category ?? 'mixed' : 'mixed';
    }
  }
  if (q.includes('gaming')) items = items.filter((p) => /RTX/.test(p.specs.GPU || ''));
  const under = q.match(/under\s+(\d+)/);
  if (under) items = items.filter((p) => p.bestPrice <= Number(under[1]));
  const ram = q.match(/(\d+)\s*gb/);
  if (ram && category === 'laptops') items = items.filter((p) => p.specs.RAM === `${ram[1]} GB`);

  return { category: category || 'mixed', items };
}
