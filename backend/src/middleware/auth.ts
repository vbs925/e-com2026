import type { IncomingMessage } from 'node:http';
import type { DataStore } from '../db/store.ts';
import type { UserEntity } from '../types/index.ts';
import { sha256 } from '../lib/crypto.ts';
import { parseCookies } from './http.ts';
import { ApiError } from './error-handler.ts';

export const SESSION_COOKIE_NAME = 'voltiq_session';
export const CART_COOKIE_NAME = 'voltiq_cart';

export function resolveSessionUser(req: IncomingMessage, store: DataStore): UserEntity | null {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const session = store.sessions.get(sha256(rawToken));
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    store.sessions.delete(session.tokenHash);
    return null;
  }

  const user = store.users.find((u) => u.id === session.userId && u.status === 'active');
  return user ?? null;
}

export function requireAuth(req: IncomingMessage, store: DataStore): UserEntity {
  const user = resolveSessionUser(req, store);
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required for this operation.');
  }
  return user;
}

export function requireAdmin(req: IncomingMessage, store: DataStore): UserEntity {
  const user = requireAuth(req, store);
  if (user.role !== 'admin') {
    throw new ApiError(403, 'FORBIDDEN', 'Store Admin privileges are required.');
  }
  return user;
}
