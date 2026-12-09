import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { IndividualConfig, ToastrService } from 'ngx-toastr';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly toastr = inject(ToastrService);

  private readonly defaultOptions: Partial<IndividualConfig> = {
    timeOut: 10000,
    closeButton: true,
    progressBar: true,
    positionClass: 'toast-top-right',
  };

  success(message: string, title = 'Success', overrides?: Partial<IndividualConfig>) {
    this.toastr.success(message, title, { ...this.defaultOptions, ...overrides });
  }

  error(message: string, title = 'Error', overrides?: Partial<IndividualConfig>) {
    this.toastr.error(message, title, { ...this.defaultOptions, ...overrides });
  }

  handleHttpError(
    err: HttpErrorResponse,
    onValidationErrors?: (errorMap: Record<string, string>) => void
  ) {
    const errorMap: Record<string, string> = {};
    let firstFieldError: string | undefined;

    if (err.error?.errors && typeof err.error.errors === 'object') {
      for (const [key, messages] of Object.entries(
        err.error.errors as Record<string, string[]>
      )) {
        if (Array.isArray(messages) && messages.length > 0) {
          const msg = messages[0];
          if (!firstFieldError) firstFieldError = msg;
          errorMap[key] = msg;
          const lowerKey = key.toLowerCase();
          errorMap[lowerKey] = msg;
          const camelKey = key.charAt(0).toLowerCase() + key.slice(1);
          errorMap[camelKey] = msg;
        }
      }
      onValidationErrors?.(errorMap);
    }

   const rawMessage =
  (typeof err.error === 'string' ? err.error : undefined) ||
  err.error?.message ||
  err.error?.detail ||
  firstFieldError ||
  err.error?.title ||
  'An unexpected error occurred!';

const toastTitle =
  err.status === 409
    ? 'Conflict'
    : err.status === 400
      ? 'Validation Error'
      : err.error?.title && err.error.title !== rawMessage
        ? err.error.title
        : err.statusText || 'Error';

const toastMessage =
  rawMessage === toastTitle
    ? 'Please check the details and try again.'
    : rawMessage;

if (toastMessage) {
  this.error(toastMessage);
}
}
}