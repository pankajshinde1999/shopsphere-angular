import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Address, PaymentMethod } from '@core/models/commerce.models';
import { PAYMENT_METHOD_LABELS, Quote } from '@core/orders/order.models';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';
import { OrderSummaryCardComponent } from '@shared/components/order-summary-card/order-summary-card.component';

/** Step 3 — lines and totals from POST /orders/quote, then "Place order". */
@Component({
  selector: 'app-review-step',
  imports: [NgOptimizedImage, MatButtonModule, MatIconModule, MatProgressBarModule, PaiseToInrPipe, ImgFallbackDirective, OrderSummaryCardComponent],
  templateUrl: './review-step.component.html',
  styleUrl: './review-step.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewStepComponent {
  readonly quote = input<Quote | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly address = input<Address | null>(null);
  readonly method = input.required<PaymentMethod>();
  readonly placing = input(false);
  readonly canPlace = input(false);

  readonly place = output<void>();
  readonly retry = output<void>();
  readonly editAddress = output<void>();
  readonly editPayment = output<void>();

  protected readonly labels = PAYMENT_METHOD_LABELS;
  protected readonly placeholder = PLACEHOLDER_IMAGE;
}
