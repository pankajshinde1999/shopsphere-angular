import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ValueFormat, formatValue } from './chart-format';

export interface BarRow {
  label: string;
  value: number;
  /** Secondary text, e.g. "12 units". */
  sub?: string;
  link?: unknown[];
}

/**
 * Ranked horizontal bars (top products / vendors / categories, orders by status).
 * One hue; the name and value are always printed as text, so colour never carries meaning alone.
 */
@Component({
  selector: 'app-bar-list',
  imports: [RouterLink],
  template: `
    <ol class="viz-root" [attr.aria-label]="label()">
      @for (r of rows(); track r.label) {
        <li [title]="r.label + ': ' + fmt(r.value) + (r.sub ? ' · ' + r.sub : '')">
          <div class="text">
            @if (r.link) { <a [routerLink]="r.link">{{ r.label }}</a> } @else { <span>{{ r.label }}</span> }
            <span class="value">{{ fmt(r.value) }}@if (r.sub) { <small> · {{ r.sub }}</small> }</span>
          </div>
          <div class="track" aria-hidden="true"><div class="bar" [style.width.%]="pct(r.value)"></div></div>
        </li>
      } @empty {
        <li class="empty">{{ emptyText() }}</li>
      }
    </ol>
  `,
  styles: `
    .viz-root {
      --series-1: #257de0;
      --track: var(--mat-sys-surface-container-high, #eeeeee);
      list-style: none; margin: 0; padding: 0;
    }
    li { padding: 6px 0; }
    .text { display: flex; justify-content: space-between; gap: 12px; font-size: 0.9rem; margin-bottom: 4px; }
    .text a, .text span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--mat-sys-on-surface); }
    .value { font-weight: 500; white-space: nowrap; }
    small { color: var(--mat-sys-on-surface-variant); font-weight: 400; }
    .track { height: 8px; border-radius: 4px; background: var(--track); overflow: hidden; }
    .bar { height: 100%; border-radius: 0 4px 4px 0; background: var(--series-1); min-width: 2px; }
    .empty { color: var(--mat-sys-on-surface-variant); font-size: 0.9rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarListComponent {
  readonly rows = input.required<BarRow[]>();
  readonly label = input('Ranking');
  readonly format = input<ValueFormat>('inr');
  readonly emptyText = input('No data for this period');

  private readonly max = computed(() => Math.max(1, ...this.rows().map((r) => r.value)));

  pct(v: number) {
    return (v / this.max()) * 100;
  }
  fmt(v: number) {
    return formatValue(v, this.format());
  }
}
