import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { CartItemInput, CartView } from './cart.models';

@Injectable({ providedIn: 'root' })
export class CartApi {
  private readonly api = inject(ApiService);

  get(coupon?: string) {
    return this.api.getData<CartView>('/cart', coupon ? { coupon } : undefined);
  }
  add(item: CartItemInput) {
    return this.api.post<CartView>('/cart/items', item);
  }
  updateQty(sku: string, qty: number) {
    return this.api.patch<CartView>(`/cart/items/${encodeURIComponent(sku)}`, { qty });
  }
  remove(sku: string) {
    return this.api.delete<CartView>(`/cart/items/${encodeURIComponent(sku)}`);
  }
  merge(items: CartItemInput[]) {
    return this.api.post<CartView>('/cart/merge', { items });
  }
  /** Preview only — the server checks the coupon again at checkout. */
  applyCoupon(code: string) {
    return this.api.post<CartView>('/cart/apply-coupon', { code });
  }
}
