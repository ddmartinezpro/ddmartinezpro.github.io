import { PortfolioLanguage } from '../../../../data/portfolio-content';
import { EntityKey } from './ventas.model';
import { ErrorTexts } from '../api/ventas-errors';

export type FieldKey =
  | 'tipoPagoNombre'
  | 'nombre'
  | 'categoriaProductoNombre'
  | 'nombreApellidos'
  | 'proveedorTelefono'
  | 'proveedorDireccion'
  | 'productoNombre'
  | 'descripcion'
  | 'productoImg'
  | 'cantidad'
  | 'precio'
  | 'precioVenta'
  | 'fechaAdquisicion'
  | 'proveedorId'
  | 'categoriaProductoId'
  | 'beneficiarioNombre'
  | 'beneficiarioTelefono'
  | 'beneficiarioDireccion'
  | 'productoId'
  | 'cantidadVenta'
  | 'conDomicilio'
  | 'estadoVentaId'
  | 'tipoPagoId'
  | 'fechaVenta'
  | 'fechaPago'
  | 'fechaLiquidacion';

export type ColumnKey =
  | 'name'
  | 'created'
  | 'phone'
  | 'address'
  | 'image'
  | 'product'
  | 'category'
  | 'provider'
  | 'stock'
  | 'cost'
  | 'price'
  | 'date'
  | 'customer'
  | 'quantity'
  | 'total'
  | 'status'
  | 'payment'
  | 'delivery';

export interface VentasTexts {
  locale: string;
  title: string;
  subtitle: string;
  reload: string;
  sections: string;
  entities: Record<EntityKey, { plural: string; singular: string }>;
  fields: Record<FieldKey, string>;
  columns: Record<ColumnKey, string>;
  form: {
    create: string;
    edit: string;
    submitCreate: string;
    submitEdit: string;
    saving: string;
    cancel: string;
    choose: string;
    requiredHint: string;
  };
  table: {
    list: string;
    search: string;
    allOptions: string;
    empty: string;
    noResults: string;
    loading: string;
    actions: string;
    edit: string;
    delete: string;
    yes: string;
    no: string;
    lowStock: string;
    page: string;
    previous: string;
    next: string;
    noImage: string;
  };
  confirm: { title: string; message: string; accept: string; cancel: string };
  notices: { created: string; updated: string; deleted: string; dismiss: string };
  validation: {
    required: string;
    min: string;
    integer: string;
    phone: string;
    url: string;
    stock: string;
    paymentBeforeSale: string;
    settlementBeforeSale: string;
    priceBelowCost: string;
  };
  mode: {
    demoNoApi: string;
    demoUnreachable: string;
    api: string;
    retryApi: string;
    resetDemo: string;
    resetDone: string;
  };
  kpis: {
    title: string;
    salesThisMonth: string;
    revenueThisMonth: string;
    marginThisMonth: string;
    lowStock: string;
    lowStockNone: string;
  };
  demoErrors: {
    notFound: string;
    insufficientStock: string;
    inUseBySales: string;
    inUseByProducts: string;
  };
  errors: ErrorTexts & { load: string };
}

