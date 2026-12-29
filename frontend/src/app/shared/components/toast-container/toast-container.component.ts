import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of notifications.toasts(); track toast.id) {
        <div class="toast" [class]="'toast-' + toast.type">
          <span>{{ toast.text }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="notifications.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      top: 1rem;
      right: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      z-index: 1200;
      max-width: 360px;
      width: calc(100vw - 2rem);
    }
    .toast {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.75rem 0.95rem;
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow);
      font-size: 0.85rem;
      border: 1px solid transparent;
    }
    .toast-success { background: var(--success-soft); color: var(--success-text); border-color: #a7f3d0; }
    .toast-error { background: var(--danger-soft); color: var(--danger-text); border-color: #fecaca; }
    .toast-info { background: var(--info-soft); color: var(--info-text); border-color: #bae6fd; }
    .toast-warning { background: var(--warning-soft); color: var(--warning-text); border-color: #fde68a; }
    .toast-close {
      background: transparent;
      border: none;
      color: inherit;
      cursor: pointer;
      padding: 0;
      font-size: 0.85rem;
      opacity: 0.75;
    }
    .toast-close:hover { opacity: 1; }
  `]
})
export class ToastContainerComponent {
  readonly notifications = inject(NotificationService);
}
