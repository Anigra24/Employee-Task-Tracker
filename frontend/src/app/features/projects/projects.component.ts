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
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.css'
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
