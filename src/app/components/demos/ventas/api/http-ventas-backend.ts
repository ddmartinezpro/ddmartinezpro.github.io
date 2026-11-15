import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom, timeout } from 'rxjs';
import { ENDPOINTS, EntityKey, VentasEntities, VentasPayloads } from '../data/ventas.model';
import { VentasBackend } from './ventas-backend';

/** Requests slower than this count as "API unreachable" (free hosts can be asleep for longer: see plan F7.8). */
const REQUEST_TIMEOUT_MS = 6000;

/** The ASP.NET Core API. PUT/DELETE answer 204 with no body, so they are read as text to avoid JSON parsing. */
export class HttpVentasBackend implements VentasBackend {
  constructor(
    private readonly http: HttpClient,
    private readonly baseUrl: string,
  ) {}

  list<K extends EntityKey>(key: K): Promise<VentasEntities[K][]> {
    return this.send(this.http.get<VentasEntities[K][]>(this.url(key)));
  }

  async create<K extends EntityKey>(key: K, payload: VentasPayloads[K]): Promise<void> {
    await this.send(this.http.post(this.url(key), payload, { responseType: 'text' }));
  }

  async update<K extends EntityKey>(key: K, id: number, payload: VentasPayloads[K]): Promise<void> {
    await this.send(this.http.put(`${this.url(key)}/${id}`, payload, { responseType: 'text' }));
  }

  async remove(key: EntityKey, id: number): Promise<void> {
    await this.send(this.http.delete(`${this.url(key)}/${id}`, { responseType: 'text' }));
  }

  private url(key: EntityKey): string {
    return `${this.baseUrl.replace(/\/$/, '')}/${ENDPOINTS[key]}`;
  }

  private send<T>(request: Observable<T>): Promise<T> {
    return firstValueFrom(request.pipe(timeout(REQUEST_TIMEOUT_MS)));
  }
}
