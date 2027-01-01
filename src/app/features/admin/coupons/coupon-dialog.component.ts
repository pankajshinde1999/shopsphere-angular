import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { finalize } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { paiseToRupees, rupeesToPaise } from '@shared/validators/commerce-validators';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';
import { Coupon, CouponInput } from '../data-access/admin.models';

const toDateInput = (iso?: string) => (iso ? iso.slice(0, 10) : '');

const dateOrder = (g: AbstractControl): ValidationErrors | null => {
  const from = g.get('validFrom')?.value as string;
  const to = g.get('validTo')?.value as string;
  return from && to && from >= to ? { dateOrder: true } : null;
};

/** Create (no data) or edit a coupon. Closes with the saved coupon. */
@Component({
  selector: 'app-coupon-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatSlideToggleModule],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit ' + data.code : 'New coupon' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="grid">
        <mat-form-field>
          <mat-label>Code</mat-label>
          <input matInput formControlName="code" maxlength="15" required class="upper" />
          @if (form.controls.code.hasError('pattern')) { <mat-error>4–15 letters or digits</mat-error> }
          @if (form.controls.code.hasError('server')) { <mat-error>{{ form.controls.code.getError('server') }}</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">
            <mat-option value="PERCENT">Percent off</mat-option>
            <mat-option value="FLAT">Flat ₹ off</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>{{ isPercent() ? 'Percent (1–90)' : 'Amount (₹)' }}</mat-label>
          <input matInput type="number" formControlName="value" min="1" required />
          @if (form.controls.value.invalid) { <mat-error>{{ isPercent() ? 'Between 1 and 90' : 'At least ₹1' }}</mat-error> }
        </mat-form-field>
        @if (isPercent()) {
          <mat-form-field>
            <mat-label>Max discount (₹)</mat-label>
            <input matInput type="number" formControlName="maxDiscount" min="0" />
            <mat-hint>0 = no cap</mat-hint>
          </mat-form-field>
        }
        <mat-form-field>
          <mat-label>Minimum order (₹)</mat-label>
          <input matInput type="number" formControlName="minOrderValue" min="0" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Total uses</mat-label>
          <input matInput type="number" formControlName="usageLimit" min="1" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Uses per customer</mat-label>
          <input matInput type="number" formControlName="perUserLimit" min="1" max="100" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Valid from</mat-label>
          <input matInput type="date" formControlName="validFrom" required />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Valid to</mat-label>
          <input matInput type="date" formControlName="validTo" required />
          @if (form.hasError('dateOrder')) { <mat-hint class="err">Must be after the start date</mat-hint> }
        </mat-form-field>
        <mat-form-field class="full">
          <mat-label>Description</mat-label>
          <input matInput formControlName="description" maxlength="200" />
        </mat-form-field>
        <mat-slide-toggle formControlName="isActive">Active</mat-slide-toggle>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(2, minmax(200px, 1fr)); gap: 0 16px; }
    .full { grid-column: 1 / -1; }
    .upper input, input.upper { text-transform: uppercase; }
    .err { color: var(--mat-sys-error); }
    @media (max-width: 560px) { .grid { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouponDialogComponent {
  protected readonly data = inject<Coupon | null>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<CouponDialogComponent, Coupon>>(MatDialogRef);
  private readonly api = inject(AdminApi);
  private readonly notify = inject(NotificationService);
  protected readonly saving = signal(false);

  protected readonly form = new FormGroup(
    {
      code: new FormControl({ value: this.data?.code ?? '', disabled: !!this.data }, {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9]{4,15}$/)],
      }),
      type: new FormControl<'PERCENT' | 'FLAT'>(this.data?.type ?? 'PERCENT', { nonNullable: true }),
      value: new FormControl<number>(this.data ? (this.data.type === 'FLAT' ? paiseToRupees(this.data.value) : this.data.value) : 10, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(1)],
      }),
      maxDiscount: new FormControl(paiseToRupees(this.data?.maxDiscount), { nonNullable: true, validators: [Validators.min(0)] }),
      minOrderValue: new FormControl(paiseToRupees(this.data?.minOrderValue), { nonNullable: true, validators: [Validators.min(0)] }),
      usageLimit: new FormControl(this.data?.usageLimit ?? 1000, { nonNullable: true, validators: [Validators.required, Validators.min(1)] }),
      perUserLimit: new FormControl(this.data?.perUserLimit ?? 1, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(100)] }),
      validFrom: new FormControl(toDateInput(this.data?.validFrom) || new Date().toISOString().slice(0, 10), { nonNullable: true, validators: [Validators.required] }),
      validTo: new FormControl(toDateInput(this.data?.validTo), { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl(this.data?.description ?? '', { nonNullable: true, validators: [Validators.maxLength(200)] }),
      isActive: new FormControl(this.data?.isActive ?? true, { nonNullable: true }),
    },
    { validators: dateOrder },
  );

  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  protected readonly isPercent = () => this.type() === 'PERCENT';

  constructor() {
    const syncMax = (t: string) => this.form.controls.value.setValidators([Validators.required, Validators.min(1), ...(t === 'PERCENT' ? [Validators.max(90)] : [])]);
    syncMax(this.form.controls.type.value);
    this.form.controls.type.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((t) => {
      syncMax(t);
      this.form.controls.value.updateValueAndValidity();
    });
  }

  submit() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    const body: CouponInput = {
      code: v.code.trim().toUpperCase(),
      type: v.type,
      value: v.type === 'FLAT' ? rupeesToPaise(v.value) : Math.round(v.value),
      maxDiscount: v.type === 'PERCENT' ? rupeesToPaise(v.maxDiscount) : 0,
      minOrderValue: rupeesToPaise(v.minOrderValue),
      usageLimit: Number(v.usageLimit),
      perUserLimit: Number(v.perUserLimit),
      // dates are whole days in local time: from 00:00 to 23:59:59
      validFrom: new Date(`${v.validFrom}T00:00:00`).toISOString(),
      validTo: new Date(`${v.validTo}T23:59:59`).toISOString(),
      description: v.description.trim() || undefined,
      isActive: v.isActive,
    };
    const { code: _code, ...patch } = body;
    const req$ = this.data ? this.api.updateCoupon(this.data.id, patch) : this.api.createCoupon(body);
    this.saving.set(true);
    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (c) => this.ref.close(c),
      error: (e: unknown) => {
        if (!applyServerErrors(this.form, e)) this.notify.error(apiErrorMessage(e));
      },
    });
  }
}
