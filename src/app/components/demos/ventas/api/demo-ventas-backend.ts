import {
  CategoriaProductoPayload,
  EntityKey,
  EstadoVentaPayload,
  ProductoPayload,
  ProveedorPayload,
  ReferenciaDto,
  TipoPagoPayload,
  VentaPayload,
  VentasEntities,
  VentasPayloads,
} from '../data/ventas.model';
import { VentasApiError, VentasBackend } from './ventas-backend';

/** Messages of the business rules (already translated by the caller; `{product}`/`{stock}` are replaced here). */
export interface DemoMessages {
  notFound: string;
  insufficientStock: string;
  inUseBySales: string;
  inUseByProducts: string;
}

interface Row {
  id: number;
  createdAt: string;
  updatedAt: string;
}

/** Stored like the database: foreign keys as ids; list() resolves them into `{ id, nombre }` references. */
interface DemoState {
  version: 1;
  nextId: number;
  tipoPagos: (Row & TipoPagoPayload)[];
  estadoVentas: (Row & EstadoVentaPayload)[];
  categoriaProductos: (Row & CategoriaProductoPayload)[];
  proveedores: (Row & ProveedorPayload)[];
  productos: (Row & ProductoPayload)[];
  ventas: (Row & VentaPayload)[];
}

export interface DemoBackendOptions {
  messages: () => DemoMessages;
  /** Where the data persists; null keeps it in memory only (tests, private mode). */
  storage?: Storage | null;
  /** Artificial latency so loading states are visible like with a real API. */
  delayMs?: number;
  /** Reference date for the sample sales ("this month"); defaults to today. */
  today?: Date;
}

export const DEMO_STORAGE_KEY = 'ventas-demo-v1';
export const LOW_STOCK_THRESHOLD = 5;

/**
 * In-browser implementation of the Ventas API with sample data. It applies the same business rules the
 * .NET backend should (plan F7.2): sales take stock and give it back, and records in use cannot be deleted.
 */
export class DemoVentasBackend implements VentasBackend {
  private state: DemoState;

  constructor(private readonly options: DemoBackendOptions) {
    this.state = this.read() ?? this.seed();
  }

  async list<K extends EntityKey>(key: K): Promise<VentasEntities[K][]> {
    await this.delay();
    return this.toDtos(key);
  }

  async create<K extends EntityKey>(key: K, payload: VentasPayloads[K]): Promise<void> {
    await this.delay();
    if (key === 'ventas') this.takeStock(payload as VentaPayload);
    const now = new Date().toISOString();
    const rows = this.state[key] as unknown as (Row & VentasPayloads[K])[];
    rows.push({ ...payload, id: this.state.nextId++, createdAt: now, updatedAt: now });
    this.write();
  }

  async update<K extends EntityKey>(key: K, id: number, payload: VentasPayloads[K]): Promise<void> {
    await this.delay();
    const rows = this.state[key] as unknown as (Row & VentasPayloads[K])[];
    const index = rows.findIndex((row) => row.id === id);
    if (index === -1) throw new VentasApiError(this.messages().notFound, 404);

    if (key === 'ventas') {
      const previous = rows[index] as unknown as Row & VentaPayload;
      this.giveBackStock(previous);
      try {
        this.takeStock(payload as VentaPayload);
      } catch (error) {
        this.takeStock(previous); // keep the stock untouched when the edit is rejected
        throw error;
      }
    }
    rows[index] = { ...rows[index], ...payload, id, updatedAt: new Date().toISOString() };
    this.write();
  }

  async remove(key: EntityKey, id: number): Promise<void> {
    await this.delay();
    const rows = this.state[key] as Row[];
    const row = rows.find((item) => item.id === id);
    if (!row) throw new VentasApiError(this.messages().notFound, 404);

    this.assertNotInUse(key, id);
    if (key === 'ventas') this.giveBackStock(row as Row & VentaPayload);
    this.state[key] = rows.filter((item) => item.id !== id) as never;
    this.write();
  }

  /** Back to the sample data. */
  reset(): void {
    this.state = this.seed();
    this.write();
  }

  // --- Business rules -----------------------------------------------------------------

