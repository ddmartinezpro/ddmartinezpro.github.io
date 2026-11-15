import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { portfolioContent } from '../../../data/portfolio-content';
import { PortfolioLanguageService } from '../../../services/portfolio-language.service';
import { LOW_STOCK_THRESHOLD } from './api/demo-ventas-backend';
import { ENTITY_KEYS, EntityKey } from './data/ventas.model';
import { CURRENCY, EntityCrudComponent } from './entity-crud/entity-crud.component';
import { VentasStore } from './ventas-store';

const CANCELLED = /cancel|anulad/i;

/** Sales-management demo: a CRUD for six related collections over the .NET API or the in-browser demo backend. */
@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [RouterLink, EntityCrudComponent],
  providers: [VentasStore],
  templateUrl: './ventas.component.html',
  styleUrl: './ventas.component.css',
})
export class VentasComponent {
  private readonly languageService = inject(PortfolioLanguageService);
  protected readonly store = inject(VentasStore);

  /** Site-level copy (back link). */
  readonly siteNav = computed(() => portfolioContent[this.languageService.language()].nav);
  readonly texts = this.store.texts;
  readonly tabs = ENTITY_KEYS;
  readonly activeTab = signal<EntityKey>('ventas');

  private readonly money = computed(
    () => new Intl.NumberFormat(this.texts().locale, { style: 'currency', currency: CURRENCY }),
  );

  /** Figures of the current calendar month (cancelled sales excluded). */
  readonly kpis = computed(() => {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const products = new Map(this.store.data.productos().map((producto) => [producto.id, producto]));
    const sales = this.store.data
      .ventas()
      .filter((venta) => venta.fechaVenta?.startsWith(month) && !CANCELLED.test(venta.estadoVenta?.nombre ?? ''));

    let revenue = 0;
    let margin = 0;
    for (const sale of sales) {
      const product = products.get(sale.producto?.id);
      if (!product) continue;
      revenue += sale.cantidadVenta * product.precioVenta;
      margin += sale.cantidadVenta * (product.precioVenta - product.precio);
    }
    const lowStock = this.store.data
      .productos()
      .filter((producto) => producto.cantidad <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.cantidad - b.cantidad);

    return {
      sales: sales.length,
      revenue: this.money().format(revenue),
      margin: this.money().format(margin),
      lowStockCount: lowStock.length,
      lowStockNames: lowStock.map((producto) => `${producto.productoNombre} (${producto.cantidad})`).join(', '),
    };
  });

  constructor() {
    void this.store.load();
  }

  selectTab(tab: EntityKey): void {
    this.activeTab.set(tab);
  }
}
