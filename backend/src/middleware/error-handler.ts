import type { ServerResponse } from 'node:http';
import type { ValidationIssue } from '../lib/validation.ts';

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'ACCOUNT_NOT_FOUND'
  | 'FORBIDDEN'
  | 'RESOURCE_NOT_FOUND'
  | 'CONFLICT'
  | 'INSUFFICIENT_STOCK'
  | 'RATE_LIMITED'
  | 'PAYMENT_PROVIDER_ERROR'
  | 'INTERNAL';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: ValidationIssue[] | Record<string, unknown>[];

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details: ValidationIssue[] | Record<string, unknown>[] = []
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function sendError(
  res: ServerResponse,
  err: unknown,
  requestId: string
): void {
  const apiErr =
    err instanceof ApiError
      ? err
      : new ApiError(500, 'INTERNAL', 'An unexpected internal error occurred.');

  res.statusCode = apiErr.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      error: {
        code: apiErr.code,
        message: apiErr.message,
        details: apiErr.details,
        requestId,
      },
    })
  );
}
