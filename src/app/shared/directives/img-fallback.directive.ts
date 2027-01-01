import { Directive, ElementRef, inject, input } from '@angular/core';

export const PLACEHOLDER_IMAGE = '/assets/placeholder.svg';

/** Swaps a broken image for the placeholder (once, to avoid error loops). */
@Directive({
  selector: 'img[appImgFallback]',
  host: { '(error)': 'onError()' },
})
export class ImgFallbackDirective {
  readonly appImgFallback = input<string>(PLACEHOLDER_IMAGE);
  private readonly el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private applied = false;

  onError() {
    if (this.applied) return;
    this.applied = true;
    const img = this.el.nativeElement;
    img.removeAttribute('srcset');
    img.src = this.appImgFallback() || PLACEHOLDER_IMAGE;
  }
}
