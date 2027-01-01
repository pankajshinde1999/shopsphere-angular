import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { PageMeta } from '@core/models/api-response.model';
import { CategoryNode, Order, OrderStatus, OrderSummary, VendorStatus } from '@core/models/commerce.models';
import { AdminUser, AdminVendor, Coupon, CouponInput, Overview } from './admin.models';

type Page<T> = { items: T[]; meta: PageMeta };

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly api = inject(ApiService);

  private page<T>(url: string, q: Record<string, string | number | boolean | undefined>) {
    return this.api.get<T[]>(url, q).pipe(map((r): Page<T> => ({ items: r.data, meta: r.meta as PageMeta })));
  }

  overview(from?: string, to?: string) {
    return this.api.getData<Overview>('/admin/reports/overview', { from, to });
  }

  // vendors
  vendors(q: { status?: VendorStatus; q?: string; page: number; limit: number }) {
    return this.page<AdminVendor>('/admin/vendors', q);
  }
  setVendorStatus(id: string, status: 'APPROVED' | 'SUSPENDED', reason?: string) {
    return this.api.patch<AdminVendor>(`/admin/vendors/${id}/status`, reason ? { status, reason } : { status });
  }

  // categories
  categories() {
    return this.api.getData<CategoryNode[]>('/admin/categories');
  }
  createCategory(body: { name: string; parentId?: string; sortOrder?: number }) {
    return this.api.post<CategoryNode>('/admin/categories', body);
  }
  updateCategory(id: string, body: { name?: string; isActive?: boolean; sortOrder?: number }) {
    return this.api.patch<CategoryNode>(`/admin/categories/${id}`, body);
  }
  deleteCategory(id: string) {
    return this.api.delete(`/admin/categories/${id}`);
  }

  // coupons
  coupons(q: { q?: string; active?: boolean; page: number; limit: number }) {
    return this.page<Coupon>('/admin/coupons', q);
  }
  createCoupon(body: CouponInput) {
    return this.api.post<Coupon>('/admin/coupons', body);
  }
  updateCoupon(id: string, body: Partial<Omit<CouponInput, 'code'>>) {
    return this.api.patch<Coupon>(`/admin/coupons/${id}`, body);
  }
  deleteCoupon(id: string) {
    return this.api.delete(`/admin/coupons/${id}`);
  }

  // orders (the /orders API returns every order to an ADMIN)
  orders(q: { status?: OrderStatus; q?: string; from?: string; to?: string; page: number; limit: number }) {
    return this.page<OrderSummary>('/orders', q);
  }
  order(orderNo: string) {
    return this.api.getData<Order>(`/orders/${encodeURIComponent(orderNo)}`);
  }
  cancelOrder(orderNo: string, reason: string) {
    return this.api.post<Order>(`/orders/${encodeURIComponent(orderNo)}/cancel`, { reason });
  }

  // users
  users(q: { role?: string; q?: string; page: number; limit: number }) {
    return this.page<AdminUser>('/admin/users', q);
  }
  setUserActive(id: string, isActive: boolean) {
    return this.api.patch<AdminUser>(`/admin/users/${id}/status`, { isActive });
  }
}
