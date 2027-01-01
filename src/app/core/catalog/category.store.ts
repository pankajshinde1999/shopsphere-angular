import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { CategoryNode } from '@core/models/commerce.models';
import { CategoryApi } from './category.api';

/**
 * Root store for the public category tree — loaded once and shared by the header mega-menu,
 * the home page and (Phase 2) the listing filters.
 */
@Injectable({ providedIn: 'root' })
export class CategoryStore {
  private readonly api = inject(CategoryApi);

  private readonly _tree = signal<CategoryNode[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal(false);
  private loaded = false;

  readonly tree = this._tree.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** slug → node, across every level (for breadcrumbs / listing titles). */
  readonly bySlug = computed(() => {
    const map = new Map<string, CategoryNode>();
    const walk = (nodes: CategoryNode[]) =>
      nodes.forEach((n) => {
        map.set(n.slug, n);
        walk(n.children);
      });
    walk(this._tree());
    return map;
  });

  load(force = false) {
    if ((this.loaded && !force) || this._loading()) return;
    this._loading.set(true);
    this._error.set(false);
    this.api
      .tree()
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: (tree) => {
          this._tree.set(tree);
          this.loaded = true;
        },
        error: () => this._error.set(true),
      });
  }
}
