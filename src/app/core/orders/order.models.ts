import { CartLine, Paise, PaymentMethod, PaymentStatus, Pricing } from '@core/models/commerce.models';

export interface Quote {
  items: CartLine[];
  pricing: Pricing;
  coupon: { code: string; discount: Paise } | null;
  canPlace: boolean;
}

export interface PlaceOrderRequest {
  addressId: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

export interface PlaceOrderResponse {
  orderNo: string;
  status: string;
  pricing: Pricing;
  payment: { method: PaymentMethod; status: PaymentStatus; transactionId?: string; redirectUrl?: string };
}

export interface PaymentIntent {
  orderNo: string;
  transactionId: string;
  redirectUrl: string;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: 'Cash on delivery',
  MOCK_CARD: 'Card (test gateway)',
  MOCK_UPI: 'UPI (test gateway)',
};
