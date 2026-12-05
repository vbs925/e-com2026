import type { IncomingMessage, ServerResponse } from 'node:http';
import type { EnvConfig } from '../config/env.ts';
import type { VoltiqRepository } from '../db/repository.ts';
import type { CatalogService } from '../modules/catalog.service.ts';
import type { CartCheckoutService } from '../modules/cart-checkout.service.ts';
import type { AuthCustomerService } from '../modules/auth-customer.service.ts';
import type { EngagementService } from '../modules/engagement.service.ts';

export interface RouteContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  method: string;
  path: string;
  requestId: string;
  env: EnvConfig;
  repo: VoltiqRepository;
  catalog: CatalogService;
  cartCheckout: CartCheckoutService;
  authCustomer: AuthCustomerService;
  engagement: EngagementService;
}
