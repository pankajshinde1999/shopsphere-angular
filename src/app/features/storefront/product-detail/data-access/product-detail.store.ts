import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, catchError, map, of, switchMap, tap } from 'rxjs';
import { ProductDetailResponse } from '@core/models/commerce.models';
import { CatalogApi } from '../../listing/data-access/catalog.api';

type Status = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

/** Product detail page state (provided by the page). */
@Injectable()
export class ProductDetailStore {
  private readonly api = inject(CatalogApi);
  private readonly slug$ = new Subject<string>();

  private readonly _product = signal<ProductDetailResponse | null>(null);
  private readonly _status = signal<Status>('idle');
  private lastSlug: string | null = null;

  readonly product = this._product.asReadonly();
  readonly status = this._status.asReadonly();
  readonly loading = computed(() => this._status() === 'loading');

  constructor() {
    this.slug$
      .pipe(
        tap(() => this._status.set('loading')),
        switchMap((slug) =>
          this.api.detail(slug).pipe(
            map((p) => ({ p, status: 'ready' as Status })),
            catchError((e: unknown) =>
              of({ p: null, status: (e instanceof HttpErrorResponse && e.status === 404 ? 'not-found' : 'error') as Status }),
            ),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(({ p, status }) => {
        this._product.set(p);
        this._status.set(status);
      });
  }

  load(slug: string) {
    this.lastSlug = slug;
    this.slug$.next(slug);
  }

  retry() {
    if (this.lastSlug) this.load(this.lastSlug);
  }
}
