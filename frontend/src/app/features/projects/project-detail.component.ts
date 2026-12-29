import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { Project, ProjectTaskSummary, TaskItem } from '../../core/models/api.models';
import { extractApiError } from '../../core/services/error.util';
import { ProjectService } from '../../core/services/project.service';
import { TaskService } from '../../core/services/task.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, LoadingSpinnerComponent, StatusBadgeComponent],
  template: `
    <a routerLink="/projects" class="back-link">← Back to Projects</a>

    @if (errorMessage()) {
      <div class="alert alert-error">{{ errorMessage() }}</div>
    }

    @if (loading()) {
      <div class="card">
        <app-loading-spinner label="Loading project details..." />
      </div>
    } @else {
      @if (project(); as p) {
      <div class="page-header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap">
            <h1>{{ p.name }}</h1>
            <app-status-badge [value]="p.status" kind="project" />
          </div>
          <p class="page-subtitle">
            @if (p.manager; as m) {
              Managed by {{ m.name }} ({{ m.email }})
            } @else {
              No manager assigned
            }
          </p>
        </div>
        <a
          routerLink="/tasks"
          [queryParams]="{ projectId: p.id }"
          class="btn btn-secondary"
          style="text-decoration: none"
        >
          View in Tasks
        </a>
      </div>

      @if (taskSummary(); as s) {
        <div class="stats-grid">
          <div class="stat-card">
            <span class="stat-label">Total Tasks</span>
            <span class="stat-value">{{ s.total }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Active Tasks</span>
            <span class="stat-value" style="color: var(--info)">{{ s.active }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Completed Tasks</span>
            <span class="stat-value" style="color: var(--success)">{{ s.completed }}</span>
          </div>
        </div>
      }

      <section class="card" style="margin-bottom: 1.25rem">
        <div class="card-header">
          <h2>Project Details</h2>
        </div>
        <div class="card-body">
          <p style="color: var(--text-secondary); margin-bottom: 1rem">
            {{ p.description || 'No description provided.' }}
          </p>
          <div class="cell-secondary">
            Created {{ p.createdAt | date:'medium' }} · Updated {{ p.updatedAt | date:'medium' }}
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2>Project Tasks</h2>
        </div>
        @if (tasks().length === 0) {
          <div class="empty-state">
            <p>No tasks are currently linked to this project.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                @for (task of tasks(); track task.id) {
                  <tr>
                    <td>
                      <a class="cell-primary" [routerLink]="['/tasks', task.id]">{{ task.title }}</a>
                    </td>
                    <td>{{ task.assignee?.name ?? 'Unassigned' }}</td>
                    <td><app-status-badge [value]="task.status" kind="task" /></td>
                    <td class="cell-secondary">{{ task.dueDate || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
      }
    }
  `
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(ProjectService);
  private readonly taskService = inject(TaskService);

  readonly project = signal<Project | null>(null);
  readonly taskSummary = signal<ProjectTaskSummary | null>(null);
  readonly tasks = signal<TaskItem[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Invalid project ID.');
      return;
    }

    this.load(id);
  }

  private load(id: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.projectService
      .getById(id)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.project.set(response.project);
          this.taskSummary.set(response.taskSummary);
          this.loading.set(false);
        },
        error: error => {
          this.errorMessage.set(extractApiError(error).message);
          this.loading.set(false);
        }
      });

    this.taskService
      .list({ projectId: id, limit: 50 })
      .pipe(take(1))
      .subscribe({
        next: response => this.tasks.set(response.tasks),
        error: () => {
          // Project summary remains visible if task listing fails.
        }
      });
  }
}
