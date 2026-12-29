import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-brand">
          <span class="auth-logo">ET</span>
          <div>
            <h1 style="font-size: 1.2rem">Account Provisioning</h1>
            <p class="cell-secondary">Employee Task Tracker</p>
          </div>
        </div>

        <div class="alert alert-info">
          Self-registration is not enabled on the backend API.
        </div>

        <p style="color: var(--text-secondary); margin-bottom: 1rem">
          For security, employee accounts are created by an <strong>Administrator</strong>
          from the <strong>Employees</strong> management screen using
          <code>POST /api/employees</code>.
        </p>

        <p class="form-hint" style="margin-bottom: 1.25rem">
          Contact your system administrator to request access. Once your account is created,
          return to the sign-in screen with your email and temporary password.
        </p>

        <a routerLink="/login" class="btn btn-primary btn-block" style="text-decoration: none">
          Back to Sign in
        </a>
      </div>
    </div>
  `
})
export class RegisterComponent {}
