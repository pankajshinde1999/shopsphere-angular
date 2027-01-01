import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AccountApi, Profile } from '@core/account/account.api';
import { NotificationService } from '@core/services/notification.service';
import { indianMobile, matchFields, passwordStrength } from '@shared/validators/custom-validators';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';

@Component({
  selector: 'app-profile',
  imports: [DatePipe, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(AccountApi);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly profile = signal<Profile | null>(null);
  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly hidePw = signal(true);

  protected readonly profileForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', [indianMobile]],
  });

  protected readonly passwordForm = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchFields('newPassword', 'confirmPassword') },
  );

  ngOnInit() {
    this.api
      .profile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((p) => {
        this.profile.set(p);
        this.profileForm.reset({ fullName: p.fullName, phone: p.phone ?? '' });
      });
  }

  saveProfile() {
    if (this.profileForm.invalid || this.profileForm.pristine) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const v = this.profileForm.getRawValue();
    this.savingProfile.set(true);
    this.api
      .updateProfile({ fullName: v.fullName.trim(), ...(v.phone && { phone: v.phone }) })
      .pipe(finalize(() => this.savingProfile.set(false)))
      .subscribe({
        next: (p) => {
          this.profile.set(p);
          this.profileForm.reset({ fullName: p.fullName, phone: p.phone ?? '' });
          this.notify.success('Profile saved');
        },
        error: (e: unknown) => applyServerErrors(this.profileForm, e) || this.notify.error(apiErrorMessage(e)),
      });
  }

  changePassword() {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.passwordError.set(null);
    this.api
      .changePassword({ currentPassword, newPassword })
      .pipe(finalize(() => this.savingPassword.set(false)))
      .subscribe({
        next: () => {
          this.passwordForm.reset();
          this.notify.success('Password changed');
        },
        error: (e: unknown) => {
          if (!applyServerErrors(this.passwordForm, e)) this.passwordError.set(apiErrorMessage(e, 'Could not change the password'));
        },
      });
  }
}
