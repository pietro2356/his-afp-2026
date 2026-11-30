import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { catchError, throwError } from 'rxjs';

interface BackendErrorPayload {
  status: 'SUCCESS' | 'ERROR' | 'FAIL';
  statusCode: number;
  message?: string;
  errorCode?: string;
}

function isBackendErrorPayload(payload: unknown): payload is BackendErrorPayload {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'status' in payload &&
    'statusCode' in payload
  );
}

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const messageService = inject(MessageService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 0) {
          messageService.add({
            severity: 'error',
            summary: 'Server Irraggiungibile',
            detail: 'Impossibile contattare il backend SIO. Verifica che il server sia avviato.',
          });
        } else if (isBackendErrorPayload(err.error)) {
          const isClientFail = err.error.status === 'FAIL';
          const codeSuffix = err.error.errorCode ? ` (${err.error.errorCode})` : '';

          messageService.add({
            severity: isClientFail ? 'warn' : 'error',
            summary: `Errore ${err.error.statusCode}${codeSuffix}`,
            detail: err.error.message ?? 'Operazione non riuscita.',
          });
        } else {
          messageService.add({
            severity: 'error',
            summary: `Errore HTTP ${err.status}`,
            detail: err.error.message || 'Errore imprevisto durante la comunicazione con il server.',
          });
        }
      }

      // Rilancia l'errore per consentire ai Service di gestire lo stato locale (es. loading / fallback)
      return throwError(() => err);
    }),
  );
};
