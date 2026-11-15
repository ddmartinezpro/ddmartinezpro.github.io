import { EntityKey, Producto, VentasEntities, VentasPayloads } from './ventas.model';
import { ColumnKey, FieldKey, VentasTexts, fill } from './ventas-texts';

export type FieldType = 'text' | 'textarea' | 'tel' | 'url' | 'integer' | 'money' | 'date' | 'select' | 'checkbox';

export interface FieldConfig {
  key: FieldKey;
  type: FieldType;
  required?: boolean;
  min?: number;
  /** For `select`: the collection whose records are the options. */
  options?: EntityKey;
  /** Spans both columns of the form grid. */
  wide?: boolean;
}

export type CellKind = 'text' | 'number' | 'money' | 'date' | 'bool' | 'image' | 'stock' | 'badge';
export type CellValue = string | number | boolean | null | undefined;

/** Data some entities need from other collections (e.g. product prices for a sale's total). */
export interface EntityContext {
  productos: Producto[];
}

export interface ColumnConfig<K extends EntityKey> {
  key: ColumnKey;
  kind: CellKind;
  value(item: VentasEntities[K], context: EntityContext): CellValue;
}

export type FormValue = Record<string, string | number | boolean | null>;

/** A rule across fields; blocking issues prevent saving, the others are shown as warnings. */
export interface FormIssue {
  field: FieldKey;
  message: string;
  blocking: boolean;
}

// Members use method syntax on purpose: it lets a config of one collection be used as EntityConfig<EntityKey>.
export interface EntityConfig<K extends EntityKey> {
  key: K;
  fields: FieldConfig[];
  columns: ColumnConfig<K>[];
  /** Short label of a record (notices, confirmation, row actions). */
  name(item: VentasEntities[K]): string;
  search(item: VentasEntities[K]): string;
  sort(a: VentasEntities[K], b: VentasEntities[K]): number;
  filter?: { field: FieldKey; options: EntityKey; matches(item: VentasEntities[K], id: number): boolean };
  toForm(item: VentasEntities[K] | null): FormValue;
  toPayload(value: FormValue): VentasPayloads[K];
  payloadName(value: FormValue): string;
  validate?(value: FormValue, context: EntityContext, texts: VentasTexts, editing: VentasEntities[K] | null): FormIssue[];
}

// --- Value helpers ---------------------------------------------------------------------------

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const number = (value: unknown): number => Number(value ?? 0);
const id = (value: unknown): number => Number(value ?? 0);
/** Optional dates travel as `null` (the API contract); optional texts as `''`. */
const optionalDate = (value: unknown): string | null => text(value) || null;
const dayOf = (value: string | null | undefined): string => (value ? value.substring(0, 10) : '');
const byName = (a: string, b: string): number => a.localeCompare(b, 'es', { sensitivity: 'base' });

function nameOnly<K extends 'tipoPagos' | 'estadoVentas' | 'categoriaProductos'>(
  key: K,
  field: FieldKey & keyof VentasEntities[K] & keyof VentasPayloads[K],
): EntityConfig<K> {
  const nameOf = (item: VentasEntities[K]) => String(item[field]);
  return {
    key,
    fields: [{ key: field, type: 'text', required: true, wide: true }],
    columns: [
      { key: 'name', kind: 'text', value: nameOf },
      { key: 'created', kind: 'date', value: (item) => item.createdAt },
    ],
    name: nameOf,
    search: nameOf,
    sort: (a, b) => byName(nameOf(a), nameOf(b)),
    toForm: (item) => ({ [field]: item ? nameOf(item) : '' }),
    toPayload: (value) => ({ [field]: text(value[field]) }) as unknown as VentasPayloads[K],
    payloadName: (value) => text(value[field]),
  };
}

const productPrice = (context: EntityContext, productId: number): number =>
  context.productos.find((producto) => producto.id === productId)?.precioVenta ?? 0;

// --- Configs per collection -------------------------------------------------------------------

