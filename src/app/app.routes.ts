import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/auth/auth.guard';
import { roleGuard } from '@core/auth/role.guard';

const listing = () =>
  import('@features/storefront/listing/listing-page/listing-page.component').then((m) => m.ListingPageComponent);

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('@core/layout/store-shell/store-shell.component').then((m) => m.StoreShellComponent),
    children: [
      { path: '', title: 'ShopSphere', loadComponent: () => import('@features/storefront/home/home.component').then((m) => m.HomeComponent) },

      // Phase 2 — catalogue
      { path: 'c/:categorySlug', title: 'Shop', loadComponent: listing },
      { path: 'search', title: 'Search', loadComponent: listing },
      { path: 'p/:slug', title: 'Product', loadComponent: () => import('@features/storefront/product-detail/product-detail-page/product-detail-page.component').then((m) => m.ProductDetailPageComponent) },
      { path: 'store/:vendorSlug', title: 'Store', loadComponent: () => import('@features/storefront/store-page/store-page.component').then((m) => m.StorePageComponent) },

      // Phase 3 — cart, checkout, orders, account
      { path: 'cart', title: 'Cart', loadComponent: () => import('@features/cart-page/cart-page.component').then((m) => m.CartPageComponent) },
      { path: 'checkout', canMatch: [authGuard], loadChildren: () => import('@features/checkout/checkout.routes').then((m) => m.CHECKOUT_ROUTES) },
      { path: 'orders/:orderNo', title: 'Order status', canMatch: [authGuard], loadComponent: () => import('@features/checkout/payment-result/payment-result.component').then((m) => m.PaymentResultComponent) },
      { path: 'account', canMatch: [authGuard], loadChildren: () => import('@features/account/account.routes').then((m) => m.ACCOUNT_ROUTES) },

      { path: 'forbidden', title: 'Access denied', loadComponent: () => import('@shared/components/forbidden/forbidden.component').then((m) => m.ForbiddenComponent) },
    ],
  },
  { path: 'seller', canMatch: [authGuard, roleGuard], data: { roles: ['VENDOR'] }, loadChildren: () => import('@features/seller/seller.routes').then((m) => m.SELLER_ROUTES) },
  { path: 'admin', canMatch: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, loadChildren: () => import('@features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  { path: 'login', title: 'Sign in', canMatch: [guestGuard], loadComponent: () => import('@features/auth/login/login.component').then((m) => m.LoginComponent) },
  { path: 'register', title: 'Create account', canMatch: [guestGuard], loadComponent: () => import('@features/auth/register/register.component').then((m) => m.RegisterComponent) },
  { path: '**', title: 'Not found', loadComponent: () => import('@shared/components/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
