import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="modal-panel" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>{{ title() }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="closed.emit()" aria-label="Close">
              ✕
            </button>
          </div>
          <div class="modal-body">
            <ng-content />
          </div>
        </div>
      </div>
    }
  `
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly closed = output<void>();

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
