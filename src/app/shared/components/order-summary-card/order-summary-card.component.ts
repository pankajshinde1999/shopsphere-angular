import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Pricing } from '@core/models/commerce.models';
import { PaiseToInrPipe } from '@shared/pipes/paise-to-inr.pipe';

/** Price breakdown card (cart, checkout review, order detail). Projects action buttons below the total. */
@Component({
  selector: 'app-order-summary-card',
  imports: [PaiseToInrPipe],
  template: `
    <section class="card" aria-labelledby="sum-h">
      <h2 id="sum-h">{{ heading() }}</h2>
      <dl>
        <div><dt>Subtotal @if (itemCount()) { ({{ itemCount() }} {{ itemCount() === 1 ? 'item' : 'items' }}) }</dt><dd>{{ pricing().subtotal | inr }}</dd></div>
        @if (pricing().discount) {
          <div class="discount"><dt>Discount</dt><dd>− {{ pricing().discount | inr }}</dd></div>
        }
        <div><dt>Shipping</dt><dd>{{ pricing().shipping ? (pricing().shipping | inr) : 'Free' }}</dd></div>
        <div class="total"><dt>Total</dt><dd>{{ pricing().total | inr }}</dd></div>
      </dl>
      <p class="note">Prices include all taxes. Free shipping on orders over ₹499.</p>
      <ng-content />
    </section>
  `,
  styles: `
    .card { padding: 16px; border-radius: 16px; background: var(--mat-sys-surface); border: 1px solid var(--mat-sys-outline-variant); }
    h2 { margin: 0 0 8px; font: var(--mat-sys-title-medium); }
    dl { margin: 0; }
    dl div { display: flex; justify-content: space-between; padding: 4px 0; }
    dt, dd { margin: 0; }
    .discount { color: #2e7d32; }
    .total { border-top: 1px solid var(--mat-sys-outline-variant); margin-top: 6px; padding-top: 10px; font-weight: 600; font-size: 1.1rem; }
    .note { font-size: 0.8rem; color: var(--mat-sys-on-surface-variant); margin: 8px 0 12px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSummaryCardComponent {
  readonly pricing = input.required<Pricing>();
  readonly itemCount = input(0);
  readonly heading = input('Order summary');
}
