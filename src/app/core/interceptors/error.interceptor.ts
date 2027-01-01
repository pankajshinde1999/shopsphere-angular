import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { ApiErrorBody } from '@core/models/api-response.model';

/** Global toasts for unexpected errors. Forms handle 400/422 (and 409 where they know the field) themselves. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotificationService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const body = err.error as ApiErrorBody | null;
      const message = body?.error?.message ?? 'Something went wrong. Please try again.';
      switch (err.status) {
        case 0:
          notify.error('Cannot reach the server. Check your connection.');
          break;
        case 401:
          break; // handled by authInterceptor / login form
        case 403:
          notify.error('You do not have permission for this action.');
          break;
        case 400:
        case 409:
        case 422:
          break; // forms show field errors themselves
        default:
          notify.error(message);
      }
      if (err.status === 403 && req.method === 'GET') router.navigateByUrl('/forbidden');
      return throwError(() => err);
    }),
  );
};
