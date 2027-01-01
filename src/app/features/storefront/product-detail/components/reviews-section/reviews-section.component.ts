import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageMeta } from '@core/models/api-response.model';
import { ReviewItem, ReviewSummary } from '@core/models/commerce.models';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { CatalogApi } from '../../../listing/data-access/catalog.api';

/** Rating histogram + paginated reviews ("Show more" appends). Rendered under @defer (on viewport). */
@Component({
  selector: 'app-reviews-section',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatIconModule, MatProgressBarModule, RatingStarsComponent, EmptyStateComponent],
  templateUrl: './reviews-section.component.html',
  styleUrl: './reviews-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsSectionComponent implements OnInit {
  private readonly api = inject(CatalogApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly slug = input.required<string>();

  protected readonly items = signal<ReviewItem[]>([]);
  protected readonly summary = signal<ReviewSummary | null>(null);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal(false);

  protected readonly hasMore = computed(() => {
    const m = this.meta();
    return !!m && m.page < m.totalPages;
  });
  protected readonly maxBar = computed(() => Math.max(1, ...(this.summary()?.histogram.map((h) => h.count) ?? [1])));

  ngOnInit() {
    this.load(1);
  }

  load(page: number) {
    this.loading.set(true);
    this.error.set(false);
    this.api
      .reviews(this.slug(), page)
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.items.update((cur) => (page === 1 ? r.items : [...cur, ...r.items]));
          this.summary.set(r.summary);
          this.meta.set(r.meta);
        },
        error: () => this.error.set(true),
      });
  }

  more() {
    this.load((this.meta()?.page ?? 1) + 1);
  }
}
