import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="modal-panel" style="max-width: 440px" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>{{ title() }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="cancelled.emit()" [disabled]="busy()">
              ✕
            </button>
          </div>
          <div class="modal-body">
            <p style="color: var(--text-secondary)">{{ message() }}</p>
            @if (note()) {
              <p class="form-hint" style="margin-top: 0.75rem">{{ note() }}</p>
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="cancelled.emit()" [disabled]="busy()">
              Cancel
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="variant() === 'danger'"
              [class.btn-primary]="variant() === 'primary'"
              (click)="confirmed.emit()"
              [disabled]="busy()"
            >
              {{ busy() ? 'Processing...' : confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirm action');
  readonly message = input.required<string>();
  readonly note = input<string | null>(null);
  readonly confirmLabel = input('Confirm');
  readonly variant = input<'danger' | 'primary'>('danger');
  readonly busy = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.busy()) {
      this.cancelled.emit();
    }
  }
}
