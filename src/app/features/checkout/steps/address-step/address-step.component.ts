import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Address } from '@core/models/commerce.models';

/** Step 1 — choose a saved address or add a new one. */
@Component({
  selector: 'app-address-step',
  imports: [MatRadioModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    @if (loading()) {
      <mat-progress-bar mode="indeterminate" />
    } @else {
      <mat-radio-group class="options" aria-label="Delivery address" [value]="selectedId()" (change)="select.emit($event.value)">
        @for (a of addresses(); track a.id) {
          <label class="option" [class.selected]="a.id === selectedId()">
            <mat-radio-button [value]="a.id" />
            <span class="text">
              <strong>{{ a.fullName }}</strong>
              @if (a.label) { <span class="tag">{{ a.label }}</span> }
              @if (a.isDefault) { <span class="tag">Default</span> }
              <span>{{ a.line1 }}@if (a.line2) {, {{ a.line2 }}}</span>
              <span>{{ a.city }}, {{ a.state }} {{ a.pincode }}</span>
              <span class="muted">Phone {{ a.phone }}</span>
            </span>
          </label>
        } @empty {
          <p class="muted">You have no saved addresses yet.</p>
        }
      </mat-radio-group>
      <button mat-stroked-button type="button" (click)="add.emit()"><mat-icon>add</mat-icon> Add a new address</button>
    }
  `,
  styles: `
    .options { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .option { display: flex; gap: 4px; padding: 12px; border-radius: 12px; border: 1px solid var(--mat-sys-outline-variant); cursor: pointer; }
    .option.selected { border-color: var(--mat-sys-primary); box-shadow: 0 0 0 1px var(--mat-sys-primary); }
    .text { display: flex; flex-direction: column; gap: 2px; padding-top: 10px; font-size: 0.9rem; }
    .tag { align-self: flex-start; font-size: 0.7rem; padding: 0 6px; border-radius: 6px; background: var(--mat-sys-secondary-container); }
    .muted { color: var(--mat-sys-on-surface-variant); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressStepComponent {
  readonly addresses = input.required<Address[]>();
  readonly selectedId = input<string | null>(null);
  readonly loading = input(false);
  readonly select = output<string>();
  readonly add = output<void>();
}
