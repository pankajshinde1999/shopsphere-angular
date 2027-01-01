import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';
import { Variant } from '@core/models/commerce.models';

/** Builds option groups (e.g. Size, Colour) from variant attributes; two-way binds the selected SKU. */
@Component({
  selector: 'app-variant-picker',
  imports: [MatChipsModule, TitleCasePipe],
  templateUrl: './variant-picker.component.html',
  styleUrl: './variant-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VariantPickerComponent {
  readonly variants = input.required<Variant[]>();
  readonly selectedSku = model<string>(); // two-way binding with parent

  /** e.g. [{ key: 'size', values: ['M','L'] }, { key: 'color', values: ['White','Black'] }] */
  readonly options = computed(() => {
    const out: Record<string, Set<string>> = {};
    for (const v of this.variants()) for (const [k, val] of Object.entries(v.attributes)) (out[k] ??= new Set()).add(val);
    return Object.entries(out).map(([key, vals]) => ({ key, values: [...vals] }));
  });

  readonly selected = computed(() => this.variants().find((v) => v.sku === this.selectedSku()) ?? this.variants()[0]);

  /** Attributes of the selected variant ({} when there are no variants). */
  readonly selectedAttrs = computed<Record<string, string>>(() => this.selected()?.attributes ?? {});

  choose(key: string, value: string) {
    const wanted = { ...this.selectedAttrs(), [key]: value };
    const match =
      this.variants().find((v) => Object.entries(wanted).every(([k, val]) => v.attributes[k] === val)) ??
      this.variants().find((v) => v.attributes[key] === value);
    if (match) this.selectedSku.set(match.sku);
  }

  isAvailable(key: string, value: string) {
    return this.variants().some((v) => v.attributes[key] === value && v.stock > 0);
  }
}
