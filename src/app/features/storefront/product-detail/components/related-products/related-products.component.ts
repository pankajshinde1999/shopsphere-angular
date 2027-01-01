import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProductCard } from '@core/models/commerce.models';
import { CatalogApi } from '../../../listing/data-access/catalog.api';
import { ProductRailComponent } from '../../../shared/product-rail/product-rail.component';

/** Same-category, top-rated products. Rendered under @defer (on viewport). Hidden when there are none. */
@Component({
  selector: 'app-related-products',
  imports: [ProductRailComponent],
  template: `
    @if (loading() || items().length) {
      <app-product-rail heading="You may also like" [items]="items()" [loading]="loading()" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelatedProductsComponent implements OnInit {
  private readonly api = inject(CatalogApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly slug = input.required<string>();
  protected readonly items = signal<ProductCard[]>([]);
  protected readonly loading = signal(true);

  ngOnInit() {
    this.api
      .related(this.slug())
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (items) => this.items.set(items), error: () => this.items.set([]) });
  }
}
