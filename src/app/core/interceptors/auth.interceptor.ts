import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { environment } from '@env/environment';

const SKIP = ['/auth/login', '/auth/refresh', '/auth/register', '/auth/logout'];

/** Attaches the bearer token (only when one exists — guests browse without it); refreshes once on 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(AuthStore);
  if (!req.url.startsWith(environment.apiBaseUrl) || SKIP.some((p) => req.url.includes(p))) {
    return next(req);
  }

  const withToken = (r: HttpRequest<unknown>, token: string | null) =>
    token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` }, withCredentials: true }) : r;

  const token = store.accessToken();
  return next(withToken(req, token)).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || !token) return throwError(() => err);
      return store
        .refresh()
        .pipe(switchMap((res) => (res ? next(withToken(req, res.accessToken)) : throwError(() => err))));
    }),
  );
};
