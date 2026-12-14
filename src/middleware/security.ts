import type { Context, Next } from 'hono';
import type { AppEnv } from '../types/index.js';

const BLOCKED_UA_PATTERNS = [
  /masscan/i,
  /zgrab/i,
  /nuclei/i,
  /sqlmap/i,
  /nikto/i,
  /dirbuster/i,
  /gobuster/i,
  /hydra/i,
  /metasploit/i,
  /\bscanner\b/i,
  /\bexploit\b/i,
  /\bfuzz/i,
];

const MAX_PAYLOAD_BYTES = 4096;
const MAX_ADMIN_PAYLOAD_BYTES = 512 * 1024;
const ADMIN_PATH_RE = /^\/api(?:\/v1)?\/admin\//;

export async function apiSecurityMiddleware(c: Context<AppEnv>, next: Next) {
  const requestId = c.req.header('X-Request-Id')?.slice(0, 64) || crypto.randomUUID();
  c.header('X-Request-Id', requestId);

  const method = c.req.method.toUpperCase();
  const isAdminPath = ADMIN_PATH_RE.test(c.req.path);
  const maxBytes = isAdminPath ? MAX_ADMIN_PAYLOAD_BYTES : MAX_PAYLOAD_BYTES;

  const rawCl = c.req.header('Content-Length');
  if (rawCl !== undefined) {
    const cl = Number.parseInt(rawCl, 10);
    if (Number.isNaN(cl) || cl < 0) {
      return c.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid Content-Length header.' },
        },
        400
      );
    }
    if (cl > maxBytes) {
      return c.json(
        {
          success: false,
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: isAdminPath ? 'Admin payload exceeds 512KB limit.' : 'Request payload exceeds 4KB limit.',
          },
        },
        413
      );
    }
  }

  const allowedMethods = isAdminPath ? ['GET', 'POST', 'HEAD', 'OPTIONS'] : ['GET', 'HEAD', 'OPTIONS'];

  if (!allowedMethods.includes(method)) {
    return c.json(
      {
        success: false,
        error: { code: 'METHOD_NOT_ALLOWED', message: `Method ${method} is not allowed on this endpoint.` },
      },
      405,
      { Allow: allowedMethods.join(', ') }
    );
  }

  const ua = c.req.header('User-Agent') ?? '';
  if (BLOCKED_UA_PATTERNS.some((pattern) => pattern.test(ua))) {
    return c.json(
      {
        success: false,
        error: { code: 'FORBIDDEN', message: 'Forbidden.' },
      },
      403
    );
  }

  await next();

  const ct = c.res.headers.get('Content-Type');
  if (ct && ct.toLowerCase() === 'application/json') {
    c.res.headers.set('Content-Type', 'application/json; charset=utf-8');
  }
  c.header('X-Request-Id', requestId);
  c.header('X-Robots-Tag', 'noindex, nofollow');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (c.req.url.startsWith('https://')) {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}
