import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess } from '@core/models/api-response.model';
import { ProductSuggestion } from '@core/models/commerce.models';
import { SKIP_LOADING } from '@core/interceptors/loading.interceptor';

/** Header search-as-you-type. Background call: no global loading bar. */
@Injectable({ providedIn: 'root' })
export class SuggestApi {
  private readonly http = inject(HttpClient);

  suggest(q: string) {
    return this.http
      .get<ApiSuccess<ProductSuggestion[]>>(`${environment.apiBaseUrl}/products/suggest`, {
        params: { q },
        context: new HttpContext().set(SKIP_LOADING, true),
      })
      .pipe(map((r) => r.data));
  }
}
