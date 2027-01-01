import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter, finalize, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { Order, OrderItem } from '@core/models/commerce.models';
import { MyReview, ReviewApi } from '@core/reviews/review.api';
import { ReviewDialogComponent, ReviewDialogData, ReviewDialogResult } from '../../reviews/review-dialog.component';
import { OrderApi } from '@core/orders/order.api';
import { PAYMENT_METHOD_LABELS } from '@core/orders/order.models';
import { NotificationService } from '@core/services/notification.service';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { OrderSummaryCardComponent } from '@shared/components/order-summary-card/order-summary-card.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  ConfirmDialogResult,
} from '@shared/components/confirm-dialog/confirm-dialog.component';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';
import { apiErrorMessage } from '@shared/utils/api-errors';

/** Per-item status (multi-vendor), timeline, address, payment, cancel / retry payment. */
@Component({
  selector: 'app-order-detail',
  imports: [
    DatePipe, NgOptimizedImage, RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, PaiseToInrPipe,
    StatusChipComponent, EmptyStateComponent, OrderSummaryCardComponent, ImgFallbackDirective,
  ],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailComponent {
  private readonly api = inject(OrderApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly titleSvc = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reviewApi = inject(ReviewApi);

  readonly orderNo = input.required<string>();

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly status = signal<'ok' | 'not-found' | 'error'>('ok');
  protected readonly busy = signal(false);
  /** The signed-in user's reviews for products in this order, by productId. */
  protected readonly myReviews = signal<Record<string, MyReview>>({});
  protected readonly labels = PAYMENT_METHOD_LABELS;
  protected readonly placeholder = PLACEHOLDER_IMAGE;
  /** Newest event first. */
  protected readonly timeline = computed(() => [...(this.order()?.statusHistory ?? [])].reverse());
  protected readonly itemCount = computed(() => this.order()?.items.reduce((n, i) => n + i.qty, 0) ?? 0);

  constructor() {
    effect(() => {
      const no = this.orderNo();
      untracked(() => this.load(no));
    });
  }

  load(orderNo = this.orderNo()) {
    this.loading.set(true);
    this.status.set('ok');
    this.api
      .get(orderNo)
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (o) => {
          this.order.set(o);
          this.loadReviews(o);
          this.titleSvc.setTitle(`Order ${o.orderNo} · ShopSphere`);
        },
        error: (e: unknown) => this.status.set(e instanceof HttpErrorResponse && e.status === 404 ? 'not-found' : 'error'),
      });
  }

  cancel() {
    const o = this.order();
    if (!o) return;
    const paid = o.payment.status === 'PAID';
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
        data: {
          title: `Cancel order ${o.orderNo}?`,
          message: paid
            ? `All items will be cancelled and ${(o.pricing.total / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} will be refunded.`
            : 'All items in this order will be cancelled.',
          confirmText: 'Cancel order',
          cancelText: 'Keep order',
          destructive: true,
          reason: { label: 'Reason (optional)', maxLength: 200 },
        },
      })
      .afterClosed()
      .pipe(
        filter((r): r is string | true => r !== false && r !== undefined),
        switchMap((r) => {
          this.busy.set(true);
          const reason = typeof r === 'string' && r.trim().length >= 3 ? r.trim() : undefined;
          return this.api.cancel(o.orderNo, reason).pipe(finalize(() => this.busy.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.notify.success(updated.payment.status === 'REFUNDED' ? 'Order cancelled — refund issued' : 'Order cancelled');
        },
        error: (e: unknown) => {
          this.notify.error(apiErrorMessage(e));
          this.load();
        },
      });
  }

  private loadReviews(o: Order) {
    const ids = [...new Set(o.items.filter((i) => i.status === 'DELIVERED').map((i) => i.productId))];
    if (!ids.length) return;
    this.reviewApi
      .mine(ids)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (rs) => this.myReviews.set(Object.fromEntries(rs.map((r) => [r.productId, r]))), error: () => undefined });
  }

  review(i: OrderItem) {
    if (!i.slug) return;
    this.dialog
      .open<ReviewDialogComponent, ReviewDialogData, ReviewDialogResult>(ReviewDialogComponent, {
        data: { slug: i.slug, productTitle: i.title, existing: this.myReviews()[i.productId] },
      })
      .afterClosed()
      .pipe(filter((r): r is ReviewDialogResult => r !== undefined))
      .subscribe((r) =>
        this.myReviews.update((m) => {
          const next = { ...m };
          if (r) next[i.productId] = r;
          else delete next[i.productId];
          return next;
        }),
      );
  }

  retryPayment() {
    this.busy.set(true);
    this.api
      .retryPayment(this.orderNo())
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (intent) => window.location.assign(intent.redirectUrl),
        error: (e: unknown) => {
          this.notify.error(apiErrorMessage(e));
          this.load();
        },
      });
  }
}
