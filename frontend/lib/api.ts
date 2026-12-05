export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api/v1';

// Matches backend BR-008: only these flagship products are unlocked before sign-in
export const GUEST_PREVIEW_SLUGS = new Set<string>(['zenith-pro', 'chronox-s2']);

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: 'customer' | 'admin';
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the VOLTIQ backend server (http://localhost:4000). Start it with "cd backend && npm run dev".'
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
  };

  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      data.error?.code ?? 'INTERNAL',
      data.error?.message ?? 'Request failed.'
    );
  }

  return data as T;
}
