import { ParamMap, Params } from '@angular/router';
import { PageQuery } from '@core/models/api-response.model';
import { ProductQuery } from '@core/models/commerce.models';

export const DEFAULT_LIMIT = 12;
export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance', needsQuery: true },
  { value: 'price', label: 'Price: low to high', needsQuery: false },
  { value: '-price', label: 'Price: high to low', needsQuery: false },
  { value: '-rating', label: 'Top rated', needsQuery: false },
  { value: '-createdAt', label: 'Newest', needsQuery: false },
] as const;

const SORTS = new Set<string>(SORT_OPTIONS.map((s) => s.value));

const int = (v: string | null, min = 0): number | undefined => {
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= min ? n : undefined;
};

/**
 * URL → query. All filter state lives in the URL (?brand=Nova,AirBeat&minPrice=100000&sort=price&page=2),
 * so pages are shareable and back-button friendly. Invalid values are dropped, never thrown.
 */
export function parseProductQuery(p: ParamMap): ProductQuery {
  const q = p.get('q')?.trim() || undefined;
  const sortRaw = p.get('sort');
  const sort = sortRaw && SORTS.has(sortRaw) && (sortRaw !== 'relevance' || q) ? sortRaw : q ? 'relevance' : '-createdAt';
  const brand = p.get('brand')?.split(',').map((b) => b.trim()).filter(Boolean);
  const rating = int(p.get('rating'), 1);
  return {
    q,
    brand: brand?.length ? brand : undefined,
    minPrice: int(p.get('minPrice')),
    maxPrice: int(p.get('maxPrice')),
    rating: rating && rating <= 5 ? rating : undefined,
    inStock: p.get('inStock') === 'true' || undefined,
    sort,
    page: int(p.get('page'), 1) ?? 1,
    limit: Math.min(int(p.get('limit'), 1) ?? DEFAULT_LIMIT, 48),
  };
}

/** Query → URL params. Defaults are omitted to keep URLs short. `category` is a route param, not a query param. */
export function serializeProductQuery(q: Partial<ProductQuery>): Params {
  const defaultSort = q.q ? 'relevance' : '-createdAt';
  return {
    q: q.q || null,
    brand: q.brand?.length ? q.brand.join(',') : null,
    minPrice: q.minPrice ?? null,
    maxPrice: q.maxPrice ?? null,
    rating: q.rating ?? null,
    inStock: q.inStock ? 'true' : null,
    sort: q.sort && q.sort !== defaultSort ? q.sort : null,
    page: q.page && q.page > 1 ? q.page : null,
    limit: q.limit && q.limit !== DEFAULT_LIMIT ? q.limit : null,
  };
}

/** Query → API params (category included). */
export function toApiParams(q: ProductQuery): PageQuery {
  return {
    q: q.q,
    category: q.category,
    brand: q.brand,
    minPrice: q.minPrice,
    maxPrice: q.maxPrice,
    rating: q.rating,
    inStock: q.inStock,
    sort: q.sort,
    page: q.page,
    limit: q.limit,
  };
}

/** Number of active filters (for the mobile "Filters (3)" button). */
export function activeFilterCount(q: ProductQuery): number {
  return (
    (q.brand?.length ?? 0) +
    (q.minPrice !== undefined || q.maxPrice !== undefined ? 1 : 0) +
    (q.rating ? 1 : 0) +
    (q.inStock ? 1 : 0)
  );
}
