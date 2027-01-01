import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';

/** <app-price [paise]="49900" [mrp]="79900" /> → ₹499  ~~₹799~~  38% off */
@Component({
  selector: 'app-price',
  imports: [PaiseToInrPipe],
  templateUrl: './price.component.html',
  styleUrl: './price.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.large]': 'size() === "large"' },
})
export class PriceComponent {
  readonly paise = input.required<number>();
  readonly mrp = input<number | null>(null);
  readonly size = input<'normal' | 'large'>('normal');

  protected readonly discountPct = computed(() => {
    const mrp = this.mrp();
    const p = this.paise();
    return mrp && mrp > p ? Math.round(((mrp - p) / mrp) * 100) : 0;
  });
}
