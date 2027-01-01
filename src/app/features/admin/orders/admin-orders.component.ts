import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { debounceTime, filter, finalize } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageMeta } from '@core/models/api-response.model';
import { OrderStatus, OrderSummary } from '@core/models/commerce.models';
import { PAYMENT_METHOD_LABELS } from '@core/orders/order.models';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { AdminApi } from '../data-access/admin.api';
import { OrderDetailDialogComponent } from './order-detail-dialog.component';

const STATUSES: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

@Component({
  selector: 'app-admin-orders',
  imports: [
    ReactiveFormsModule, DatePipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule,
    MatPaginatorModule, MatProgressBarModule, PageHeaderComponent, StatusChipComponent, EmptyStateComponent, PaiseToInrPipe,
  ],
  template: `
    <app-page-header title="Orders" subtitle="Every order on the marketplace" />
    <form class="toolbar filters" [formGroup]="filters">
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Status</mat-label>
        <mat-select formControlName="status">
          <mat-option value="">Any</mat-option>
          @for (s of statuses; track s) { <mat-option [value]="s">{{ s.replace('_', ' ').toLowerCase() }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>From</mat-label>
        <input matInput type="date" formControlName="from" />
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>To</mat-label>
        <input matInput type="date" formControlName="to" />
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="search">
        <mat-icon matPrefix>search</mat-icon><mat-label>Order number</mat-label>
        <input matInput formControlName="q" maxlength="20" placeholder="SS-000123" />
      </mat-form-field>
    </form>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) {
      <app-empty-state icon="cloud_off" message="Orders could not be loaded"><button mat-flat-button (click)="load()">Retry</button></app-empty-state>
    } @else if (!loading() && !items().length) {
      <app-empty-state icon="receipt_long" message="No orders match these filters" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr>
            <th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Items</th><th scope="col" class="num">Total</th>
            <th scope="col">Payment</th><th scope="col">Status</th>
          </tr></thead>
          <tbody>
            @for (o of items(); track o.id) {
              <tr>
                <td><button type="button" class="link" (click)="open(o.orderNo)">{{ o.orderNo }}</button></td>
                <td>{{ o.createdAt | date: 'medium' }}</td>
                <td><span class="clamp">{{ o.firstItem?.title }}</span>@if (o.itemCount > 1) { <span class="muted"> · {{ o.itemCount }} units</span> }</td>
                <td class="num">{{ o.total | inr }}</td>
                <td>{{ methods[o.payment.method] }} <app-status-chip [status]="o.payment.status" /></td>
                <td><app-status-chip [status]="o.status" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (meta(); as m) { @if (m.total > m.limit) {
        <mat-paginator [length]="m.total" [pageSize]="m.limit" [pageIndex]="m.page - 1" [hidePageSize]="true" (page)="onPage($event)" aria-label="Select page" />
      } }
    }
  `,
  styleUrl: '../admin-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOrdersComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statuses = STATUSES;
  protected readonly methods = PAYMENT_METHOD_LABELS;
  protected readonly items = signal<OrderSummary[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly filters = new FormGroup({
    status: new FormControl<OrderStatus | ''>('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
    q: new FormControl('', { nonNullable: true }),
  });
  private page = 1;

  ngOnInit() {
    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.page = 1;
      this.load();
    });
    this.load();
  }

  onPage(e: PageEvent) {
    this.page = e.pageIndex + 1;
    this.load();
  }

  load() {
    const f = this.filters.getRawValue();
    this.loading.set(true);
    this.error.set(false);
    this.api
      .orders({
        status: f.status || undefined,
        q: f.q.trim() || undefined,
        from: f.from ? new Date(`${f.from}T00:00:00`).toISOString() : undefined,
        to: f.to ? new Date(`${f.to}T23:59:59`).toISOString() : undefined,
        page: this.page,
        limit: 20,
      })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => (this.items.set(r.items), this.meta.set(r.meta)), error: () => this.error.set(true) });
  }

  open(orderNo: string) {
    this.dialog
      .open<OrderDetailDialogComponent, string, boolean>(OrderDetailDialogComponent, { data: orderNo, width: '760px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.load());
  }
}
