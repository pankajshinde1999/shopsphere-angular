import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Hero number tile — the form for a single headline value. */
@Component({
  selector: 'app-kpi-card',
  imports: [MatIconModule],
  template: `
    <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
    <span class="label">{{ label() }}</span>
    <strong class="value">{{ value() }}</strong>
    @if (hint()) { <span class="hint">{{ hint() }}</span> }
  `,
  styles: `
    :host { display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; padding: 16px;
      border-radius: 16px; background: var(--mat-sys-surface); border: 1px solid var(--mat-sys-outline-variant); }
    mat-icon { grid-row: span 3; color: var(--mat-sys-primary); }
    .label { font-size: 0.85rem; color: var(--mat-sys-on-surface-variant); }
    .value { font-size: 1.6rem; line-height: 1.2; }
    .hint { font-size: 0.8rem; color: var(--mat-sys-on-surface-variant); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  readonly icon = input('insights');
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hint = input<string>();
}
