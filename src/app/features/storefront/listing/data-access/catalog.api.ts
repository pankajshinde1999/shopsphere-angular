import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { ApiSuccess, PageMeta } from '@core/models/api-response.model';
import {
  ProductCard,
  ProductDetailResponse,
  ProductFacets,
  ProductQuery,
  ReviewItem,
  ReviewSummary,
  StorePage,
} from '@core/models/commerce.models';
import { toApiParams } from './product-query';

/** Storefront catalogue HTTP calls (public — no token needed). */
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly api = inject(ApiService);

  list(q: ProductQuery): Observable<{ items: ProductCard[]; meta: PageMeta | null }> {
    return this.api
      .get<ProductCard[]>('/products', toApiParams(q))
      .pipe(map((r) => ({ items: r.data, meta: r.meta ?? null })));
  }

  facets(q: ProductQuery) {
    return this.api.getData<ProductFacets>('/products/facets', toApiParams(q));
  }

  detail(slug: string) {
    return this.api.getData<ProductDetailResponse>(`/products/${encodeURIComponent(slug)}`);
  }

  related(slug: string) {
    return this.api.getData<ProductCard[]>(`/products/${encodeURIComponent(slug)}/related`);
  }

  reviews(slug: string, page = 1, limit = 5): Observable<{ items: ReviewItem[]; summary: ReviewSummary; meta: PageMeta | null }> {
    return this.api
      .get<{ items: ReviewItem[]; summary: ReviewSummary }>(`/products/${encodeURIComponent(slug)}/reviews`, { page, limit })
      .pipe(map((r: ApiSuccess<{ items: ReviewItem[]; summary: ReviewSummary }>) => ({ ...r.data, meta: r.meta ?? null })));
  }

  store(vendorSlug: string) {
    return this.api.getData<StorePage>(`/stores/${encodeURIComponent(vendorSlug)}`);
  }
}
