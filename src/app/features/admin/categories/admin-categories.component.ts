import { ChangeDetectionStrategy, Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Observable, filter, finalize, switchMap } from 'rxjs';
import { MatTree, MatTreeModule } from '@angular/material/tree';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CategoryNode } from '@core/models/commerce.models';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { apiErrorMessage } from '@shared/utils/api-errors';
import { AdminApi } from '../data-access/admin.api';
import { CategoryDialogComponent, CategoryDialogData, CategoryDialogResult } from './category-dialog.component';

@Component({
  selector: 'app-admin-categories',
  imports: [
    NgTemplateOutlet, MatTreeModule, MatButtonModule, MatIconModule, MatSlideToggleModule, MatProgressBarModule, MatTooltipModule, PageHeaderComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Categories" subtitle="The storefront menu and product taxonomy">
      <button mat-flat-button (click)="add(null)"><mat-icon>add</mat-icon> Top-level category</button>
    </app-page-header>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) {
      <app-empty-state icon="cloud_off" message="Categories could not be loaded"><button mat-flat-button (click)="load()">Retry</button></app-empty-state>
    } @else if (!loading() && !nodes().length) {
      <app-empty-state icon="category" message="No categories yet" />
    } @else {
      <mat-tree #tree [dataSource]="nodes()" [childrenAccessor]="children" class="tree">
        <mat-tree-node *matTreeNodeDef="let node" matTreeNodePadding matTreeNodePaddingIndent="28" [class.off]="!node.isActive">
          <span class="spacer" aria-hidden="true"></span>
          <ng-container *ngTemplateOutlet="row; context: { $implicit: node }" />
        </mat-tree-node>
        <mat-tree-node *matTreeNodeDef="let node; when: hasChild" matTreeNodePadding matTreeNodePaddingIndent="28" isExpandable
                       [class.off]="!node.isActive">
          <button mat-icon-button matTreeNodeToggle [attr.aria-label]="'Toggle ' + node.name">
            <mat-icon>{{ tree.isExpanded(node) ? 'expand_more' : 'chevron_right' }}</mat-icon>
          </button>
          <ng-container *ngTemplateOutlet="row; context: { $implicit: node }" />
        </mat-tree-node>
      </mat-tree>
    }

    <ng-template #row let-node>
      <span class="name">{{ node.name }}</span>
      <span class="count" [matTooltip]="node.productCount + ' live products'">{{ node.productCount }}</span>
      <span class="grow"></span>
      <mat-slide-toggle [checked]="node.isActive" (change)="toggle(node, $event.checked)" [disabled]="busy() === node.id"
                        [attr.aria-label]="'Show ' + node.name + ' in the store'" />
      <button mat-icon-button (click)="add(node)" [attr.aria-label]="'Add subcategory to ' + node.name" matTooltip="Add subcategory"><mat-icon>add</mat-icon></button>
      <button mat-icon-button (click)="edit(node)" [attr.aria-label]="'Rename ' + node.name" matTooltip="Rename"><mat-icon>edit</mat-icon></button>
      <button mat-icon-button (click)="remove(node)" [attr.aria-label]="'Delete ' + node.name" matTooltip="Delete"><mat-icon>delete</mat-icon></button>
    </ng-template>
  `,
  styles: `
    .tree { border-radius: 16px; border: 1px solid var(--mat-sys-outline-variant); background: var(--mat-sys-surface); padding: 8px; }
    mat-tree-node { gap: 4px; min-height: 48px; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    mat-tree-node.off .name { color: var(--mat-sys-on-surface-variant); text-decoration: line-through; }
    .spacer { width: 40px; flex: none; }
    .name { font-weight: 500; }
    .count { font-size: 0.75rem; padding: 0 8px; border-radius: 10px; background: var(--mat-sys-surface-container-high); }
    .grow { flex: 1; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCategoriesComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly tree = viewChild<MatTree<CategoryNode>>('tree');

  protected readonly nodes = signal<CategoryNode[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly children = (n: CategoryNode) => n.children ?? [];
  protected readonly hasChild = (_: number, n: CategoryNode) => !!n.children?.length;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api
      .categories()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (n) => {
          this.nodes.set(n);
          setTimeout(() => this.tree()?.expandAll());
        },
        error: () => this.error.set(true),
      });
  }

  add(parent: CategoryNode | null) {
    this.open({ title: parent ? `New subcategory of ${parent.name}` : 'New top-level category' })
      .pipe(switchMap((v) => this.api.createCategory({ ...v, parentId: parent?.id })))
      .subscribe(this.done('Category created'));
  }

  edit(n: CategoryNode) {
    this.open({ title: 'Rename category', name: n.name })
      .pipe(switchMap((v) => this.api.updateCategory(n.id, v)))
      .subscribe(this.done('Category saved'));
  }

  toggle(n: CategoryNode, isActive: boolean) {
    this.busy.set(n.id);
    this.api
      .updateCategory(n.id, { isActive })
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe(this.done(isActive ? `${n.name} is visible` : `${n.name} is hidden`));
  }

  remove(n: CategoryNode) {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(ConfirmDialogComponent, {
        data: {
          title: `Delete ${n.name}?`,
          message: 'Only categories with no subcategories and no products can be deleted. Hide it instead to keep its products.',
          confirmText: 'Delete',
          destructive: true,
        },
      })
      .afterClosed()
      .pipe(
        filter(Boolean),
        switchMap(() => this.api.deleteCategory(n.id)),
      )
      .subscribe(this.done('Category deleted'));
  }

  private open(data: CategoryDialogData): Observable<CategoryDialogResult> {
    return this.dialog
      .open<CategoryDialogComponent, CategoryDialogData, CategoryDialogResult>(CategoryDialogComponent, { data })
      .afterClosed()
      .pipe(filter((v): v is CategoryDialogResult => !!v));
  }

  private done(msg: string) {
    return {
      next: () => {
        this.notify.success(msg);
        this.load();
      },
      error: (e: unknown) => {
        this.notify.error(apiErrorMessage(e));
        this.load(); // revert optimistic toggles
      },
    };
  }
}
