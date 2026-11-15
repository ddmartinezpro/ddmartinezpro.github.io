import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { VentasApiError } from './ventas-backend';

export interface ErrorTexts {
  network: string;
  notFound: string;
  conflict: string;
  validation: string;
  server: string;
  unknown: string;
}

/** ASP.NET Core error body (RFC 7807), as returned by `ValidationProblem()` / `Problem()`. */
interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[] | string>;
}

/** True when the API could not be reached at all (offline, CORS, server down, timeout). */
export function isUnreachable(error: unknown): boolean {
  return error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0);
}

/** Turns any backend error into a message for the user. */
export function describeError(error: unknown, texts: ErrorTexts): string {
  if (error instanceof VentasApiError) return error.message;
  if (isUnreachable(error)) return texts.network;
  if (!(error instanceof HttpErrorResponse)) return texts.unknown;

  const fromBody = messageFromBody(error.error);
  if (fromBody) return fromBody;

  switch (error.status) {
    case 400:
    case 422:
      return texts.validation;
    case 404:
      return texts.notFound;
    case 409:
      return texts.conflict;
    default:
      return error.status >= 500 ? texts.server : texts.unknown;
  }
}

function messageFromBody(body: unknown): string | null {
  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return null;
    try {
      return messageFromBody(JSON.parse(trimmed)); // text responses (PUT/DELETE) still carry JSON errors
    } catch {
      return trimmed.length <= 300 ? trimmed : null;
    }
  }
  if (typeof body !== 'object' || body === null) return null;

  const { message } = body as { message?: unknown };
  if (typeof message === 'string' && message) return message;

  const problem = body as ProblemDetails;
  const fieldErrors = Object.values(problem.errors ?? {}).flatMap((value) => (Array.isArray(value) ? value : [value]));
  if (fieldErrors.length) return fieldErrors.join(' ');
  return problem.detail || problem.title || null;
}