const es: VentasTexts = {
  locale: 'es-ES',
  title: 'Gestión de Ventas',
  subtitle: 'Administra catálogos, productos y ventas desde una sola vista.',
  reload: 'Recargar',
  sections: 'Secciones',
  entities: {
    ventas: { plural: 'Ventas', singular: 'venta' },
    productos: { plural: 'Productos', singular: 'producto' },
    proveedores: { plural: 'Proveedores', singular: 'proveedor' },
    categoriaProductos: { plural: 'Categorías', singular: 'categoría' },
    estadoVentas: { plural: 'Estados de venta', singular: 'estado de venta' },
    tipoPagos: { plural: 'Tipos de pago', singular: 'tipo de pago' },
  },
  fields: {
    tipoPagoNombre: 'Nombre',
    nombre: 'Nombre',
    categoriaProductoNombre: 'Nombre',
    nombreApellidos: 'Nombre y apellidos',
    proveedorTelefono: 'Teléfono',
    proveedorDireccion: 'Dirección',
    productoNombre: 'Nombre',
    descripcion: 'Descripción',
    productoImg: 'URL de la imagen',
    cantidad: 'Stock',
    precio: 'Precio de compra',
    precioVenta: 'Precio de venta',
    fechaAdquisicion: 'Fecha de adquisición',
    proveedorId: 'Proveedor',
    categoriaProductoId: 'Categoría',
    beneficiarioNombre: 'Cliente',
    beneficiarioTelefono: 'Teléfono',
    beneficiarioDireccion: 'Dirección',
    productoId: 'Producto',
    cantidadVenta: 'Cantidad',
    conDomicilio: 'Con entrega a domicilio',
    estadoVentaId: 'Estado',
    tipoPagoId: 'Tipo de pago',
    fechaVenta: 'Fecha de venta',
    fechaPago: 'Fecha de pago',
    fechaLiquidacion: 'Fecha de liquidación',
  },
  columns: {
    name: 'Nombre',
    created: 'Creado',
    phone: 'Teléfono',
    address: 'Dirección',
    image: 'Imagen',
    product: 'Producto',
    category: 'Categoría',
    provider: 'Proveedor',
    stock: 'Stock',
    cost: 'Compra',
    price: 'Venta',
    date: 'Fecha',
    customer: 'Cliente',
    quantity: 'Cant.',
    total: 'Total',
    status: 'Estado',
    payment: 'Pago',
    delivery: 'Domicilio',
  },
  form: {
    create: 'Añadir {entity}',
    edit: 'Editar {entity}',
    submitCreate: 'Crear',
    submitEdit: 'Guardar cambios',
    saving: 'Guardando…',
    cancel: 'Cancelar',
    choose: 'Selecciona…',
    requiredHint: 'Los campos con * son obligatorios.',
  },
  table: {
    list: 'Listado',
    search: 'Buscar',
    allOptions: 'Todos',
    empty: 'Todavía no hay registros.',
    noResults: 'Ningún registro coincide con la búsqueda.',
    loading: 'Cargando…',
    actions: 'Acciones',
    edit: 'Editar',
    delete: 'Eliminar',
    yes: 'Sí',
    no: 'No',
    lowStock: 'Bajo',
    page: 'Página {page} de {pages}',
    previous: 'Anterior',
    next: 'Siguiente',
    noImage: 'Sin imagen',
  },
  confirm: {
    title: '¿Eliminar {entity}?',
    message: 'Se eliminará «{name}». Esta acción no se puede deshacer.',
    accept: 'Eliminar',
    cancel: 'Cancelar',
  },
  notices: {
    created: 'Se ha creado «{name}».',
    updated: 'Se han guardado los cambios de «{name}».',
    deleted: 'Se ha eliminado «{name}».',
    dismiss: 'Cerrar aviso',
  },
  validation: {
    required: 'Este campo es obligatorio.',
    min: 'Debe ser {min} o más.',
    integer: 'Debe ser un número entero.',
    phone: 'Usa solo números, espacios, +, - y paréntesis.',
    url: 'Debe ser una URL que empiece por http:// o https://.',
    stock: 'Solo hay {stock} unidades en stock.',
    paymentBeforeSale: 'La fecha de pago no puede ser anterior a la venta.',
    settlementBeforeSale: 'La fecha de liquidación no puede ser anterior a la venta.',
    priceBelowCost: 'Aviso: el precio de venta es menor que el de compra.',
  },
  mode: {
    demoNoApi:
      'Modo demo: los datos son de ejemplo y se guardan solo en tu navegador. La versión conectada a la API .NET + PostgreSQL llegará pronto.',
    demoUnreachable:
      'No se pudo conectar con la API: estás usando el modo demo (datos de ejemplo guardados solo en tu navegador).',
    api: 'Conectado a la API.',
    retryApi: 'Reintentar con la API',
    resetDemo: 'Restablecer datos de ejemplo',
    resetDone: 'Datos de ejemplo restablecidos.',
  },
  kpis: {
    title: 'Resumen del mes',
    salesThisMonth: 'Ventas del mes',
    revenueThisMonth: 'Ingresos del mes',
    marginThisMonth: 'Margen del mes',
    lowStock: 'Productos con poco stock',
    lowStockNone: 'Ninguno',
  },
  demoErrors: {
    notFound: 'El registro ya no existe.',
    insufficientStock: 'No hay stock suficiente de «{product}» (quedan {stock}).',
    inUseBySales: 'No se puede eliminar: tiene ventas asociadas.',
    inUseByProducts: 'No se puede eliminar: tiene productos asociados.',
  },
  errors: {
    network: 'No se pudo conectar con la API.',
    notFound: 'El registro no existe.',
    conflict: 'La operación entra en conflicto con otros datos.',
    validation: 'Los datos enviados no son válidos.',
    server: 'Error del servidor. Inténtalo de nuevo.',
    unknown: 'Algo salió mal. Inténtalo de nuevo.',
    load: 'No se pudieron cargar los datos.',
  },
};

