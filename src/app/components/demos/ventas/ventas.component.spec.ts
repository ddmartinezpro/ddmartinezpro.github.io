import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { VentasComponent } from './ventas.component';
import { VENTAS_API_URL } from './api/ventas-backend';
import { DEMO_STORAGE_KEY } from './api/demo-ventas-backend';

/** The demo backend answers after a short delay: wait for a condition instead of fixed sleeps. */
async function waitFor(fixture: ComponentFixture<unknown>, condition: () => boolean, timeoutMs = 3000): Promise<void> {
  const start = Date.now();
  while (!condition()) {
    if (Date.now() - start > timeoutMs) throw new Error('Timed out waiting for the condition');
    await new Promise((resolve) => setTimeout(resolve, 25));
    fixture.detectChanges();
  }
}

describe('VentasComponent (demo mode)', () => {
  let fixture: ComponentFixture<VentasComponent>;
  let element: HTMLElement;
  const rows = () => element.querySelectorAll('app-entity-crud tbody tr');
  const text = () => element.textContent ?? '';

  beforeEach(async () => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    localStorage.removeItem('portfolio-language');
    await TestBed.configureTestingModule({
      imports: [VentasComponent],
      providers: [provideRouter([]), provideHttpClient(), { provide: VENTAS_API_URL, useValue: null }],
    }).compileComponents();

    fixture = TestBed.createComponent(VentasComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
    await waitFor(fixture, () => rows().length > 1);
  });

  afterEach(() => localStorage.removeItem(DEMO_STORAGE_KEY));

  it('runs on the demo backend when no API URL is configured', () => {
    expect(element.querySelector('.mode-banner')?.textContent).toContain('Modo demo');
    expect(text()).toContain('María González');
  });

  it('shows this month figures', () => {
    const salesKpi = element.querySelector('.kpi strong')?.textContent?.trim();
    expect(Number(salesKpi)).toBeGreaterThan(0);
  });

  it('blocks invalid forms and names the problem', async () => {
    fixture.componentInstance.selectTab('categoriaProductos');
    fixture.detectChanges();
    await waitFor(fixture, () => !!element.querySelector('app-entity-crud form'));

    (element.querySelector('app-entity-crud button[type="submit"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(element.querySelector('app-entity-crud .field-error')?.textContent).toContain('obligatorio');
    expect(element.querySelector('app-entity-crud input')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('creates a record through the form', async () => {
    fixture.componentInstance.selectTab('tipoPagos');
    fixture.detectChanges();
    await waitFor(fixture, () => !!element.querySelector('app-entity-crud form input'));

    const input = element.querySelector('app-entity-crud form input') as HTMLInputElement;
    input.value = 'Bizum';
    input.dispatchEvent(new Event('input'));
    (element.querySelector('app-entity-crud button[type="submit"]') as HTMLButtonElement).click();

    await waitFor(fixture, () => text().includes('Bizum') && !!element.querySelector('.toast'));
    expect(element.querySelector('.toast')?.textContent).toContain('Bizum');
  });
});
