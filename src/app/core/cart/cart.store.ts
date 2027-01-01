import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { CartLine, Pricing, ProductDetailResponse, Variant } from '@core/models/commerce.models';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { CartApi } from './cart.api';
import { CART_RULES, CartView, guestPricing } from './cart.models';

const GUEST_KEY = 'ss_guest_cart';

/**
 * ROOT cart store with two modes:
 * - guest: lines live in a signal, persisted to localStorage by an effect, priced locally;
 * - signed-in shopper: the server cart is the source of truth (every call returns the re-priced cart).
 * On sign-in the guest cart is merged into the server cart once (POST /cart/merge).
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly api = inject(CartApi);
  private readonly auth = inject(AuthStore);
  private readonly notify = inject(NotificationService);

  private readonly _lines = signal<CartLine[]>(this.readGuest());
  private readonly _serverPricing = signal<Pricing | null>(null);
  private readonly _coupon = signal<{ code: string; discount: number } | null>(null);
  private readonly _busy = signal(false);
  private readonly _loaded = signal(false);
  /** SKUs to highlight after a 409 at checkout. */
  private readonly _highlight = signal<string[]>([]);

  /** Admins have no cart (the API refuses it). */
  readonly serverMode = computed(() => this.auth.isAuthenticated() && this.auth.hasAnyRole('CUSTOMER', 'VENDOR'));
  readonly canShop = computed(() => !this.auth.isAuthenticated() || this.serverMode());

  readonly lines = this._lines.asReadonly();
  readonly coupon = this._coupon.asReadonly();
  readonly busy = this._busy.asReadonly();
  readonly loaded = computed(() => !this.serverMode() || this._loaded());
  readonly highlight = this._highlight.asReadonly();
  readonly count = computed(() => this._lines().reduce((n, l) => n + l.qty, 0));
  readonly pricing = computed<Pricing>(() => (this.serverMode() ? this._serverPricing() : null) ?? guestPricing(this._lines()));
  readonly isEmpty = computed(() => this._lines().length === 0);
  /** Checkout is blocked while any line is unavailable or above the stock left. */
  readonly hasProblems = computed(() => this._lines().some((l) => l.available === 0 || l.qty > l.available));

  constructor() {
    // Persist the guest cart
    effect(() => {
      const lines = this._lines();
      if (!this.auth.isAuthenticated()) localStorage.setItem(GUEST_KEY, JSON.stringify(lines));
    });

    // Session changes: sign-in → merge + load server cart; sign-out → back to an empty guest cart
    effect(() => {
      const server = this.serverMode();
      const authed = this.auth.isAuthenticated();
      untracked(() => {
        if (server) this.mergeAndLoad();
        else if (!authed) this.resetLocal(this.readGuest());
        else this.resetLocal([]);
      });
    });
  }

  /** Product page "Add to cart". `onAdded` runs once the line is really in the cart. */
  add(product: ProductDetailResponse, variant: Variant, qty: number, onAdded?: () => void): void {
    if (!this.canShop()) {
      this.notify.info('Admin accounts cannot shop — sign in as a customer');
      return;
    }
    if (!this.serverMode()) {
      const existing = this._lines().find((l) => l.sku === variant.sku);
      const nextQty = Math.min((existing?.qty ?? 0) + qty, CART_RULES.maxQtyPerLine, variant.stock);
      if (existing && nextQty === existing.qty) {
        this.notify.info(`You already have the maximum of this item (${nextQty})`);
        return;
      }
      if (!existing && this._lines().length >= CART_RULES.maxLines) {
        this.notify.error(`Your cart can hold at most ${CART_RULES.maxLines} different items`);
        return;
      }
      const line: CartLine = {
        productId: product.id,
        sku: variant.sku,
        title: product.title,
        slug: product.slug,
        variantName: variant.name,
        image: product.images[0] ?? product.image,
        price: variant.price,
        mrp: variant.mrp,
        qty: nextQty,
        lineTotal: variant.price * nextQty,
        available: variant.stock,
        warning: null,
      };
      this._lines.update((ls) => (existing ? ls.map((l) => (l.sku === line.sku ? line : l)) : [...ls, line]));
      this.notify.success('Added to cart');
      onAdded?.();
      return;
    }
    this.run(this.api.add({ productId: product.id, sku: variant.sku, qty }), 'Added to cart', undefined, onAdded);
  }

  updateQty(sku: string, qty: number) {
    if (!this.serverMode()) {
      this._lines.update((ls) =>
        ls.map((l) => {
          if (l.sku !== sku) return l;
          const q = Math.max(1, Math.min(qty, CART_RULES.maxQtyPerLine, l.available || CART_RULES.maxQtyPerLine));
          return { ...l, qty: q, lineTotal: l.price * q };
        }),
      );
      return;
    }
    this.run(this.api.updateQty(sku, qty));
  }

  remove(sku: string) {
    this._highlight.update((h) => h.filter((s) => s !== sku));
    if (!this.serverMode()) {
      this._lines.update((ls) => ls.filter((l) => l.sku !== sku));
      return;
    }
    this.run(this.api.remove(sku));
  }

  /** Resolves with the error message on failure so the coupon field can show it. */
  applyCoupon(code: string): Observable<CartView> {
    this._busy.set(true);
    return this.api.applyCoupon(code).pipe(
      tap((c) => this.setServerCart(c)),
      finalize(() => this._busy.set(false)),
    );
  }

  removeCoupon() {
    this._coupon.set(null);
    this.reload();
  }

  /** Re-fetch with live prices and stock (cart page open, after a 409). */
  reload() {
    if (!this.serverMode()) return;
    this.run(this.api.get(this._coupon()?.code), undefined, () => {
      // coupon no longer valid → load without it
      this._coupon.set(null);
      this.run(this.api.get());
    });
  }

  markProblems(skus: string[]) {
    this._highlight.set(skus);
    this.reload();
  }

  /** After an order is placed the server cart is already empty. */
  resetAfterOrder() {
    this._coupon.set(null);
    this._highlight.set([]);
    this._lines.set([]);
    this._serverPricing.set(null);
  }

  private mergeAndLoad() {
    const guest = this.readGuest();
    this._loaded.set(false);
    const req$ = guest.length
      ? this.api.merge(guest.map(({ productId, sku, qty }) => ({ productId, sku, qty })))
      : this.api.get();
    this._busy.set(true);
    req$.pipe(finalize(() => this._busy.set(false))).subscribe({
      next: (c) => {
        localStorage.removeItem(GUEST_KEY);
        this.setServerCart(c);
        if (guest.length) this.notify.info('Items from your guest cart were added to your cart');
      },
      error: () => this._loaded.set(true),
    });
  }

  private run(req$: Observable<CartView>, successMsg?: string, onError?: () => void, onSuccess?: () => void): void {
    this._busy.set(true);
    req$.pipe(finalize(() => this._busy.set(false))).subscribe({
      next: (c) => {
        this.setServerCart(c);
        if (successMsg) this.notify.success(successMsg);
        onSuccess?.();
      },
      error: (e: unknown) => (onError ? onError() : this.notify.error(apiErrorMessage(e))),
    });
  }

  private setServerCart(c: CartView) {
    this._lines.set(c.items);
    this._serverPricing.set(c.pricing);
    this._coupon.set(c.coupon);
    this._loaded.set(true);
  }

  private resetLocal(lines: CartLine[]) {
    this._lines.set(lines);
    this._serverPricing.set(null);
    this._coupon.set(null);
    this._highlight.set([]);
  }

  private readGuest(): CartLine[] {
    try {
      const v = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
}
