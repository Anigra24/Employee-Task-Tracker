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
  templateUrl: './employees.component.html',
  styleUrl: './employees.component.css'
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