export const ENTITY_CONFIGS: { [K in EntityKey]: EntityConfig<K> } = {
  tipoPagos: nameOnly('tipoPagos', 'tipoPagoNombre'),
  estadoVentas: nameOnly('estadoVentas', 'nombre'),
  categoriaProductos: nameOnly('categoriaProductos', 'categoriaProductoNombre'),

  proveedores: {
    key: 'proveedores',
    fields: [
      { key: 'nombreApellidos', type: 'text', required: true, wide: true },
      { key: 'proveedorTelefono', type: 'tel' },
      { key: 'proveedorDireccion', type: 'text' },
    ],
    columns: [
      { key: 'name', kind: 'text', value: (item) => item.nombreApellidos },
      { key: 'phone', kind: 'text', value: (item) => item.proveedorTelefono },
      { key: 'address', kind: 'text', value: (item) => item.proveedorDireccion },
    ],
    name: (item) => item.nombreApellidos,
    search: (item) => [item.nombreApellidos, item.proveedorTelefono, item.proveedorDireccion].join(' '),
    sort: (a, b) => byName(a.nombreApellidos, b.nombreApellidos),
    toForm: (item) => ({
      nombreApellidos: item?.nombreApellidos ?? '',
      proveedorTelefono: item?.proveedorTelefono ?? '',
      proveedorDireccion: item?.proveedorDireccion ?? '',
    }),
    toPayload: (value) => ({
      nombreApellidos: text(value['nombreApellidos']),
      proveedorTelefono: text(value['proveedorTelefono']),
      proveedorDireccion: text(value['proveedorDireccion']),
    }),
    payloadName: (value) => text(value['nombreApellidos']),
  },

  productos: {
    key: 'productos',
    fields: [
      { key: 'productoNombre', type: 'text', required: true, wide: true },
      { key: 'categoriaProductoId', type: 'select', required: true, options: 'categoriaProductos' },
      { key: 'proveedorId', type: 'select', required: true, options: 'proveedores' },
      { key: 'precio', type: 'money', required: true, min: 0.01 },
      { key: 'precioVenta', type: 'money', required: true, min: 0.01 },
      { key: 'cantidad', type: 'integer', required: true, min: 0 },
      { key: 'fechaAdquisicion', type: 'date' },
      { key: 'productoImg', type: 'url', wide: true },
      { key: 'descripcion', type: 'textarea', wide: true },
    ],
    columns: [
      { key: 'image', kind: 'image', value: (item) => item.productoImg },
      { key: 'product', kind: 'text', value: (item) => item.productoNombre },
      { key: 'category', kind: 'text', value: (item) => item.categoriaProducto?.nombre },
      { key: 'provider', kind: 'text', value: (item) => item.proveedor?.nombre },
      { key: 'stock', kind: 'stock', value: (item) => item.cantidad },
      { key: 'cost', kind: 'money', value: (item) => item.precio },
      { key: 'price', kind: 'money', value: (item) => item.precioVenta },
    ],
    name: (item) => item.productoNombre,
    search: (item) =>
      [item.productoNombre, item.descripcion, item.categoriaProducto?.nombre, item.proveedor?.nombre].join(' '),
    sort: (a, b) => byName(a.productoNombre, b.productoNombre),
    filter: {
      field: 'categoriaProductoId',
      options: 'categoriaProductos',
      matches: (item, categoryId) => item.categoriaProducto?.id === categoryId,
    },
    toForm: (item) => ({
      productoNombre: item?.productoNombre ?? '',
      categoriaProductoId: item?.categoriaProducto?.id ?? null,
      proveedorId: item?.proveedor?.id ?? null,
      precio: item?.precio ?? null,
      precioVenta: item?.precioVenta ?? null,
      cantidad: item?.cantidad ?? 0,
      fechaAdquisicion: dayOf(item?.fechaAdquisicion),
      productoImg: item?.productoImg ?? '',
      descripcion: item?.descripcion ?? '',
    }),
    toPayload: (value) => ({
      productoNombre: text(value['productoNombre']),
      descripcion: text(value['descripcion']),
      productoImg: text(value['productoImg']),
      cantidad: number(value['cantidad']),
      precio: number(value['precio']),
      precioVenta: number(value['precioVenta']),
      fechaAdquisicion: optionalDate(value['fechaAdquisicion']),
      proveedorId: id(value['proveedorId']),
      categoriaProductoId: id(value['categoriaProductoId']),
    }),
    payloadName: (value) => text(value['productoNombre']),
    validate: (value, _context, texts) => {
      const cost = number(value['precio']);
      const price = number(value['precioVenta']);
      return cost > 0 && price > 0 && price < cost
        ? [{ field: 'precioVenta', message: texts.validation.priceBelowCost, blocking: false }]
        : [];
    },
  },

  ventas: {
    key: 'ventas',
    fields: [
      { key: 'beneficiarioNombre', type: 'text', required: true, wide: true },
      { key: 'productoId', type: 'select', required: true, options: 'productos' },
      { key: 'cantidadVenta', type: 'integer', required: true, min: 1 },
      { key: 'estadoVentaId', type: 'select', required: true, options: 'estadoVentas' },
      { key: 'tipoPagoId', type: 'select', required: true, options: 'tipoPagos' },
      { key: 'fechaVenta', type: 'date', required: true },
      { key: 'fechaPago', type: 'date' },
      { key: 'fechaLiquidacion', type: 'date' },
      { key: 'beneficiarioTelefono', type: 'tel' },
      { key: 'beneficiarioDireccion', type: 'text', wide: true },
      { key: 'conDomicilio', type: 'checkbox', wide: true },
    ],
    columns: [
      { key: 'date', kind: 'date', value: (item) => item.fechaVenta },
      { key: 'customer', kind: 'text', value: (item) => item.beneficiarioNombre },
      { key: 'product', kind: 'text', value: (item) => item.producto?.nombre },
      { key: 'quantity', kind: 'number', value: (item) => item.cantidadVenta },
      {
        key: 'total',
        kind: 'money',
        value: (item, context) => item.cantidadVenta * productPrice(context, item.producto?.id),
      },
      { key: 'status', kind: 'badge', value: (item) => item.estadoVenta?.nombre },
      { key: 'payment', kind: 'text', value: (item) => item.tipoPago?.nombre },
      { key: 'delivery', kind: 'bool', value: (item) => item.conDomicilio },
    ],
    name: (item) => `${item.beneficiarioNombre} · ${item.producto?.nombre ?? ''}`,
    search: (item) =>
      [item.beneficiarioNombre, item.producto?.nombre, item.estadoVenta?.nombre, item.tipoPago?.nombre].join(' '),
    sort: (a, b) => dayOf(b.fechaVenta).localeCompare(dayOf(a.fechaVenta)) || b.id - a.id,
    filter: {
      field: 'estadoVentaId',
      options: 'estadoVentas',
      matches: (item, statusId) => item.estadoVenta?.id === statusId,
    },
    toForm: (item) => ({
      beneficiarioNombre: item?.beneficiarioNombre ?? '',
      productoId: item?.producto?.id ?? null,
      cantidadVenta: item?.cantidadVenta ?? 1,
      estadoVentaId: item?.estadoVenta?.id ?? null,
      tipoPagoId: item?.tipoPago?.id ?? null,
      fechaVenta: dayOf(item?.fechaVenta) || dayOf(new Date().toISOString()),
      fechaPago: dayOf(item?.fechaPago),
      fechaLiquidacion: dayOf(item?.fechaLiquidacion),
      beneficiarioTelefono: item?.beneficiarioTelefono ?? '',
      beneficiarioDireccion: item?.beneficiarioDireccion ?? '',
      conDomicilio: item?.conDomicilio ?? false,
    }),
    toPayload: (value) => ({
      beneficiarioNombre: text(value['beneficiarioNombre']),
      beneficiarioTelefono: text(value['beneficiarioTelefono']),
      beneficiarioDireccion: text(value['beneficiarioDireccion']),
      productoId: id(value['productoId']),
      cantidadVenta: number(value['cantidadVenta']),
      conDomicilio: value['conDomicilio'] === true,
      estadoVentaId: id(value['estadoVentaId']),
      tipoPagoId: id(value['tipoPagoId']),
      fechaVenta: text(value['fechaVenta']),
      fechaPago: optionalDate(value['fechaPago']),
      fechaLiquidacion: optionalDate(value['fechaLiquidacion']),
    }),
    payloadName: (value) => text(value['beneficiarioNombre']),
    validate: (value, context, texts, editing) => {
      const issues: FormIssue[] = [];
      const productId = id(value['productoId']);
      const product = context.productos.find((producto) => producto.id === productId);
      if (product) {
        // Editing a sale gives its own units back before checking the stock.
        const available = product.cantidad + (editing && editing.producto?.id === productId ? editing.cantidadVenta : 0);
        if (number(value['cantidadVenta']) > available) {
          issues.push({ field: 'cantidadVenta', message: fill(texts.validation.stock, { stock: available }), blocking: true });
        }
      }
      const saleDay = text(value['fechaVenta']);
      if (saleDay && text(value['fechaPago']) && text(value['fechaPago']) < saleDay) {
        issues.push({ field: 'fechaPago', message: texts.validation.paymentBeforeSale, blocking: true });
      }
      if (saleDay && text(value['fechaLiquidacion']) && text(value['fechaLiquidacion']) < saleDay) {
        issues.push({ field: 'fechaLiquidacion', message: texts.validation.settlementBeforeSale, blocking: true });
      }
      return issues;
    },
  },
};
