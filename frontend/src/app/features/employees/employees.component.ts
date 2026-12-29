import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { take } from 'rxjs';
import {
  ActiveFlag,
  Employee,
  Pagination,
  UserRole
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { extractApiError } from '../../core/services/error.util';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    StatusBadgeComponent,
    PaginationComponent,
    LoadingSpinnerComponent,
    ModalComponent,
    ConfirmDialogComponent
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Employees</h1>
        <p class="page-subtitle">Provision and manage employee accounts</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreateModal()">
        + Add Employee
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
          placeholder="Search name or email..."
        />
        <select class="form-select" formControlName="role">
          <option value="">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="USER">User</option>
        </select>
        <select class="form-select" formControlName="isActive">
          <option value="">All Statuses</option>
          <option value="Y">Active</option>
          <option value="N">Inactive</option>
        </select>
        <button type="submit" class="btn btn-secondary">Filter</button>
        <button type="button" class="btn btn-ghost" (click)="resetFilters()">Reset</button>
      </form>

      @if (loading()) {
        <app-loading-spinner label="Loading employees..." />
      } @else if (employees().length === 0) {
        <div class="empty-state">
          <h3>No employees found</h3>
          <p>Try adjusting your filters or add a new employee.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (emp of employees(); track emp.id) {
                <tr>
                  <td>
                    <div class="cell-primary">{{ emp.name }}</div>
                    <div class="cell-secondary">{{ emp.email }}</div>
                  </td>
                  <td><app-status-badge [value]="emp.role" kind="role" /></td>
                  <td><app-status-badge [value]="emp.isActive" kind="active" /></td>
                  <td class="cell-secondary">{{ emp.createdAt | date:'mediumDate' }}</td>
                  <td>
                    <div class="table-actions">
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        style="color: var(--danger)"
                        [disabled]="emp.id === currentUserId"
                        [title]="emp.id === currentUserId ? 'You cannot delete your own account' : 'Delete employee'"
                        (click)="requestDelete(emp)"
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

    <app-modal [open]="createModalOpen()" title="Add Employee" (closed)="closeCreateModal()">
      @if (modalError()) {
        <div class="alert alert-error">{{ modalError() }}</div>
      }

      <form class="form-grid" [formGroup]="createForm" (ngSubmit)="submitCreate()" novalidate>
        <div class="form-field">
          <label class="form-label" for="emp-name">Full Name<span class="req">*</span></label>
          <input
            id="emp-name"
            type="text"
            class="form-input"
            [class.invalid]="showCreateError('name')"
            formControlName="name"
            placeholder="Jane Doe"
          />
          @if (showCreateError('name')) {
            <span class="form-error">Name must be between 2 and 100 characters.</span>
          }
        </div>

        <div class="form-field">
          <label class="form-label" for="emp-email">Email Address<span class="req">*</span></label>
          <input
            id="emp-email"
            type="email"
            class="form-input"
            [class.invalid]="showCreateError('email')"
            formControlName="email"
            placeholder="jane@company.com"
          />
          @if (showCreateError('email')) {
            <span class="form-error">Enter a valid email address (max 255 characters).</span>
          }
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="emp-password">Password<span class="req">*</span></label>
            <input
              id="emp-password"
              type="password"
              class="form-input"
              [class.invalid]="showCreateError('password')"
              formControlName="password"
              placeholder="Min. 8 characters"
            />
            @if (showCreateError('password')) {
              <span class="form-error">Password must be 8–72 characters.</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="emp-role">Role<span class="req">*</span></label>
            <select id="emp-role" class="form-select" formControlName="role">
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 0.5rem">
          <button type="button" class="btn btn-secondary" (click)="closeCreateModal()" [disabled]="saving()">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            {{ saving() ? 'Creating...' : 'Create Employee' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget() !== null"
      title="Delete Employee"
      [message]="'Delete ' + (deleteTarget()?.name ?? '') + '? This action cannot be undone.'"
      note="Employees with active tasks (TODO or IN_PROGRESS) and the last active Admin cannot be deleted."
      confirmLabel="Delete"
      [busy]="deleting()"
      (cancelled)="deleteTarget.set(null)"
      (confirmed)="confirmDelete()"
    />
  `
})
export class EmployeesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly currentUserId = this.authService.currentUser()?.id ?? -1;

  readonly employees = signal<Employee[]>([]);
  readonly pagination = signal<Pagination | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly createModalOpen = signal(false);
  readonly modalError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly deleteTarget = signal<Employee | null>(null);
  readonly deleting = signal(false);

  private currentPage = 1;

  readonly filterForm = this.fb.nonNullable.group({
    search: [''],
    role: ['' as UserRole | ''],
    isActive: ['' as ActiveFlag | '']
  });

  readonly createForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: ['USER' as UserRole, [Validators.required]]
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const { search, role, isActive } = this.filterForm.getRawValue();

    this.employeeService
      .list({
        page: this.currentPage,
        limit: 10,
        search,
        role,
        isActive
      })
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.employees.set(response.employees);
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
    this.loadEmployees();
  }

  resetFilters(): void {
    this.filterForm.reset({ search: '', role: '', isActive: '' });
    this.currentPage = 1;
    this.loadEmployees();
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadEmployees();
  }

  openCreateModal(): void {
    this.modalError.set(null);
    this.createForm.reset({ name: '', email: '', password: '', role: 'USER' });
    this.createModalOpen.set(true);
  }

  closeCreateModal(): void {
    if (!this.saving()) {
      this.createModalOpen.set(false);
    }
  }

  showCreateError(field: 'name' | 'email' | 'password'): boolean {
    const control = this.createForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submitCreate(): void {
    this.modalError.set(null);
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.employeeService
      .create(this.createForm.getRawValue())
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.saving.set(false);
          this.createModalOpen.set(false);
          this.notifications.success(response.message);
          this.loadEmployees();
        },
        error: error => {
          this.saving.set(false);
          this.modalError.set(extractApiError(error).message);
        }
      });
  }

  requestDelete(employee: Employee): void {
    this.deleteTarget.set(employee);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.deleting.set(true);
    this.employeeService
      .delete(target.id)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.success(response.message);
          this.loadEmployees();
        },
        error: error => {
          this.deleting.set(false);
          this.deleteTarget.set(null);
          this.notifications.error(extractApiError(error).message);
        }
      });
  }
}
