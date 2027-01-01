import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess } from '@core/models/api-response.model';
import { AuthResponse, LoginRequest, RegisterRequest } from './auth.models';

/** HTTP only — session state lives in AuthStore. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/auth`;

  login(body: LoginRequest) {
    return this.http
      .post<ApiSuccess<AuthResponse>>(`${this.url}/login`, body, { withCredentials: true })
      .pipe(map((r) => r.data));
  }

  register(body: RegisterRequest) {
    return this.http.post<ApiSuccess<{ id: string }>>(`${this.url}/register`, body).pipe(map((r) => r.data));
  }

  refresh() {
    return this.http
      .post<ApiSuccess<AuthResponse>>(`${this.url}/refresh`, {}, { withCredentials: true })
      .pipe(map((r) => r.data));
  }

  logout() {
    return this.http.post<void>(`${this.url}/logout`, {}, { withCredentials: true });
  }
}
