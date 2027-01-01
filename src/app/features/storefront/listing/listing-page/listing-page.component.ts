import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { map } from 'rxjs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ProductQuery } from '@core/models/commerce.models';
import { CategoryStore } from '@core/catalog/category.store';
import { LayoutService } from '@core/services/layout.service';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ListingStore } from '../data-access/listing.store';
import { activeFilterCount, DEFAULT_LIMIT, parseProductQuery, serializeProductQuery } from '../data-access/product-query';
import { FilterPanelComponent } from '../components/filter-panel/filter-panel.component';
import { SortBarComponent } from '../components/sort-bar/sort-bar.component';
import { ProductGridComponent } from '../components/product-grid/product-grid.component';
import { FilterSheetComponent, FilterSheetData } from '../components/filter-sheet/filter-sheet.component';

/**
 * /c/:categorySlug and /search?q= — the URL is the single source of truth.
 * URL change → parse → store.load(); filter change → router.navigate (never set state directly).
 */
@Component({
  selector: 'app-listing-page',
  imports: [
    RouterLink, MatPaginatorModule, MatButtonModule, EmptyStateComponent,
    FilterPanelComponent, SortBarComponent, ProductGridComponent,
  ],
  templateUrl: './listing-page.component.html',
  styleUrl: './listing-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ListingStore],
})
export class ListingPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sheet = inject(MatBottomSheet);
  private readonly titleSvc = inject(Title);
  protected readonly store = inject(ListingStore);
  protected readonly categories = inject(CategoryStore);
  protected readonly layout = inject(LayoutService);

  /** Route param via withComponentInputBinding(); undefined on /search. */
  readonly categorySlug = input<string>();

  private readonly urlQuery = toSignal(this.route.queryParamMap.pipe(map(parseProductQuery)), {
    initialValue: { page: 1, limit: DEFAULT_LIMIT } as ProductQuery,
  });

  protected readonly query = computed<ProductQuery>(() => ({ ...this.urlQuery(), category: this.categorySlug() }));
  protected readonly category = computed(() => {
    const slug = this.categorySlug();
    return slug ? (this.categories.bySlug().get(slug) ?? null) : null;
  });
  protected readonly heading = computed(() => {
    const q = this.query().q;
    const c = this.category();
    if (q) return `Results for “${q}”${c ? ` in ${c.name}` : ''}`;
    return c?.name ?? (this.categorySlug() ? 'Products' : 'All products');
  });
  /** Breadcrumb trail from the materialized path ("electronics/audio"). */
  protected readonly crumbs = computed(() => {
    const c = this.category();
    if (!c) return [];
    const map = this.categories.bySlug();
    return c.path.split('/').map((slug) => map.get(slug)).filter((n) => !!n);
  });
  protected readonly filterCount = computed(() => activeFilterCount(this.query()));

  constructor() {
    this.categories.load();
    effect(() => {
      const q = this.query();
      untracked(() => this.store.load(q)); // products + facets in parallel
    });
    effect(() => this.titleSvc.setTitle(`${this.heading()} · ShopSphere`));
  }

  onFilterChange(patch: Partial<ProductQuery>) {
    this.navigate({ ...patch, page: 1 });
  }

  onSort(sort: string) {
    this.navigate({ sort, page: 1 });
  }

  onPage(e: PageEvent) {
    this.navigate({ page: e.pageIndex + 1, limit: e.pageSize });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openFilterSheet() {
    const data: FilterSheetData = {
      facets: this.store.facets(),
      query: this.query(),
      apply: (patch) => this.onFilterChange(patch),
    };
    this.sheet.open(FilterSheetComponent, { data });
  }

  clearFilters() {
    this.navigate({ brand: undefined, minPrice: undefined, maxPrice: undefined, rating: undefined, inStock: undefined, page: 1 });
  }

  private navigate(patch: Partial<ProductQuery>) {
    const next = { ...this.urlQuery(), ...patch };
    this.router.navigate([], { relativeTo: this.route, queryParams: serializeProductQuery(next) });
  }
}
