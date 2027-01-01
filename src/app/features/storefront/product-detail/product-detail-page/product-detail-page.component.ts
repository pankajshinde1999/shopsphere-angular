import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PriceComponent } from '@shared/components/price/price.component';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { QtyStepperComponent } from '@shared/components/qty-stepper/qty-stepper.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ProductDetailStore } from '../data-access/product-detail.store';
import { GalleryComponent } from '../components/gallery/gallery.component';
import { VariantPickerComponent } from '../components/variant-picker/variant-picker.component';
import { ReviewsSectionComponent } from '../components/reviews-section/reviews-section.component';
import { RelatedProductsComponent } from '../components/related-products/related-products.component';

const MAX_QTY_PER_LINE = 10; // BR-03
const LOW_STOCK = 5;

@Component({
  selector: 'app-product-detail-page',
  imports: [
    RouterLink, ReactiveFormsModule, MatButtonModule, MatIconModule, MatTabsModule, MatProgressBarModule,
    PriceComponent, RatingStarsComponent, QtyStepperComponent, EmptyStateComponent,
    GalleryComponent, VariantPickerComponent, ReviewsSectionComponent, RelatedProductsComponent,
  ],
  templateUrl: './product-detail-page.component.html',
  styleUrl: './product-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ProductDetailStore],
})
export class ProductDetailPageComponent {
  protected readonly store = inject(ProductDetailStore);
  private readonly cart = inject(CartStore);
  private readonly router = inject(Router);
  private readonly titleSvc = inject(Title);

  /** Route param /p/:slug */
  readonly slug = input.required<string>();

  protected readonly selectedSku = signal<string | undefined>(undefined);
  protected readonly qtyCtrl = new FormControl(1, { nonNullable: true });

  protected readonly product = this.store.product;
  /** Selected variant drives price, MRP, stock message and SKU. Defaults to the first in-stock variant. */
  protected readonly variant = computed(() => {
    const p = this.product();
    if (!p) return null;
    return p.variants.find((v) => v.sku === this.selectedSku()) ?? p.variants.find((v) => v.stock > 0) ?? p.variants[0] ?? null;
  });
  protected readonly maxQty = computed(() => Math.max(1, Math.min(MAX_QTY_PER_LINE, this.variant()?.stock ?? 0)));
  protected readonly stockMessage = computed(() => {
    const s = this.variant()?.stock ?? 0;
    if (s === 0) return { text: 'Out of stock', tone: 'out' };
    if (s <= LOW_STOCK) return { text: `Only ${s} left!`, tone: 'low' };
    return { text: 'In stock', tone: 'ok' };
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => {
        this.selectedSku.set(undefined);
        this.qtyCtrl.setValue(1);
        this.store.load(slug);
      });
    });
    // Keep the chosen quantity within 1…min(10, stock) when the variant changes
    effect(() => {
      const max = this.maxQty();
      untracked(() => {
        if (this.qtyCtrl.value > max) this.qtyCtrl.setValue(max);
      });
    });
    effect(() => {
      const p = this.product();
      if (p) this.titleSvc.setTitle(`${p.title} · ShopSphere`);
    });
  }

  addToCart(then?: () => void) {
    const p = this.product();
    const v = this.variant();
    if (!p || !v || v.stock === 0) return;
    this.cart.add(p, v, this.qtyCtrl.value, then);
  }

  /** Adds, then goes to the cart once the line is saved (checkout asks to sign in if needed). */
  buyNow() {
    this.addToCart(() => this.router.navigate(['/cart']));
  }
}
