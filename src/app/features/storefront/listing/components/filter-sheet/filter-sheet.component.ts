import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { ProductFacets, ProductQuery } from '@core/models/commerce.models';
import { FilterPanelComponent } from '../filter-panel/filter-panel.component';

export interface FilterSheetData {
  facets: ProductFacets | null;
  query: ProductQuery;
  apply: (patch: Partial<ProductQuery>) => void;
}

/** Mobile: the same filter panel inside a MatBottomSheet. Changes apply immediately (URL updates). */
@Component({
  selector: 'app-filter-sheet',
  imports: [FilterPanelComponent, MatButtonModule],
  template: `
    <app-filter-panel [facets]="data.facets" [query]="query()" (changed)="onChange($event)" />
    <button mat-flat-button class="done" type="button" (click)="ref.dismiss()">Show results</button>
  `,
  styles: `
    :host { display: block; padding-bottom: 8px; }
    .done { width: 100%; margin-top: 8px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterSheetComponent {
  protected readonly data = inject<FilterSheetData>(MAT_BOTTOM_SHEET_DATA);
  protected readonly ref = inject(MatBottomSheetRef<FilterSheetComponent>);
  protected readonly query = signal(this.data.query);

  onChange(patch: Partial<ProductQuery>) {
    this.query.update((q) => ({ ...q, ...patch, page: 1 }));
    this.data.apply(patch);
  }
}
