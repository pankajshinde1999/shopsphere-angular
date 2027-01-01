import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { PageMeta } from '@core/models/api-response.model';
import { ProductCard, ProductFacets, ProductQuery } from '@core/models/commerce.models';
import { CatalogApi } from './catalog.api';

interface State {
  query: ProductQuery | null;
  items: ProductCard[];
  meta: PageMeta | null;
  facets: ProductFacets | null;
  loading: boolean;
  error: boolean;
}

const initial: State = { query: null, items: [], meta: null, facets: null, loading: false, error: false };

/** Listing page state. Provided by the page (one instance per visit). */
@Injectable()
export class ListingStore {
  private readonly api = inject(CatalogApi);
  private readonly state = signal<State>(initial);
  private readonly load$ = new Subject<ProductQuery>();

  readonly query = computed(() => this.state().query);
  readonly items = computed(() => this.state().items);
  readonly meta = computed(() => this.state().meta);
  readonly facets = computed(() => this.state().facets);
  readonly loading = computed(() => this.state().loading);
  readonly error = computed(() => this.state().error);
  readonly total = computed(() => this.state().meta?.total ?? 0);
  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.items().length === 0);

  constructor() {
    // switchMap: a new URL cancels the in-flight request — no out-of-order results
    this.load$
      .pipe(
        tap((query) => this.patch({ query, loading: true, error: false })),
        switchMap((q) =>
          forkJoin({ list: this.api.list(q), facets: this.api.facets(q) }).pipe(
            map((r) => ({ ok: true as const, ...r })),
            catchError(() => of({ ok: false as const })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((r) =>
        r.ok
          ? this.patch({ items: r.list.items, meta: r.list.meta, facets: r.facets, loading: false })
          : this.patch({ loading: false, error: true }),
      );
  }

  /** Loads products + facets in parallel. */
  load(q: ProductQuery) {
    this.load$.next(q);
  }

  retry() {
    const q = this.query();
    if (q) this.load(q);
  }

  private patch(p: Partial<State>) {
    this.state.update((s) => ({ ...s, ...p }));
  }
}
