import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSliderModule } from '@angular/material/slider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ProductFacets, ProductQuery } from '@core/models/commerce.models';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';

/** Slider works in rupees; the URL/API in paise. The right end of the slider means "no upper limit". */
const SLIDER_MAX_RUPEES = 50_000;
const SLIDER_STEP = 500;

/** Presentational: renders facets for the current query and emits filter patches. */
@Component({
  selector: 'app-filter-panel',
  imports: [MatCheckboxModule, MatSliderModule, MatSlideToggleModule, MatRadioModule, MatButtonModule, MatIconModule, PaiseToInrPipe],
  templateUrl: './filter-panel.component.html',
  styleUrl: './filter-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterPanelComponent {
  readonly facets = input<ProductFacets | null>(null);
  readonly query = input.required<ProductQuery>();
  readonly changed = output<Partial<ProductQuery>>();

  protected readonly sliderMax = SLIDER_MAX_RUPEES;
  protected readonly sliderStep = SLIDER_STEP;
  protected readonly minR = signal(0);
  protected readonly maxR = signal(SLIDER_MAX_RUPEES);

  protected readonly selectedBrands = computed(() => new Set(this.query().brand ?? []));
  /** Keep ticked brands visible even when the current filters give them 0 results. */
  protected readonly brands = computed(() => {
    const list = [...(this.facets()?.brands ?? [])];
    for (const b of this.selectedBrands()) if (!list.some((x) => x.name === b)) list.push({ name: b, count: 0 });
    return list;
  });
  protected readonly hasFilters = computed(() => {
    const q = this.query();
    return !!(q.brand?.length || q.minPrice !== undefined || q.maxPrice !== undefined || q.rating || q.inStock);
  });

  constructor() {
    // URL → slider
    effect(() => {
      const q = this.query();
      this.minR.set(q.minPrice !== undefined ? Math.round(q.minPrice / 100) : 0);
      this.maxR.set(q.maxPrice !== undefined ? Math.min(Math.round(q.maxPrice / 100), SLIDER_MAX_RUPEES) : SLIDER_MAX_RUPEES);
    });
  }

  toggleBrand(name: string, checked: boolean) {
    const next = new Set(this.selectedBrands());
    if (checked) next.add(name);
    else next.delete(name);
    this.changed.emit({ brand: next.size ? [...next] : undefined });
  }

  applyPrice() {
    const min = this.minR();
    const max = this.maxR();
    this.changed.emit({
      minPrice: min > 0 ? min * 100 : undefined,
      maxPrice: max < SLIDER_MAX_RUPEES ? max * 100 : undefined,
    });
  }

  pickRange(r: { min: number; max: number | null }) {
    this.changed.emit({ minPrice: r.min || undefined, maxPrice: r.max ?? undefined });
  }

  setRating(value: number | null) {
    this.changed.emit({ rating: value ?? undefined });
  }

  setInStock(on: boolean) {
    this.changed.emit({ inStock: on || undefined });
  }

  clearAll() {
    this.changed.emit({ brand: undefined, minPrice: undefined, maxPrice: undefined, rating: undefined, inStock: undefined });
  }

  formatLabel = (v: number) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`);
}
