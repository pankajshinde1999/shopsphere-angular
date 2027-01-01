import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, filter, map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiService } from '@core/services/api.service';
import { ApiSuccess, PageMeta } from '@core/models/api-response.model';
import {
  EditorProduct,
  LowStockRow,
  ProductInput,
  ProductStatus,
  SalesReport,
  SellerProductRow,
  SellerSummary,
  Store,
  VendorOrder,
} from './seller.models';

export type UploadEvent = { kind: 'progress'; percent: number } | { kind: 'done'; product: EditorProduct };

/** Seller Centre calls — the API scopes everything to the signed-in vendor. */
@Injectable({ providedIn: 'root' })
export class SellerApi {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);

  // products
  products(q: { status?: ProductStatus; q?: string; page: number; limit: number }) {
    return this.api.get<SellerProductRow[]>('/vendor/products', q).pipe(map((r) => ({ items: r.data, meta: r.meta as PageMeta })));
  }
  product(id: string) {
    return this.api.getData<EditorProduct>(`/vendor/products/${id}`);
  }
  create(body: ProductInput) {
    return this.api.post<EditorProduct>('/vendor/products', body);
  }
  update(id: string, body: Partial<ProductInput> & { version: number; images?: string[] }) {
    return this.api.patch<EditorProduct>(`/vendor/products/${id}`, body);
  }
  setStatus(id: string, status: ProductStatus) {
    return this.api.patch<EditorProduct>(`/vendor/products/${id}/status`, { status });
  }
  adjustStock(id: string, sku: string, delta: number) {
    return this.api.patch<EditorProduct>(`/vendor/products/${id}/stock`, { sku, delta });
  }

  /** Multipart upload with progress events. */
  uploadImages(id: string, files: File[]): Observable<UploadEvent> {
    const body = new FormData();
    for (const f of files) body.append('images', f, f.name);
    return this.http
      .post<ApiSuccess<EditorProduct>>(`${environment.apiBaseUrl}/vendor/products/${id}/images`, body, {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        filter((e: HttpEvent<ApiSuccess<EditorProduct>>) => e.type === HttpEventType.UploadProgress || e.type === HttpEventType.Response),
        map((e): UploadEvent =>
          e.type === HttpEventType.Response
            ? { kind: 'done', product: e.body!.data }
            : { kind: 'progress', percent: e.type === HttpEventType.UploadProgress && e.total ? Math.round((e.loaded / e.total) * 100) : 0 },
        ),
      );
  }

  // orders
  orders(q: { status?: string; q?: string; page: number; limit: number }) {
    return this.api.get<VendorOrder[]>('/vendor/orders', q).pipe(map((r) => ({ items: r.data, meta: r.meta as PageMeta })));
  }
  setItemStatus(orderNo: string, sku: string, body: { status: 'SHIPPED'; trackingRef: string } | { status: 'DELIVERED' }) {
    return this.api.patch<VendorOrder>(`/vendor/orders/${orderNo}/items/${encodeURIComponent(sku)}/status`, body);
  }

  // reports
  sales(from?: string, to?: string) {
    return this.api.getData<SalesReport>('/vendor/reports/sales', { from, to });
  }
  lowStock(threshold = 5) {
    return this.api.getData<LowStockRow[]>('/vendor/reports/low-stock', { threshold });
  }
  summary() {
    return this.api.getData<SellerSummary>('/vendor/reports/summary');
  }

  // store
  store() {
    return this.api.getData<Store>('/vendor/me');
  }
  updateStore(body: { storeName?: string; description?: string }) {
    return this.api.patch<Store>('/vendor/me', body);
  }
}
