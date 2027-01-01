import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiErrorBody } from '@core/models/api-response.model';

/** Human-readable message from any API error. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check your connection.';
    return (err.error as ApiErrorBody | null)?.error?.message ?? fallback;
  }
  return fallback;
}

/**
 * Maps backend `error.details[]` onto form controls as `{ server: message }`.
 * Returns true when at least one field error was applied.
 */
export function applyServerErrors(form: FormGroup, err: unknown): boolean {
  if (!(err instanceof HttpErrorResponse)) return false;
  const details = (err.error as ApiErrorBody | null)?.error?.details ?? [];
  let applied = false;
  for (const d of details) {
    const ctrl: AbstractControl | null = form.get(d.field);
    if (ctrl) {
      ctrl.setErrors({ ...(ctrl.errors ?? {}), server: d.message });
      ctrl.markAsTouched();
      applied = true;
    }
  }
  return applied;
}
