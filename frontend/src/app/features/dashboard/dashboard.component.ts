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
  template: `
    <div class="page-header">
      <div>
        <h1>Dashboard</h1>
        <p class="page-subtitle">
          @if (adminData()) {
            Organization-wide task, employee, and project overview
          } @else {
            Summary of tasks assigned to your account
          }
        </p>
      </div>
      <div style="display: flex; gap: 0.5rem">
        <a routerLink="/tasks" class="btn btn-primary" style="text-decoration: none">
          View Tasks
        </a>
        <button type="button" class="btn btn-secondary" (click)="load()" [disabled]="loading()">
          Refresh
        </button>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-error" role="alert">{{ errorMessage() }}</div>
    }

    @if (loading()) {
      <div class="card">
        <app-loading-spinner label="Loading dashboard metrics..." />
      </div>
    } @else {
      @if (adminData(); as d) {
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-label">Total Tasks</span>
          <span class="stat-value">{{ d.summary.tasks.total }}</span>
          <span class="stat-meta">
            {{ d.summary.tasks.unassigned }} unassigned · {{ d.summary.tasks.withoutProject }} without project
          </span>
        </div>
        <div class="stat-card">
          <span class="stat-label">To Do</span>
          <span class="stat-value">{{ d.summary.tasks.todo }}</span>
          <span class="stat-meta">{{ taskPercent(d.summary.tasks.todo, d.summary.tasks.total) }}% of tasks</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">In Progress</span>
          <span class="stat-value" style="color: var(--info)">{{ d.summary.tasks.inProgress }}</span>
          <span class="stat-meta">{{ taskPercent(d.summary.tasks.inProgress, d.summary.tasks.total) }}% of tasks</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Completed</span>
          <span class="stat-value" style="color: var(--success)">{{ d.summary.tasks.done }}</span>
          <span class="stat-meta">{{ taskPercent(d.summary.tasks.done, d.summary.tasks.total) }}% completion rate</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Employees</span>
          <span class="stat-value">{{ d.summary.employees.total }}</span>
          <span class="stat-meta">
            {{ d.summary.employees.active }} active · {{ d.summary.employees.inactive }} inactive
          </span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Projects</span>
          <span class="stat-value">{{ d.summary.projects.total }}</span>
          <span class="stat-meta">{{ d.summary.projects.active }} active</span>
        </div>
      </div>

      <div class="two-col-grid">
        <section class="card">
          <div class="card-header">
            <h2>Tasks by Employee</h2>
            <a routerLink="/employees" class="btn btn-ghost btn-sm" style="text-decoration: none">Manage</a>
          </div>
          @if (d.employeeTaskSummary.length === 0) {
            <div class="empty-state">
              <p>No employees found.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th class="text-right">Tasks</th>
                  </tr>
                </thead>
                <tbody>
                  @for (emp of d.employeeTaskSummary; track emp.id) {
                    <tr>
                      <td>
                        <div class="cell-primary">{{ emp.name }}</div>
                        <div class="cell-secondary">{{ emp.email }}</div>
                      </td>
                      <td><app-status-badge [value]="emp.role" kind="role" /></td>
                      <td><app-status-badge [value]="emp.isActive" kind="active" /></td>
                      <td class="text-right"><strong>{{ emp.taskCount }}</strong></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <section class="card">
          <div class="card-header">
            <h2>Tasks by Project</h2>
            <a routerLink="/projects" class="btn btn-ghost btn-sm" style="text-decoration: none">Manage</a>
          </div>
          @if (d.projectTaskSummary.length === 0) {
            <div class="empty-state">
              <p>No projects found.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th class="text-right">Tasks</th>
                  </tr>
                </thead>
                <tbody>
                  @for (proj of d.projectTaskSummary; track proj.id) {
                    <tr>
                      <td>
                        <a class="cell-primary" [routerLink]="['/projects', proj.id]">{{ proj.name }}</a>
                      </td>
                      <td><app-status-badge [value]="proj.status" kind="project" /></td>
                      <td class="text-right"><strong>{{ proj.taskCount }}</strong></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>
      }
      @if (userData(); as u) {
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-label">Assigned Tasks</span>
          <span class="stat-value">{{ u.summary.tasks.total }}</span>
          <span class="stat-meta">All tasks assigned to you</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">To Do</span>
          <span class="stat-value">{{ u.summary.tasks.todo }}</span>
          <span class="stat-meta">{{ taskPercent(u.summary.tasks.todo, u.summary.tasks.total) }}% of your tasks</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">In Progress</span>
          <span class="stat-value" style="color: var(--info)">{{ u.summary.tasks.inProgress }}</span>
          <span class="stat-meta">{{ taskPercent(u.summary.tasks.inProgress, u.summary.tasks.total) }}% of your tasks</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Completed</span>
          <span class="stat-value" style="color: var(--success)">{{ u.summary.tasks.done }}</span>
          <span class="stat-meta">{{ taskPercent(u.summary.tasks.done, u.summary.tasks.total) }}% completed</span>
        </div>
      </div>

      <section class="card">
        <div class="card-body">
          <h2 style="margin-bottom: 0.4rem">Completion Progress</h2>
          <p class="page-subtitle" style="margin-bottom: 1rem">
            {{ u.summary.tasks.done }} of {{ u.summary.tasks.total }} assigned tasks completed.
          </p>
          <div style="height: 10px; background: var(--neutral-soft); border-radius: 999px; overflow: hidden">
            <div
              [style.width.%]="taskPercent(u.summary.tasks.done, u.summary.tasks.total)"
              style="height: 100%; background: var(--success); border-radius: 999px"
            ></div>
          </div>
          <div style="margin-top: 1.25rem">
            <a routerLink="/tasks" class="btn btn-primary" style="text-decoration: none">
              Open My Tasks
            </a>
          </div>
        </div>
      </section>
      }
    }
  `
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
