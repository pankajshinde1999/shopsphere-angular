import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { filter, finalize, switchMap } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Order } from '@core/models/commerce.models';
import { PAYMENT_METHOD_LABELS } from '@core/orders/order.models';
import { NotificationService } from '@core/services/notification.service';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';

/** Read-only order view for admins, with cancel (refunds a paid order). Closes with `true` when the order changed. */
@Component({
  selector: 'app-order-detail-dialog',
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatProgressBarModule, StatusChipComponent, PaiseToInrPipe],
  template: `
    <h2 mat-dialog-title>{{ orderNo }}</h2>
    <mat-dialog-content>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      @if (order(); as o) {
        <div class="facts">
          <div><span class="muted">Status</span><app-status-chip [status]="o.status" /></div>
          <div><span class="muted">Placed</span>{{ o.createdAt | date: 'medium' }}</div>
          <div><span class="muted">Payment</span>{{ methods[o.payment.method] }} · <app-status-chip [status]="o.payment.status" /></div>
          @if (o.payment.transactionId) { <div><span class="muted">Transaction</span><code>{{ o.payment.transactionId }}</code></div> }
        </div>

        <h3>Items</h3>
        <table class="table">
          <thead><tr><th scope="col">Item</th><th scope="col" class="num">Qty</th><th scope="col" class="num">Total</th><th scope="col">Status</th></tr></thead>
          <tbody>
            @for (it of o.items; track it.sku) {
              <tr>
                <td>{{ it.title }}<div class="muted">{{ it.variantName || it.sku }}@if (it.trackingRef) { · {{ it.trackingRef }} }</div></td>
                <td class="num">{{ it.qty }}</td>
                <td class="num">{{ it.lineTotal | inr }}</td>
                <td><app-status-chip [status]="it.status" /></td>
              </tr>
            }
          </tbody>
          <tfoot>
            <tr><th scope="row" colspan="2">Subtotal</th><td class="num">{{ o.pricing.subtotal | inr }}</td><td></td></tr>
            @if (o.pricing.discount) { <tr><th scope="row" colspan="2">Discount @if (o.coupon) { ({{ o.coupon.code }}) }</th><td class="num">−{{ o.pricing.discount | inr }}</td><td></td></tr> }
            <tr><th scope="row" colspan="2">Shipping</th><td class="num">{{ o.pricing.shipping | inr }}</td><td></td></tr>
            <tr><th scope="row" colspan="2">Tax</th><td class="num">{{ o.pricing.tax | inr }}</td><td></td></tr>
            <tr class="total"><th scope="row" colspan="2">Total</th><td class="num">{{ o.pricing.total | inr }}</td><td></td></tr>
          </tfoot>
        </table>

        <h3>Ship to</h3>
        <p>{{ o.shippingAddress.fullName }}, {{ o.shippingAddress.line1 }}, {{ o.shippingAddress.city }}, {{ o.shippingAddress.state }}
          {{ o.shippingAddress.pincode }} · {{ o.shippingAddress.phone }}</p>

        <h3>History</h3>
        <ol class="history">
          @for (h of o.statusHistory; track $index) {
            <li><app-status-chip [status]="h.status" /> <span class="muted">{{ h.at | date: 'medium' }}</span>@if (h.note) { · {{ h.note }} }</li>
          }
        </ol>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (order()?.canCancel) {
        <button mat-stroked-button class="danger" (click)="cancel()" [disabled]="busy()">Cancel order</button>
      }
      <button mat-button [mat-dialog-close]="changed">Close</button>
    </mat-dialog-actions>
  `,
  styles: `
    .facts { display: flex; flex-wrap: wrap; gap: 24px; margin: 8px 0 16px; }
    .facts div { display: flex; flex-direction: column; gap: 4px; }
    h3 { font: var(--mat-sys-title-small); margin: 16px 0 8px; }
    .table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .table th, .table td { padding: 6px 8px; text-align: left; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .num { text-align: right !important; white-space: nowrap; }
    .total { font-weight: 600; }
    .history { padding-left: 20px; margin: 0; }
    .history li { margin-bottom: 6px; }
    .muted { color: var(--mat-sys-on-surface-variant); font-size: 0.8rem; }
    .danger { color: var(--mat-sys-error); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailDialogComponent {
  protected readonly orderNo = inject<string>(MAT_DIALOG_DATA);
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly ref = inject<MatDialogRef<OrderDetailDialogComponent, boolean>>(MatDialogRef);

  protected readonly methods = PAYMENT_METHOD_LABELS;
  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected changed = false;

  constructor() {
    this.api
      .order(this.orderNo)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (o) => this.order.set(o),
        error: (e: unknown) => {
          this.notify.error(apiErrorMessage(e));
          this.ref.close(false);
        },
      });
  }

  cancel() {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
        data: {
          title: `Cancel ${this.orderNo}?`,
          message: 'Stock is restored and a paid order is refunded. The customer sees the reason.',
          confirmText: 'Cancel order',
          cancelText: 'Keep order',
          destructive: true,
          reason: { label: 'Reason', required: true, maxLength: 200 },
        },
      })
      .afterClosed()
      .pipe(
        filter((r): r is string => typeof r === 'string'),
        switchMap((reason) => {
          this.busy.set(true);
          return this.api.cancelOrder(this.orderNo, reason).pipe(finalize(() => this.busy.set(false)));
        }),
      )
      .subscribe({
        next: (o) => {
          this.order.set(o);
          this.changed = true;
          this.notify.success('Order cancelled');
        },
        error: (e: unknown) => this.notify.error(apiErrorMessage(e)),
      });
  }
}
