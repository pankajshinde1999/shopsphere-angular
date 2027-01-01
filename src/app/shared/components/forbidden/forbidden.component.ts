import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, MatButtonModule, EmptyStateComponent],
  template: `
    <app-empty-state icon="lock" message="You don't have access to this page"
                     hint="Sign in with an account that has the required role.">
      <a mat-flat-button routerLink="/">Back to home</a>
    </app-empty-state>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForbiddenComponent {}
