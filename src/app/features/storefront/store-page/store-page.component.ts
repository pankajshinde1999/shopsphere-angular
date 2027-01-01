import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { StorePage } from '@core/models/commerce.models';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { CatalogApi } from '../listing/data-access/catalog.api';
import { ProductGridComponent } from '../listing/components/product-grid/product-grid.component';

/** /store/:vendorSlug — public vendor page with its products. */
@Component({
  selector: 'app-store-page',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, RatingStarsComponent, EmptyStateComponent, ProductGridComponent],
  templateUrl: './store-page.component.html',
  styleUrl: './store-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorePageComponent {
  private readonly api = inject(CatalogApi);
  private readonly titleSvc = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  readonly vendorSlug = input.required<string>();

  protected readonly data = signal<StorePage | null>(null);
  protected readonly loading = signal(true);
  protected readonly status = signal<'ok' | 'not-found' | 'error'>('ok');

  constructor() {
    effect(() => {
      const slug = this.vendorSlug();
      untracked(() => this.load(slug));
    });
  }

  load(slug = this.vendorSlug()) {
    this.loading.set(true);
    this.status.set('ok');
    this.api
      .store(slug)
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.data.set(d);
          this.titleSvc.setTitle(`${d.store.storeName} · ShopSphere`);
        },
        error: (e: unknown) => this.status.set(e instanceof HttpErrorResponse && e.status === 404 ? 'not-found' : 'error'),
      });
  }
}
