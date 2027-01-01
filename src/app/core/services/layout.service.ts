import { Injectable, inject } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/** Responsive breakpoints exposed as signals (BreakpointObserver → toSignal). */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly bp = inject(BreakpointObserver);

  readonly isHandset = toSignal(this.bp.observe([Breakpoints.XSmall]).pipe(map((r) => r.matches)), {
    initialValue: false,
  });

  readonly isCompact = toSignal(
    this.bp.observe([Breakpoints.XSmall, Breakpoints.Small]).pipe(map((r) => r.matches)),
    { initialValue: false },
  );
}
