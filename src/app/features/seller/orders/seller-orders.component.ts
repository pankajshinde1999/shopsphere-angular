import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe, NgOptimizedImage } from '@angular/common';
import { debounceTime, distinctUntilChanged, filter, finalize, switchMap } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageMeta } from '@core/models/api-response.model';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { SellerApi } from '../data-access/seller.api';
import { VendorOrder, VendorOrderItem } from '../data-access/seller.models';
import { ShipDialogComponent } from './ship-dialog.component';

const FILTERS = [
  { label: 'To ship', value: 'CONFIRMED' },
  { label: 'Shipped', value: 'SHIPPED' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Awaiting payment', value: 'PLACED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'All', value: '' },
];

/** Orders containing this vendor's items; fulfil item by item. */
@Component({
  selector: 'app-seller-orders',
  imports: [
    ReactiveFormsModule, DatePipe, NgOptimizedImage, MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatInputModule,
    MatIconModule, MatPaginatorModule, MatProgressBarModule, PageHeaderComponent, StatusChipComponent, EmptyStateComponent,
    PaiseToInrPipe, ImgFallbackDirective,
  ],
  templateUrl: './seller-orders.component.html',
  styleUrl: './seller-orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SellerOrdersComponent implements OnInit {
  private readonly api = inject(SellerApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  /** ?q= from the dashboard link */
  readonly q = input<string>();

  protected readonly filters = FILTERS;
  protected readonly placeholder = PLACEHOLDER_IMAGE;
  protected readonly status = signal('CONFIRMED');
  protected readonly orders = signal<VendorOrder[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly search = new FormControl('', { nonNullable: true });
  private page = 1;

  ngOnInit() {
    const q = this.q();
    if (q) {
      this.search.setValue(q, { emitEvent: false });
      this.status.set('');
    }
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.page = 1;
      this.load();
    });
    this.load();
  }

  setStatus(s: string) {
    this.status.set(s);
    this.page = 1;
    this.load();
  }

  onPage(e: PageEvent) {
    this.page = e.pageIndex + 1;
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api
      .orders({ status: this.status() || undefined, q: this.search.value.trim() || undefined, page: this.page, limit: 20 })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.orders.set(r.items);
          this.meta.set(r.meta);
        },
        error: () => this.error.set(true),
      });
  }

  ship(o: VendorOrder, it: VendorOrderItem) {
    this.dialog
      .open<ShipDialogComponent, { title: string; sku: string }, string>(ShipDialogComponent, { data: { title: it.title, sku: it.sku } })
      .afterClosed()
      .pipe(
        filter((ref): ref is string => !!ref),
        switchMap((trackingRef) => {
          this.busy.set(`${o.orderNo}:${it.sku}`);
          return this.api.setItemStatus(o.orderNo, it.sku, { status: 'SHIPPED', trackingRef }).pipe(finalize(() => this.busy.set(null)));
        }),
      )
      .subscribe({ next: (u) => this.replace(u, 'Marked as shipped'), error: (e: unknown) => this.notify.error(apiErrorMessage(e)) });
  }

  deliver(o: VendorOrder, it: VendorOrderItem) {
    this.busy.set(`${o.orderNo}:${it.sku}`);
    this.api
      .setItemStatus(o.orderNo, it.sku, { status: 'DELIVERED' })
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({ next: (u) => this.replace(u, 'Marked as delivered'), error: (e: unknown) => this.notify.error(apiErrorMessage(e)) });
  }

  isBusy(o: VendorOrder, it: VendorOrderItem) {
    return this.busy() === `${o.orderNo}:${it.sku}`;
  }

  private replace(u: VendorOrder, msg: string) {
    this.orders.update((xs) => xs.map((x) => (x.orderNo === u.orderNo ? u : x)));
    this.notify.success(msg);
  }
}
