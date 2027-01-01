import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

type Star = 'star' | 'star_half' | 'star_outline';

@Component({
  selector: 'app-rating-stars',
  imports: [MatIconModule, DecimalPipe],
  templateUrl: './rating-stars.component.html',
  styleUrl: './rating-stars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingStarsComponent {
  readonly value = input.required<number>();
  readonly count = input<number | null>(null);
  readonly showValue = input(true);

  protected readonly stars = computed<Star[]>(() => {
    const v = Math.max(0, Math.min(5, this.value()));
    return Array.from({ length: 5 }, (_, i) => (v >= i + 1 ? 'star' : v >= i + 0.5 ? 'star_half' : 'star_outline'));
  });
  protected readonly label = computed(() => `Rated ${this.value().toFixed(1)} out of 5`);
}
