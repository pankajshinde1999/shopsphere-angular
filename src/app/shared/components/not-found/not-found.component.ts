import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, MatButtonModule, EmptyStateComponent],
  template: `
    <app-empty-state icon="travel_explore" message="Page not found"
                     hint="The page you are looking for does not exist or has moved.">
      <a mat-flat-button routerLink="/">Back to home</a>
    </app-empty-state>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
