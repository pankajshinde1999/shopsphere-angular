import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: string | null | undefined, max = 80, suffix = '…'): string {
    if (!value) return '';
    return value.length <= max ? value : value.slice(0, max - suffix.length).trimEnd() + suffix;
  }
}
