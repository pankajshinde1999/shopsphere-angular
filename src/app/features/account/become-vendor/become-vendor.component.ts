import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Vendor } from '@core/models/commerce.models';
import { AccountApi } from '@core/account/account.api';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { gstin } from '@shared/validators/custom-validators';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';

/** Apply to sell (status PENDING until an admin approves), or see the application status. */
@Component({
  selector: 'app-become-vendor',
  imports: [
    DatePipe, RouterLink, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    MatProgressBarModule, StatusChipComponent,
  ],
  templateUrl: './become-vendor.component.html',
  styleUrl: './become-vendor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BecomeVendorComponent implements OnInit {
  private readonly api = inject(AccountApi);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthStore);

  protected readonly application = signal<Vendor | null>(null);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    storeName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    gstin: ['', [Validators.required, gstin]],
    description: ['', [Validators.maxLength(2000)]],
  });

  ngOnInit() {
    this.api
      .vendorApplication()
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (v) => this.application.set(v),
        error: (e: unknown) => {
          if (!(e instanceof HttpErrorResponse && e.status === 404)) this.error.set(apiErrorMessage(e));
        },
      });
  }

  submit() {
    this.form.controls.gstin.setValue(this.form.controls.gstin.value.trim().toUpperCase());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitting.set(true);
    this.error.set(null);
    this.api
      .applyAsVendor({ storeName: v.storeName.trim(), gstin: v.gstin, description: v.description.trim() || undefined })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (app) => {
          this.application.set(app);
          this.notify.success('Application submitted');
        },
        error: (e: unknown) => {
          if (!applyServerErrors(this.form, e)) this.error.set(apiErrorMessage(e));
        },
      });
  }
}
