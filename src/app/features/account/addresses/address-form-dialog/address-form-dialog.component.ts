import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { finalize } from 'rxjs';
import { Address } from '@core/models/commerce.models';
import { AccountApi } from '@core/account/account.api';
import { indianMobile, pincode } from '@shared/validators/custom-validators';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';

export interface AddressDialogData {
  address?: Address;
  /** First address is always the default. */
  forceDefault?: boolean;
}

/** Add / edit an address. Saves through the API and closes with the saved Address. */
@Component({
  selector: 'app-address-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatCheckboxModule],
  templateUrl: './address-form-dialog.component.html',
  styleUrl: './address-form-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressFormDialogComponent {
  private readonly api = inject(AccountApi);
  private readonly ref = inject(MatDialogRef<AddressFormDialogComponent, Address>);
  protected readonly data = inject<AddressDialogData>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    label: [this.data.address?.label ?? '', [Validators.maxLength(30)]],
    fullName: [this.data.address?.fullName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: [this.data.address?.phone ?? '', [Validators.required, indianMobile]],
    line1: [this.data.address?.line1 ?? '', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    line2: [this.data.address?.line2 ?? '', [Validators.maxLength(200)]],
    city: [this.data.address?.city ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    state: [this.data.address?.state ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    pincode: [this.data.address?.pincode ?? '', [Validators.required, pincode]],
    isDefault: [this.data.address?.isDefault ?? !!this.data.forceDefault],
  });

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      ...v,
      label: v.label.trim() || undefined,
      line2: v.line2.trim() || undefined,
      // an address cannot be "un-defaulted" directly — another one must be made default
      isDefault: this.data.address?.isDefault ? undefined : v.isDefault,
    };
    this.saving.set(true);
    this.error.set(null);
    const req$ = this.data.address ? this.api.updateAddress(this.data.address.id, body) : this.api.addAddress(body);
    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (a) => this.ref.close(a),
      error: (e: unknown) => {
        if (!applyServerErrors(this.form, e)) this.error.set(apiErrorMessage(e));
      },
    });
  }
}
