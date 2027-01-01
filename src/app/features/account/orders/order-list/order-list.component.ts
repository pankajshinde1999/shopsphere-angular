import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PageMeta } from '@core/models/api-response.model';
import { OrderStatus, OrderSummary } from '@core/models/commerce.models';
import { OrderApi } from '@core/orders/order.api';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';

const FILTERS: { value: OrderStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'PLACED', label: 'Awaiting payment' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

@Component({
  selector: 'app-order-list',
  imports: [
    DatePipe, NgOptimizedImage, RouterLink, MatPaginatorModule, MatChipsModule, MatButtonModule, MatIconModule,
    PaiseToInrPipe, StatusChipComponent, EmptyStateComponent, ImgFallbackDirective,
  ],
  templateUrl: './order-list.component.html',
  styleUrl: './order-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderListComponent implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filters = FILTERS;
  protected readonly placeholder = PLACEHOLDER_IMAGE;
  protected readonly status = signal<OrderStatus | null>(null);
  protected readonly items = signal<OrderSummary[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  private page = 1;
  private limit = 10;

  ngOnInit() {
    this.load();
  }

  setStatus(s: OrderStatus | null) {
    this.status.set(s);
    this.page = 1;
    this.load();
  }

  onPage(e: PageEvent) {
    this.page = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api
      .list({ page: this.page, limit: this.limit, status: this.status() ?? undefined })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.items.set(r.items);
          this.meta.set(r.meta);
        },
        error: () => this.error.set(true),
      });
  }
}
