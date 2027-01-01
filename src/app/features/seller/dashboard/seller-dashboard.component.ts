import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { catchError, map, of, startWith } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { KpiCardComponent } from '@shared/components/charts/kpi-card.component';
import { TrendChartComponent } from '@shared/components/charts/trend-chart.component';
import { BarListComponent, BarRow } from '@shared/components/charts/bar-list.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { formatValue } from '@shared/components/charts/chart-format';
import { SellerApi } from '../data-access/seller.api';
import { LowStockRow, SalesReport, SellerSummary, VendorOrder } from '../data-access/seller.models';

interface Loadable<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
}

/** Wraps a request as a { data, loading, error } signal — each dashboard card loads and fails on its own. */
function loadable<T>(req: import('rxjs').Observable<T>) {
  return toSignal(
    req.pipe(
      map((data): Loadable<T> => ({ data, loading: false, error: false })),
      catchError(() => of<Loadable<T>>({ data: null, loading: false, error: true })),
      startWith<Loadable<T>>({ data: null, loading: true, error: false }),
    ),
    { requireSync: true },
  );
}

@Component({
  selector: 'app-seller-dashboard',
  imports: [
    RouterLink, DatePipe, MatButtonModule, MatIconModule, MatProgressBarModule, PageHeaderComponent, KpiCardComponent,
    TrendChartComponent, BarListComponent, StatusChipComponent,
  ],
  templateUrl: './seller-dashboard.component.html',
  styleUrl: './seller-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SellerDashboardComponent {
  private readonly api = inject(SellerApi);

  protected readonly sales = loadable<SalesReport>(this.api.sales());
  protected readonly summary = loadable<SellerSummary>(this.api.summary());
  protected readonly lowStock = loadable<LowStockRow[]>(this.api.lowStock(5));
  protected readonly toShip = loadable<VendorOrder[]>(this.api.orders({ status: 'CONFIRMED', page: 1, limit: 5 }).pipe(map((r) => r.items)));

  protected readonly revenue = computed(() => formatValue(this.sales().data?.totals.revenue ?? 0, 'inr'));
  protected readonly trend = computed(() => (this.sales().data?.days ?? []).map((d) => ({ date: d.date, value: d.revenue })));
  protected readonly topProducts = computed<BarRow[]>(() =>
    (this.sales().data?.topProducts ?? []).map((p) => ({
      label: p.title,
      value: p.revenue,
      sub: `${p.units} sold`,
      link: p.slug ? ['/p', p.slug] : undefined,
    })),
  );
}