  private takeStock(venta: VentaPayload): void {
    const product = this.state.productos.find((item) => item.id === venta.productoId);
    if (!product) throw new VentasApiError(this.messages().notFound, 404);
    if (venta.cantidadVenta > product.cantidad) {
      throw new VentasApiError(
        this.messages()
          .insufficientStock.replace('{product}', product.productoNombre)
          .replace('{stock}', String(product.cantidad)),
        409,
      );
    }
    product.cantidad -= venta.cantidadVenta;
  }

  private giveBackStock(venta: VentaPayload): void {
    const product = this.state.productos.find((item) => item.id === venta.productoId);
    if (product) product.cantidad += venta.cantidadVenta;
  }

  private assertNotInUse(key: EntityKey, id: number): void {
    const { ventas, productos } = this.state;
    const usedBySales =
      (key === 'productos' && ventas.some((venta) => venta.productoId === id)) ||
      (key === 'tipoPagos' && ventas.some((venta) => venta.tipoPagoId === id)) ||
      (key === 'estadoVentas' && ventas.some((venta) => venta.estadoVentaId === id));
    if (usedBySales) throw new VentasApiError(this.messages().inUseBySales, 409);

    const usedByProducts =
      (key === 'proveedores' && productos.some((producto) => producto.proveedorId === id)) ||
      (key === 'categoriaProductos' && productos.some((producto) => producto.categoriaProductoId === id));
    if (usedByProducts) throw new VentasApiError(this.messages().inUseByProducts, 409);
  }

  // --- DTO mapping (same shape as the API responses) ----------------------------------

  private toDtos<K extends EntityKey>(key: K): VentasEntities[K][] {
    const { tipoPagos, estadoVentas, categoriaProductos, proveedores, productos, ventas } = this.state;
    const ref = <T extends Row>(rows: T[], id: number, name: (row: T) => string): ReferenciaDto => {
      const row = rows.find((item) => item.id === id);
      return { id, nombre: row ? name(row) : '—' };
    };
    const copy = <T>(rows: T[]): T[] => rows.map((row) => ({ ...row }));

    switch (key) {
      case 'productos':
        return productos.map(({ proveedorId, categoriaProductoId, ...rest }) => ({
          ...rest,
          proveedor: ref(proveedores, proveedorId, (row) => row.nombreApellidos),
          categoriaProducto: ref(categoriaProductos, categoriaProductoId, (row) => row.categoriaProductoNombre),
        })) as VentasEntities[K][];
      case 'ventas':
        return ventas.map(({ productoId, tipoPagoId, estadoVentaId, ...rest }) => ({
          ...rest,
          producto: ref(productos, productoId, (row) => row.productoNombre),
          tipoPago: ref(tipoPagos, tipoPagoId, (row) => row.tipoPagoNombre),
          estadoVenta: ref(estadoVentas, estadoVentaId, (row) => row.nombre),
        })) as VentasEntities[K][];
      default:
        return copy(this.state[key] as unknown[]) as VentasEntities[K][];
    }
  }

  // --- Persistence ----------------------------------------------------------------------

