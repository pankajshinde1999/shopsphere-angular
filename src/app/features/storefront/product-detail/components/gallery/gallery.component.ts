import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ImgFallbackDirective, PLACEHOLDER_IMAGE } from '@shared/directives/img-fallback.directive';

/** Main image + thumbnail strip. */
@Component({
  selector: 'app-gallery',
  imports: [NgOptimizedImage, ImgFallbackDirective],
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalleryComponent {
  readonly images = input.required<string[]>();
  readonly alt = input('Product image');

  protected readonly index = signal(0);
  protected readonly list = computed(() => (this.images().length ? this.images() : [PLACEHOLDER_IMAGE]));
  protected readonly current = computed(() => this.list()[Math.min(this.index(), this.list().length - 1)]!);

  constructor() {
    // New product → back to the cover image
    effect(() => {
      this.images();
      this.index.set(0);
    });
  }
}
