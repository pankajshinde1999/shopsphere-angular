import { Pipe, PipeTransform } from '@angular/core';

/** {{ price | discountPct: mrp }} → 42 (whole percent off MRP; 0 when there is no discount) */
@Pipe({ name: 'discountPct' })
export class DiscountPctPipe implements PipeTransform {
  transform(price: number | null | undefined, mrp: number | null | undefined): number {
    if (!price || !mrp || mrp <= price) return 0;
    return Math.round(((mrp - price) / mrp) * 100);
  }
}
