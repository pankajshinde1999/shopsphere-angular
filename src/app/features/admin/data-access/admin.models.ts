import { Paise, VendorStatus } from '@core/models/commerce.models';

export interface AdminVendor {
  id: string;
  storeName: string;
  slug: string;
  gstin?: string;
  description?: string;
  status: VendorStatus;
  statusReason?: string;
  commissionPct: number;
  createdAt: string;
  approvedAt?: string;
  owner?: { fullName: string; email: string; phone?: string };
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  type: 'PERCENT' | 'FLAT';
  /** percent (1–90) or paise */
  value: number;
  minOrderValue: Paise;
  maxDiscount: Paise;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
}

export type CouponInput = Omit<Coupon, 'id' | 'usedCount'>;

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  roles: ('ADMIN' | 'VENDOR' | 'CUSTOMER')[];
  isActive: boolean;
  vendorId?: string;
  createdAt: string;
}

export interface Overview {
  range: { from: string; to: string };
  gmv: Paise;
  orders: number;
  aov: Paise;
  ordersByStatus: { status: string; count: number }[];
  days: { date: string; revenue: Paise; orders: number }[];
  topVendors: { vendorId: string; storeName: string; slug: string; revenue: Paise; units: number }[];
  topCategories: { categoryId: string; name: string; slug: string; revenue: Paise; units: number }[];
  pendingVendors: number;
  activeProducts: number;
  customers: number;
}
