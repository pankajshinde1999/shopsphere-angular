import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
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
import { VendorStatus } from '@core/models/commerce.models';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';
import { AdminVendor } from '../data-access/admin.models';

@Component({
  selector: 'app-admin-vendors',
  imports: [
    ReactiveFormsModule, DatePipe, RouterLink, MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatInputModule, MatIconModule,
    MatPaginatorModule, MatProgressBarModule, PageHeaderComponent, StatusChipComponent, EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Vendors" subtitle="Approve applications and suspend stores" />
    <div class="toolbar">
      <mat-button-toggle-group [value]="status()" (change)="setStatus($event.value)" aria-label="Filter by status" hideSingleSelectionIndicator>
        <mat-button-toggle value="PENDING">Pending</mat-button-toggle>
        <mat-button-toggle value="APPROVED">Approved</mat-button-toggle>
        <mat-button-toggle value="SUSPENDED">Suspended</mat-button-toggle>
        <mat-button-toggle value="">All</mat-button-toggle>
      </mat-button-toggle-group>
      <mat-form-field subscriptSizing="dynamic" class="search">
        <mat-icon matPrefix>search</mat-icon><mat-label>Store name</mat-label>
        <input matInput [formControl]="search" maxlength="100" />
      </mat-form-field>
    </div>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) {
      <app-empty-state icon="cloud_off" message="Vendors could not be loaded"><button mat-flat-button (click)="load()">Retry</button></app-empty-state>
    } @else if (!loading() && !items().length) {
      <app-empty-state icon="storefront" message="No vendors in this list" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th scope="col">Store</th><th scope="col">Owner</th><th scope="col">GSTIN</th><th scope="col">Applied</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
          <tbody>
            @for (v of items(); track v.id) {
              <tr>
                <td>
                  @if (v.status === 'APPROVED') { <a [routerLink]="['/store', v.slug]" target="_blank">{{ v.storeName }}</a> } @else { <strong>{{ v.storeName }}</strong> }
                  @if (v.description) { <div class="muted clamp">{{ v.description }}</div> }
                </td>
                <td>{{ v.owner?.fullName }}<div class="muted">{{ v.owner?.email }}</div></td>
                <td>{{ v.gstin || '—' }}</td>
                <td>{{ v.createdAt | date: 'mediumDate' }}</td>
                <td>
                  <app-status-chip [status]="v.status" />
                  @if (v.statusReason) { <div class="muted">{{ v.statusReason }}</div> }
                </td>
                <td class="actions">
                  @if (v.status !== 'APPROVED') {
                    <button mat-flat-button (click)="approve(v)" [disabled]="busy() === v.id">{{ v.status === 'SUSPENDED' ? 'Reinstate' : 'Approve' }}</button>
                  }
                  @if (v.status !== 'SUSPENDED') {
                    <button mat-stroked-button class="danger" (click)="suspend(v)" [disabled]="busy() === v.id">{{ v.status === 'PENDING' ? 'Reject' : 'Suspend' }}</button>
                  }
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
export class AdminVendorsComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly status = signal<VendorStatus | ''>('PENDING');
  protected readonly items = signal<AdminVendor[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly search = new FormControl('', { nonNullable: true });
  private page = 1;

  ngOnInit() {
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.page = 1;
      this.load();
    });
    this.load();
  }

  setStatus(s: VendorStatus | '') {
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
      .vendors({ status: this.status() || undefined, q: this.search.value.trim() || undefined, page: this.page, limit: 20 })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => (this.items.set(r.items), this.meta.set(r.meta)), error: () => this.error.set(true) });
  }

  approve(v: AdminVendor) {
    this.confirm({
      title: `Approve ${v.storeName}?`,
      message: 'The owner becomes a vendor (after signing in again) and their products become visible.',
      confirmText: 'Approve',
    }).subscribe(() => this.change(v, 'APPROVED'));
  }

  suspend(v: AdminVendor) {
    this.confirm({
      title: `${v.status === 'PENDING' ? 'Reject' : 'Suspend'} ${v.storeName}?`,
      message: 'All of this store’s products are hidden from the storefront. The reason is shown to the vendor.',
      confirmText: v.status === 'PENDING' ? 'Reject' : 'Suspend',
      destructive: true,
      reason: { label: 'Reason', required: true, maxLength: 500 },
    }).subscribe((reason) => this.change(v, 'SUSPENDED', reason as string));
  }

  private confirm(data: ConfirmDialogData) {
    return this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, { data })
      .afterClosed()
      .pipe(filter((r): r is ConfirmDialogResult => !!r));
  }

  private change(v: AdminVendor, status: 'APPROVED' | 'SUSPENDED', reason?: string) {
    this.busy.set(v.id);
    this.api
      .setVendorStatus(v.id, status, reason)
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({
        next: () => {
          this.notify.success(status === 'APPROVED' ? `${v.storeName} approved` : `${v.storeName} suspended`);
          this.load();
        },
        error: (e: unknown) => this.notify.error(apiErrorMessage(e)),
      });
  }
}
