import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '@core/auth/auth.store';
import { CartStore } from '@core/cart/cart.store';
import { CART_RULES } from '@core/cart/cart.models';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';
import { PATTERNS } from '@shared/validators/custom-validators';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { OrderSummaryCardComponent } from '@shared/components/order-summary-card/order-summary-card.component';

@Component({
  selector: 'app-cart-page',
  imports: [
    RouterLink, ReactiveFormsModule, NgOptimizedImage, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatProgressBarModule, PaiseToInrPipe, EmptyStateComponent, ImgFallbackDirective, OrderSummaryCardComponent,
  ],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent implements OnInit {
  protected readonly cart = inject(CartStore);
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly placeholder = PLACEHOLDER_IMAGE;
  protected readonly maxQty = CART_RULES.maxQtyPerLine;
  /** Message passed from checkout on a 409 (out of stock / unavailable). */
  protected readonly conflict = signal<string | null>((history.state as { outOfStock?: string } | null)?.outOfStock ?? null);

  protected readonly couponCtrl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(PATTERNS.couponCode)],
  });
  protected readonly couponError = signal<string | null>(null);
  protected readonly highlighted = computed(() => new Set(this.cart.highlight()));

  ngOnInit() {
    this.cart.reload(); // fresh prices and stock every time the page opens
  }

  lineMax(available: number) {
    return Math.max(1, Math.min(this.maxQty, available));
  }

  setQty(sku: string, qty: number) {
    this.cart.updateQty(sku, qty);
  }

  applyCoupon() {
    this.couponCtrl.setValue(this.couponCtrl.value.trim().toUpperCase());
    if (this.couponCtrl.invalid) {
      this.couponError.set('Coupon codes are 4–15 letters or digits');
      return;
    }
    this.couponError.set(null);
    this.cart.applyCoupon(this.couponCtrl.value).subscribe({
      next: () => this.couponCtrl.reset(),
      error: (e: unknown) => this.couponError.set(apiErrorMessage(e, 'This coupon cannot be applied')),
    });
  }

  checkout() {
    this.router.navigate(['/checkout']);
  }
}
