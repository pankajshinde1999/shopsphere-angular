import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/** Asks for the courier tracking reference; closes with it, or undefined on cancel. */
@Component({
  selector: 'app-ship-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Mark as shipped</h2>
    <form (ngSubmit)="submit()">
      <mat-dialog-content>
        <p>{{ data.title }} · {{ data.sku }}</p>
        <mat-form-field class="full">
          <mat-label>Tracking reference</mat-label>
          <input matInput [formControl]="ref" maxlength="60" required cdkFocusInitial autocomplete="off" />
          @if (ref.hasError('required')) { <mat-error>Required</mat-error> }
          @else if (ref.hasError('minlength')) { <mat-error>At least 3 characters</mat-error> }
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit">Mark shipped</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `.full { width: 100%; min-width: 280px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipDialogComponent {
  protected readonly data = inject<{ title: string; sku: string }>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<ShipDialogComponent, string>>(MatDialogRef);
  protected readonly ref = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.maxLength(60)] });

  submit() {
    if (this.ref.invalid) return this.ref.markAsTouched();
    this.dialogRef.close(this.ref.value.trim());
  }
}
