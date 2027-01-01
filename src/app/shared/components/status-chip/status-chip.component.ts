import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONES: Record<string, Tone> = {
  ACTIVE: 'success', APPROVED: 'success', DELIVERED: 'success', PAID: 'success', SUCCESS: 'success', CONFIRMED: 'info',
  PENDING: 'warning', PLACED: 'warning', DRAFT: 'neutral', PARTIALLY_SHIPPED: 'info', SHIPPED: 'info',
  SUSPENDED: 'danger', CANCELLED: 'danger', FAILED: 'danger', INACTIVE: 'neutral', REFUNDED: 'neutral', RETURNED: 'neutral',
  EXPIRED: 'neutral', SCHEDULED: 'info', EXHAUSTED: 'warning', CUSTOMER: 'neutral', VENDOR: 'info', ADMIN: 'success',
};

/** Status text is always shown — colour is never the only indicator. */
@Component({
  selector: 'app-status-chip',
  template: '<span class="chip" [class]="tone()">{{ text() }}</span>',
  styleUrl: './status-chip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChipComponent {
  readonly status = input.required<string>();
  readonly label = input<string>();

  protected readonly tone = computed(() => TONES[this.status()] ?? 'neutral');
  protected readonly text = computed(
    () => this.label() ?? this.status().replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
  );
}
