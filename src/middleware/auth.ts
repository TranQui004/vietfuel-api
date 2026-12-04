import type { Context, Next } from 'hono';
import type { AppEnv } from '../types/index.js';

/**
 * Constant-time string equality check compatible with both Cloudflare Workers and Node.js.
 */
function timingSafeEqualString(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);

  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Checks whether the current request is authorized for privileged admin/refresh actions.
 * - If ADMIN_TOKEN is configured: requires `Authorization: Bearer <ADMIN_TOKEN>`.
 * - If ADMIN_TOKEN is NOT configured: allowed ONLY when ENVIRONMENT === 'development'.
 *   In production without ADMIN_TOKEN, privileged actions are locked down (fail-closed).
 */
export function isAdminAuthorized(c: Context<AppEnv>): boolean {
  const expectedToken = c.env?.ADMIN_TOKEN?.trim();
  if (!expectedToken) {
    return c.env?.ENVIRONMENT === 'development';
  }

  const authHeader = c.req.header('Authorization') ?? '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) return false;

  return timingSafeEqualString(match[1].trim(), expectedToken);
}

export async function requireAdminAuth(c: Context<AppEnv>, next: Next) {
  if (!isAdminAuthorized(c)) {
    const hasConfiguredToken = Boolean(c.env?.ADMIN_TOKEN?.trim());
    return c.json(
      {
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: hasConfiguredToken
            ? 'Valid Bearer token is required.'
            : 'Admin endpoint is disabled because ADMIN_TOKEN is not configured.',
        },
      },
      401,
      { 'WWW-Authenticate': 'Bearer' }
    );
  }

  return next();
}
