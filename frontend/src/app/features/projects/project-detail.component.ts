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
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.css'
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
