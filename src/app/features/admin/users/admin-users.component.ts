import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { debounceTime, distinctUntilChanged, filter, finalize, of, switchMap } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { AuthStore } from '@core/auth/auth.store';
import { PageMeta } from '@core/models/api-response.model';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';
import { AdminUser } from '../data-access/admin.models';

@Component({
  selector: 'app-admin-users',
  imports: [
    ReactiveFormsModule, DatePipe, MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatInputModule, MatIconModule,
    MatPaginatorModule, MatProgressBarModule, MatSlideToggleModule, PageHeaderComponent, StatusChipComponent, EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Users" subtitle="Deactivated users are signed out and cannot sign in" />
    <div class="toolbar">
      <mat-button-toggle-group [value]="role()" (change)="setRole($event.value)" aria-label="Filter by role" hideSingleSelectionIndicator>
        <mat-button-toggle value="">All</mat-button-toggle>
        <mat-button-toggle value="CUSTOMER">Customers</mat-button-toggle>
        <mat-button-toggle value="VENDOR">Vendors</mat-button-toggle>
        <mat-button-toggle value="ADMIN">Admins</mat-button-toggle>
      </mat-button-toggle-group>
      <mat-form-field subscriptSizing="dynamic" class="search">
        <mat-icon matPrefix>search</mat-icon><mat-label>Name or email</mat-label>
        <input matInput [formControl]="search" maxlength="100" />
      </mat-form-field>
    </div>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) {
      <app-empty-state icon="cloud_off" message="Users could not be loaded"><button mat-flat-button (click)="load()">Retry</button></app-empty-state>
    } @else if (!loading() && !items().length) {
      <app-empty-state icon="group" message="No users match" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Roles</th><th scope="col">Joined</th><th scope="col">Active</th></tr></thead>
          <tbody>
            @for (u of items(); track u.id) {
              <tr>
                <td>{{ u.fullName }}@if (u.phone) { <div class="muted">{{ u.phone }}</div> }</td>
                <td>{{ u.email }}</td>
                <td>@for (r of u.roles; track r) { <app-status-chip [status]="r" /> }</td>
                <td>{{ u.createdAt | date: 'mediumDate' }}</td>
                <td>
                  <mat-slide-toggle [checked]="u.isActive" (change)="toggle(u, $event)"
                                    [disabled]="busy() === u.id || u.id === me() || u.roles.includes('ADMIN')"
                                    [attr.aria-label]="(u.isActive ? 'Deactivate ' : 'Activate ') + u.fullName" />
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
export class AdminUsersComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthStore);

  protected readonly me = () => this.auth.user()?.id;
  protected readonly role = signal('');
  protected readonly items = signal<AdminUser[]>([]);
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

  setRole(r: string) {
    this.role.set(r);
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
      .users({ role: this.role() || undefined, q: this.search.value.trim() || undefined, page: this.page, limit: 20 })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => (this.items.set(r.items), this.meta.set(r.meta)), error: () => this.error.set(true) });
  }

  toggle(u: AdminUser, e: MatSlideToggleChange) {
    const activate = e.checked;
    const confirm$ = activate
      ? of(true)
      : this.dialog
          .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
            data: { title: `Deactivate ${u.fullName}?`, message: 'They are signed out on every device and cannot sign in until reactivated.', confirmText: 'Deactivate', destructive: true },
          })
          .afterClosed();
    confirm$
      .pipe(
        filter((ok) => {
          if (!ok) e.source.checked = !activate;
          return !!ok;
        }),
        switchMap(() => {
          this.busy.set(u.id);
          return this.api.setUserActive(u.id, activate).pipe(finalize(() => this.busy.set(null)));
        }),
      )
      .subscribe({
        next: (nu) => {
          this.items.update((xs) => xs.map((x) => (x.id === nu.id ? nu : x)));
          this.notify.success(activate ? `${u.fullName} activated` : `${u.fullName} deactivated`);
        },
        error: (err: unknown) => {
          e.source.checked = !activate;
          this.notify.error(apiErrorMessage(err));
        },
      });
  }
}
