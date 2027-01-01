import { Injectable, Injector, inject } from '@angular/core';
import type { MatSnackBarConfig } from '@angular/material/snack-bar';

/**
 * Toasts via MatSnackBar. The snack-bar (and its CDK overlay) is lazy-loaded on first use because the
 * error interceptor needs this service at startup — keeping it out of the initial bundle.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly injector = inject(Injector);

  success(msg: string) {
    this.open(msg, 'OK', { duration: 3000, panelClass: 'snack-success' });
  }

  error(msg: string) {
    this.open(msg, 'Close', { duration: 5000, panelClass: 'snack-error' });
  }

  info(msg: string) {
    this.open(msg, undefined, { duration: 2500 });
  }

  private open(msg: string, action: string | undefined, config: MatSnackBarConfig) {
    import('@angular/material/snack-bar').then(({ MatSnackBar }) =>
      this.injector.get(MatSnackBar).open(msg, action, config),
    );
  }
}
