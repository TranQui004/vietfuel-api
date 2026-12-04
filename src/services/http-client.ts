/**
 * Unified HTTP client for all scrapers.
 * Enforces strict timeouts (AbortSignal.timeout), retry with backoff on transient errors,
 * and transparent bot identification headers.
 */

export const BOT_UA =
  'VietFuelBot/2.0 (Community non-profit data aggregator; +https://github.com/TranQui004/vietfuel-api)';

const BROWSER_UAS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
] as const;

export function pickBrowserUA(): string {
  const index = Math.floor(Math.random() * BROWSER_UAS.length);
  return BROWSER_UAS[index] ?? BROWSER_UAS[0];
}

export interface HttpFetchOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  useBrowserUA?: boolean;
}

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithTimeout(
  url: string,
  options: HttpFetchOptions = {}
): Promise<Response> {
  const {
    headers = {},
    timeoutMs = 10_000,
    retries = 1,
    retryDelayMs = 350,
    useBrowserUA = true,
  } = options;

  const mergedHeaders: Record<string, string> = {
    'User-Agent': useBrowserUA ? pickBrowserUA() : BOT_UA,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
    'X-Bot-Info': 'VietFuelBot/2.0 non-profit; github.com/TranQui004/vietfuel-api',
    ...headers,
  };

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        headers: mergedHeaders,
        signal: controller.signal,
      });

      if (response.ok) {
        return response;
      }

      if (attempt < retries && RETRYABLE_STATUSES.has(response.status)) {
        await delay(retryDelayMs * (attempt + 1));
        continue;
      }

      throw new Error(`HTTP ${response.status} from ${url}`);
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await delay(retryDelayMs * (attempt + 1));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Fetch failed for ${url}: ${message}`);
}

export async function fetchText(url: string, options: HttpFetchOptions = {}): Promise<string> {
  const res = await fetchWithTimeout(url, options);
  return res.text();
}

export async function fetchJson<T>(url: string, options: HttpFetchOptions = {}): Promise<T> {
  const res = await fetchWithTimeout(url, {
    ...options,
    headers: {
      Accept: 'application/json, text/plain, */*',
      ...options.headers,
    },
  });
  return (await res.json()) as T;
}
