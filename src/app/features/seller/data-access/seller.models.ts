import { Address, ItemStatus, OrderStatus, Paise, PaymentMethod, PaymentStatus, Rating, Variant } from '@core/models/commerce.models';

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE';

export interface SellerProductRow {
  id: string;
  title: string;
  slug: string;
  status: ProductStatus;
  image?: string;
  minPrice: Paise;
  totalStock: number;
  variants: Variant[];
  rating: Rating;
  version: number;
  updatedAt: string;
}

/** GET/POST/PATCH /vendor/products/:id */
export interface EditorProduct {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  brand: string;
  tags: string[];
  status: ProductStatus;
  images: string[];
  variants: Variant[];
  minPrice: Paise;
  rating: Rating;
  version: number;
  updatedAt: string;
}

export interface ProductInput {
  categoryId: string;
  title: string;
  description?: string;
  brand?: string;
  tags: string[];
  variants: { sku: string; name?: string; price: Paise; mrp: Paise; stock: number; attributes?: Record<string, string> }[];
}

export interface VendorOrderItem {
  productId: string;
  sku: string;
  title: string;
  slug?: string;
  variantName?: string;
  image?: string;
  price: Paise;
  qty: number;
  lineTotal: Paise;
  status: ItemStatus;
  trackingRef?: string;
  shippedAt?: string;
  deliveredAt?: string;
  nextStatus: 'SHIPPED' | 'DELIVERED' | null;
}

export interface VendorOrder {
  orderNo: string;
  status: OrderStatus;
  createdAt: string;
  items: VendorOrderItem[];
  vendorSubtotal: Paise;
  shippingAddress: Omit<Address, 'id' | 'isDefault' | 'label'>;
  payment: { method: PaymentMethod; status: PaymentStatus };
}

export interface SalesReport {
  range: { from: string; to: string };
  days: { date: string; revenue: Paise; units: number; orders: number }[];
  totals: { revenue: Paise; units: number; orders: number };
  topProducts: { productId: string; title: string; slug?: string; revenue: Paise; units: number }[];
}

export interface LowStockRow {
  productId: string;
  title: string;
  slug: string;
  status: ProductStatus;
  sku: string;
  name?: string;
  stock: number;
}

export interface SellerSummary {
  products: Record<ProductStatus, number>;
  itemsToShip: number;
  lowStockVariants: number;
}

export interface Store {
  id: string;
  storeName: string;
  slug: string;
  gstin?: string;
  description?: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED';
  statusReason?: string;
  commissionPct: number;
  rating: Rating;
  createdAt: string;
}
