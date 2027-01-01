import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, finalize, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { Address } from '@core/models/commerce.models';
import { AccountApi } from '@core/account/account.api';
import { NotificationService } from '@core/services/notification.service';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  ConfirmDialogResult,
} from '@shared/components/confirm-dialog/confirm-dialog.component';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AddressDialogData, AddressFormDialogComponent } from '../address-form-dialog/address-form-dialog.component';

const MAX_ADDRESSES = 10;

@Component({
  selector: 'app-address-book',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, EmptyStateComponent],
  templateUrl: './address-book.component.html',
  styleUrl: './address-book.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressBookComponent implements OnInit {
  private readonly api = inject(AccountApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly max = MAX_ADDRESSES;
  protected readonly addresses = signal<Address[]>([]);
  protected readonly loading = signal(true);
  protected readonly busyId = signal<string | null>(null);

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api
      .addresses()
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => this.addresses.set(list));
  }

  edit(address?: Address) {
    const data: AddressDialogData = { address, forceDefault: !address && this.addresses().length === 0 };
    this.dialog
      .open<AddressFormDialogComponent, AddressDialogData, Address>(AddressFormDialogComponent, { data, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.notify.success(address ? 'Address updated' : 'Address added');
        this.load(); // default flags may have moved
      });
  }

  makeDefault(a: Address) {
    this.busyId.set(a.id);
    this.api
      .updateAddress(a.id, { isDefault: true })
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => this.addresses.update((list) => list.map((x) => ({ ...x, isDefault: x.id === a.id }))),
        error: (e: unknown) => this.notify.error(apiErrorMessage(e)),
      });
  }

  remove(a: Address) {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
        data: { title: 'Delete this address?', message: `${a.fullName}, ${a.line1}, ${a.city}`, confirmText: 'Delete', destructive: true },
      })
      .afterClosed()
      .pipe(
        filter((r) => r === true),
        switchMap(() => {
          this.busyId.set(a.id);
          return this.api.deleteAddress(a.id).pipe(finalize(() => this.busyId.set(null)));
        }),
      )
      .subscribe({
        next: () => {
          this.notify.success('Address deleted');
          this.load();
        },
        error: (e: unknown) => this.notify.error(apiErrorMessage(e)),
      });
  }
}
