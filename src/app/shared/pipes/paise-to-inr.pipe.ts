import { Pipe, PipeTransform } from '@angular/core';

/** 129900 → "₹1,299" · 129950 → "₹1,299.5" · null → "—" */
@Pipe({ name: 'inr' })
export class PaiseToInrPipe implements PipeTransform {
  private readonly f = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });

  transform(paise: number | null | undefined): string {
    return paise == null ? '—' : this.f.format(paise / 100);
  }
}
