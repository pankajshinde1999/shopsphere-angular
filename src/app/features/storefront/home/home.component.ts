import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith } from 'rxjs';
import { ProductCard } from '@core/models/commerce.models';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CategoryStore } from '@core/catalog/category.store';
import { AuthStore } from '@core/auth/auth.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { CatalogApi } from '../listing/data-access/catalog.api';
import { ProductRailComponent } from '../shared/product-rail/product-rail.component';

interface Rail {
  items: ProductCard[];
  loading: boolean;
}

/** Icon per top-level category slug; anything unknown falls back to a generic icon. */
const CATEGORY_ICONS: Record<string, string> = {
  electronics: 'devices',
  mobiles: 'smartphone',
  audio: 'headphones',
  fashion: 'checkroom',
  't-shirts': 'apparel',
  home: 'chair',
  books: 'menu_book',
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, MatButtonModule, MatIconModule, EmptyStateComponent, ProductRailComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  protected readonly categories = inject(CategoryStore);
  protected readonly auth = inject(AuthStore);
  private readonly catalog = inject(CatalogApi);

  protected readonly topRated = this.rail('-rating');
  protected readonly newArrivals = this.rail('-createdAt');

  /** Top-level categories plus their sub-categories, flattened for the "Shop by category" grid. */
  protected readonly tiles = computed(() =>
    this.categories.tree().flatMap((c) => [c, ...c.children]).map((c) => ({
      ...c,
      icon: CATEGORY_ICONS[c.slug] ?? 'category',
      isTop: c.parentId === null,
    })),
  );

  protected readonly skeletons = Array.from({ length: 6 }, (_, i) => i);

  constructor() {
    this.categories.load();
  }

  /** One product rail as a signal: { items, loading }. Failures render an empty rail. */
  private rail(sort: string) {
    return toSignal(
      this.catalog.list({ sort, page: 1, limit: 10 }).pipe(
        map((r): Rail => ({ items: r.items, loading: false })),
        catchError(() => of<Rail>({ items: [], loading: false })),
        startWith<Rail>({ items: [], loading: true }),
      ),
      { initialValue: { items: [], loading: true } },
    );
  }
}
