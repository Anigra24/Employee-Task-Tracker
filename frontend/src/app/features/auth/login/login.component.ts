import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { extractApiError } from '../../../core/services/error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-brand">
          <span class="auth-logo">ET</span>
          <div>
            <h1 style="font-size: 1.2rem">Employee Task Tracker</h1>
            <p class="cell-secondary">Sign in to your account</p>
          </div>
        </div>

        @if (sessionExpired()) {
          <div class="alert alert-warning">
            Your session has expired. Please sign in again.
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-error" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form class="form-grid" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="form-field">
            <label class="form-label" for="email">Email address<span class="req">*</span></label>
            <input
              id="email"
              type="email"
              class="form-input"
              [class.invalid]="showError('email')"
              formControlName="email"
              autocomplete="email"
              placeholder="name@company.com"
            />
            @if (showError('email')) {
              <span class="form-error">Enter a valid email address.</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="password">Password<span class="req">*</span></label>
            <input
              id="password"
              type="password"
              class="form-input"
              [class.invalid]="showError('password')"
              formControlName="password"
              autocomplete="current-password"
              placeholder="Enter your password"
            />
            @if (showError('password')) {
              <span class="form-error">Password is required.</span>
            }
          </div>

          <button type="submit" class="btn btn-primary btn-block" [disabled]="submitting()">
            {{ submitting() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <div class="auth-footer">
          Need an account? <a routerLink="/register">Registration information</a>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly sessionExpired = signal(
    this.route.snapshot.queryParamMap.get('reason') === 'session_expired'
  );

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.maxLength(72)]]
  });

  showError(controlName: 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  submit(): void {
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safeTarget = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
      ? returnUrl
      : '/dashboard';

    this.submitting.set(true);

    this.authService
      .login(this.form.getRawValue())
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          void this.router.navigateByUrl(safeTarget);
        },
        error: error => {
          this.submitting.set(false);
          this.errorMessage.set(extractApiError(error).message);
        }
      });
  }
}
