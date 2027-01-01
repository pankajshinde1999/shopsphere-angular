import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface CategoryDialogData {
  title: string;
  name?: string;
  sortOrder?: number;
}
export interface CategoryDialogResult {
  name: string;
  sortOrder: number;
}

@Component({
  selector: 'app-category-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="fields">
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" maxlength="60" required cdkFocusInitial />
          @if (form.controls.name.hasError('required')) { <mat-error>Required</mat-error> }
          @else if (form.controls.name.hasError('minlength')) { <mat-error>At least 2 characters</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Sort order</mat-label>
          <input matInput type="number" formControlName="sortOrder" min="0" max="1000" />
          <mat-hint>Lower numbers are listed first</mat-hint>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit">Save</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `.fields { display: flex; flex-direction: column; min-width: 300px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryDialogComponent {
  protected readonly data = inject<CategoryDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<CategoryDialogComponent, CategoryDialogResult>>(MatDialogRef);
  protected readonly form = new FormGroup({
    name: new FormControl(this.data.name ?? '', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(60)] }),
    sortOrder: new FormControl(this.data.sortOrder ?? 0, { nonNullable: true, validators: [Validators.min(0), Validators.max(1000)] }),
  });

  submit() {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    this.ref.close({ name: v.name.trim(), sortOrder: Number(v.sortOrder) || 0 });
  }
}
