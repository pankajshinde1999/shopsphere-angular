import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Variant } from '@core/models/commerce.models';
import { paiseToRupees, priceNotAboveMrp, rupeesToPaise, uniqueSkus } from '@shared/validators/commerce-validators';
import { EditorProduct, ProductInput } from '../../data-access/seller.models';

export type VariantGroup = FormGroup<{
  sku: FormControl<string>;
  name: FormControl<string>;
  attributes: FormControl<string>;
  price: FormControl<number | null>;
  mrp: FormControl<number | null>;
  stock: FormControl<number | null>;
}>;

export const SKU_PATTERN = /^[A-Za-z0-9-]{3,40}$/;
/** "Color: Red, Size: M" */
const ATTR_PATTERN = /^\s*([^:,]{1,30}:[^:,]{1,60})(\s*,\s*[^:,]{1,30}:[^:,]{1,60})*\s*$/;

export function variantGroup(v?: Variant): VariantGroup {
  return new FormGroup(
    {
      sku: new FormControl(v?.sku ?? '', { nonNullable: true, validators: [Validators.required, Validators.pattern(SKU_PATTERN)] }),
      name: new FormControl(v?.name ?? '', { nonNullable: true, validators: [Validators.maxLength(60)] }),
      attributes: new FormControl(attrsToText(v?.attributes), { nonNullable: true, validators: [Validators.pattern(ATTR_PATTERN)] }),
      price: new FormControl<number | null>(v ? paiseToRupees(v.price) : null, [Validators.required, Validators.min(0), Validators.max(1_000_000)]),
      mrp: new FormControl<number | null>(v ? paiseToRupees(v.mrp) : null, [Validators.required, Validators.min(0), Validators.max(1_000_000)]),
      stock: new FormControl<number | null>(v?.stock ?? 0, [Validators.required, Validators.min(0), Validators.max(100_000)]),
    },
    { validators: priceNotAboveMrp },
  );
}

export function productForm(p?: EditorProduct) {
  return new FormGroup({
    title: new FormControl(p?.title ?? '', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.maxLength(200)] }),
    categoryId: new FormControl(p?.categoryId ?? '', { nonNullable: true, validators: [Validators.required] }),
    brand: new FormControl(p?.brand ?? '', { nonNullable: true, validators: [Validators.maxLength(60)] }),
    description: new FormControl(p?.description ?? '', { nonNullable: true, validators: [Validators.maxLength(5000)] }),
    tags: new FormControl<string[]>(p?.tags ?? [], { nonNullable: true }),
    variants: new FormArray<VariantGroup>((p?.variants.length ? p.variants : [undefined]).map((v) => variantGroup(v)), {
      validators: [Validators.minLength(1), Validators.maxLength(50), uniqueSkus],
    }),
  });
}

export type ProductForm = ReturnType<typeof productForm>;

function attrsToText(a?: Record<string, string>) {
  return a ? Object.entries(a).map(([k, v]) => `${k}: ${v}`).join(', ') : '';
}

function textToAttrs(s: string): Record<string, string> | undefined {
  const pairs = s
    .split(',')
    .map((x) => x.split(':').map((y) => y.trim()))
    .filter((x): x is [string, string] => x.length === 2 && !!x[0] && !!x[1]);
  return pairs.length ? Object.fromEntries(pairs) : undefined;
}

/** Form value (₹) → API body (paise). */
export function toInput(f: ProductForm): ProductInput {
  const v = f.getRawValue();
  return {
    title: v.title.trim(),
    categoryId: v.categoryId,
    brand: v.brand.trim() || undefined,
    description: v.description.trim() || undefined,
    tags: v.tags,
    variants: v.variants.map((x) => ({
      sku: x.sku.trim().toUpperCase(),
      name: x.name.trim() || undefined,
      attributes: textToAttrs(x.attributes),
      price: rupeesToPaise(x.price),
      mrp: rupeesToPaise(x.mrp),
      stock: Number(x.stock ?? 0),
    })),
  };
}