const en: VentasTexts = {
  locale: 'en-US',
  title: 'Sales Management',
  subtitle: 'Manage catalogs, products and sales from a single view.',
  reload: 'Reload',
  sections: 'Sections',
  entities: {
    ventas: { plural: 'Sales', singular: 'sale' },
    productos: { plural: 'Products', singular: 'product' },
    proveedores: { plural: 'Suppliers', singular: 'supplier' },
    categoriaProductos: { plural: 'Categories', singular: 'category' },
    estadoVentas: { plural: 'Sale statuses', singular: 'sale status' },
    tipoPagos: { plural: 'Payment types', singular: 'payment type' },
  },
  fields: {
    tipoPagoNombre: 'Name',
    nombre: 'Name',
    categoriaProductoNombre: 'Name',
    nombreApellidos: 'Full name',
    proveedorTelefono: 'Phone',
    proveedorDireccion: 'Address',
    productoNombre: 'Name',
    descripcion: 'Description',
    productoImg: 'Image URL',
    cantidad: 'Stock',
    precio: 'Cost price',
    precioVenta: 'Sale price',
    fechaAdquisicion: 'Purchase date',
    proveedorId: 'Supplier',
    categoriaProductoId: 'Category',
    beneficiarioNombre: 'Customer',
    beneficiarioTelefono: 'Phone',
    beneficiarioDireccion: 'Address',
    productoId: 'Product',
    cantidadVenta: 'Quantity',
    conDomicilio: 'Home delivery',
    estadoVentaId: 'Status',
    tipoPagoId: 'Payment type',
    fechaVenta: 'Sale date',
    fechaPago: 'Payment date',
    fechaLiquidacion: 'Settlement date',
  },
  columns: {
    name: 'Name',
    created: 'Created',
    phone: 'Phone',
    address: 'Address',
    image: 'Image',
    product: 'Product',
    category: 'Category',
    provider: 'Supplier',
    stock: 'Stock',
    cost: 'Cost',
    price: 'Price',
    date: 'Date',
    customer: 'Customer',
    quantity: 'Qty',
    total: 'Total',
    status: 'Status',
    payment: 'Payment',
    delivery: 'Delivery',
  },
  form: {
    create: 'Add {entity}',
    edit: 'Edit {entity}',
    submitCreate: 'Create',
    submitEdit: 'Save changes',
    saving: 'Saving…',
    cancel: 'Cancel',
    choose: 'Choose…',
    requiredHint: 'Fields marked * are required.',
  },
  table: {
    list: 'List',
    search: 'Search',
    allOptions: 'All',
    empty: 'No records yet.',
    noResults: 'No records match the search.',
    loading: 'Loading…',
    actions: 'Actions',
    edit: 'Edit',
    delete: 'Delete',
    yes: 'Yes',
    no: 'No',
    lowStock: 'Low',
    page: 'Page {page} of {pages}',
    previous: 'Previous',
    next: 'Next',
    noImage: 'No image',
  },
  confirm: {
    title: 'Delete {entity}?',
    message: '“{name}” will be deleted. This cannot be undone.',
    accept: 'Delete',
    cancel: 'Cancel',
  },
  notices: {
    created: '“{name}” created.',
    updated: '“{name}” saved.',
    deleted: '“{name}” deleted.',
    dismiss: 'Dismiss',
  },
  validation: {
    required: 'This field is required.',
    min: 'Must be {min} or more.',
    integer: 'Must be a whole number.',
    phone: 'Use only digits, spaces, +, - and parentheses.',
    url: 'Must be a URL starting with http:// or https://.',
    stock: 'Only {stock} units in stock.',
    paymentBeforeSale: 'The payment date cannot be before the sale.',
    settlementBeforeSale: 'The settlement date cannot be before the sale.',
    priceBelowCost: 'Note: the sale price is lower than the cost price.',
  },
  mode: {
    demoNoApi:
      'Demo mode: sample data, saved only in your browser. The version connected to the .NET + PostgreSQL API is coming soon.',
    demoUnreachable: 'The API could not be reached: you are using the demo mode (sample data saved only in your browser).',
    api: 'Connected to the API.',
    retryApi: 'Retry with the API',
    resetDemo: 'Reset sample data',
    resetDone: 'Sample data reset.',
  },
  kpis: {
    title: 'This month',
    salesThisMonth: 'Sales this month',
    revenueThisMonth: 'Revenue this month',
    marginThisMonth: 'Margin this month',
    lowStock: 'Low-stock products',
    lowStockNone: 'None',
  },
  demoErrors: {
    notFound: 'The record no longer exists.',
    insufficientStock: 'Not enough stock of “{product}” ({stock} left).',
    inUseBySales: 'Cannot delete: it has related sales.',
    inUseByProducts: 'Cannot delete: it has related products.',
  },
  errors: {
    network: 'The API could not be reached.',
    notFound: 'The record does not exist.',
    conflict: 'The operation conflicts with other data.',
    validation: 'The data sent is not valid.',
    server: 'Server error. Please try again.',
    unknown: 'Something went wrong. Please try again.',
    load: 'The data could not be loaded.',
  },
};

export const VENTAS_TEXTS: Record<PortfolioLanguage, VentasTexts> = { es, en };

/** Replaces `{name}` placeholders in a message. */
export function fill(message: string, values: Record<string, string | number>): string {
  return message.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}
