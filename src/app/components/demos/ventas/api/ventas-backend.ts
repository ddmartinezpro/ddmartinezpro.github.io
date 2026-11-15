import { InjectionToken } from '@angular/core';
import { EntityKey, VentasEntities, VentasPayloads } from '../data/ventas.model';

/** Storage-agnostic access to the Ventas collections: the HTTP API or the in-browser demo. */
export interface VentasBackend {
  list<K extends EntityKey>(key: K): Promise<VentasEntities[K][]>;
  create<K extends EntityKey>(key: K, payload: VentasPayloads[K]): Promise<void>;
  update<K extends EntityKey>(key: K, id: number, payload: VentasPayloads[K]): Promise<void>;
  remove(key: EntityKey, id: number): Promise<void>;
}

/** Base URL of the ASP.NET Core API (`…/api`), or null to run the demo mode only. */
export const VENTAS_API_URL = new InjectionToken<string | null>('VENTAS_API_URL');

/** Error with a message that can be shown to the user as-is (e.g. a business rule of the demo backend). */
export class VentasApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'VentasApiError';
  }
}
