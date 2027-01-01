import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { KpiCardComponent } from '@shared/components/charts/kpi-card.component';
import { TrendChartComponent } from '@shared/components/charts/trend-chart.component';
import { BarListComponent, BarRow } from '@shared/components/charts/bar-list.component';
import { formatValue } from '@shared/components/charts/chart-format';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { AdminApi } from '../data-access/admin.api';
import { Overview } from '../data-access/admin.models';

const RANGES = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
];

@Component({
  selector: 'app-admin-overview',
  imports: [
    RouterLink, MatButtonToggleModule, MatButtonModule, MatProgressBarModule, PageHeaderComponent, KpiCardComponent,
    TrendChartComponent, BarListComponent, EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Marketplace overview" [subtitle]="'Last ' + days() + ' days'">
      <mat-button-toggle-group [value]="days()" (change)="setDays($event.value)" aria-label="Date range" hideSingleSelectionIndicator>
        @for (r of ranges; track r.days) { <mat-button-toggle [value]="r.days">{{ r.label }}</mat-button-toggle> }
      </mat-button-toggle-group>
    </app-page-header>

    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }

    @if (error()) {
      <app-empty-state icon="cloud_off" message="The overview could not be loaded">
        <button mat-flat-button (click)="load()">Retry</button>
      </app-empty-state>
    } @else if (data(); as d) {
      <section class="kpis" aria-label="Key figures">
        <app-kpi-card icon="payments" label="GMV" [value]="inr(d.gmv)" hint="Non-cancelled orders" />
        <app-kpi-card icon="receipt_long" label="Orders" [value]="'' + d.orders" />
        <app-kpi-card icon="shopping_cart" label="Average order value" [value]="inr(d.aov)" />
        <app-kpi-card icon="pending_actions" label="Vendors awaiting approval" [value]="'' + d.pendingVendors" />
        <app-kpi-card icon="inventory_2" label="Live products" [value]="'' + d.activeProducts" />
        <app-kpi-card icon="group" label="Customers" [value]="'' + d.customers" />
      </section>

      <div class="grid">
        <section class="card wide" aria-labelledby="gmv-h">
          <h2 id="gmv-h">Daily GMV</h2>
          @defer (on viewport) {
            <app-trend-chart [points]="gmvSeries()" label="Daily GMV" format="inr" />
          } @placeholder { <div class="ph"></div> }
        </section>
        <section class="card wide" aria-labelledby="orders-h">
          <h2 id="orders-h">Daily orders</h2>
          @defer (on viewport) {
            <app-trend-chart [points]="orderSeries()" label="Daily orders" format="count" />
          } @placeholder { <div class="ph"></div> }
        </section>
        <section class="card" aria-labelledby="status-h">
          <h2 id="status-h">Orders by status</h2>
          <app-bar-list [rows]="byStatus()" label="Orders by status" format="count" />
        </section>
        <section class="card" aria-labelledby="vendors-h">
          <header class="card-head"><h2 id="vendors-h">Top vendors</h2>
            @if (d.pendingVendors) { <a mat-button routerLink="/admin/vendors">Review {{ d.pendingVendors }} pending</a> }
          </header>
          <app-bar-list [rows]="topVendors()" label="Top vendors by sales" />
        </section>
        <section class="card" aria-labelledby="cats-h">
          <h2 id="cats-h">Top categories</h2>
          <app-bar-list [rows]="topCategories()" label="Top categories by sales" />
        </section>
      </div>
    }
  `,
  styles: `
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { padding: 16px; border-radius: 16px; background: var(--mat-sys-surface); border: 1px solid var(--mat-sys-outline-variant); min-width: 0; }
    .card.wide { grid-column: 1 / -1; }
    .card h2 { margin: 0 0 12px; font: var(--mat-sys-title-medium); }
    .card-head { display: flex; justify-content: space-between; align-items: center; }
    .card-head h2 { margin: 0; }
    .ph { min-height: 240px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOverviewComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ranges = RANGES;
  protected readonly days = signal(30);
  protected readonly data = signal<Overview | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  protected readonly gmvSeries = computed(() => (this.data()?.days ?? []).map((d) => ({ date: d.date, value: d.revenue })));
  protected readonly orderSeries = computed(() => (this.data()?.days ?? []).map((d) => ({ date: d.date, value: d.orders })));
  protected readonly byStatus = computed<BarRow[]>(() =>
    (this.data()?.ordersByStatus ?? []).map((s) => ({ label: s.status.replace('_', ' ').toLowerCase(), value: s.count })),
  );
  protected readonly topVendors = computed<BarRow[]>(() =>
    (this.data()?.topVendors ?? []).map((v) => ({ label: v.storeName ?? '—', value: v.revenue, sub: `${v.units} units`, link: v.slug ? ['/store', v.slug] : undefined })),
  );
  protected readonly topCategories = computed<BarRow[]>(() =>
    (this.data()?.topCategories ?? []).map((c) => ({ label: c.name ?? '—', value: c.revenue, sub: `${c.units} units`, link: c.slug ? ['/c', c.slug] : undefined })),
  );

  ngOnInit() {
    this.load();
  }

  setDays(d: number) {
    this.days.set(d);
    this.load();
  }

  load() {
    const to = new Date();
    const from = new Date(to.getTime() - (this.days() - 1) * 86_400_000);
    from.setHours(0, 0, 0, 0);
    this.loading.set(true);
    this.error.set(false);
    this.api
      .overview(from.toISOString(), to.toISOString())
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (d) => this.data.set(d), error: () => this.error.set(true) });
  }

  inr(v: number) {
    return formatValue(v, 'inr');
  }
}
