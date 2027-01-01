import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ProductCard } from '@core/models/commerce.models';
import { ProductCardComponent } from '@shared/components/product-card/product-card.component';

/** Horizontal, scroll-snapping row of product cards (home rails, related products). */
@Component({
  selector: 'app-product-rail',
  imports: [RouterLink, MatButtonModule, ProductCardComponent],
  templateUrl: './product-rail.component.html',
  styleUrl: './product-rail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductRailComponent {
  readonly heading = input.required<string>();
  readonly items = input.required<ProductCard[]>();
  readonly loading = input(false);
  /** Optional "See all" link, e.g. ['/search'] with query params. */
  readonly seeAllLink = input<string | null>(null);
  readonly seeAllParams = input<Record<string, string> | null>(null);

  protected readonly skeletons = [0, 1, 2, 3, 4];
}
