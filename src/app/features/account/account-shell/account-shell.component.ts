import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthStore } from '@core/auth/auth.store';

/** "My account" frame: tab navigation over the account sections. */
@Component({
  selector: 'app-account-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatTabsModule],
  template: `
    <h1>Hi, {{ auth.firstName() }}</h1>
    <nav mat-tab-nav-bar [tabPanel]="panel" mat-stretch-tabs="false" aria-label="Account sections">
      @for (l of links(); track l.path) {
        <a mat-tab-link [routerLink]="l.path" routerLinkActive #rla="routerLinkActive" [active]="rla.isActive">{{ l.label }}</a>
      }
    </nav>
    <mat-tab-nav-panel #panel class="panel"><router-outlet /></mat-tab-nav-panel>
  `,
  styles: `
    h1 { font: var(--mat-sys-headline-small); margin: 0 0 8px; }
    .panel { display: block; padding-top: 20px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountShellComponent {
  protected readonly auth = inject(AuthStore);
  /** Admins do not sell, so they do not see the vendor application tab. */
  protected readonly links = computed(() => [
    { path: 'orders', label: 'Orders' },
    { path: 'addresses', label: 'Addresses' },
    { path: 'profile', label: 'Profile' },
    ...(this.auth.isAdmin() ? [] : [{ path: 'become-vendor', label: 'Sell on ShopSphere' }]),
  ]);
}
