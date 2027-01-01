import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ValueFormat, formatDay, formatValue, niceMax } from './chart-format';

export interface TrendPoint {
  date: string; // YYYY-MM-DD
  value: number;
}

const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 26, left: 60 };
const TICKS = 4;

/**
 * Single-series trend (line + soft area) in plain SVG — no chart library.
 * One series → no legend; the heading names it. Hover/keyboard crosshair with a tooltip; table view toggle.
 */
@Component({
  selector: 'app-trend-chart',
  imports: [MatButtonModule],
  templateUrl: './trend-chart.component.html',
  styleUrl: './trend-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrendChartComponent {
  readonly points = input.required<TrendPoint[]>();
  /** Series name, used in the accessible summary and the table header. */
  readonly label = input.required<string>();
  readonly format = input<ValueFormat>('inr');

  protected readonly W = W;
  protected readonly H = H;
  protected readonly pad = PAD;
  protected readonly active = signal<number | null>(null);
  protected readonly showTable = signal(false);

  private readonly max = computed(() => niceMax(Math.max(0, ...this.points().map((p) => p.value))));
  private readonly innerW = W - PAD.left - PAD.right;
  private readonly innerH = H - PAD.top - PAD.bottom;

  protected x(i: number) {
    const n = this.points().length;
    return PAD.left + (n <= 1 ? this.innerW / 2 : (i / (n - 1)) * this.innerW);
  }
  protected y(v: number) {
    return PAD.top + this.innerH - (v / this.max()) * this.innerH;
  }

  protected readonly linePath = computed(() =>
    this.points()
      .map((p, i) => `${i ? 'L' : 'M'}${this.x(i).toFixed(1)},${this.y(p.value).toFixed(1)}`)
      .join(''),
  );
  protected readonly areaPath = computed(() => {
    const n = this.points().length;
    if (!n) return '';
    const base = PAD.top + this.innerH;
    return `${this.linePath()}L${this.x(n - 1).toFixed(1)},${base}L${this.x(0).toFixed(1)},${base}Z`;
  });
  protected readonly yTicks = computed(() =>
    Array.from({ length: TICKS + 1 }, (_, i) => {
      const v = (this.max() / TICKS) * i;
      return { y: this.y(v), label: formatValue(v, this.format(), true) };
    }),
  );
  /** ~6 date labels, always including the last day. */
  protected readonly xTicks = computed(() => {
    const pts = this.points();
    if (!pts.length) return [];
    const step = Math.max(1, Math.ceil(pts.length / 6));
    const idx = pts.map((_, i) => i).filter((i) => i % step === 0);
    if (idx.at(-1) !== pts.length - 1) idx.push(pts.length - 1);
    if (idx.length > 1 && pts.length - 1 - idx[idx.length - 2]! < step / 2) idx.splice(idx.length - 2, 1);
    return idx.map((i) => ({ x: this.x(i), label: formatDay(pts[i]!.date) }));
  });

  protected readonly total = computed(() => this.points().reduce((s, p) => s + p.value, 0));
  protected readonly summary = computed(() => {
    const pts = this.points();
    if (!pts.length) return `${this.label()}: no data`;
    const peak = pts.reduce((a, b) => (b.value > a.value ? b : a));
    return `${this.label()} from ${formatDay(pts[0]!.date)} to ${formatDay(pts.at(-1)!.date)}: total ${this.fmt(this.total())}, peak ${this.fmt(peak.value)} on ${formatDay(peak.date)}.`;
  });

  protected readonly tip = computed(() => {
    const i = this.active();
    const p = i === null ? null : this.points()[i];
    if (!p || i === null) return null;
    const left = (this.x(i) / W) * 100;
    return { x: this.x(i), y: this.y(p.value), left, flip: left > 70, date: formatDay(p.date), value: this.fmt(p.value) };
  });

  fmt(v: number) {
    return formatValue(v, this.format());
  }
  day(d: string) {
    return formatDay(d);
  }

  /** Nearest point to the pointer (hit target = the whole plot, not the 2px line). */
  onMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGElement;
    const rect = svg.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * W;
    const n = this.points().length;
    if (!n) return;
    const i = n === 1 ? 0 : Math.round(((vx - PAD.left) / this.innerW) * (n - 1));
    this.active.set(Math.max(0, Math.min(n - 1, i)));
  }

  onKey(e: KeyboardEvent) {
    const n = this.points().length;
    if (!n) return;
    const cur = this.active() ?? (e.key === 'ArrowLeft' ? n : -1);
    if (e.key === 'ArrowRight') this.active.set(Math.min(n - 1, cur + 1));
    else if (e.key === 'ArrowLeft') this.active.set(Math.max(0, cur - 1));
    else if (e.key === 'Escape') this.active.set(null);
    else return;
    e.preventDefault();
  }
}
