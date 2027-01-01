import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';
import { SellerApi } from '../data-access/seller.api';
import { Store } from '../data-access/seller.models';

@Component({
  selector: 'app-store-profile',
  imports: [
    ReactiveFormsModule, DecimalPipe, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    MatProgressBarModule, PageHeaderComponent, StatusChipComponent, RatingStarsComponent,
  ],
  template: `
    <app-page-header title="Store profile" subtitle="How your store appears to shoppers">
      @if (store(); as s) { <a mat-button [routerLink]="['/store', s.slug]"><mat-icon>open_in_new</mat-icon> View store</a> }
    </app-page-header>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (store(); as s) {
      <section class="card facts">
        <div><span class="muted">Status</span><app-status-chip [status]="s.status" /></div>
        <div><span class="muted">Rating</span><app-rating-stars [value]="s.rating.avg" [count]="s.rating.count" /></div>
        <div><span class="muted">Commission</span><strong>{{ s.commissionPct | number: '1.0-2' }}%</strong></div>
        @if (s.gstin) { <div><span class="muted">GSTIN</span><strong>{{ s.gstin }}</strong></div> }
      </section>
      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field>
          <mat-label>Store name</mat-label>
          <input matInput formControlName="storeName" maxlength="100" required />
          @if (form.controls.storeName.hasError('required')) { <mat-error>Required</mat-error> }
          @else if (form.controls.storeName.hasError('minlength')) { <mat-error>At least 2 characters</mat-error> }
          @if (form.controls.storeName.hasError('server')) { <mat-error>{{ form.controls.storeName.getError('server') }}</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>About the store</mat-label>
          <textarea matInput formControlName="description" rows="5" maxlength="2000"></textarea>
          <mat-hint align="end">{{ form.controls.description.value.length }} / 2000</mat-hint>
        </mat-form-field>
        <div class="actions">
          <button mat-flat-button type="submit" [disabled]="saving() || form.pristine">{{ saving() ? 'Saving…' : 'Save' }}</button>
        </div>
      </form>
    }
  `,
  styles: `
    .card { padding: 16px; border-radius: 16px; background: var(--mat-sys-surface); border: 1px solid var(--mat-sys-outline-variant);
      display: flex; flex-direction: column; gap: 4px; margin-bottom: 16px; max-width: 720px; }
    .facts { flex-direction: row; flex-wrap: wrap; gap: 24px; }
    .facts div { display: flex; flex-direction: column; gap: 4px; }
    .muted { color: var(--mat-sys-on-surface-variant); font-size: 0.85rem; }
    .actions { display: flex; justify-content: flex-end; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoreProfileComponent implements OnInit {
  private readonly api = inject(SellerApi);
  private readonly notify = inject(NotificationService);

  protected readonly store = signal<Store | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly form = new FormGroup({
    storeName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(100)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
  });

  ngOnInit() {
    this.api
      .store()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: (s) => this.set(s), error: (e: unknown) => this.notify.error(apiErrorMessage(e)) });
  }

  save() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.api
      .updateStore({ storeName: v.storeName.trim(), description: v.description.trim() })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (s) => {
          this.set(s);
          this.notify.success('Store profile saved');
        },
        error: (e: unknown) => {
          if (!applyServerErrors(this.form, e)) this.notify.error(apiErrorMessage(e));
        },
      });
  }

  private set(s: Store) {
    this.store.set(s);
    this.form.reset({ storeName: s.storeName, description: s.description ?? '' });
  }
}
