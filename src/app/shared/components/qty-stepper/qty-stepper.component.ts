import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Quantity stepper usable with formControlName / [formControl] (ControlValueAccessor). */
@Component({
  selector: 'app-qty-stepper',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './qty-stepper.component.html',
  styleUrl: './qty-stepper.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => QtyStepperComponent), multi: true }],
})
export class QtyStepperComponent implements ControlValueAccessor {
  readonly min = input(1);
  readonly max = input(10);
  readonly label = input('Quantity');

  protected readonly value = signal(1);
  protected readonly disabled = signal(false);

  private onChange: (v: number) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(v: number | null): void {
    this.value.set(this.clamp(Number(v ?? this.min())));
  }
  registerOnChange(fn: (v: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.disabled.set(d);
  }

  step(delta: number) {
    const next = this.clamp(this.value() + delta);
    if (next === this.value()) return;
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  private clamp(v: number) {
    const max = Math.max(this.min(), this.max());
    return Math.min(max, Math.max(this.min(), Number.isFinite(v) ? Math.round(v) : this.min()));
  }
}
