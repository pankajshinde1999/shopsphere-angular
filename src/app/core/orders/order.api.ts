import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { PageMeta } from '@core/models/api-response.model';
import { Order, OrderStatus, OrderSummary } from '@core/models/commerce.models';
import { PaymentIntent, PlaceOrderRequest, PlaceOrderResponse, Quote } from './order.models';

/** Orders + checkout calls (shared by checkout, payment result and account pages). */
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly api = inject(ApiService);

  quote(couponCode?: string) {
    return this.api.post<Quote>('/orders/quote', couponCode ? { couponCode } : {});
  }

  place(body: PlaceOrderRequest) {
    return this.api.post<PlaceOrderResponse>('/orders', body);
  }

  list(q: { page: number; limit: number; status?: OrderStatus }) {
    return this.api.get<OrderSummary[]>('/orders', q).pipe(map((r) => ({ items: r.data, meta: r.meta as PageMeta })));
  }

  get(orderNo: string) {
    return this.api.getData<Order>(`/orders/${encodeURIComponent(orderNo)}`);
  }

  cancel(orderNo: string, reason?: string) {
    return this.api.post<Order>(`/orders/${encodeURIComponent(orderNo)}/cancel`, reason ? { reason } : {});
  }

  retryPayment(orderNo: string) {
    return this.api.post<PaymentIntent>(`/orders/${encodeURIComponent(orderNo)}/retry-payment`, {});
  }
}
