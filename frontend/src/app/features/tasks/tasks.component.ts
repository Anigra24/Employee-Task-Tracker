import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import {
  CreateTaskRequest,
  Employee,
  Pagination,
  Project,
  TaskItem,
  TaskStatus,
  UpdateTaskRequest
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { extractApiError } from '../../core/services/error.util';
import { NotificationService } from '../../core/services/notification.service';
import { ProjectService } from '../../core/services/project.service';
import { TaskService } from '../../core/services/task.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PaginationComponent,
    LoadingSpinnerComponent,
    ModalComponent,
    ConfirmDialogComponent
  ],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.css'
})
export class TasksComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(TaskService);
  private readonly employeeService = inject(EmployeeService);
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  readonly authService = inject(AuthService);

  readonly tasks = signal<TaskItem[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly pagination = signal<Pagination | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly updatingStatusId = signal<number | null>(null);

  readonly modalOpen = signal(false);
  readonly editingTask = signal<TaskItem | null>(null);
  readonly modalError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly deleteTarget = signal<TaskItem | null>(null);
  readonly deleting = signal(false);

  private currentPage = 1;

  readonly filterForm = this.fb.nonNullable.group({
    search: [''],
    status: ['' as TaskStatus | ''],
    employeeId: [''],
    projectId: ['']
  });

  readonly taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['TODO' as TaskStatus, [Validators.required]],
    dueDate: [''],
    employeeId: ['', [Validators.required]],
    projectId: ['', [Validators.required]]
  });

  ngOnInit(): void {
    const projectIdParam = this.route.snapshot.queryParamMap.get('projectId');
    if (projectIdParam && this.authService.isAdmin()) {
      this.filterForm.patchValue({ projectId: projectIdParam });
    }

    if (this.authService.isAdmin()) {
      this.loadAdminLookups();
    }

    this.loadTasks();
  }

  private loadAdminLookups(): void {
    this.employeeService
      .list({ isActive: 'Y', limit: 100 })
      .pipe(take(1))
      .subscribe({
        next: response => this.employees.set(response.employees),
        error: () => {
          // Handled when user opens modal or filters.
        }
      });

    this.projectService
      .list({ limit: 100 })
      .pipe(take(1))
      .subscribe({
        next: response => this.projects.set(response.projects),
        error: () => {
          // Handled when user opens modal or filters.
        }
      });
  }

  loadTasks(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const { search, status, employeeId, projectId } = this.filterForm.getRawValue();

    this.taskService
      .list({
        page: this.currentPage,
        limit: 10,
        search,
        status,
        employeeId: this.authService.isAdmin() && employeeId ? Number(employeeId) : '',
        projectId: this.authService.isAdmin() && projectId ? Number(projectId) : ''
      })
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.tasks.set(response.tasks);
          this.pagination.set(response.pagination);
          this.loading.set(false);
        },
        error: error => {
          this.errorMessage.set(extractApiError(error).message);
          this.loading.set(false);
        }
      });
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadTasks();
  }

  resetFilters(): void {
    this.filterForm.reset({ search: '', status: '', employeeId: '', projectId: '' });
    this.currentPage = 1;
    this.loadTasks();
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadTasks();
  }

  onStatusChange(task: TaskItem, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const newStatus = select.value as TaskStatus;
    if (newStatus === task.status) return;

    this.updatingStatusId.set(task.id);

    this.taskService
      .updateStatus(task.id, newStatus)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.updatingStatusId.set(null);
          this.tasks.update(list =>
            list.map(item => (item.id === task.id ? response.task : item))
          );
          this.notifications.success('Task status updated.');
        },
        error: error => {
          this.updatingStatusId.set(null);
          select.value = task.status;
          this.notifications.error(extractApiError(error).message);
        }
      });
  }

  openCreateModal(): void {
    this.editingTask.set(null);
    this.modalError.set(null);
    this.taskForm.reset({
      title: '',
      description: '',
      status: 'TODO',
      dueDate: '',
      employeeId: '',
      projectId: ''
    });
    this.modalOpen.set(true);
  }

  openEditModal(task: TaskItem): void {
    this.editingTask.set(task);
    this.modalError.set(null);
    this.taskForm.reset({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      dueDate: task.dueDate ?? '',
      employeeId: task.employeeId ? String(task.employeeId) : '',
      projectId: task.projectId ? String(task.projectId) : ''
    });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (!this.saving()) {
      this.modalOpen.set(false);
    }
  }

  showFormError(field: 'title' | 'description' | 'employeeId' | 'projectId'): boolean {
    const control = this.taskForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submitForm(): void {
    this.modalError.set(null);
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const raw = this.taskForm.getRawValue();
    const editing = this.editingTask();
    const description = raw.description.trim() || null;
    const dueDate = raw.dueDate || null;

    this.saving.set(true);

    if (editing) {
      const payload: UpdateTaskRequest = {
        title: raw.title.trim(),
        description,
        status: raw.status,
        dueDate,
        employeeId: Number(raw.employeeId),
        projectId: Number(raw.projectId)
      };

      this.taskService
        .update(editing.id, payload)
        .pipe(take(1))
        .subscribe({
          next: response => {
            this.saving.set(false);
            this.modalOpen.set(false);
            this.notifications.success(response.message);
            this.loadTasks();
          },
          error: error => {
            this.saving.set(false);
            this.modalError.set(extractApiError(error).message);
          }
        });
      return;
    }

    const payload: CreateTaskRequest = {
      title: raw.title.trim(),
      description,
      status: raw.status,
      dueDate,
      employeeId: Number(raw.employeeId),
      projectId: Number(raw.projectId)
    };

    this.taskService
      .create(payload)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.notifications.success(response.message);
          this.loadTasks();
        },
        error: error => {
          this.saving.set(false);
          this.modalError.set(extractApiError(error).message);
        }
      });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.deleting.set(true);
    this.taskService
      .delete(target.id)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.success(response.message);
          this.loadTasks();
        },
        error: error => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.error(extractApiError(error).message);
        }
      });
  }

  truncate(text: string, max = 65): string {
    return text.length > max ? `${text.slice(0, max)}...` : text;
  }
}
