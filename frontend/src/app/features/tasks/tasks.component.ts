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
  template: `
    <div class="page-header">
      <div>
        <h1>{{ authService.isAdmin() ? 'Tasks' : 'My Tasks' }}</h1>
        <p class="page-subtitle">
          @if (authService.isAdmin()) {
            Assign, filter, and track tasks across all projects
          } @else {
            View assigned tasks, update status, and collaborate via comments
          }
        </p>
      </div>
      @if (authService.isAdmin()) {
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          + New Task
        </button>
      }
    </div>

    @if (errorMessage()) {
      <div class="alert alert-error" role="alert">{{ errorMessage() }}</div>
    }

    <section class="card">
      <form class="toolbar" [formGroup]="filterForm" (ngSubmit)="applyFilters()">
        <input
          type="search"
          class="form-input search-input"
          formControlName="search"
          placeholder="Search task title..."
        />
        <select class="form-select" formControlName="status">
          <option value="">All Statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
        </select>
        @if (authService.isAdmin()) {
          <select class="form-select" formControlName="employeeId">
            <option value="">All Assignees</option>
            @for (emp of employees(); track emp.id) {
              <option [value]="emp.id">{{ emp.name }}</option>
            }
          </select>
          <select class="form-select" formControlName="projectId">
            <option value="">All Projects</option>
            @for (proj of projects(); track proj.id) {
              <option [value]="proj.id">{{ proj.name }}</option>
            }
          </select>
        }
        <button type="submit" class="btn btn-secondary">Filter</button>
        <button type="button" class="btn btn-ghost" (click)="resetFilters()">Reset</button>
      </form>

      @if (loading()) {
        <app-loading-spinner label="Loading tasks..." />
      } @else if (tasks().length === 0) {
        <div class="empty-state">
          <h3>No tasks found</h3>
          <p>
            @if (authService.isAdmin()) {
              Create a new task or adjust your filters.
            } @else {
              You have no tasks matching the current filters.
            }
          </p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Status</th>
                <th>Due Date</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (task of tasks(); track task.id) {
                <tr>
                  <td>
                    <a class="cell-primary" [routerLink]="['/tasks', task.id]">{{ task.title }}</a>
                    @if (task.description) {
                      <div class="cell-secondary">{{ truncate(task.description) }}</div>
                    }
                  </td>
                  <td>
                    @if (task.project; as proj) {
                      @if (authService.isAdmin()) {
                        <a [routerLink]="['/projects', proj.id]">{{ proj.name }}</a>
                      } @else {
                        <span>{{ proj.name }}</span>
                      }
                    } @else {
                      <span class="cell-secondary">Detached</span>
                    }
                  </td>
                  <td>{{ task.assignee?.name ?? 'Unassigned' }}</td>
                  <td>
                    <select
                      class="form-select"
                      style="width: auto; min-width: 132px; padding: 0.3rem 0.5rem; font-size: 0.8rem"
                      [value]="task.status"
                      [disabled]="updatingStatusId() === task.id"
                      (change)="onStatusChange(task, $event)"
                      [attr.aria-label]="'Update status for ' + task.title"
                    >
                      <option value="TODO">TO DO</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="DONE">DONE</option>
                    </select>
                  </td>
                  <td class="cell-secondary">{{ task.dueDate || '—' }}</td>
                  <td>
                    <div class="table-actions">
                      <a [routerLink]="['/tasks', task.id]" class="btn btn-ghost btn-sm" style="text-decoration: none">
                        Details
                      </a>
                      @if (authService.isAdmin()) {
                        <button type="button" class="btn btn-ghost btn-sm" (click)="openEditModal(task)">
                          Edit
                        </button>
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          style="color: var(--danger)"
                          (click)="deleteTarget.set(task)"
                        >
                          Delete
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <app-pagination [pagination]="pagination()" (pageChange)="goToPage($event)" />
    </section>

    @if (authService.isAdmin()) {
      <app-modal
        [open]="modalOpen()"
        [title]="editingTask() ? 'Edit Task' : 'Create Task'"
        (closed)="closeModal()"
      >
        @if (modalError()) {
          <div class="alert alert-error">{{ modalError() }}</div>
        }

        <form class="form-grid" [formGroup]="taskForm" (ngSubmit)="submitForm()" novalidate>
          <div class="form-field">
            <label class="form-label" for="task-title">Title<span class="req">*</span></label>
            <input
              id="task-title"
              type="text"
              class="form-input"
              [class.invalid]="showFormError('title')"
              formControlName="title"
              placeholder="Implement authentication interceptor"
            />
            @if (showFormError('title')) {
              <span class="form-error">Title must be between 2 and 200 characters.</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="task-desc">Description</label>
            <textarea
              id="task-desc"
              class="form-textarea"
              [class.invalid]="showFormError('description')"
              formControlName="description"
              placeholder="Optional task details (max 2000 characters)"
            ></textarea>
            @if (showFormError('description')) {
              <span class="form-error">Description cannot exceed 2000 characters.</span>
            }
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="task-employee">Assignee<span class="req">*</span></label>
              <select
                id="task-employee"
                class="form-select"
                [class.invalid]="showFormError('employeeId')"
                formControlName="employeeId"
              >
                <option value="">Select active employee</option>
                @for (emp of employees(); track emp.id) {
                  <option [value]="emp.id">{{ emp.name }} ({{ emp.email }})</option>
                }
              </select>
              @if (showFormError('employeeId')) {
                <span class="form-error">Please select an active employee.</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="task-project">Project<span class="req">*</span></label>
              <select
                id="task-project"
                class="form-select"
                [class.invalid]="showFormError('projectId')"
                formControlName="projectId"
              >
                <option value="">Select project</option>
                @for (proj of projects(); track proj.id) {
                  <option [value]="proj.id">{{ proj.name }}</option>
                }
              </select>
              @if (showFormError('projectId')) {
                <span class="form-error">Please select a project.</span>
              }
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="task-status">Status<span class="req">*</span></label>
              <select id="task-status" class="form-select" formControlName="status">
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="task-due">Due Date</label>
              <input id="task-due" type="date" class="form-input" formControlName="dueDate" />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 0.5rem">
            <button type="button" class="btn btn-secondary" (click)="closeModal()" [disabled]="saving()">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingTask() ? 'Save Changes' : 'Create Task') }}
            </button>
          </div>
        </form>
      </app-modal>

      <app-confirm-dialog
        [open]="deleteTarget() !== null"
        title="Delete Task"
        [message]="'Delete ' + (deleteTarget()?.title ?? '') + '?'"
        note="All comments associated with this task will also be deleted."
        confirmLabel="Delete"
        [busy]="deleting()"
        (cancelled)="deleteTarget.set(null)"
        (confirmed)="confirmDelete()"
      />
    }
  `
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
