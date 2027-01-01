import { Routes } from '@angular/router';

/** Admin Console (ADMIN). */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@core/layout/admin-shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', title: 'Admin overview', loadComponent: () => import('./overview/admin-overview.component').then((m) => m.AdminOverviewComponent) },
      { path: 'vendors', title: 'Vendors', loadComponent: () => import('./vendors/admin-vendors.component').then((m) => m.AdminVendorsComponent) },
      { path: 'categories', title: 'Categories', loadComponent: () => import('./categories/admin-categories.component').then((m) => m.AdminCategoriesComponent) },
      { path: 'coupons', title: 'Coupons', loadComponent: () => import('./coupons/admin-coupons.component').then((m) => m.AdminCouponsComponent) },
      { path: 'orders', title: 'Orders', loadComponent: () => import('./orders/admin-orders.component').then((m) => m.AdminOrdersComponent) },
      { path: 'users', title: 'Users', loadComponent: () => import('./users/admin-users.component').then((m) => m.AdminUsersComponent) },
    ],
  },
];
