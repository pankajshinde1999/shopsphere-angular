import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ProductCard } from '@core/models/commerce.models';
import { ProductCardComponent } from '@shared/components/product-card/product-card.component';

/** Responsive CSS grid of product cards, with skeleton cards while loading. */
@Component({
  selector: 'app-product-grid',
  imports: [ProductCardComponent],
  templateUrl: './product-grid.component.html',
  styleUrl: './product-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductGridComponent {
  readonly items = input.required<ProductCard[]>();
  readonly loading = input(false);
  readonly skeletonCount = input(8);
  readonly hovered = output<string>();

  protected skeletons() {
    return Array.from({ length: this.skeletonCount() }, (_, i) => i);
  }
}
