import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import Database from 'better-sqlite3';
import { type Context, Hono } from 'hono';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import workerExport, { app } from './index.js';
import type { AppBindings, DBAdapter, DBPreparedStatement, KVStore } from './types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

interface StoredEntry {
  value: string;
  expires: number | null;
}

/**
 * Local file-backed KVStore compatible with Cloudflare Workers KV API.
 */
export class FileKVStore implements KVStore {
  private readonly cache = new Map<string, StoredEntry>();

  constructor(private readonly filePath: string) {
    this.load();
  }

  private load(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as Record<string, StoredEntry>;
      const now = Date.now();
      for (const [key, entry] of Object.entries(raw)) {
        if (!entry.expires || entry.expires > now) {
          this.cache.set(key, entry);
        }
      }
    } catch (err) {
      console.error('[FileKVStore] Failed to load cache file:', err);
    }
  }

  private save(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const now = Date.now();
      const snapshot: Record<string, StoredEntry> = {};
      for (const [key, entry] of this.cache.entries()) {
        if (!entry.expires || entry.expires > now) {
          snapshot[key] = entry;
        }
      }
      fs.writeFileSync(this.filePath, JSON.stringify(snapshot, null, 2), 'utf8');
    } catch (err) {
      console.error('[FileKVStore] Failed to save cache file:', err);
    }
  }

  async get<T = unknown>(
    key: string,
    options: { type?: 'text' | 'json' } | 'text' | 'json' = 'text'
  ): Promise<T | string | null> {
    const type = typeof options === 'object' ? options.type : options;
    const item = this.cache.get(key);
    if (!item) return null;

    if (item.expires && item.expires <= Date.now()) {
      this.cache.delete(key);
      return null;
    }

    if (type === 'json') {
      try {
        return JSON.parse(item.value) as T;
      } catch {
        return null;
      }
    }
    return item.value;
  }

  async put(key: string, value: string, options: { expirationTtl?: number } = {}): Promise<void> {
    const expires = options.expirationTtl ? Date.now() + options.expirationTtl * 1000 : null;
    this.cache.set(key, { value: String(value), expires });
    this.save();
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
    this.save();
  }

  async list(options: { prefix?: string } = {}): Promise<{ keys: Array<{ name: string }>; list_complete: boolean }> {
    const prefix = options.prefix ?? '';
    const now = Date.now();
    const keys: Array<{ name: string }> = [];
    for (const [key, item] of this.cache.entries()) {
      if (key.startsWith(prefix) && (!item.expires || item.expires > now)) {
        keys.push({ name: key });
      }
    }
    return { keys, list_complete: true };
  }
}

/**
 * Wraps better-sqlite3 into the D1-compatible DBAdapter interface with transactional batch().
 */
