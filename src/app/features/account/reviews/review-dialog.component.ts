import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MyReview, ReviewApi } from '@core/reviews/review.api';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';

export interface ReviewDialogData {
  slug: string;
  productTitle: string;
  existing?: MyReview;
}
/** The saved review, or `null` when it was deleted. */
export type ReviewDialogResult = MyReview | null;

const LABELS = ['Terrible', 'Poor', 'Average', 'Good', 'Excellent'];

@Component({
  selector: 'app-review-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>{{ data.existing ? 'Edit your review' : 'Write a review' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="fields">
        <p class="product">{{ data.productTitle }}</p>
        <fieldset class="stars" role="radiogroup" aria-label="Rating">
          @for (n of [1, 2, 3, 4, 5]; track n) {
            <button type="button" mat-icon-button role="radio" [attr.aria-checked]="form.controls.rating.value === n"
                    [attr.aria-label]="n + ' star' + (n > 1 ? 's' : '') + ' — ' + labels[n - 1]" (click)="rate(n)">
              <mat-icon [class.on]="n <= form.controls.rating.value">{{ n <= form.controls.rating.value ? 'star' : 'star_border' }}</mat-icon>
            </button>
          }
          <span class="label">{{ form.controls.rating.value ? labels[form.controls.rating.value - 1] : 'Tap to rate' }}</span>
        </fieldset>
        @if (form.controls.rating.touched && form.controls.rating.invalid) { <p class="err" role="alert">Choose a rating</p> }
        <mat-form-field>
          <mat-label>Headline</mat-label>
          <input matInput formControlName="title" maxlength="100" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Your review</mat-label>
          <textarea matInput formControlName="comment" rows="5" maxlength="2000"></textarea>
          <mat-hint align="end">{{ form.controls.comment.value.length }} / 2000</mat-hint>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        @if (data.existing) {
          <button mat-button type="button" class="danger" (click)="remove()" [disabled]="saving()">Delete</button>
          <span class="grow"></span>
        }
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Submit' }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .fields { display: flex; flex-direction: column; min-width: min(420px, 80vw); }
    .product { font-weight: 500; margin: 0 0 8px; }
    .stars { display: flex; align-items: center; border: 0; padding: 0; margin: 0 0 12px; }
    .stars mat-icon.on { color: #f5a623; }
    .label { margin-left: 8px; color: var(--mat-sys-on-surface-variant); }
    .err { color: var(--mat-sys-error); margin: 0 0 8px; font-size: 0.85rem; }
    .danger { color: var(--mat-sys-error); }
    .grow { flex: 1; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewDialogComponent {
  protected readonly data = inject<ReviewDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ReviewDialogComponent, ReviewDialogResult>>(MatDialogRef);
  private readonly api = inject(ReviewApi);
  private readonly notify = inject(NotificationService);

  protected readonly labels = LABELS;
  protected readonly saving = signal(false);
  protected readonly form = new FormGroup({
    rating: new FormControl(this.data.existing?.rating ?? 0, { nonNullable: true, validators: [Validators.min(1), Validators.max(5)] }),
    title: new FormControl(this.data.existing?.title ?? '', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    comment: new FormControl(this.data.existing?.comment ?? '', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
  });

  rate(n: number) {
    this.form.controls.rating.setValue(n);
    this.form.controls.rating.markAsTouched();
  }

  submit() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    const body = { rating: v.rating, title: v.title.trim() || undefined, comment: v.comment.trim() || undefined };
    const ex = this.data.existing;
    this.saving.set(true);
    (ex ? this.api.update(ex.id, body) : this.api.create(this.data.slug, body))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (r) => {
          this.notify.success(ex ? 'Review updated' : 'Thanks for your review!');
          this.ref.close(r);
        },
        error: (e: unknown) => {
          if (!applyServerErrors(this.form, e)) this.notify.error(apiErrorMessage(e));
        },
      });
  }

  remove() {
    const ex = this.data.existing;
    if (!ex) return;
    this.saving.set(true);
    this.api
      .remove(ex.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('Review deleted');
          this.ref.close(null);
        },
        error: (e: unknown) => this.notify.error(apiErrorMessage(e)),
      });
  }
}
