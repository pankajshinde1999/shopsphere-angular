import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { debounceTime, distinctUntilChanged, filter, finalize, switchMap } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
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
import { ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';
import { Coupon } from '../data-access/admin.models';
import { CouponDialogComponent } from './coupon-dialog.component';

@Component({
  selector: 'app-admin-coupons',
  imports: [
    ReactiveFormsModule, DatePipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule, MatPaginatorModule,
    MatProgressBarModule, PageHeaderComponent, StatusChipComponent, EmptyStateComponent, PaiseToInrPipe,
  ],
  template: `
    <app-page-header title="Coupons" subtitle="Discount codes shoppers apply at checkout">
      <button mat-flat-button (click)="open(null)"><mat-icon>add</mat-icon> New coupon</button>
    </app-page-header>
    <div class="toolbar">
      <mat-form-field subscriptSizing="dynamic" class="search">
        <mat-icon matPrefix>search</mat-icon><mat-label>Code</mat-label>
        <input matInput [formControl]="search" maxlength="15" />
      </mat-form-field>
    </div>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) {
      <app-empty-state icon="cloud_off" message="Coupons could not be loaded"><button mat-flat-button (click)="load()">Retry</button></app-empty-state>
    } @else if (!loading() && !items().length) {
      <app-empty-state icon="sell" message="No coupons yet" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr>
            <th scope="col">Code</th><th scope="col">Discount</th><th scope="col" class="num">Min order</th>
            <th scope="col" class="num">Used</th><th scope="col">Valid</th><th scope="col">Status</th><th scope="col"><span class="visually-hidden">Actions</span></th>
          </tr></thead>
          <tbody>
            @for (c of items(); track c.id) {
              <tr>
                <td><strong>{{ c.code }}</strong>@if (c.description) { <div class="muted clamp">{{ c.description }}</div> }</td>
                <td>
                  @if (c.type === 'PERCENT') { {{ c.value }}% off @if (c.maxDiscount) { <span class="muted">(max {{ c.maxDiscount | inr }})</span> } }
                  @else { {{ c.value | inr }} off }
                </td>
                <td class="num">{{ c.minOrderValue ? (c.minOrderValue | inr) : '—' }}</td>
                <td class="num">{{ c.usedCount }} / {{ c.usageLimit }}</td>
                <td>{{ c.validFrom | date: 'mediumDate' }} – {{ c.validTo | date: 'mediumDate' }}</td>
                <td><app-status-chip [status]="state(c)" /></td>
                <td class="actions">
                  <button mat-icon-button (click)="open(c)" [attr.aria-label]="'Edit ' + c.code"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button (click)="remove(c)" [attr.aria-label]="'Delete ' + c.code"><mat-icon>delete</mat-icon></button>
                </td>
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
export class AdminCouponsComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly items = signal<Coupon[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly search = new FormControl('', { nonNullable: true });
  private page = 1;

  ngOnInit() {
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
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
    this.loading.set(true);
    this.error.set(false);
    this.api
      .coupons({ q: this.search.value.trim() || undefined, page: this.page, limit: 20 })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => (this.items.set(r.items), this.meta.set(r.meta)), error: () => this.error.set(true) });
  }

  /** ACTIVE / EXPIRED / SCHEDULED / INACTIVE for the chip. */
  state(c: Coupon) {
    const now = Date.now();
    if (!c.isActive) return 'INACTIVE';
    if (new Date(c.validTo).getTime() < now) return 'EXPIRED';
    if (new Date(c.validFrom).getTime() > now) return 'SCHEDULED';
    if (c.usedCount >= c.usageLimit) return 'EXHAUSTED';
    return 'ACTIVE';
  }

  open(c: Coupon | null) {
    this.dialog
      .open<CouponDialogComponent, Coupon | null, Coupon>(CouponDialogComponent, { data: c, width: '640px' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((saved) => {
        this.notify.success(c ? `${saved.code} saved` : `${saved.code} created`);
        this.load();
      });
  }

  remove(c: Coupon) {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
        data: {
          title: `Delete ${c.code}?`,
          message: c.usedCount ? 'This coupon has been used, so it cannot be deleted — deactivate it instead.' : 'This cannot be undone.',
          confirmText: 'Delete',
          destructive: true,
        },
      })
      .afterClosed()
      .pipe(
        filter(Boolean),
        switchMap(() => this.api.deleteCoupon(c.id)),
        finalize(() => this.load()),
      )
      .subscribe({ next: () => this.notify.success(`${c.code} deleted`), error: (e: unknown) => this.notify.error(apiErrorMessage(e)) });
  }
}
