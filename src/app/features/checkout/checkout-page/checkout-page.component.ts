import { ChangeDetectionStrategy, Component, OnInit, computed, inject, viewChild } from '@angular/core';
import { StepperSelectionEvent } from '@angular/cdk/stepper';
import { RouterLink } from '@angular/router';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Address } from '@core/models/commerce.models';
import { LayoutService } from '@core/services/layout.service';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import {
  AddressDialogData,
  AddressFormDialogComponent,
} from '@features/account/addresses/address-form-dialog/address-form-dialog.component';
import { CheckoutStore } from '../checkout.store';
import { AddressStepComponent } from '../steps/address-step/address-step.component';
import { PaymentStepComponent } from '../steps/payment-step/payment-step.component';
import { ReviewStepComponent } from '../steps/review-step/review-step.component';

const REVIEW_STEP = 2;

@Component({
  selector: 'app-checkout-page',
  imports: [
    RouterLink, MatStepperModule, MatButtonModule, EmptyStateComponent,
    AddressStepComponent, PaymentStepComponent, ReviewStepComponent,
  ],
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CheckoutStore],
})
export class CheckoutPageComponent implements OnInit {
  protected readonly store = inject(CheckoutStore);
  protected readonly layout = inject(LayoutService);
  private readonly dialog = inject(MatDialog);
  private readonly stepper = viewChild(MatStepper);

  protected readonly orientation = computed(() => (this.layout.isHandset() ? 'vertical' : 'horizontal'));

  ngOnInit() {
    this.store.loadAddresses();
    this.store.loadQuote(); // also detects an empty cart early
  }

  onStep(e: StepperSelectionEvent) {
    if (e.selectedIndex === REVIEW_STEP) this.store.loadQuote(); // always price with fresh data
  }

  addAddress() {
    const data: AddressDialogData = { forceDefault: this.store.addresses().length === 0 };
    this.dialog
      .open<AddressFormDialogComponent, AddressDialogData, Address>(AddressFormDialogComponent, { data, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((a) => a && this.store.addressAdded(a));
  }

  goTo(index: number) {
    const s = this.stepper();
    if (s) s.selectedIndex = index;
  }
}
