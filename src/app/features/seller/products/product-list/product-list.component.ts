import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule, MatSlideToggleChange } from '@angular/material/slide-toggle';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PageMeta } from '@core/models/api-response.model';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { SellerApi } from '../../data-access/seller.api';
import { EditorProduct, ProductStatus, SellerProductRow } from '../../data-access/seller.models';

const TABS: { label: string; status?: ProductStatus }[] = [
  { label: 'All' },
  { label: 'Active', status: 'ACTIVE' },
  { label: 'Draft', status: 'DRAFT' },
  { label: 'Inactive', status: 'INACTIVE' },
];

@Component({
  selector: 'app-seller-product-list',
  imports: [
    ReactiveFormsModule, NgOptimizedImage, RouterLink, MatTabsModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSlideToggleModule, MatPaginatorModule, MatProgressBarModule, MatTooltipModule, PageHeaderComponent,
    StatusChipComponent, EmptyStateComponent, PaiseToInrPipe, ImgFallbackDirective,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SellerProductListComponent implements OnInit {
  private readonly api = inject(SellerApi);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tabs = TABS;
  protected readonly placeholder = PLACEHOLDER_IMAGE;
  protected readonly tabIndex = signal(0);
  protected readonly items = signal<SellerProductRow[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  /** Row ids with a request in flight. */
  protected readonly busy = signal<Set<string>>(new Set());
  protected readonly search = new FormControl('', { nonNullable: true });
  private page = 1;
  private limit = 20;

  ngOnInit() {
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page = 1;
        this.load();
      });
    this.load();
  }

  onTab(i: number) {
    this.tabIndex.set(i);
    this.page = 1;
    this.load();
  }

  onPage(e: PageEvent) {
    this.page = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api
      .products({ status: TABS[this.tabIndex()]!.status, q: this.search.value.trim() || undefined, page: this.page, limit: this.limit })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.items.set(r.items);
          this.meta.set(r.meta);
        },
        error: () => this.error.set(true),
      });
  }

  /** Inline stock ± (atomic $inc on the server; never below 0). */
  adjust(row: SellerProductRow, sku: string, delta: number) {
    this.track(row.id, this.api.adjustStock(row.id, sku, delta), (p) => this.patchRow(row.id, p));
  }

  togglePublish(row: SellerProductRow, e: MatSlideToggleChange) {
    const next: ProductStatus = e.checked ? 'ACTIVE' : 'INACTIVE';
    this.track(
      row.id,
      this.api.setStatus(row.id, next),
      (p) => {
        this.patchRow(row.id, p);
        this.notify.success(next === 'ACTIVE' ? `“${p.title}” is live` : `“${p.title}” is hidden from the store`);
      },
      () => (e.source.checked = !e.checked), // revert the toggle
    );
  }

  isBusy(id: string) {
    return this.busy().has(id);
  }

  private track(id: string, req$: import('rxjs').Observable<EditorProduct>, ok: (p: EditorProduct) => void, fail?: () => void) {
    this.busy.update((s) => new Set(s).add(id));
    req$
      .pipe(
        finalize(() =>
          this.busy.update((s) => {
            const n = new Set(s);
            n.delete(id);
            return n;
          }),
        ),
      )
      .subscribe({
        next: ok,
        error: (err: unknown) => {
          fail?.();
          this.notify.error(apiErrorMessage(err));
        },
      });
  }

  private patchRow(id: string, p: EditorProduct) {
    this.items.update((rows) =>
      rows.map((r) =>
        r.id === id
          ? { ...r, status: p.status, variants: p.variants, totalStock: p.variants.reduce((s, v) => s + v.stock, 0), version: p.version, minPrice: p.minPrice }
          : r,
      ),
    );
  }
}
