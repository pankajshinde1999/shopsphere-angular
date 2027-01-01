import { AbstractControl, FormArray, ValidatorFn } from '@angular/forms';

/** FormArray validator: SKUs must be unique across variant rows (case-insensitive). */
export const uniqueSkus: ValidatorFn = (arr: AbstractControl) => {
  const skus = (arr as FormArray).controls
    .map((c) => String(c.get('sku')?.value ?? '').trim().toUpperCase())
    .filter(Boolean);
  return new Set(skus).size === skus.length ? null : { duplicateSku: true };
};

/** Row validator: selling price cannot exceed MRP. */
export const priceNotAboveMrp: ValidatorFn = (g) =>
  Number(g.get('price')?.value) > Number(g.get('mrp')?.value) ? { priceAboveMrp: true } : null;

/** ₹ input → integer paise. */
export const rupeesToPaise = (rupees: number | string | null | undefined): number =>
  Math.round(Number(rupees ?? 0) * 100);

export const paiseToRupees = (paise: number | null | undefined): number => (paise ?? 0) / 100;
