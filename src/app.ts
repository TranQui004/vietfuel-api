import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { SOURCE_IDS } from './config/sources.js';
import { edgeCacheMiddleware } from './middleware/edge-cache.js';
import { rateLimitMiddleware } from './middleware/rate-limit.js';
import { apiSecurityMiddleware } from './middleware/security.js';
import { adminRoutes } from './routes/admin.js';
import { fuelRoutes } from './routes/fuel.js';
import { historyRoutes } from './routes/history.js';
import { metaRoutes } from './routes/meta.js';
import { stationRoutes } from './routes/stations.js';
import type { AppEnv } from './types/index.js';

export function createApp(): OpenAPIHono<AppEnv> {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request parameters.',
              details: result.error.issues.map((issue) => ({
                path: issue.path.join('.'),
                message: issue.message,
              })),
            },
          },
          400
        );
      }
    },
  });

  app.use(
    '*',
    cors({
      origin: '*',
      allowMethods: ['GET', 'POST', 'HEAD', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Request-Id'],
      exposeHeaders: ['X-Cache', 'X-Request-Id', 'Retry-After', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
      maxAge: 86400,
    })
  );
  app.use(
    '*',
    secureHeaders({
      xFrameOptions: 'DENY',
      referrerPolicy: 'no-referrer',
    })
  );
  app.use('/api/*', apiSecurityMiddleware);
  app.use('/api/*', rateLimitMiddleware);
  app.use('/api/*', edgeCacheMiddleware);
  app.use('/openapi.json', edgeCacheMiddleware);

  // API discovery root (for curl / JSON clients; browsers receive public/index.html via Workers Assets or Node)
  app.get('/', (c) => {
    return c.json({
      name: 'VietFuel API',
      version: '2.0.0',
      description: `Fast, lightweight Vietnam retail fuel price REST API (${SOURCE_IDS.length} distributors, 63 legacy provinces / 34 post-merger)`,
      docs: {
        userGuide: '/docs',
        devDocs: '/dev-docs',
        cli: '/cli',
        npmCli: 'npm install -g vietfuel',
        userMarkdownVi: '/docs.md',
        userMarkdownEn: '/docs.en.md',
        devMarkdownVi: '/dev-docs.md',
        devMarkdownEn: '/dev-docs.en.md',
        llmsTxt: '/llms.txt',
        openapi: '/openapi.json',
      },
      endpoints: {
        health: '/api/v1/health',
        fuelPrices: '/api/v1/fuel-prices',
        bySource: '/api/v1/fuel-prices/:source',
        byProvince: '/api/v1/fuel-prices/province/:slug',
        sources: '/api/v1/sources',
        provinces: '/api/v1/provinces',
        history: '/api/v1/history',
        fuels: '/api/v1/fuels',
        stations: '/api/v1/stations',
        stationDetail: '/api/v1/stations/:id',
      },
    });
  });

  // Backward-compatible redirects for v1 web page routes
  app.get('/endpoints', (c) => c.redirect('/docs', 301));
  app.get('/endpoints.html', (c) => c.redirect('/docs', 301));
  app.get('/test-api', (c) => c.redirect('/playground', 301));
  app.get('/test-api.html', (c) => c.redirect('/playground', 301));
  app.get('/disclaimer', (c) => c.redirect('/legal#disclaimer', 301));
  app.get('/disclaimer.html', (c) => c.redirect('/legal#disclaimer', 301));
  app.get('/privacy', (c) => c.redirect('/legal#privacy', 301));
  app.get('/privacy.html', (c) => c.redirect('/legal#privacy', 301));
  app.get('/terms', (c) => c.redirect('/legal#terms', 301));
  app.get('/terms.html', (c) => c.redirect('/legal#terms', 301));

  // Canonical v1 API routes (documented in /openapi.json)
  const v1 = new OpenAPIHono<AppEnv>();
  v1.route('/', metaRoutes);
  v1.route('/', fuelRoutes);
  v1.route('/', historyRoutes);
  v1.route('/', stationRoutes);
  v1.route('/', adminRoutes);

  app.route('/api/v1', v1);

  // Backward-compatible unversioned public aliases (/api/*)
  const legacyPublic = new OpenAPIHono<AppEnv>();
  legacyPublic.route('/', metaRoutes);
  legacyPublic.route('/', fuelRoutes);
  legacyPublic.route('/', historyRoutes);
  legacyPublic.route('/', stationRoutes);
  app.route('/api', legacyPublic);

  // Register Bearer Auth security scheme in OpenAPI 3.1 components
  app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    description: 'Admin token required for POST /api/v1/admin/* and ?refresh=1 in production.',
  });

  // OpenAPI 3.1 JSON specification for developers & AI agents
  app.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: {
      title: 'VietFuel API',
      version: '2.0.0',
      description: `Fast, lightweight Vietnam retail fuel price REST API aggregating ${SOURCE_IDS.length} official distributors and 63 legacy provinces (34 post-merger, Region 1 & Region 2).`,
      license: {
        name: 'MIT',
        url: 'https://github.com/TranQui004/vietfuel-api/blob/main/LICENSE',
      },
    },
    servers: [
      { url: 'https://vietfuel-api.tranqui.workers.dev', description: 'Production (Cloudflare Workers)' },
      { url: 'http://localhost:8787', description: 'Local (Wrangler Dev)' },
      { url: 'http://localhost:3000', description: 'Local (Node.js / Docker)' },
    ],
  });

  app.notFound((c) =>
    c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `Endpoint "${c.req.path}" does not exist. Inspect /openapi.json for available routes.`,
        },
      },
      404
    )
  );

  app.onError((err, c) => {
    console.error('[VietFuel] Unhandled error:', err);
    return c.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected internal error occurred.',
        },
      },
      500
    );
  });

  return app;
}

export const app = createApp();
