import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductCard } from '@core/models/commerce.models';
import { PriceComponent } from '../price/price.component';
import { RatingStarsComponent } from '../rating-stars/rating-stars.component';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';

/** Presentational product tile used by home, listing, store and related-products grids. */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink, NgOptimizedImage, PriceComponent, RatingStarsComponent, ImgFallbackDirective],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  readonly product = input.required<ProductCard>();
  /** Set on the first row of a grid (LCP image). */
  readonly priority = input(false);
  /** Emitted on hover — the listing can prefetch the detail page (optional). */
  readonly hovered = output<string>();

  protected readonly image = computed(() => this.product().image || PLACEHOLDER_IMAGE);
}
