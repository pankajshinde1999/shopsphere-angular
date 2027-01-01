import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, shareReplay, switchMap, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthResponse, AuthUser, LoginRequest, RegisterRequest, Role } from './auth.models';

/** Signal-based session state. The access token lives in memory only (never localStorage). */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);

  private readonly _user = signal<AuthUser | null>(null);
  private readonly _token = signal<string | null>(null);
  private refreshInFlight$: Observable<AuthResponse | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly accessToken = this._token.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly roles = computed(() => this._user()?.roles ?? []);
  readonly isAdmin = computed(() => this.roles().includes('ADMIN'));
  readonly isVendor = computed(() => this.roles().includes('VENDOR'));
  readonly firstName = computed(() => this._user()?.fullName.split(' ')[0] ?? '');

  hasAnyRole(...roles: string[]): boolean {
    return roles.some((r) => this.roles().includes(r as Role));
  }

  login(body: LoginRequest) {
    return this.api.login(body).pipe(tap((res) => this.setSession(res)));
  }

  /** Registers as CUSTOMER, then signs in with the same credentials. */
  register(body: RegisterRequest) {
    return this.api.register(body).pipe(switchMap(() => this.login({ email: body.email, password: body.password })));
  }

  /** Shared so parallel 401s trigger only ONE refresh call. */
  refresh(): Observable<AuthResponse | null> {
    this.refreshInFlight$ ??= this.api.refresh().pipe(
      tap((res) => this.setSession(res)),
      catchError(() => {
        this.clear();
        return of(null);
      }),
      finalize(() => (this.refreshInFlight$ = null)),
      shareReplay(1),
    );
    return this.refreshInFlight$;
  }

  logout() {
    this.api
      .logout()
      .pipe(
        finalize(() => {
          this.clear();
          this.router.navigateByUrl('/login');
        }),
      )
      .subscribe({ error: () => undefined });
  }

  /** Where to land after login when there is no returnUrl. */
  homeUrl(): string {
    if (this.isAdmin()) return '/admin';
    if (this.isVendor()) return '/seller';
    return '/';
  }

  private setSession(res: AuthResponse) {
    this._token.set(res.accessToken);
    this._user.set(res.user);
  }

  private clear() {
    this._token.set(null);
    this._user.set(null);
  }
}
