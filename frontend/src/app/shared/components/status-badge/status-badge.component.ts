import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css'
})
export class StatusBadgeComponent {
  readonly value = input.required<string>();
  readonly kind = input<'task' | 'project' | 'role' | 'active'>('task');

  readonly label = computed(() => {
    const val = this.value();
    if (this.kind() === 'active') {
      return val === 'Y' ? 'Active' : 'Inactive';
    }
    return val.replace(/_/g, ' ');
  });

  readonly badgeClass = computed(() => {
    const val = this.value();
    switch (this.kind()) {
      case 'task':
        if (val === 'DONE') return 'badge-success';
        if (val === 'IN_PROGRESS') return 'badge-info';
        return 'badge-neutral';
      case 'project':
        if (val === 'ACTIVE') return 'badge-success';
        if (val === 'ON_HOLD') return 'badge-warning';
        return 'badge-primary';
      case 'role':
        return val === 'ADMIN' ? 'badge-primary' : 'badge-neutral';
      case 'active':
        return val === 'Y' ? 'badge-success' : 'badge-danger';
    }
  });
}
