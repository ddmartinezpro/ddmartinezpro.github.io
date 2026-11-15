import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { LOW_STOCK_THRESHOLD } from '../api/demo-ventas-backend';
import { CellValue, ColumnConfig, ENTITY_CONFIGS, EntityConfig, EntityContext, FieldConfig, FormIssue, FormValue } from '../data/entities';
import { EntityKey, VentasEntities } from '../data/ventas.model';
import { fill } from '../data/ventas-texts';
import { VentasStore } from '../ventas-store';

type AnyItem = VentasEntities[EntityKey];

const PAGE_SIZE = 8;
/** Currency of the demo prices. */
export const CURRENCY = 'USD';

let nextId = 0;

const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim() === '' ? { required: true } : null;
const integer: ValidatorFn = (control) =>
  control.value === null || control.value === '' || Number.isInteger(Number(control.value)) ? null : { integer: true };

function validatorsFor(field: FieldConfig): ValidatorFn[] {
  const validators: ValidatorFn[] = [];
  if (field.required && field.type !== 'checkbox') validators.push(Validators.required, notBlank);
  if (field.min !== undefined) validators.push(Validators.min(field.min));
  if (field.type === 'integer') validators.push(integer);
  if (field.type === 'tel') validators.push(Validators.pattern(/^[+\d\s()-]*$/));
  if (field.type === 'url') validators.push(Validators.pattern(/^(https?:\/\/\S+)?$/));
  return validators;
}

const normalize = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Form + searchable, paginated table for one collection, driven by its EntityConfig. */
@Component({
  selector: 'app-entity-crud',
  imports: [ReactiveFormsModule],
  templateUrl: './entity-crud.component.html',
  styleUrl: './entity-crud.component.css',
})
export class EntityCrudComponent implements OnInit {
  readonly entity = input.required<EntityKey>();

  protected readonly store = inject(VentasStore);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formCard = viewChild.required<ElementRef<HTMLElement>>('formCard');
  private readonly confirmDialog = viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');

  readonly texts = this.store.texts;
  readonly uid = `crud-${nextId++}`;

  config!: EntityConfig<EntityKey>;
  form!: FormGroup<Record<string, FormControl<string | number | boolean | null>>>;

  readonly editing = signal<AnyItem | null>(null);
  readonly submitted = signal(false);
  readonly issues = signal<FormIssue[]>([]);
  readonly query = signal('');
  readonly filterId = signal<number | null>(null);
  readonly page = signal(1);
  readonly pendingDelete = signal<AnyItem | null>(null);

  readonly entityTexts = computed(() => this.texts().entities[this.entity()]);
  readonly items = computed(() => this.store.data[this.entity()]() as AnyItem[]);
  readonly context = computed<EntityContext>(() => ({ productos: this.store.data.productos() }));

