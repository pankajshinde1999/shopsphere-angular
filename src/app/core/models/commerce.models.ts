/** Every amount is an integer number of paise (₹1,299.00 → 129900). Format only in templates. */
export type Paise = number;

export interface Rating {
  avg: number;
  count: number;
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  path: string;
  parentId: string | null;
  isActive: boolean;
  productCount: number;
  children: CategoryNode[];
}

export interface ProductCard {
  id: string;
  title: string;
  slug: string;
  brand?: string;
  image?: string;
  minPrice: Paise;
  mrp: Paise;
  discountPct: number;
  rating: Rating;
  inStock: boolean;
}

export interface Variant {
  sku: string;
  name?: string;
  price: Paise;
  mrp: Paise;
  stock: number;
  attributes: Record<string, string>;
}

export interface ProductDetail extends ProductCard {
  description?: string;
  images: string[];
  tags: string[];
  variants: Variant[];
  vendor: { id: string; storeName: string; slug: string; rating: Rating };
  category: { id: string; name: string; path: string };
}

export interface Address {
  id: string;
  label?: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault: boolean;
}

export interface CartLine {
  productId: string;
  sku: string;
  title: string;
  slug?: string;
  variantName?: string;
  image?: string;
  price: Paise;
  mrp?: Paise;
  qty: number;
  lineTotal: Paise;
  available: number;
  warning: string | null;
}

export interface Pricing {
  subtotal: Paise;
  discount: Paise;
  shipping: Paise;
  tax: Paise;
  total: Paise;
}

export type ItemStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';
export type OrderStatus = ItemStatus | 'PARTIALLY_SHIPPED';
export type PaymentMethod = 'COD' | 'MOCK_CARD' | 'MOCK_UPI';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItem {
  productId: string;
  /** Product slug at order time — used for the review link. */
  slug?: string;
  vendorId: string;
  sku: string;
  title: string;
  variantName?: string;
  image?: string;
  price: Paise;
  qty: number;
  lineTotal: Paise;
  status: ItemStatus;
  trackingRef?: string;
  shippedAt?: string;
  deliveredAt?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  items: OrderItem[];
  pricing: Pricing;
  coupon: { code: string; discount: Paise } | null;
  shippingAddress: Omit<Address, 'id' | 'isDefault' | 'label'>;
  payment: { method: PaymentMethod; status: PaymentStatus; transactionId?: string; paidAt?: string };
  statusHistory: { status: string; at: string; note?: string }[];
  cancelReason?: string;
  createdAt: string;
  canCancel: boolean;
  canRetryPayment: boolean;
}

export interface OrderSummary {
  id: string;
  orderNo: string;
  status: OrderStatus;
  createdAt: string;
  total: Paise;
  itemCount: number;
  firstItem: { title: string; image?: string } | null;
  payment: { method: PaymentMethod; status: PaymentStatus };
}

export interface ProductQuery {
  q?: string;
  category?: string;
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock?: boolean;
  sort?: string;
  page: number;
  limit: number;
}

export type VendorStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';

export interface Vendor {
  id: string;
  ownerUserId: string;
  storeName: string;
  slug: string;
  gstin?: string;
  description?: string;
  status: VendorStatus;
  statusReason?: string;
  commissionPct: number;
  rating: Rating;
  createdAt: string;
}

// ───────────── catalogue (Phase 2) ─────────────

export interface ProductFacets {
  brands: { name: string; count: number }[];
  /** max === null → open-ended ("₹20,000+") */
  priceRanges: { min: Paise; max: Paise | null; count: number }[];
  total: number;
}

export interface ProductSuggestion {
  title: string;
  slug: string;
}

export interface ProductDetailResponse extends Omit<ProductDetail, 'vendor' | 'category'> {
  vendor: ProductDetail['vendor'] | null;
  category: (ProductDetail['category'] & { slug: string }) | null;
}

export interface ReviewItem {
  id: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerifiedPurchase: boolean;
  author: string;
  createdAt: string;
}

export interface ReviewSummary {
  avg: number;
  count: number;
  histogram: { stars: number; count: number }[];
}

export interface StorePage {
  store: { id: string; storeName: string; slug: string; description?: string; logo?: string; rating: Rating; since: string };
  products: ProductCard[];
}
