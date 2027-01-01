import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/services/api.service';

export interface MyReview {
  id: string;
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  rating: number;
  title?: string;
  comment?: string;
}

/** Writing reviews: one per user per product; verified when a delivered order contains it. */
@Injectable({ providedIn: 'root' })
export class ReviewApi {
  private readonly api = inject(ApiService);

  mine(productIds: string[]) {
    return this.api.getData<MyReview[]>('/reviews/mine', { productIds: productIds.join(',') });
  }
  create(slug: string, body: ReviewInput) {
    return this.api.post<MyReview>(`/products/${encodeURIComponent(slug)}/reviews`, body);
  }
  update(id: string, body: Partial<ReviewInput>) {
    return this.api.patch<MyReview>(`/reviews/${id}`, body);
  }
  remove(id: string) {
    return this.api.delete(`/reviews/${id}`);
  }
}
