import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';
import { PaymentMethod } from '@core/models/commerce.models';
import { PAYMENT_METHOD_LABELS } from '@core/orders/order.models';

const OPTIONS: { value: PaymentMethod; icon: string; hint: string }[] = [
  { value: 'MOCK_UPI', icon: 'qr_code_2', hint: 'Pay on the test gateway — choose success or failure there' },
  { value: 'MOCK_CARD', icon: 'credit_card', hint: 'Pay on the test gateway — no real card needed' },
  { value: 'COD', icon: 'payments', hint: 'Pay when the order is delivered' },
];

/** Step 2 — radio cards for COD / mock card / mock UPI. */
@Component({
  selector: 'app-payment-step',
  imports: [MatRadioModule, MatIconModule],
  template: `
    <mat-radio-group class="options" aria-label="Payment method" [value]="method()" (change)="methodChange.emit($event.value)">
      @for (o of options; track o.value) {
        <label class="option" [class.selected]="o.value === method()">
          <mat-radio-button [value]="o.value" />
          <mat-icon aria-hidden="true">{{ o.icon }}</mat-icon>
          <span class="text"><strong>{{ labels[o.value] }}</strong><span class="muted">{{ o.hint }}</span></span>
        </label>
      }
    </mat-radio-group>
  `,
  styles: `
    .options { display: grid; gap: 12px; margin-bottom: 16px; max-width: 560px; }
    .option { display: flex; align-items: center; gap: 8px; padding: 12px; border-radius: 12px; border: 1px solid var(--mat-sys-outline-variant); cursor: pointer; }
    .option.selected { border-color: var(--mat-sys-primary); box-shadow: 0 0 0 1px var(--mat-sys-primary); }
    .text { display: flex; flex-direction: column; }
    .muted { font-size: 0.85rem; color: var(--mat-sys-on-surface-variant); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentStepComponent {
  readonly method = input.required<PaymentMethod>();
  readonly methodChange = output<PaymentMethod>();
  protected readonly options = OPTIONS;
  protected readonly labels = PAYMENT_METHOD_LABELS;
}
