/**
 * Core domain types & Cloudflare Worker / Node.js bindings for VietFuel API v2.
 */

export interface KVStore {
  get<T = unknown>(key: string, options?: { type?: 'text' | 'json' } | 'text' | 'json'): Promise<T | string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list?(options?: { prefix?: string }): Promise<{ keys: Array<{ name: string }>; list_complete?: boolean }>;
}

export interface DBPreparedStatement {
  bind(...values: unknown[]): DBPreparedStatement;
  run(): Promise<unknown> | unknown;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] } | T[]> | { results?: T[] } | T[];
  first?<T = Record<string, unknown>>(): Promise<T | null> | T | null;
}

export interface DBAdapter {
  prepare(sql: string): DBPreparedStatement;
  batch?(statements: DBPreparedStatement[]): Promise<unknown[]>;
  exec?(sql: string): unknown;
}

export interface AppBindings {
  FUEL_CACHE?: KVStore;
  DB?: DBAdapter;
  ADMIN_TOKEN?: string;
  ENVIRONMENT?: string;
  STORAGE_CACHE_LABEL?: string;
  STORAGE_DB_LABEL?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}

export type SourceId =
  | 'petrolimex'
  | 'kv2_petrolimex'
  | 'saigon_petrolimex'
  | 'vungtau_petrolimex'
  | 'pvoil'
  | 'mipec'
  | 'comeco'
  | 'saigonpetro'
  | 'petrotimes'
  | 'webgia'
  | 'giaxanghomnay'
  | 'luatvietnam';

export interface SourceMetadata {
  id: SourceId;
  label: string;
  shortCode: string;
  url: string;
  isMirror: boolean;
  mirrorOf?: SourceId;
}

export interface FuelPriceItem {
  name: string;
  region1: number | null;
  region2: number | null;
  price: number | null;
  unit: string;
}

export interface ScraperResult {
  prices: FuelPriceItem[];
  scrapedAt: string;
  source: string;
  priceDate: string | null;
  priceDateSource?: string | null;
  priceAnnouncedAt?: string | null;
  blockedByProtection?: boolean;
  sourceTier?: string;
}

export interface ProvinceScraperResult extends ScraperResult {
  provinceName: string;
  region: '1' | '2';
}

export interface ProvinceInfo {
  id: string;
  name: string;
  slug: string;
  region: '1' | '2';
  partial?: boolean;
  region2Districts?: string[];
}

export interface AggregatedSourcePrice {
  source: SourceId;
  region1: number | null;
  region2: number | null;
  price: number | null;
}

export interface AggregatedFuelItem {
  name: string;
  unit: string;
  region1: number | null;
  region2: number | null;
  sources: AggregatedSourcePrice[];
}

export interface CacheStats {
  hit: boolean;
  scrapedAt: string | null;
  ttlRemaining: number | null;
  isStale: boolean;
}

export interface HistoryRecord {
  id: number;
  fuelName: string;
  region1: number | null;
  region2: number | null;
  /** True when the distributor publishes one flat price (stored in region1, region2 = null). */
  isFlat: boolean;
  source: string;
  priceDate: string | null;
  scrapedAt: string | null;
  createdAt: string;
}
