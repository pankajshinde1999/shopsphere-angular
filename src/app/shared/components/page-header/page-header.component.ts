import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** <app-page-header title="Products" subtitle="…"><button>…</button></app-page-header> */
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
