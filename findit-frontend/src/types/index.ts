export type StoreId = 'amazon' | 'flipkart' | 'bestbuy' | 'croma' | 'walmart';

export type CategoryId = 'electronics' | 'laptops' | 'smartphones' | 'audio';
export type ResultCategory = Exclude<CategoryId, 'electronics'> | 'mixed';
export type ProductKind = 'laptop' | 'phone' | 'audio';
export type TagId = 'best-value' | 'highest-rated' | 'price-drop' | 'verified';
export type SortId = 'match' | 'rating' | 'price' | 'reviews';
export type ViewMode = 'grid' | 'list';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface StoreGlyph {
  d: string;
  viewBox: string;
  pad: number;
}

export interface StoreInfo {
  id: StoreId;
  name: string;
  short: string;
  bg: string;
  fg: string;
  glyph?: StoreGlyph;
  logoUrl?: string;
}

export interface Offer {
  store: StoreId;
  price: number;
  mrp: number;
  delivery?: string;
  inStock?: boolean;
  url: string;
}

export interface PricePoint {
  date: string;
  price: number;
}

export interface Sentiment {
  positive: number;
  verdict: string;
  pros: string[];
  cons: string[];
}

export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

export interface ProductImageEntry {
  src: string;
  alt: string;
  note?: string;
  store?: StoreId;
  credit?: ImageCredit;
}

export interface ReviewDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface StoreRatingSummary {
  store: StoreId;
  rating: number;
  count: number;
}

export interface ReviewItem {
  id: string;
  store: StoreId;
  rating: number;
  title: string;
  body: string;
  date: string;
  verified: boolean;
  helpful: number;
}

export interface ProductReviews {
  isSample: boolean;
  distribution: ReviewDistribution;
  byStore: StoreRatingSummary[];
  items: ReviewItem[];
}

export interface Product {
  id: string;
  category: Exclude<CategoryId, 'electronics'>;
  kind: ProductKind;
  screen?: string;
  title: string;
  color: [string, string];
  specs: Record<string, string>;
  brand: string;
  rating: number;
  reviewCount: number;
  match: number;
  sentiment?: Sentiment;
  tags: TagId[];
  offers: Offer[];
  bestPrice: number;
  bestStore: StoreId;
  mrp: number;
  discountPct: number;
  specSummary: string;
  priceHistory?: PricePoint[];
  images?: ProductImageEntry[];
  image?: string | null;
  reviews?: ProductReviews;
  live?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  query: string;
}

export interface FiltersState {
  price: [number, number];
  rating: number;
  minReviews: number;
  stores: StoreId[];
  tags: TagId[];
  specs: Record<string, string[]>;
}

export interface FilterPreset {
  price?: [number, number];
  specs?: Record<string, string[]>;
  tags?: TagId[];
  stores?: StoreId[];
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface Facet {
  key: string;
  values: FacetValue[];
}

export interface FilterChip {
  key: string;
  label: string | null;
  kind?: 'price';
}

export interface PriceAlert {
  id: string;
  title: string;
  target: number;
  anyStore: boolean;
  store: StoreId;
  priceWhenSet: number;
  createdAt: number;
}

export interface DealSection {
  id: Exclude<CategoryId, 'electronics'>;
  label: string;
  query: string;
  items: Product[];
}

export interface DealsResponse {
  ok?: boolean;
  source?: 'live' | 'demo';
  notice: string | null;
  stores: StoreId[];
  failed: StoreId[];
  updatedAt: number | null;
  sections: DealSection[];
}

export interface DealsState extends DealsResponse {
  status: 'loading' | 'refreshing' | 'done';
  items: Product[];
  refresh: () => void;
}

export type SearchStreamEvent =
  | { type: 'start'; stores: StoreId[] }
  | { type: 'store'; store: StoreId; ok: boolean }
  | { type: 'done'; items: Product[]; category: ResultCategory; updatedAt?: number }
  | { type: 'error'; code?: string; message: string };

export interface SearchState {
  status: 'idle' | 'loading' | 'done';
  query?: string;
  items: Product[];
  category: ResultCategory;
  stores: StoreId[];
  scanned: StoreId[];
  failed: StoreId[];
  updatedAt: number | null;
  source: 'live' | 'demo';
  notice: string | null;
}

export interface HeroDeal {
  label: string;
  product: Product;
  note: string;
}

export interface CardActionProps {
  compared: boolean;
  compareFull: boolean;
  onCompare: (id: string) => void;
  onHistory: (product: Product) => void;
  onOpen: (product: Product) => void;
  saved: boolean;
  onSave: (id: string) => void;
}

export interface AuthUser {
  name: string;
  email: string;
  signedInAt: number;
  /** true when the account lives only in this browser (no FindIt server or database). */
  local?: boolean;
}

export type AuthMode = 'signin' | 'signup';

export interface AuthForm {
  mode: AuthMode;
  name?: string;
  email: string;
  password: string;
  remember: boolean;
}
