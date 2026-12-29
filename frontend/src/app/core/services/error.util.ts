import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorResponse } from '../models/api.models';

export interface ParsedApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

export function extractApiError(error: unknown): ParsedApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Please verify the backend is running.',
        fieldErrors: {}
      };
    }

    const body = error.error as Partial<ApiErrorResponse> | null;
    const fieldErrors: Record<string, string> = {};

    if (Array.isArray(body?.errors)) {
      for (const item of body.errors) {
        if (item.field && item.message && !fieldErrors[item.field]) {
          fieldErrors[item.field] = item.message;
        }
      }
    }

    const firstFieldMsg = Object.values(fieldErrors)[0];
    const message = firstFieldMsg
      ? `${body?.message ?? 'Validation failed.'} ${firstFieldMsg}`
      : (body?.message ?? `Request failed (${error.status}).`);

    return {
      status: error.status,
      code: body?.code ?? 'API_ERROR',
      message,
      fieldErrors
    };
  }

  return {
    status: 0,
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
    fieldErrors: {}
  };
}