  readonly filtered = computed(() => {
    const query = normalize(this.query().trim());
    const filterId = this.filterId();
    return this.items()
      .filter((item) => !query || normalize(this.config.search(item)).includes(query))
      .filter((item) => filterId === null || !this.config.filter || this.config.filter.matches(item, filterId))
      .sort((a, b) => this.config.sort(a, b));
  });
  readonly pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly currentPage = computed(() => Math.min(this.page(), this.pages()));
  readonly visible = computed(() =>
    this.filtered().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE),
  );

  /** Select options per source collection, labelled with each record's name. */
  readonly options = computed(() => {
    const result: Partial<Record<EntityKey, { id: number; label: string }[]>> = {};
    const sources = [...this.config.fields.map((field) => field.options), this.config.filter?.options];
    for (const source of sources) {
      if (!source || result[source]) continue;
      const sourceConfig = ENTITY_CONFIGS[source] as EntityConfig<EntityKey>;
      result[source] = (this.store.data[source]() as AnyItem[])
        .slice()
        .sort((a, b) => sourceConfig.sort(a, b))
        .map((item) => ({ id: item.id, label: sourceConfig.name(item) }));
    }
    return result;
  });

  readonly warnings = computed(() => this.issues().filter((issue) => !issue.blocking));

  private readonly money = computed(
    () => new Intl.NumberFormat(this.texts().locale, { style: 'currency', currency: CURRENCY }),
  );
  private readonly dates = computed(() => new Intl.DateTimeFormat(this.texts().locale, { dateStyle: 'medium' }));

  ngOnInit(): void {
    this.config = ENTITY_CONFIGS[this.entity()] as EntityConfig<EntityKey>;
    const initial = this.config.toForm(null);
    const controls: Record<string, FormControl<string | number | boolean | null>> = {};
    for (const field of this.config.fields) {
      controls[field.key] = new FormControl(initial[field.key] ?? null, validatorsFor(field));
    }
    this.form = new FormGroup(controls);
    // Cross-field rules (stock, dates, prices) are re-checked live so warnings update while typing.
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.runRules());
  }

  // --- Form -----------------------------------------------------------------------------------

  fieldId(field: FieldConfig): string {
    return `${this.uid}-${field.key}`;
  }

  /** Message shown under a field: its own validation, or a blocking cross-field rule once submitted. */
  errorFor(field: FieldConfig): string | null {
    const control = this.form.controls[field.key];
    const texts = this.texts().validation;
    if (control.invalid && (control.touched || this.submitted())) {
      const errors = control.errors ?? {};
      if (errors['required']) return texts.required;
      if (errors['min']) return fill(texts.min, { min: errors['min'].min });
      if (errors['integer']) return texts.integer;
      if (errors['pattern']) return field.type === 'url' ? texts.url : texts.phone;
    }
    const issue = this.issues().find((item) => item.blocking && item.field === field.key);
    return issue && (this.submitted() || this.form.controls[field.key].dirty) ? issue.message : null;
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    const issues = this.runRules();
    if (this.form.invalid || issues.some((issue) => issue.blocking)) {
      this.focusFirstError();
      return;
    }
    const value = this.form.getRawValue() as FormValue;
    const editing = this.editing();
    const saved = await this.store.save(
      this.entity(),
      editing ? editing.id : null,
      this.config.toPayload(value),
      this.config.payloadName(value),
    );
    if (saved) this.resetForm();
  }

  edit(item: AnyItem): void {
    this.editing.set(item);
    this.form.reset(this.config.toForm(item));
    this.submitted.set(false);
    this.runRules();
    afterNextRender(
      () => {
        const card = this.formCard().nativeElement;
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        card.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  resetForm(): void {
    this.editing.set(null);
    this.form.reset(this.config.toForm(null));
    this.submitted.set(false);
    this.issues.set([]);
  }

  private runRules(): FormIssue[] {
    const issues =
      this.config.validate?.(this.form.getRawValue() as FormValue, this.context(), this.texts(), this.editing()) ?? [];
    this.issues.set(issues);
    return issues;
  }

  private focusFirstError(): void {
    afterNextRender(
      () => this.formCard().nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      { injector: this.injector },
    );
  }

  // --- Table ---------------------------------------------------------------------------------

  setQuery(value: string): void {
    this.query.set(value);
    this.page.set(1);
  }

  setFilter(value: string): void {
    this.filterId.set(value ? Number(value) : null);
    this.page.set(1);
  }

  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.pages()));
  }

  raw(column: ColumnConfig<EntityKey>, item: AnyItem): CellValue {
    return column.value(item, this.context());
  }

  display(column: ColumnConfig<EntityKey>, item: AnyItem): string {
    const value = this.raw(column, item);
    if (value === null || value === undefined || value === '') return '—';
    switch (column.kind) {
      case 'money':
        return this.money().format(Number(value));
      case 'date':
        return this.formatDay(String(value));
      case 'bool':
        return value ? this.texts().table.yes : this.texts().table.no;
      default:
        return String(value);
    }
  }

  isLowStock(column: ColumnConfig<EntityKey>, item: AnyItem): boolean {
    return Number(this.raw(column, item)) <= LOW_STOCK_THRESHOLD;
  }

  /** Colour of a status badge, guessed from its name (works for Spanish and English names). */
  badgeTone(column: ColumnConfig<EntityKey>, item: AnyItem): string {
    const status = normalize(String(this.raw(column, item) ?? ''));
    if (/cancel|anulad|rechaz/.test(status)) return 'danger';
    if (/pend|proces|espera/.test(status)) return 'warning';
    if (/pag|entreg|complet|paid|deliver/.test(status)) return 'success';
    return 'neutral';
  }

  // --- Delete ----------------------------------------------------------------------------------

  askDelete(item: AnyItem): void {
    this.pendingDelete.set(item);
    // Open after the dialog content renders so the browser focuses its first button.
    afterNextRender(() => this.confirmDialog().nativeElement.showModal(), { injector: this.injector });
  }

  async confirmDelete(): Promise<void> {
    const item = this.pendingDelete();
    this.confirmDialog().nativeElement.close();
    if (!item) return;
    const removed = await this.store.remove(this.entity(), item.id, this.config.name(item));
    if (removed && this.editing()?.id === item.id) this.resetForm();
  }

  cancelDelete(): void {
    this.confirmDialog().nativeElement.close();
  }

  onDialogClosed(): void {
    this.pendingDelete.set(null);
  }

  /** `yyyy-MM-dd` (or ISO) as a local calendar date: no time-zone shift. */
  private formatDay(value: string): string {
    const [year, month, day] = value.substring(0, 10).split('-').map(Number);
    if (!year || !month || !day) return value;
    return this.dates().format(new Date(year, month - 1, day));
  }
}
