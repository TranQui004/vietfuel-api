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
