-- VietFuel API v2 History Schema (Cloudflare D1 & SQLite compatible)

CREATE TABLE IF NOT EXISTS fuel_prices_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fuel_name TEXT NOT NULL,
    region_1 REAL,
    region_2 REAL,
    source TEXT NOT NULL,
    price_date TEXT,
    scraped_at TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fuel_name_date ON fuel_prices_history (fuel_name, price_date DESC);
CREATE INDEX IF NOT EXISTS idx_source_date ON fuel_prices_history (source, price_date DESC);
CREATE INDEX IF NOT EXISTS idx_price_date ON fuel_prices_history (price_date DESC);

-- Fuel stations & per-station fuel availability (Phase 1)
CREATE TABLE IF NOT EXISTS fuel_stations (
    id TEXT PRIMARY KEY,
    external_id TEXT,
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    owned_by TEXT,
    province_slug TEXT,
    province_name TEXT,
    district TEXT,
    address TEXT NOT NULL,
    lat REAL,
    lng REAL,
    phone TEXT,
    open_hours TEXT,
    google_maps_url TEXT,
    has_auto_pumps INTEGER NOT NULL DEFAULT 0,
    has_self_service INTEGER NOT NULL DEFAULT 0,
    services_json TEXT,
    verification_level TEXT NOT NULL DEFAULT 'official',
    source_url TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS station_fuels (
    station_id TEXT NOT NULL,
    fuel_code TEXT NOT NULL,
    raw_label TEXT,
    verification_level TEXT NOT NULL,
    PRIMARY KEY (station_id, fuel_code),
    FOREIGN KEY (station_id) REFERENCES fuel_stations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_stations_province_brand ON fuel_stations (province_slug, brand);
CREATE INDEX IF NOT EXISTS idx_stations_brand ON fuel_stations (brand);
CREATE INDEX IF NOT EXISTS idx_stations_lat_lng ON fuel_stations (lat, lng);
CREATE INDEX IF NOT EXISTS idx_station_fuels_code_ver ON station_fuels (fuel_code, verification_level);