export function createSqliteAdapter(dbPath: string, schemaPath?: string): DBAdapter {
  const dir = path.dirname(dbPath);
  if (dbPath !== ':memory:' && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');

  if (schemaPath && fs.existsSync(schemaPath)) {
    sqlite.exec(fs.readFileSync(schemaPath, 'utf8'));
  }

  return {
    prepare(sql: string): DBPreparedStatement {
      const stmt = sqlite.prepare(sql);
      let boundArgs: unknown[] = [];

      const wrapper: DBPreparedStatement = {
        bind(...values: unknown[]) {
          boundArgs = values;
          return wrapper;
        },
        run() {
          return stmt.run(...boundArgs);
        },
        all<T = Record<string, unknown>>() {
          return { results: stmt.all(...boundArgs) as T[] };
        },
        first<T = Record<string, unknown>>() {
          const row = stmt.get(...boundArgs);
          return (row as T | undefined) ?? null;
        },
      };

      return wrapper;
    },
    async batch(statements: DBPreparedStatement[]): Promise<unknown[]> {
      const runAll = sqlite.transaction((stmts: DBPreparedStatement[]) =>
        stmts.map((s) => s.run())
      );
      return runAll(statements);
    },
    exec(sql: string) {
      return sqlite.exec(sql);
    },
  };
}

function startNodeServer(): void {
  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  const cacheFile = process.env.CACHE_FILE ?? path.join(ROOT_DIR, 'data', 'cache.json');
  const dbFile = process.env.DB_FILE ?? path.join(ROOT_DIR, 'data', 'history.db');
  const schemaPath = path.join(__dirname, 'db', 'schema.sql');

  const kvStore = new FileKVStore(cacheFile);
  const dbAdapter = createSqliteAdapter(dbFile, schemaPath);

  const bindings: AppBindings = {
    FUEL_CACHE: kvStore,
    DB: dbAdapter,
    ADMIN_TOKEN: process.env.ADMIN_TOKEN,
    ENVIRONMENT: process.env.NODE_ENV ?? 'development',
    STORAGE_CACHE_LABEL: `Local File (${path.relative(ROOT_DIR, cacheFile)})`,
    STORAGE_DB_LABEL: `Local SQLite (${path.relative(ROOT_DIR, dbFile)})`,
  };

  console.log(`[VietFuel NodeServer] Listening on http://localhost:${port}`);
  console.log(`[VietFuel NodeServer] Web UI:       http://localhost:${port}/`);
  console.log(`[VietFuel NodeServer] OpenAPI spec: http://localhost:${port}/openapi.json`);

  const publicDir = path.relative(process.cwd(), path.join(ROOT_DIR, 'public')) || 'public';
  const staticMiddleware = serveStatic({ root: publicDir });

  const serveHtmlFile = (filename: string) => {
    const fullPath = path.join(ROOT_DIR, 'public', filename);
    return (c: Context) => {
      const html = fs.readFileSync(fullPath, 'utf8');
      return c.html(html, 200);
    };
  };

  const nodeHost = new Hono();
  nodeHost.get('/css/*', staticMiddleware);
  nodeHost.get('/js/*', staticMiddleware);
  nodeHost.get('/ui/*', staticMiddleware);
  nodeHost.get('/brand/*', staticMiddleware);
  nodeHost.get('/vietnam_fuel_api_logo.webp', staticMiddleware);

  const serveTextFile = (filename: string, contentType: string) => {
    const fullPath = path.join(ROOT_DIR, 'public', filename);
    return (c: Context) => {
      const body = fs.readFileSync(fullPath, 'utf8');
      return c.body(body, 200, { 'Content-Type': `${contentType}; charset=utf-8` });
    };
  };
  nodeHost.get('/llms.txt', serveTextFile('llms.txt', 'text/plain'));
  nodeHost.get('/llms-full.txt', serveTextFile('llms-full.txt', 'text/plain'));
  nodeHost.get('/docs.md', serveTextFile('docs.md', 'text/markdown'));
  nodeHost.get('/docs.en.md', serveTextFile('docs.en.md', 'text/markdown'));
  nodeHost.get('/dev-docs.md', serveTextFile('dev-docs.md', 'text/markdown'));
  nodeHost.get('/dev-docs.en.md', serveTextFile('dev-docs.en.md', 'text/markdown'));
  nodeHost.get('/cli.md', serveTextFile('cli.md', 'text/markdown'));
  nodeHost.get('/cli.en.md', serveTextFile('cli.en.md', 'text/markdown'));

  nodeHost.get('/', (c) => {
    const accept = c.req.header('Accept') ?? '';
    if (accept.includes('text/html')) {
      return serveHtmlFile('index.html')(c);
    }
    return app.fetch(c.req.raw, bindings);
  });

  const pages: Array<[string, string]> = [
    ['/live', 'live.html'],
    ['/live.html', 'live.html'],
    ['/stations', 'stations.html'],
    ['/stations.html', 'stations.html'],
    ['/history', 'history.html'],
    ['/history.html', 'history.html'],
    ['/docs', 'docs.html'],
    ['/docs.html', 'docs.html'],
    ['/dev-docs', 'dev-docs.html'],
    ['/dev-docs.html', 'dev-docs.html'],
    ['/cli', 'cli.html'],
    ['/cli.html', 'cli.html'],
    ['/playground', 'playground.html'],
    ['/playground.html', 'playground.html'],
    ['/legal', 'legal.html'],
    ['/legal.html', 'legal.html'],
    ['/support', 'support.html'],
    ['/support.html', 'support.html'],
  ];

  for (const [routePath, file] of pages) {
    nodeHost.get(routePath, serveHtmlFile(file));
  }

  nodeHost.all('*', (c) => app.fetch(c.req.raw, bindings));

  serve({
    port,
    fetch: nodeHost.fetch,
  });

  if (process.env.DISABLE_CRON !== 'true') {
    const intervalMs = Number.parseInt(process.env.CRON_INTERVAL_MS ?? String(4 * 60 * 60 * 1000), 10);
    setInterval(() => {
      const mockCtx = {
        waitUntil: (promise: Promise<unknown>) => {
          Promise.resolve(promise).catch((err) => console.error('[NodeServer Cron] Error:', err));
        },
        passThroughOnException: () => {},
      } as unknown as ExecutionContext;

      workerExport.scheduled({} as ScheduledEvent, bindings, mockCtx).catch((err) => {
        console.error('[NodeServer Cron] Uncaught error:', err);
      });
    }, intervalMs);
  }
}

// Start server only when executed directly (not when imported by tests)
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  startNodeServer();
}