  private read(): DemoState | null {
    try {
      const raw = this.options.storage?.getItem(DEMO_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as DemoState;
      return parsed.version === 1 ? parsed : null;
    } catch {
      return null;
    }
  }

  private write(): void {
    try {
      this.options.storage?.setItem(DEMO_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage full or blocked: the demo keeps working in memory.
    }
  }

  private messages(): DemoMessages {
    return this.options.messages();
  }

  private delay(): Promise<void> {
    const ms = this.options.delayMs ?? 0;
    return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
  }

  // --- Sample data ----------------------------------------------------------------------

  private seed(): DemoState {
    const today = this.options.today ?? new Date();
    const day = (offset: number): string => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
      const pad = (value: number) => String(value).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    // Keeps the sample sales inside the current month for "this month" figures, whatever today is.
    const thisMonth = (daysAgo: number): string => day(-Math.min(daysAgo, today.getDate() - 1));
    const stamp = day(-40) + 'T09:00:00.000Z';
    const row = (id: number) => ({ id, createdAt: stamp, updatedAt: stamp });

    return {
      version: 1,
      nextId: 100,
      tipoPagos: [
        { ...row(1), tipoPagoNombre: 'Efectivo' },
        { ...row(2), tipoPagoNombre: 'Transferencia' },
        { ...row(3), tipoPagoNombre: 'Tarjeta' },
      ],
      estadoVentas: [
        { ...row(11), nombre: 'Pendiente' },
        { ...row(12), nombre: 'Pagada' },
        { ...row(13), nombre: 'Entregada' },
        { ...row(14), nombre: 'Cancelada' },
      ],
      categoriaProductos: [
        { ...row(21), categoriaProductoNombre: 'Electrónica' },
        { ...row(22), categoriaProductoNombre: 'Hogar' },
        { ...row(23), categoriaProductoNombre: 'Accesorios' },
      ],
      proveedores: [
        { ...row(31), nombreApellidos: 'Distribuidora Caribe', proveedorTelefono: '+53 7 555 0101', proveedorDireccion: 'La Habana' },
        { ...row(32), nombreApellidos: 'TecnoImport', proveedorTelefono: '+53 42 55 0202', proveedorDireccion: 'Santa Clara' },
        { ...row(33), nombreApellidos: 'Artesanías del Centro', proveedorTelefono: '', proveedorDireccion: 'Cienfuegos' },
      ],
      productos: [
        product(41, 'Auriculares Bluetooth', 'Inalámbricos, 20 h de batería.', 22, 18, 29.9, 32, 21),
        product(42, 'Cafetera italiana', 'Aluminio, 6 tazas.', 3, 12, 19.5, 31, 22),
        product(43, 'Lámpara LED de escritorio', 'Luz regulable, USB.', 9, 10, 16, 31, 22),
        product(44, 'Cargador USB-C 30 W', 'Carga rápida.', 38, 6, 11.5, 32, 21),
        product(45, 'Funda para portátil 15"', 'Tela acolchada hecha a mano.', 4, 9, 15, 33, 23),
        product(46, 'Ventilador de pie', '3 velocidades.', 2, 25, 39, 31, 22),
      ].map((item) => ({ ...item, ...row(item.id), fechaAdquisicion: day(-45) })),
      ventas: [
        sale(51, 'María González', '+53 5 111 2233', 41, 1, true, 13, 2, thisMonth(1), thisMonth(1)),
        sale(52, 'Carlos Pérez', '', 44, 2, false, 12, 1, thisMonth(2), thisMonth(2)),
        sale(53, 'Ana Rodríguez', '+53 5 222 3344', 42, 1, true, 11, 2, thisMonth(3), null),
        sale(54, 'Luis Fernández', '', 43, 1, false, 13, 3, thisMonth(5), thisMonth(5)),
        sale(55, 'Elena Martín', '+53 5 333 4455', 45, 2, true, 12, 2, thisMonth(8), thisMonth(9)),
        sale(56, 'Jorge Díaz', '', 46, 1, true, 13, 1, thisMonth(12), thisMonth(12)),
        sale(57, 'Lucía Romero', '+53 5 444 5566', 41, 1, false, 13, 3, day(-36), day(-36)),
        sale(58, 'Pedro Sánchez', '', 44, 3, false, 14, 1, day(-42), null),
      ].map((item) => ({ ...item, ...row(item.id) })),
    };
  }
}

function product(
  id: number,
  productoNombre: string,
  descripcion: string,
  cantidad: number,
  precio: number,
  precioVenta: number,
  proveedorId: number,
  categoriaProductoId: number,
): ProductoPayload & { id: number } {
  return { id, productoNombre, descripcion, productoImg: '', cantidad, precio, precioVenta, proveedorId, categoriaProductoId };
}

function sale(
  id: number,
  beneficiarioNombre: string,
  beneficiarioTelefono: string,
  productoId: number,
  cantidadVenta: number,
  conDomicilio: boolean,
  estadoVentaId: number,
  tipoPagoId: number,
  fechaVenta: string,
  fechaPago: string | null,
): VentaPayload & { id: number } {
  return {
    id,
    beneficiarioNombre,
    beneficiarioTelefono,
    beneficiarioDireccion: conDomicilio ? 'Santa Clara' : '',
    productoId,
    cantidadVenta,
    conDomicilio,
    estadoVentaId,
    tipoPagoId,
    fechaVenta,
    fechaPago,
    fechaLiquidacion: null,
  };
}
