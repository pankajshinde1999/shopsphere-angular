import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  /** Ask for a reason (e.g. suspend vendor, cancel order). The dialog then closes with the text. */
  reason?: { label: string; required?: boolean; maxLength?: number };
}

/** Result: `false` on cancel, `true` on confirm, or the reason string when `reason` is set. */
export type ConfirmDialogResult = boolean | string;

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './confirm-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ConfirmDialogComponent, ConfirmDialogResult>>(MatDialogRef);

  protected readonly reasonCtrl = new FormControl('', {
    nonNullable: true,
    validators: [
      ...(this.data.reason?.required ? [Validators.required, Validators.minLength(3)] : []),
      Validators.maxLength(this.data.reason?.maxLength ?? 500),
    ],
  });

  confirm() {
    if (this.data.reason) {
      if (this.reasonCtrl.invalid) {
        this.reasonCtrl.markAsTouched();
        return;
      }
      this.ref.close(this.reasonCtrl.value.trim());
    } else {
      this.ref.close(true);
    }
  }
}
