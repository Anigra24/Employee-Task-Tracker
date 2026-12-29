import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

const RETRIED_AFTER_REFRESH = new HttpContextToken<boolean>(() => false);

function isAuthEndpoint(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/logout')
  );
}

function attachToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  if (!token) {
    return req.clone({ withCredentials: true });
  }

  return req.clone({
    withCredentials: true,
    setHeaders: { Authorization: `Bearer ${token}` }
  });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const skipAuthRetry = isAuthEndpoint(req.url);

  const authReq = skipAuthRetry
    ? req.clone({ withCredentials: true })
    : attachToken(req, authService.getAccessToken());

  return next(authReq).pipe(
    catchError(error => {
      const shouldAttemptRefresh =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !skipAuthRetry &&
        !req.context.get(RETRIED_AFTER_REFRESH);

      if (!shouldAttemptRefresh) {
        return throwError(() => error);
      }

      return authService.refreshAccessToken().pipe(
        switchMap(newToken => {
          const retriedReq = attachToken(
            req.clone({ context: req.context.set(RETRIED_AFTER_REFRESH, true) }),
            newToken
          );
          return next(retriedReq);
        }),
        catchError(refreshError => {
          authService.clearSession();
          void router.navigate(['/login'], {
            queryParams: { reason: 'session_expired' }
          });
          return throwError(() => refreshError);
        })
      );
    })
  );
};
