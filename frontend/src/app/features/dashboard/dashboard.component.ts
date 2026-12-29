import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { take } from 'rxjs';
import {
  AdminDashboardData,
  UserDashboardData
} from '../../core/models/api.models';
import { DashboardService } from '../../core/services/dashboard.service';
import { extractApiError } from '../../core/services/error.util';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, LoadingSpinnerComponent, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  private readonly rawData = signal<AdminDashboardData | UserDashboardData | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly adminData = computed(() => {
    const data = this.rawData();
    return data?.role === 'ADMIN' ? data : null;
  });

  readonly userData = computed(() => {
    const data = this.rawData();
    return data?.role === 'USER' ? data : null;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.dashboardService
      .getDashboard()
      .pipe(take(1))
      .subscribe({
        next: data => {
          this.rawData.set(data);
          this.loading.set(false);
        },
        error: error => {
          this.errorMessage.set(extractApiError(error).message);
          this.loading.set(false);
        }
      });
  }

  taskPercent(count: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((count / total) * 100);
  }
}
