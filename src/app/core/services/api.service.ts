import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess, PageQuery } from '@core/models/api-response.model';

/** Thin typed wrapper around HttpClient that unwraps the `{ success, data }` envelope. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  /** Returns the full envelope so list pages can read `meta`. */
  get<T>(url: string, query?: PageQuery): Observable<ApiSuccess<T>> {
    return this.http.get<ApiSuccess<T>>(`${this.base}${url}`, { params: this.toParams(query) });
  }

  /** Returns `data` only. */
  getData<T>(url: string, query?: PageQuery): Observable<T> {
    return this.get<T>(url, query).pipe(map((r) => r.data));
  }

  post<T, B = unknown>(url: string, body: B): Observable<T> {
    return this.http.post<ApiSuccess<T>>(`${this.base}${url}`, body).pipe(map((r) => r.data));
  }

  patch<T, B = unknown>(url: string, body: B): Observable<T> {
    return this.http.patch<ApiSuccess<T>>(`${this.base}${url}`, body).pipe(map((r) => r.data));
  }

  put<T, B = unknown>(url: string, body: B): Observable<T> {
    return this.http.put<ApiSuccess<T>>(`${this.base}${url}`, body).pipe(map((r) => r.data));
  }

  delete<T = void>(url: string): Observable<T> {
    return this.http.delete<ApiSuccess<T>>(`${this.base}${url}`).pipe(map((r) => r?.data as T));
  }

  private toParams(query?: PageQuery): HttpParams {
    let params = new HttpParams();
    if (!query) return params;
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === '') continue;
      params = params.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
    return params;
  }
}
