import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const PATTERNS = {
  indianMobile: /^[6-9]\d{9}$/,
  pincode: /^[1-9]\d{5}$/,
  gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  couponCode: /^[A-Z0-9]{4,15}$/,
  sku: /^[A-Z0-9-]{3,40}$/,
} as const;

/** Mirrors the backend passwordRule: 8–64 chars, upper, lower, digit, special. */
export const passwordStrength: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '');
  if (!v) return null;
  const missing: string[] = [];
  if (v.length < 8) missing.push('at least 8 characters');
  if (!/[A-Z]/.test(v)) missing.push('an uppercase letter');
  if (!/[a-z]/.test(v)) missing.push('a lowercase letter');
  if (!/\d/.test(v)) missing.push('a number');
  if (!/[^A-Za-z0-9]/.test(v)) missing.push('a special character');
  return missing.length ? { passwordStrength: { missing } } : null;
};

/** Group validator: sets { mismatch } on the group when the two fields differ. */
export const matchFields =
  (field: string, confirmField: string): ValidatorFn =>
  (g: AbstractControl): ValidationErrors | null => {
    const a = g.get(field)?.value;
    const b = g.get(confirmField)?.value;
    return a && b && a !== b ? { mismatch: true } : null;
  };

const patternValidator =
  (re: RegExp, key: string): ValidatorFn =>
  (c: AbstractControl): ValidationErrors | null =>
    !c.value || re.test(String(c.value)) ? null : { [key]: true };

export const indianMobile = patternValidator(PATTERNS.indianMobile, 'indianMobile');
export const pincode = patternValidator(PATTERNS.pincode, 'pincode');
export const gstin = patternValidator(PATTERNS.gstin, 'gstin');
