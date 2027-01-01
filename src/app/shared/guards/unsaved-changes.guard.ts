import { CanDeactivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { map } from 'rxjs';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  ConfirmDialogResult,
} from '@shared/components/confirm-dialog/confirm-dialog.component';

/** Components with a form implement this; `true` means there are unsaved edits. */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** Asks before leaving a page with unsaved edits (product editor). */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component.hasUnsavedChanges()) return true;
  return inject(MatDialog)
    .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
      data: {
        title: 'Discard unsaved changes?',
        message: 'You have edits that are not saved yet.',
        confirmText: 'Discard',
        cancelText: 'Keep editing',
        destructive: true,
      },
    })
    .afterClosed()
    .pipe(map((r) => r === true));
};
