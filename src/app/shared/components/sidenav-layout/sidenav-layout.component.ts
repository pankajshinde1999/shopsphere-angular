import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';

export interface NavItem {
  label: string;
  icon: string;
  route: string;
  /** exact match for the console root (e.g. "/seller") */
  exact?: boolean;
  roles?: string[];
}

/** Presentational console layout: toolbar + responsive sidenav + router outlet. */
@Component({
  selector: 'app-sidenav-layout',
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule,
    MatIconModule, MatButtonModule, MatMenuModule, MatProgressBarModule,
  ],
  templateUrl: './sidenav-layout.component.html',
  styleUrl: './sidenav-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidenavLayoutComponent {
  readonly title = input.required<string>();
  readonly icon = input('storefront');
  readonly items = input.required<NavItem[]>();
  readonly userName = input('');
  readonly handset = input(false);
  readonly loading = input(false);
  readonly logout = output<void>();

  protected readonly opened = signal(true);
  protected readonly mode = computed(() => (this.handset() ? 'over' : 'side'));

  constructor() {
    // Collapse on phones, keep open on desktop whenever the breakpoint changes
    effect(() => this.opened.set(!this.handset()));
  }

  onNavigate() {
    if (this.handset()) this.opened.set(false);
  }
}
