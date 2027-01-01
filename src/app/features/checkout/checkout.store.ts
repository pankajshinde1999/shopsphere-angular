import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Address, PaymentMethod } from '@core/models/commerce.models';
import { AccountApi } from '@core/account/account.api';
import { OrderApi } from '@core/orders/order.api';
import { Quote } from '@core/orders/order.models';
import { CartStore } from '@core/cart/cart.store';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@shared/utils/api-errors';

/** Checkout state (provided by the checkout page): address → payment → review (server quote) → place order. */
@Injectable()
export class CheckoutStore {
  private readonly accountApi = inject(AccountApi);
  private readonly orderApi = inject(OrderApi);
  private readonly cart = inject(CartStore);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly addresses = signal<Address[]>([]);
  readonly addressesLoading = signal(true);
  readonly addressId = signal<string | null>(null);
  readonly paymentMethod = signal<PaymentMethod>('MOCK_UPI');

  readonly quote = signal<Quote | null>(null);
  readonly quoteLoading = signal(false);
  readonly quoteError = signal<string | null>(null);
  readonly emptyCart = signal(false);
  readonly placing = signal(false);

  readonly address = computed(() => this.addresses().find((a) => a.id === this.addressId()) ?? null);
  readonly canPlace = computed(() => !!this.address() && !!this.quote()?.canPlace && !this.placing());

  loadAddresses() {
    this.addressesLoading.set(true);
    this.accountApi
      .addresses()
      .pipe(finalize(() => this.addressesLoading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.addresses.set(list);
        if (!this.address()) this.addressId.set((list.find((a) => a.isDefault) ?? list[0])?.id ?? null);
      });
  }

  addressAdded(a: Address) {
    this.addresses.update((list) => [...list.map((x) => (a.isDefault ? { ...x, isDefault: false } : x)), a]);
    this.addressId.set(a.id);
  }

  /** Server-side pricing (BR-01) with the coupon applied in the cart, if still valid. */
  loadQuote() {
    const code = this.cart.coupon()?.code;
    this.quoteLoading.set(true);
    this.quoteError.set(null);
    this.orderApi
      .quote(code)
      .pipe(finalize(() => this.quoteLoading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (q) => this.quote.set(q),
        error: (e: unknown) => {
          const msg = apiErrorMessage(e);
          if (e instanceof HttpErrorResponse && e.status === 422 && msg === 'Your cart is empty') {
            this.emptyCart.set(true);
          } else if (code && e instanceof HttpErrorResponse && e.status === 422) {
            // the coupon stopped being valid since it was applied → continue without it
            this.notify.error(`Coupon ${code} removed: ${msg}`);
            this.cart.removeCoupon();
            this.loadQuoteWithout();
          } else {
            this.quoteError.set(msg);
          }
        },
      });
  }

  /** BR-04 / spec §6.5: COD → result page; online → leave the SPA for the mock gateway; 409 → back to the cart. */
  placeOrder() {
    const addressId = this.addressId();
    if (!addressId || this.placing()) return;
    this.placing.set(true);
    this.orderApi
      .place({ addressId, paymentMethod: this.paymentMethod(), couponCode: this.quote()?.coupon?.code })
      .pipe(finalize(() => this.placing.set(false)))
      .subscribe({
        next: (res) => {
          this.cart.resetAfterOrder();
          if (res.payment.redirectUrl) window.location.assign(res.payment.redirectUrl);
          else this.router.navigate(['/orders', res.orderNo], { queryParams: { payment: 'success' } });
        },
        error: (e: unknown) => {
          const msg = apiErrorMessage(e);
          if (e instanceof HttpErrorResponse && e.status === 409) {
            this.cart.markProblems(this.skusFrom(msg));
            this.router.navigate(['/cart'], { state: { outOfStock: msg } });
          } else {
            this.notify.error(msg);
            this.loadQuote();
          }
        },
      });
  }

  private loadQuoteWithout() {
    this.orderApi
      .quote()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (q) => this.quote.set(q), error: (e: unknown) => this.quoteError.set(apiErrorMessage(e)) });
  }

  /** "Out of stock: SKU-1, SKU-2" → ['SKU-1', 'SKU-2'] */
  private skusFrom(msg: string) {
    const list = msg.split(':')[1];
    return list ? list.split(',').map((s) => s.trim()).filter(Boolean) : [];
  }
}
