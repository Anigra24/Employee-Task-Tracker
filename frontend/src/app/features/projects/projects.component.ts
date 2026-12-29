import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { take } from 'rxjs';
import {
  CreateProjectRequest,
  Employee,
  Pagination,
  Project,
  ProjectStatus,
  UpdateProjectRequest
} from '../../core/models/api.models';
import { EmployeeService } from '../../core/services/employee.service';
import { extractApiError } from '../../core/services/error.util';
import { NotificationService } from '../../core/services/notification.service';
import { ProjectService } from '../../core/services/project.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    PaginationComponent,
    LoadingSpinnerComponent,
    ModalComponent,
    ConfirmDialogComponent
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Projects</h1>
        <p class="page-subtitle">Create, update, and manage project assignments</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreateModal()">
        + New Project
      </button>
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
          placeholder="Search name or description..."
        />
        <select class="form-select" formControlName="status">
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <select class="form-select" formControlName="managerId">
          <option value="">All Managers</option>
          @for (emp of activeEmployees(); track emp.id) {
            <option [value]="emp.id">{{ emp.name }}</option>
          }
        </select>
        <button type="submit" class="btn btn-secondary">Filter</button>
        <button type="button" class="btn btn-ghost" (click)="resetFilters()">Reset</button>
      </form>

      @if (loading()) {
        <app-loading-spinner label="Loading projects..." />
      } @else if (projects().length === 0) {
        <div class="empty-state">
          <h3>No projects found</h3>
          <p>Create your first project or adjust the active filters.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Manager</th>
                <th>Updated</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (project of projects(); track project.id) {
                <tr>
                  <td>
                    <a class="cell-primary" [routerLink]="['/projects', project.id]">{{ project.name }}</a>
                    @if (project.description) {
                      <div class="cell-secondary">{{ truncate(project.description) }}</div>
                    }
                  </td>
                  <td><app-status-badge [value]="project.status" kind="project" /></td>
                  <td>
                    @if (project.manager; as m) {
                      <div class="cell-primary">{{ m.name }}</div>
                      <div class="cell-secondary">{{ m.email }}</div>
                    } @else {
                      <span class="cell-secondary">Unassigned</span>
                    }
                  </td>
                  <td class="cell-secondary">{{ project.updatedAt | date:'mediumDate' }}</td>
                  <td>
                    <div class="table-actions">
                      <a [routerLink]="['/projects', project.id]" class="btn btn-ghost btn-sm" style="text-decoration: none">
                        View
                      </a>
                      <button type="button" class="btn btn-ghost btn-sm" (click)="openEditModal(project)">
                        Edit
                      </button>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        style="color: var(--danger)"
                        (click)="deleteTarget.set(project)"
                      >
                        Delete
                      </button>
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

    <app-modal
      [open]="modalOpen()"
      [title]="editingProject() ? 'Edit Project' : 'Create Project'"
      (closed)="closeModal()"
    >
      @if (modalError()) {
        <div class="alert alert-error">{{ modalError() }}</div>
      }

      <form class="form-grid" [formGroup]="projectForm" (ngSubmit)="submitForm()" novalidate>
        <div class="form-field">
          <label class="form-label" for="proj-name">Project Name<span class="req">*</span></label>
          <input
            id="proj-name"
            type="text"
            class="form-input"
            [class.invalid]="showFormError('name')"
            formControlName="name"
            placeholder="Employee Portal"
          />
          @if (showFormError('name')) {
            <span class="form-error">Project name must be between 2 and 150 characters.</span>
          }
        </div>

        <div class="form-field">
          <label class="form-label" for="proj-desc">Description</label>
          <textarea
            id="proj-desc"
            class="form-textarea"
            [class.invalid]="showFormError('description')"
            formControlName="description"
            placeholder="Optional project overview (max 1000 characters)"
          ></textarea>
          @if (showFormError('description')) {
            <span class="form-error">Description cannot exceed 1000 characters.</span>
          }
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="proj-status">Status<span class="req">*</span></label>
            <select id="proj-status" class="form-select" formControlName="status">
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div class="form-field">
            <label class="form-label" for="proj-manager">Manager</label>
            <select id="proj-manager" class="form-select" formControlName="managerId">
              <option value="">No manager</option>
              @for (emp of activeEmployees(); track emp.id) {
                <option [value]="emp.id">{{ emp.name }}</option>
              }
            </select>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 0.5rem">
          <button type="button" class="btn btn-secondary" (click)="closeModal()" [disabled]="saving()">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            {{ saving() ? 'Saving...' : (editingProject() ? 'Save Changes' : 'Create Project') }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget() !== null"
      title="Delete Project"
      [message]="'Delete ' + (deleteTarget()?.name ?? '') + '?'"
      note="Projects with active tasks (TODO or IN_PROGRESS) cannot be deleted. Completed tasks are preserved and detached."
      confirmLabel="Delete"
      [busy]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `
})
export class ProjectsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly projectService = inject(ProjectService);
  private readonly employeeService = inject(EmployeeService);
  private readonly notifications = inject(NotificationService);

  readonly projects = signal<Project[]>([]);
  readonly activeEmployees = signal<Employee[]>([]);
  readonly pagination = signal<Pagination | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly modalOpen = signal(false);
  readonly editingProject = signal<Project | null>(null);
  readonly modalError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly deleteTarget = signal<Project | null>(null);
  readonly deleting = signal(false);

  private currentPage = 1;

  readonly filterForm = this.fb.nonNullable.group({
    search: [''],
    status: ['' as ProjectStatus | ''],
    managerId: ['']
  });

  readonly projectForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(1000)]],
    status: ['ACTIVE' as ProjectStatus, [Validators.required]],
    managerId: ['']
  });

  ngOnInit(): void {
    this.loadActiveEmployees();
    this.loadProjects();
  }

  private loadActiveEmployees(): void {
    this.employeeService
      .list({ isActive: 'Y', limit: 100 })
      .pipe(take(1))
      .subscribe({
        next: response => this.activeEmployees.set(response.employees),
        error: () => {
          // Non-blocking for list view; manager selection shows available employees.
        }
      });
  }

  loadProjects(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const { search, status, managerId } = this.filterForm.getRawValue();

    this.projectService
      .list({
        page: this.currentPage,
        limit: 10,
        search,
        status,
        managerId: managerId ? Number(managerId) : ''
      })
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.projects.set(response.projects);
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
    this.loadProjects();
  }

  resetFilters(): void {
    this.filterForm.reset({ search: '', status: '', managerId: '' });
    this.currentPage = 1;
    this.loadProjects();
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadProjects();
  }

  openCreateModal(): void {
    this.editingProject.set(null);
    this.modalError.set(null);
    this.projectForm.reset({
      name: '',
      description: '',
      status: 'ACTIVE',
      managerId: ''
    });
    this.modalOpen.set(true);
  }

  openEditModal(project: Project): void {
    this.editingProject.set(project);
    this.modalError.set(null);
    this.projectForm.reset({
      name: project.name,
      description: project.description ?? '',
      status: project.status,
      managerId: project.managerId ? String(project.managerId) : ''
    });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (!this.saving()) {
      this.modalOpen.set(false);
    }
  }

  showFormError(field: 'name' | 'description'): boolean {
    const control = this.projectForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submitForm(): void {
    this.modalError.set(null);
    if (this.projectForm.invalid) {
      this.projectForm.markAllAsTouched();
      return;
    }

    const raw = this.projectForm.getRawValue();
    const editing = this.editingProject();
    const managerId = raw.managerId ? Number(raw.managerId) : null;
    const description = raw.description.trim() || null;

    this.saving.set(true);

    if (editing) {
      const payload: UpdateProjectRequest = {
        name: raw.name.trim(),
        description,
        status: raw.status,
        managerId
      };

      this.projectService
        .update(editing.id, payload)
        .pipe(take(1))
        .subscribe({
          next: response => {
            this.saving.set(false);
            this.modalOpen.set(false);
            this.notifications.success(response.message);
            this.loadProjects();
          },
          error: error => {
            this.saving.set(false);
            this.modalError.set(extractApiError(error).message);
          }
        });
      return;
    }

    const payload: CreateProjectRequest = {
      name: raw.name.trim(),
      description,
      status: raw.status,
      managerId
    };

    this.projectService
      .create(payload)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.notifications.success(response.message);
          this.loadProjects();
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
    this.projectService
      .delete(target.id)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.success(response.message);
          this.loadProjects();
        },
        error: error => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.error(extractApiError(error).message);
        }
      });
  }

  truncate(text: string, max = 70): string {
    return text.length > max ? `${text.slice(0, max)}...` : text;
  }
}
