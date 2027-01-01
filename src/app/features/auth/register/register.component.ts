import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { indianMobile, matchFields, passwordStrength } from '@shared/validators/custom-validators';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly hidePassword = signal(true);

  protected readonly form = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [indianMobile]],
      password: ['', [Validators.required, Validators.maxLength(64), passwordStrength]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  protected passwordHint(): string {
    const missing = this.form.controls.password.getError('passwordStrength')?.missing as string[] | undefined;
    return missing?.length ? `Needs ${missing.join(', ')}` : '';
  }

  submit() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { fullName, email, phone, password } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.auth
      .register({ fullName: fullName.trim(), email, password, ...(phone ? { phone } : {}) })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notify.success(`Welcome to ShopSphere, ${this.auth.firstName()}!`);
          this.router.navigateByUrl('/');
        },
        error: (e: unknown) => {
          if (e instanceof HttpErrorResponse && e.status === 409) {
            this.form.controls.email.setErrors({ server: 'This email is already registered' });
            return;
          }
          if (!applyServerErrors(this.form, e)) this.error.set(apiErrorMessage(e));
        },
      });
  }
}
