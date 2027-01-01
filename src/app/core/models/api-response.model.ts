export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PageMeta;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string; // e.g. VALIDATION_ERROR, NOT_FOUND, FORBIDDEN
    message: string;
    details?: { field: string; message: string }[];
    traceId?: string;
  };
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  limit?: number;
  sort?: string; // e.g. "-createdAt"
  search?: string;
  [filter: string]: string | number | boolean | string[] | undefined;
}
