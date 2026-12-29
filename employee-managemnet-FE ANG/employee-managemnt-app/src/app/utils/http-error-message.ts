import { HttpErrorResponse } from '@angular/common/http';

export function httpErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;

  const backendMessage = typeof error.error?.message === 'string' ? error.error.message : null;
  switch (error.status) {
    case 0:
      return 'Could not connect to the employee service. Check that the backend is running and try again.';
    case 400:
    case 422:
      return backendMessage ?? 'Some employee details were rejected. Check the form and try again.';
    case 401:
      return 'Your session has expired. Sign in again and retry.';
    case 403:
      return 'You do not have permission to make this change.';
    case 404:
      return 'The requested employee could not be found.';
    case 409:
      return backendMessage ?? 'This employee conflicts with an existing record.';
    default:
      return error.status >= 500 ? 'The employee service is temporarily unavailable. Try again shortly.' : fallback;
  }
}
