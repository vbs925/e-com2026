import type { IncomingMessage } from 'node:http';
import type { VoltiqRepository } from '../db/repository.ts';
import type { UserEntity } from '../types/index.ts';
import { sha256 } from '../lib/crypto.ts';
import { parseCookies } from './http.ts';
import { ApiError } from './error-handler.ts';

export const SESSION_COOKIE_NAME = 'voltiq_session';
export const CART_COOKIE_NAME = 'voltiq_cart';

export async function resolveSessionUser(
  req: IncomingMessage,
  repo: VoltiqRepository
): Promise<UserEntity | null> {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const session = await repo.findSession(sha256(rawToken));
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await repo.deleteSession(session.tokenHash);
    return null;
  }

  const user = await repo.findUserById(session.userId);
  if (!user || user.status !== 'active') return null;
  return user;
}

export async function requireAuth(
  req: IncomingMessage,
  repo: VoltiqRepository
): Promise<UserEntity> {
  const user = await resolveSessionUser(req, repo);
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required for this operation.');
  }
  return user;
}

export async function requireAdmin(
  req: IncomingMessage,
  repo: VoltiqRepository
): Promise<UserEntity> {
  const user = await requireAuth(req, repo);
  if (user.role !== 'admin') {
    throw new ApiError(403, 'FORBIDDEN', 'Store Admin privileges are required.');
  }
  return user;
}
