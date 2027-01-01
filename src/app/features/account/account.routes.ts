import { Routes } from '@angular/router';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./account-shell/account-shell.component').then((m) => m.AccountShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'orders' },
      { path: 'orders', title: 'My orders', loadComponent: () => import('./orders/order-list/order-list.component').then((m) => m.OrderListComponent) },
      { path: 'orders/:orderNo', title: 'Order details', loadComponent: () => import('./orders/order-detail/order-detail.component').then((m) => m.OrderDetailComponent) },
      { path: 'addresses', title: 'Addresses', loadComponent: () => import('./addresses/address-book/address-book.component').then((m) => m.AddressBookComponent) },
      { path: 'profile', title: 'Profile', loadComponent: () => import('./profile/profile.component').then((m) => m.ProfileComponent) },
      { path: 'become-vendor', title: 'Become a vendor', loadComponent: () => import('./become-vendor/become-vendor.component').then((m) => m.BecomeVendorComponent) },
    ],
  },
];
