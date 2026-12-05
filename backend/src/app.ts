import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { loadEnv, type EnvConfig } from './config/env.ts';
import type { VoltiqRepository } from './db/repository.ts';
import { PostgresRepository } from './db/postgres-repository.ts';
import { MemoryRepository } from './db/memory-repository.ts';
import { MockPaymentAdapter, type PaymentAdapter } from './integrations/payment.adapter.ts';
import { ResendEmailAdapter, type EmailAdapter } from './integrations/email.adapter.ts';
import { CatalogService } from './modules/catalog.service.ts';
import { CartCheckoutService } from './modules/cart-checkout.service.ts';
import { AuthCustomerService } from './modules/auth-customer.service.ts';
import { EngagementService } from './modules/engagement.service.ts';
import { ApiError, sendError } from './middleware/error-handler.ts';
import { sendJson } from './middleware/http.ts';
import { newId } from './lib/crypto.ts';
import { handleCatalogRoutes } from './routes/catalog.routes.ts';
import { handleCommerceRoutes } from './routes/commerce.routes.ts';
import { handleAuthCustomerRoutes } from './routes/auth-customer.routes.ts';
import { handleEngagementAndAdminRoutes } from './routes/engagement-admin.routes.ts';
import type { RouteContext } from './routes/context.ts';

export interface AppDependencies {
  env?: EnvConfig;
  repo?: VoltiqRepository;
  payment?: PaymentAdapter;
  email?: EmailAdapter;
}

export interface VoltiqApp {
  server: Server;
  repo: VoltiqRepository;
  env: EnvConfig;
  close(): Promise<void>;
}

/**
 * App factory (per docs/FOLDER-STRUCTURE.md): uses Neon PostgreSQL via
 * PostgresRepository whenever DATABASE_URL is configured (ADR-002), falling back
 * to MemoryRepository when unset (e.g., offline unit/integration tests).
 */
export function createApp(deps: AppDependencies = {}): VoltiqApp {
  const env = deps.env ?? loadEnv();
  const repo: VoltiqRepository =
    deps.repo ??
    (env.databaseUrl ? new PostgresRepository(env.databaseUrl) : new MemoryRepository());
  const payment = deps.payment ?? new MockPaymentAdapter();
  const email = deps.email ?? new ResendEmailAdapter(env);

  const catalog = new CatalogService(repo);
  const cartCheckout = new CartCheckoutService({
    repo,
    payment,
    email,
    frontendOrigin: env.frontendOrigin,
    webhookSecret: env.paymentWebhookSecret,
  });
  const authCustomer = new AuthCustomerService(repo, cartCheckout);
  const engagement = new EngagementService(repo, email);

  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const startMs = Date.now();
    const requestId = `req_${newId().slice(0, 12)}`;
    res.setHeader('X-Request-Id', requestId);

    const origin = req.headers.origin;
    if (origin === env.frontendOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Idempotency-Key, X-Voltiq-Signature'
      );
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const method = (req.method ?? 'GET').toUpperCase();
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (method === 'GET' && path === '/health') {
        const dbHealthy = await repo.healthCheck();
        sendJson(res, dbHealthy ? 200 : 503, {
          status: dbHealthy ? 'ok' : 'degraded',
          service: 'voltiq-backend',
          database: repo.driver,
          dbConnected: dbHealthy,
          paymentAdapter: payment.mode,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const ctx: RouteContext = {
        req,
        res,
        url,
        method,
        path,
        requestId,
        env,
        repo,
        catalog,
        cartCheckout,
        authCustomer,
        engagement,
      };

      const handled =
        (await handleCatalogRoutes(ctx)) ||
        (await handleCommerceRoutes(ctx)) ||
        (await handleAuthCustomerRoutes(ctx)) ||
        (await handleEngagementAndAdminRoutes(ctx));

      if (!handled) {
        throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Route ${method} ${path} does not exist.`);
      }
    } catch (err) {
      sendError(res, err, requestId);
    } finally {
      if (env.nodeEnv !== 'test') {
        console.log(
          JSON.stringify({
            requestId,
            method,
            path,
            status: res.statusCode,
            latencyMs: Date.now() - startMs,
          })
        );
      }
    }
  });

  return {
    server,
    repo,
    env,
    async close() {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      await repo.close();
    },
  };
}
