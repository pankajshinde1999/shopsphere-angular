import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthStore } from '@core/auth/auth.store';
import { LayoutService } from '@core/services/layout.service';
import { LoadingService } from '@core/services/loading.service';
import { NavItem, SidenavLayoutComponent } from '@shared/components/sidenav-layout/sidenav-layout.component';

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', icon: 'monitoring', route: '/admin', exact: true },
  { label: 'Vendor approvals', icon: 'how_to_reg', route: '/admin/vendors' },
  { label: 'Categories', icon: 'account_tree', route: '/admin/categories' },
  { label: 'Coupons', icon: 'sell', route: '/admin/coupons' },
  { label: 'Orders', icon: 'receipt_long', route: '/admin/orders' },
  { label: 'Users', icon: 'group', route: '/admin/users' },
];

@Component({
  selector: 'app-admin-shell',
  imports: [SidenavLayoutComponent],
  template: `
    <app-sidenav-layout title="Admin Console" icon="admin_panel_settings" [items]="nav"
                        [userName]="auth.user()?.fullName ?? ''" [handset]="layout.isCompact()"
                        [loading]="loading.isLoading()" (logout)="auth.logout()" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly layout = inject(LayoutService);
  protected readonly loading = inject(LoadingService);
  protected readonly nav = ADMIN_NAV;
}
