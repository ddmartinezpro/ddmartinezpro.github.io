import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { PortfolioLanguageService } from '../../../services/portfolio-language.service';
import { DemoVentasBackend } from './api/demo-ventas-backend';
import { HttpVentasBackend } from './api/http-ventas-backend';
import { VENTAS_API_URL, VentasBackend } from './api/ventas-backend';
import { describeError, isUnreachable } from './api/ventas-errors';
import { ENTITY_KEYS, EntityKey, VentasEntities, VentasPayloads } from './data/ventas.model';
import { VENTAS_TEXTS, fill } from './data/ventas-texts';

export type VentasMode = 'api' | 'demo';

export interface VentasNotice {
  kind: 'success' | 'error';
  message: string;
}

type Collections = { [K in EntityKey]: WritableSignal<VentasEntities[K][]> };

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * State of the Ventas demo: which backend is in use, the six collections, and loading/saving/notice state.
 * Starts with the API when `VENTAS_API_URL` is set and falls back to the demo backend if it cannot be reached.
 */
@Injectable()
export class VentasStore {
  private readonly apiUrl = inject(VENTAS_API_URL);
  private readonly language = inject(PortfolioLanguageService).language;
  private noticeTimer: number | undefined;

  readonly texts = computed(() => VENTAS_TEXTS[this.language()]);

  private readonly httpBackend = this.apiUrl ? new HttpVentasBackend(inject(HttpClient), this.apiUrl) : null;
  private readonly demoBackend = new DemoVentasBackend({
    storage: browserStorage(),
    delayMs: 200,
    messages: () => this.texts().demoErrors,
  });

  readonly mode = signal<VentasMode>(this.httpBackend ? 'api' : 'demo');
  /** Why the demo backend is in use: no API configured, or the API did not answer. */
  readonly demoReason = signal<'noApi' | 'unreachable' | null>(this.httpBackend ? null : 'noApi');
  readonly canUseApi = this.httpBackend !== null;

  readonly data: Collections = {
    tipoPagos: signal([]),
    estadoVentas: signal([]),
    categoriaProductos: signal([]),
    proveedores: signal([]),
    productos: signal([]),
    ventas: signal([]),
  };
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly notice = signal<VentasNotice | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => window.clearTimeout(this.noticeTimer));
  }

  private get backend(): VentasBackend {
    return this.mode() === 'api' && this.httpBackend ? this.httpBackend : this.demoBackend;
  }

  /** Loads every collection (relations need them all); switches to the demo backend if the API is unreachable. */
  async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const backend = this.backend;
      const results = await Promise.all(ENTITY_KEYS.map((key) => backend.list(key)));
      ENTITY_KEYS.forEach((key, index) => (this.data[key] as WritableSignal<unknown[]>).set(results[index]));
      this.loaded.set(true);
    } catch (error) {
      if (this.mode() === 'api' && isUnreachable(error)) {
        this.mode.set('demo');
        this.demoReason.set('unreachable');
        this.loading.set(false);
        return this.load();
      }
      console.error('Ventas: load failed', error);
      this.loadError.set(describeError(error, this.texts().errors) || this.texts().errors.load);
    } finally {
      this.loading.set(false);
    }
  }

  /** Creates (id null) or updates a record, then reloads: a sale changes stock, a rename changes references. */
  async save<K extends EntityKey>(key: K, id: number | null, payload: VentasPayloads[K], name: string): Promise<boolean> {
    return this.mutate(async () => {
      if (id === null) {
        await this.backend.create(key, payload);
      } else {
        await this.backend.update(key, id, payload);
      }
    }, fill(id === null ? this.texts().notices.created : this.texts().notices.updated, { name }));
  }

  async remove(key: EntityKey, id: number, name: string): Promise<boolean> {
    return this.mutate(() => this.backend.remove(key, id), fill(this.texts().notices.deleted, { name }));
  }

  async retryApi(): Promise<void> {
    if (!this.httpBackend) return;
    this.mode.set('api');
    this.demoReason.set(null);
    await this.load();
  }

  async resetDemo(): Promise<void> {
    this.demoBackend.reset();
    await this.load();
    this.notify({ kind: 'success', message: this.texts().mode.resetDone });
  }

  notify(notice: VentasNotice | null): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.set(notice);
    if (notice) {
      this.noticeTimer = window.setTimeout(() => this.notice.set(null), notice.kind === 'error' ? 7000 : 4000);
    }
  }

  private async mutate(operation: () => Promise<void>, successMessage: string): Promise<boolean> {
    if (this.saving()) return false;
    this.saving.set(true);
    try {
      await operation();
      await this.load();
      this.notify({ kind: 'success', message: successMessage });
      return true;
    } catch (error) {
      console.error('Ventas: operation failed', error);
      this.notify({ kind: 'error', message: describeError(error, this.texts().errors) });
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
