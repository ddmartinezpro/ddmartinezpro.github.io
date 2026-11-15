import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { ErrorTexts, describeError, isUnreachable } from './ventas-errors';
import { VentasApiError } from './ventas-backend';

const texts: ErrorTexts = {
  network: 'network',
  notFound: 'not found',
  conflict: 'conflict',
  validation: 'validation',
  server: 'server',
  unknown: 'unknown',
};

const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('describeError', () => {
  it('detects an unreachable API (status 0 or timeout)', () => {
    expect(isUnreachable(http(0, null))).toBeTrue();
    expect(isUnreachable(new TimeoutError())).toBeTrue();
    expect(isUnreachable(http(500, null))).toBeFalse();
    expect(describeError(http(0, null), texts)).toBe('network');
  });

  it('shows the { message } of the backend', () => {
    expect(describeError(http(409, { message: 'Product has sales' }), texts)).toBe('Product has sales');
  });

  it('reads ASP.NET ProblemDetails: field errors first, then detail and title', () => {
    const validation = { title: 'One or more validation errors occurred.', errors: { Nombre: ['Nombre is required.'] } };
    expect(describeError(http(400, validation), texts)).toBe('Nombre is required.');
    expect(describeError(http(409, { title: 'Conflict', detail: 'Stock is not enough.' }), texts)).toBe(
      'Stock is not enough.',
    );
  });

  it('parses JSON errors of text responses (PUT/DELETE are requested as text)', () => {
    expect(describeError(http(409, '{"message":"In use"}'), texts)).toBe('In use');
  });

  it('falls back to a message per status', () => {
    expect(describeError(http(404, null), texts)).toBe('not found');
    expect(describeError(http(503, null), texts)).toBe('server');
    expect(describeError(new VentasApiError('demo rule'), texts)).toBe('demo rule');
  });
});
