import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { catchError, finalize, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CategoryApi } from '@core/catalog/category.api';
import { CategoryNode } from '@core/models/commerce.models';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { StatusChipComponent } from '@shared/components/status-chip/status-chip.component';
import { HasUnsavedChanges } from '@shared/guards/unsaved-changes.guard';
import { apiErrorMessage, applyServerErrors } from '@shared/utils/api-errors';
import { SellerApi } from '../../data-access/seller.api';
import { EditorProduct } from '../../data-access/seller.models';
import { ProductForm, productForm, toInput, variantGroup } from './product-editor.form';

const MAX_IMAGES = 8;
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function flatten(nodes: CategoryNode[], depth = 0): { id: string; label: string; depth: number }[] {
  return nodes.flatMap((n) => [{ id: n.id, label: n.name, depth }, ...flatten(n.children ?? [], depth + 1)]);
}

/** /seller/products/new and /seller/products/:id */
@Component({
  selector: 'app-product-editor',
  imports: [
    ReactiveFormsModule, RouterLink, NgOptimizedImage, DragDropModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatChipsModule, MatButtonModule, MatIconModule, MatProgressBarModule, MatTooltipModule, PageHeaderComponent, StatusChipComponent,
  ],
  templateUrl: './product-editor.component.html',
  styleUrl: './product-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductEditorComponent implements HasUnsavedChanges {
  private readonly api = inject(SellerApi);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Route param (absent on /new). */
  readonly id = input<string>();

  protected readonly separators = [ENTER, COMMA] as const;
  protected readonly maxImages = MAX_IMAGES;
  protected readonly categories = toSignal(
    inject(CategoryApi).tree().pipe(map((t) => flatten(t)), catchError(() => of([]))),
    { initialValue: [] },
  );

  protected readonly product = signal<EditorProduct | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly conflict = signal(false);
  protected readonly upload = signal<number | null>(null);
  protected readonly dragOver = signal(false);
  /** Working copy of the image order; saved with the next PATCH. */
  protected readonly images = signal<string[]>([]);
  protected form: ProductForm = productForm();
  /** Bumped whenever `form` is replaced so the template re-reads it. */
  protected readonly formRev = signal(0);

  protected readonly isNew = computed(() => !this.id());
  protected readonly imagesDirty = computed(() => {
    const saved = this.product()?.images ?? [];
    const cur = this.images();
    return saved.length !== cur.length || saved.some((u, i) => u !== cur[i]);
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.load(id) : this.reset(null)));
    });
  }

  get variants() {
    return this.form.controls.variants;
  }

  hasUnsavedChanges() {
    return !this.saving() && (this.form.dirty || this.imagesDirty());
  }

  load(id: string) {
    this.loading.set(true);
    this.loadError.set(false);
    this.api
      .product(id)
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (p) => this.reset(p), error: () => this.loadError.set(true) });
  }

  private reset(p: EditorProduct | null) {
    this.product.set(p);
    this.images.set(p?.images ?? []);
    this.form = productForm(p ?? undefined);
    this.conflict.set(false);
    this.formRev.update((n) => n + 1);
  }

  // ───────────── variants ─────────────
  addVariant() {
    this.variants.push(variantGroup());
    this.variants.markAsDirty();
  }
  removeVariant(i: number) {
    if (this.variants.length <= 1) return;
    this.variants.removeAt(i);
    this.variants.markAsDirty();
  }

  // ───────────── tags ─────────────
  addTag(e: MatChipInputEvent) {
    const t = e.value.trim().toLowerCase();
    const tags = this.form.controls.tags;
    if (t && t.length <= 30 && !tags.value.includes(t) && tags.value.length < 15) {
      tags.setValue([...tags.value, t]);
      tags.markAsDirty();
    }
    e.chipInput.clear();
  }
  removeTag(t: string) {
    const tags = this.form.controls.tags;
    tags.setValue(tags.value.filter((x) => x !== t));
    tags.markAsDirty();
  }

  // ───────────── images ─────────────
  dropImage(e: CdkDragDrop<string[]>) {
    const next = [...this.images()];
    moveItemInArray(next, e.previousIndex, e.currentIndex);
    this.images.set(next);
  }
  removeImage(url: string) {
    this.images.update((xs) => xs.filter((x) => x !== url));
  }

  onFiles(list: FileList | null) {
    this.dragOver.set(false);
    const id = this.id();
    if (!list?.length || !id) return;
    const files = Array.from(list);
    const bad = files.find((f) => !TYPES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) return this.notify.error(`${bad.name}: use JPEG, PNG or WebP up to 2 MB`);
    if (this.imagesDirty()) return this.notify.info('Save the image order first, then upload more.');
    if (this.images().length + files.length > MAX_IMAGES) return this.notify.error(`A product can have at most ${MAX_IMAGES} images`);

    this.upload.set(0);
    this.api
      .uploadImages(id, files)
      .pipe(finalize(() => this.upload.set(null)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (e) => {
          if (e.kind === 'progress') return this.upload.set(e.percent);
          // keep unsaved form edits; adopt the new images and version
          this.product.update((p) => (p ? { ...p, images: e.product.images, version: e.product.version } : e.product));
          this.images.set(e.product.images);
          this.notify.success('Images uploaded');
        },
        error: (err: unknown) => this.notify.error(apiErrorMessage(err)),
      });
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.onFiles(e.dataTransfer?.files ?? null);
  }
  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(true);
  }

  // ───────────── save / publish ─────────────
  save(after?: (p: EditorProduct) => void) {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify.error('Please fix the highlighted fields');
      return;
    }
    const body = toInput(this.form);
    const cur = this.product();
    const req$ = cur
      ? this.api.update(cur.id, { ...body, version: cur.version, ...(this.imagesDirty() ? { images: this.images() } : {}) })
      : this.api.create(body);

    this.saving.set(true);
    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (p) => {
        this.form.markAsPristine();
        if (!cur) {
          this.notify.success('Draft created — now add images');
          this.product.set(p);
          void this.router.navigate(['/seller/products', p.id], { replaceUrl: true });
          return;
        }
        this.reset(p);
        if (after) after(p);
        else this.notify.success('Saved');
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.conflict.set(true);
          return;
        }
        if (!applyServerErrors(this.form, err)) this.notify.error(apiErrorMessage(err));
      },
    });
  }

  setStatus(status: 'ACTIVE' | 'INACTIVE') {
    const run = (p: EditorProduct) =>
      this.api.setStatus(p.id, status).subscribe({
        next: (np) => {
          this.reset(np);
          this.notify.success(status === 'ACTIVE' ? 'Published — it is now visible in the store' : 'Unpublished');
        },
        error: (err: unknown) => this.notify.error(apiErrorMessage(err)),
      });
    const p = this.product();
    if (!p) return;
    if (this.hasUnsavedChanges()) this.save(run);
    else run(p);
  }

  reload() {
    const id = this.id();
    if (id) this.load(id);
  }

  descLength() {
    return this.form.controls.description.value.length;
  }
}
