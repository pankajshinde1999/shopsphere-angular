import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '@core/auth/auth.store';
import { CartStore } from '@core/cart/cart.store';
import { MatBadgeModule } from '@angular/material/badge';
import { CategoryStore } from '@core/catalog/category.store';
import { SuggestApi } from '@core/catalog/suggest.api';
import { LayoutService } from '@core/services/layout.service';
import { LoadingService } from '@core/services/loading.service';
import { HasRoleDirective } from '@shared/directives/has-role.directive';

/** Storefront layout: header (logo, category mega-menu, search, cart, account) + footer. */
@Component({
  selector: 'app-store-shell',
  imports: [
    RouterOutlet, RouterLink, ReactiveFormsModule, MatToolbarModule, MatButtonModule, MatIconModule,
    MatMenuModule, MatDividerModule, MatProgressBarModule, MatAutocompleteModule, MatBadgeModule, HasRoleDirective,
  ],
  templateUrl: './store-shell.component.html',
  styleUrl: './store-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoreShellComponent implements OnInit {
  protected readonly auth = inject(AuthStore);
  protected readonly cart = inject(CartStore);
  protected readonly categories = inject(CategoryStore);
  protected readonly layout = inject(LayoutService);
  protected readonly loading = inject(LoadingService);
  private readonly router = inject(Router);
  private readonly suggestApi = inject(SuggestApi);

  protected readonly year = new Date().getFullYear();
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });

  /** Search-as-you-type: debounce → distinct → (≥ 2 chars) → switchMap cancels stale requests. */
  protected readonly suggestions = toSignal(
    this.searchCtrl.valueChanges.pipe(
      debounceTime(300),
      map((v) => v.trim()),
      distinctUntilChanged(),
      switchMap((q) => (q.length >= 2 ? this.suggestApi.suggest(q).pipe(catchError(() => of([]))) : of([]))),
    ),
    { initialValue: [] },
  );

  ngOnInit() {
    this.categories.load();
  }

  openSuggestion(e: MatAutocompleteSelectedEvent) {
    const hit = this.suggestions().find((s) => s.title === e.option.value);
    if (!hit) return;
    this.searchCtrl.setValue('', { emitEvent: false });
    this.router.navigate(['/p', hit.slug]);
  }

  search() {
    const q = this.searchCtrl.value.trim();
    if (q.length < 2) return;
    this.router.navigate(['/search'], { queryParams: { q } });
  }
}
