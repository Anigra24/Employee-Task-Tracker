import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: number;
  type: ToastType;
  text: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly messages = signal<ToastMessage[]>([]);
  readonly toasts = this.messages.asReadonly();

  success(text: string): void {
    this.show('success', text);
  }

  error(text: string): void {
    this.show('error', text, 5500);
  }

  info(text: string): void {
    this.show('info', text);
  }

  warning(text: string): void {
    this.show('warning', text, 5000);
  }

  dismiss(id: number): void {
    this.messages.update(list => list.filter(item => item.id !== id));
  }

  private show(type: ToastType, text: string, durationMs = 3500): void {
    const id = this.nextId++;
    this.messages.update(list => [...list, { id, type, text }]);
    window.setTimeout(() => this.dismiss(id), durationMs);
  }
}
