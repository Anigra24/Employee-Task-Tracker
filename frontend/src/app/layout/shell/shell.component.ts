import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { take } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css'
})
export class ShellComponent {
  readonly authService = inject(AuthService);
  readonly sidebarOpen = signal(false);
  readonly loggingOut = signal(false);

  private readonly allNavItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
    { label: 'Tasks', route: '/tasks', icon: 'tasks' },
    { label: 'Projects', route: '/projects', icon: 'projects', adminOnly: true },
    { label: 'Employees', route: '/employees', icon: 'employees', adminOnly: true }
  ];

  readonly navItems = computed(() =>
    this.allNavItems.filter(item => !item.adminOnly || this.authService.isAdmin())
  );

  readonly userInitials = computed(() => {
    const name = this.authService.currentUser()?.name ?? '';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase() ?? '')
      .join('') || 'U';
  });

  toggleSidebar(): void {
    this.sidebarOpen.update(open => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    if (this.loggingOut()) return;
    this.loggingOut.set(true);
    this.authService.logout(true).pipe(take(1)).subscribe({
      complete: () => this.loggingOut.set(false),
      error: () => this.loggingOut.set(false)
    });
  }
}
