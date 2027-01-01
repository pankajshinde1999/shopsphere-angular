import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { CategoryNode } from '@core/models/commerce.models';

@Injectable({ providedIn: 'root' })
export class CategoryApi {
  private readonly api = inject(ApiService);

  tree() {
    return this.api.getData<CategoryNode[]>('/categories/tree');
  }
}
