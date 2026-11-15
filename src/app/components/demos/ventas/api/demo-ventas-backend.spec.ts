import { DEMO_STORAGE_KEY, DemoMessages, DemoVentasBackend } from './demo-ventas-backend';
import { VentasApiError } from './ventas-backend';
import { VentaPayload } from '../data/ventas.model';

const messages: DemoMessages = {
  notFound: 'not found',
  insufficientStock: 'no stock of {product} ({stock})',
  inUseBySales: 'used by sales',
  inUseByProducts: 'used by products',
};

/** In-memory Storage stand-in. */
class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('DemoVentasBackend', () => {
  let backend: DemoVentasBackend;
  const stockOf = async (productId: number) =>
    (await backend.list('productos')).find((producto) => producto.id === productId)!.cantidad;
  const sale = (overrides: Partial<VentaPayload> = {}): VentaPayload => ({
    beneficiarioNombre: 'Test',
    beneficiarioTelefono: '',
    beneficiarioDireccion: '',
    productoId: 44, // "Cargador USB-C 30 W", 38 in stock
    cantidadVenta: 3,
    conDomicilio: false,
    estadoVentaId: 11,
    tipoPagoId: 1,
    fechaVenta: '2026-11-10',
    fechaPago: null,
    fechaLiquidacion: null,
    ...overrides,
  });

  beforeEach(() => {
    backend = new DemoVentasBackend({ messages: () => messages, storage: null, today: new Date(2026, 10, 15) });
  });

  it('serves the sample data with resolved references, like the API', async () => {
    const productos = await backend.list('productos');
    const ventas = await backend.list('ventas');

    expect(productos.length).toBeGreaterThan(0);
    expect(productos[0].proveedor.nombre).toBeTruthy();
    expect(ventas[0].producto.nombre).toBeTruthy();
    expect('productoId' in ventas[0]).toBeFalse();
  });

  it('takes stock when a sale is created and gives it back when it is deleted', async () => {
    await backend.create('ventas', sale());
    expect(await stockOf(44)).toBe(35);

    const created = (await backend.list('ventas')).find((venta) => venta.beneficiarioNombre === 'Test')!;
    await backend.remove('ventas', created.id);
    expect(await stockOf(44)).toBe(38);
  });

  it('rejects a sale bigger than the stock without changing it', async () => {
    await expectAsync(backend.create('ventas', sale({ cantidadVenta: 999 }))).toBeRejectedWith(
      new VentasApiError('no stock of Cargador USB-C 30 W (38)', 409),
    );
    expect(await stockOf(44)).toBe(38);
  });

  it('adjusts the stock when a sale changes quantity, and keeps it when the edit is rejected', async () => {
    await backend.create('ventas', sale({ cantidadVenta: 3 }));
    const created = (await backend.list('ventas')).find((venta) => venta.beneficiarioNombre === 'Test')!;

    await backend.update('ventas', created.id, sale({ cantidadVenta: 5 }));
    expect(await stockOf(44)).toBe(33);

    await expectAsync(backend.update('ventas', created.id, sale({ cantidadVenta: 500 }))).toBeRejected();
    expect(await stockOf(44)).toBe(33);
  });

  it('refuses to delete records that other records use', async () => {
    await expectAsync(backend.remove('productos', 44)).toBeRejectedWith(new VentasApiError('used by sales', 409));
    await expectAsync(backend.remove('proveedores', 31)).toBeRejectedWith(new VentasApiError('used by products', 409));
  });

  it('persists to storage and can be reset to the sample data', async () => {
    const storage = new MemoryStorage();
    const first = new DemoVentasBackend({ messages: () => messages, storage: storage as unknown as Storage });
    await first.create('tipoPagos', { tipoPagoNombre: 'Bizum' });
    expect(storage.getItem(DEMO_STORAGE_KEY)).toContain('Bizum');

    const second = new DemoVentasBackend({ messages: () => messages, storage: storage as unknown as Storage });
    expect((await second.list('tipoPagos')).map((tipo) => tipo.tipoPagoNombre)).toContain('Bizum');

    second.reset();
    expect((await second.list('tipoPagos')).map((tipo) => tipo.tipoPagoNombre)).not.toContain('Bizum');
  });
});
