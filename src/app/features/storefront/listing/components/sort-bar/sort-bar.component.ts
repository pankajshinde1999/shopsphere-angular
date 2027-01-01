import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { SORT_OPTIONS } from '../../data-access/product-query';

@Component({
  selector: 'app-sort-bar',
  imports: [MatFormFieldModule, MatSelectModule, MatButtonModule, MatIconModule, MatBadgeModule],
  templateUrl: './sort-bar.component.html',
  styleUrl: './sort-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortBarComponent {
  readonly sort = input.required<string>();
  readonly total = input(0);
  readonly hasQuery = input(false);
  readonly loading = input(false);
  /** Show the "Filters" button (compact screens). */
  readonly showFilterButton = input(false);
  readonly filterCount = input(0);

  readonly sortChange = output<string>();
  readonly openFilters = output<void>();

  protected readonly options = computed(() => SORT_OPTIONS.filter((o) => !o.needsQuery || this.hasQuery()));
}
