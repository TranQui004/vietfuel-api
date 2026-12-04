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

export async function apiSecurityMiddleware(c: Context<AppEnv>, next: Next) {
  const cl = Number.parseInt(c.req.header('Content-Length') ?? '0', 10);
  if (!Number.isNaN(cl) && cl > MAX_PAYLOAD_BYTES) {
    return c.json(
      {
        success: false,
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds 4KB limit.' },
      },
      413
    );
  }

  const method = c.req.method.toUpperCase();
  const isAdminPath = c.req.path.includes('/admin/');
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

  c.header('X-Robots-Tag', 'noindex, nofollow');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'no-referrer');
}
