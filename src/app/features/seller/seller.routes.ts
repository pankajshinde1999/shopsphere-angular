import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '@shared/guards/unsaved-changes.guard';

/** Seller Centre (VENDOR). */
export const SELLER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@core/layout/seller-shell/seller-shell.component').then((m) => m.SellerShellComponent),
    children: [
      { path: '', title: 'Seller dashboard', loadComponent: () => import('./dashboard/seller-dashboard.component').then((m) => m.SellerDashboardComponent) },
      { path: 'products', title: 'My products', loadComponent: () => import('./products/product-list/product-list.component').then((m) => m.SellerProductListComponent) },
      {
        path: 'products/new',
        title: 'New product',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./products/product-editor/product-editor.component').then((m) => m.ProductEditorComponent),
      },
      {
        path: 'products/:id',
        title: 'Edit product',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./products/product-editor/product-editor.component').then((m) => m.ProductEditorComponent),
      },
      { path: 'orders', title: 'Orders', loadComponent: () => import('./orders/seller-orders.component').then((m) => m.SellerOrdersComponent) },
      { path: 'profile', title: 'Store profile', loadComponent: () => import('./profile/store-profile.component').then((m) => m.StoreProfileComponent) },
    ],
  },
];
