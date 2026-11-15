// DTOs of the Ventas REST API (ASP.NET Core). They mirror the backend contract in docs/plan-implementacion.md, Anexo A.

export interface ReferenciaDto {
  id: number;
  nombre: string;
}

interface Timestamps {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface TipoPago extends Timestamps {
  tipoPagoNombre: string;
}

export interface TipoPagoPayload {
  tipoPagoNombre: string;
}

export interface EstadoVenta extends Timestamps {
  nombre: string;
}

export interface EstadoVentaPayload {
  nombre: string;
}

export interface CategoriaProducto extends Timestamps {
  categoriaProductoNombre: string;
}

export interface CategoriaProductoPayload {
  categoriaProductoNombre: string;
}

export interface Proveedor extends Timestamps {
  nombreApellidos: string;
  proveedorTelefono?: string | null;
  proveedorDireccion?: string | null;
}

export interface ProveedorPayload {
  nombreApellidos: string;
  proveedorTelefono?: string | null;
  proveedorDireccion?: string | null;
}

export interface Producto extends Timestamps {
  productoNombre: string;
  descripcion?: string | null;
  productoImg?: string | null;
  cantidad: number;
  precio: number;
  precioVenta: number;
  fechaAdquisicion?: string | null;
  proveedor: ReferenciaDto;
  categoriaProducto: ReferenciaDto;
}

export interface ProductoPayload {
  productoNombre: string;
  descripcion?: string | null;
  productoImg?: string | null;
  cantidad: number;
  precio: number;
  precioVenta: number;
  fechaAdquisicion?: string | null;
  proveedorId: number;
  categoriaProductoId: number;
}

export interface Venta extends Timestamps {
  beneficiarioNombre: string;
  beneficiarioTelefono?: string | null;
  beneficiarioDireccion?: string | null;
  cantidadVenta: number;
  conDomicilio: boolean;
  fechaVenta: string;
  fechaPago?: string | null;
  fechaLiquidacion?: string | null;
  producto: ReferenciaDto;
  tipoPago: ReferenciaDto;
  estadoVenta: ReferenciaDto;
}

export interface VentaPayload {
  beneficiarioNombre: string;
  beneficiarioTelefono?: string | null;
  beneficiarioDireccion?: string | null;
  productoId: number;
  cantidadVenta: number;
  conDomicilio: boolean;
  estadoVentaId: number;
  fechaVenta: string;
  fechaPago?: string | null;
  fechaLiquidacion?: string | null;
  tipoPagoId: number;
}

/** Entity type per collection. */
export interface VentasEntities {
  tipoPagos: TipoPago;
  estadoVentas: EstadoVenta;
  categoriaProductos: CategoriaProducto;
  proveedores: Proveedor;
  productos: Producto;
  ventas: Venta;
}

/** Create/update body per collection. */
export interface VentasPayloads {
  tipoPagos: TipoPagoPayload;
  estadoVentas: EstadoVentaPayload;
  categoriaProductos: CategoriaProductoPayload;
  proveedores: ProveedorPayload;
  productos: ProductoPayload;
  ventas: VentaPayload;
}

export type EntityKey = keyof VentasEntities;

export const ENTITY_KEYS: EntityKey[] = [
  'ventas',
  'productos',
  'proveedores',
  'categoriaProductos',
  'estadoVentas',
  'tipoPagos',
];

/** Controller route per collection (PascalCase, as in the .NET API). */
export const ENDPOINTS: Record<EntityKey, string> = {
  tipoPagos: 'TipoPagos',
  estadoVentas: 'EstadoVentas',
  categoriaProductos: 'CategoriaProductos',
  proveedores: 'Proveedores',
  productos: 'Productos',
  ventas: 'Ventas',
};
