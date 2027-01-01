import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Order } from '@core/models/commerce.models';
import { OrderApi } from '@core/orders/order.api';
import { PAYMENT_METHOD_LABELS } from '@core/orders/order.models';
import { NotificationService } from '@core/services/notification.service';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { apiErrorMessage } from '@shared/utils/api-errors';

type View = 'success' | 'failed' | 'refunded' | 'pending' | 'cancelled';

/** /orders/:orderNo?payment=success|failed|refunded — landing page after checkout or the mock gateway. */
@Component({
  selector: 'app-payment-result',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, PaiseToInrPipe, EmptyStateComponent],
  templateUrl: './payment-result.component.html',
  styleUrl: './payment-result.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentResultComponent {
  private readonly api = inject(OrderApi);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly orderNo = input.required<string>();
  /** Query param from the gateway redirect. The order itself (re-fetched) is the source of truth. */
  readonly payment = input<string>();

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly retrying = signal(false);
  protected readonly labels = PAYMENT_METHOD_LABELS;

  protected readonly view = computed<View>(() => {
    const o = this.order();
    if (!o) return 'pending';
    if (o.payment.status === 'REFUNDED' && this.payment() === 'refunded') return 'refunded';
    if (o.status === 'CANCELLED') return 'cancelled';
    if (o.payment.status === 'PAID' || o.payment.method === 'COD') return 'success';
    if (o.payment.status === 'FAILED') return 'failed';
    return this.payment() === 'failed' ? 'failed' : 'pending';
  });

  constructor() {
    effect(() => {
      const no = this.orderNo();
      untracked(() => this.load(no));
    });
  }

  load(orderNo = this.orderNo()) {
    this.loading.set(true);
    this.api
      .get(orderNo)
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (o) => this.order.set(o),
        error: (e: unknown) => this.notFound.set(e instanceof HttpErrorResponse && e.status === 404),
      });
  }

  retryPayment() {
    this.retrying.set(true);
    this.api
      .retryPayment(this.orderNo())
      .pipe(finalize(() => this.retrying.set(false)))
      .subscribe({
        next: (intent) => window.location.assign(intent.redirectUrl),
        error: (e: unknown) => {
          this.notify.error(apiErrorMessage(e));
          this.load();
        },
      });
  }
}
