import { CartLine, Paise, Pricing } from '@core/models/commerce.models';

/** GET /cart, and every cart mutation, returns the whole re-priced cart. */
export interface CartView {
  items: CartLine[];
  pricing: Pricing;
  coupon: { code: string; discount: Paise } | null;
  count: number;
}

export interface CartItemInput {
  productId: string;
  sku: string;
  qty: number;
}

/** Mirrors the API config (BR-03, BR-05) — used for the guest cart, which is priced locally. */
export const CART_RULES = {
  maxQtyPerLine: 10,
  maxLines: 50,
  freeShippingThreshold: 49_900,
  shippingFee: 4_900,
} as const;

/** Guest pricing: no coupons (they need an account). Same shipping rule as the server. */
export function guestPricing(lines: CartLine[]): Pricing {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= CART_RULES.freeShippingThreshold ? 0 : CART_RULES.shippingFee;
  return { subtotal, discount: 0, shipping, tax: 0, total: subtotal + shipping };
}
