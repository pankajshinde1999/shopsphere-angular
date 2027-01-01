import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthStore } from '@core/auth/auth.store';
import { LayoutService } from '@core/services/layout.service';
import { LoadingService } from '@core/services/loading.service';
import { NavItem, SidenavLayoutComponent } from '@shared/components/sidenav-layout/sidenav-layout.component';

const SELLER_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'dashboard', route: '/seller', exact: true },
  { label: 'Products', icon: 'inventory_2', route: '/seller/products' },
  { label: 'Orders', icon: 'local_shipping', route: '/seller/orders' },
  { label: 'Store profile', icon: 'store', route: '/seller/profile' },
];

@Component({
  selector: 'app-seller-shell',
  imports: [SidenavLayoutComponent],
  template: `
    <app-sidenav-layout title="Seller Centre" icon="storefront" [items]="nav" [userName]="auth.user()?.fullName ?? ''"
                        [handset]="layout.isCompact()" [loading]="loading.isLoading()" (logout)="auth.logout()" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SellerShellComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly layout = inject(LayoutService);
  protected readonly loading = inject(LoadingService);
  protected readonly nav = SELLER_NAV;
}
