import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  tap,
  throwError
} from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthUser,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MessageResponse,
  RefreshResponse
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  // Access token is intentionally kept only in memory (never localStorage).
  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly initializedSignal = signal(false);

  private refreshInFlight$: Observable<string> | null = null;

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null && this.accessTokenSignal() !== null);
  readonly isAdmin = computed(() => this.userSignal()?.role === 'ADMIN');
  readonly initialized = this.initializedSignal.asReadonly();

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  initializeSession(): Observable<boolean> {
    if (this.initializedSignal()) {
      return of(this.isAuthenticated());
    }

    return this.refreshAccessToken().pipe(
      map(() => true),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
      finalize(() => this.initializedSignal.set(true))
    );
  }

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/login`, credentials, { withCredentials: true })
      .pipe(
        tap(response => {
          this.accessTokenSignal.set(response.accessToken);
          this.userSignal.set(response.user);
          this.initializedSignal.set(true);
        }),
        map(response => response.user)
      );
  }

  // Single-flight refresh prevents concurrent 401s from triggering REFRESH_TOKEN_REUSE.
  refreshAccessToken(): Observable<string> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<RefreshResponse>(`${this.baseUrl}/refresh`, {}, { withCredentials: true })
      .pipe(
        tap(response => {
          this.accessTokenSignal.set(response.accessToken);
          this.userSignal.set(response.user);
        }),
        map(response => response.accessToken),
        catchError(error => {
          this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );

    return this.refreshInFlight$;
  }

  fetchCurrentUser(): Observable<AuthUser> {
    return this.http.get<MeResponse>(`${this.baseUrl}/me`).pipe(
      tap(response => this.userSignal.set(response.user)),
      map(response => response.user)
    );
  }

  logout(redirectToLogin = true): Observable<void> {
    return this.http
      .post<MessageResponse>(`${this.baseUrl}/logout`, {}, { withCredentials: true })
      .pipe(
        catchError(() => of(null)),
        finalize(() => {
          this.clearSession();
          if (redirectToLogin) {
            void this.router.navigate(['/login']);
          }
        }),
        map(() => undefined)
      );
  }

  clearSession(): void {
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
  }
}
