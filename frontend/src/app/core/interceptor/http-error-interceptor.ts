import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { ApiResponseVoid } from '../api';

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  console.log("Eseguita richiesta di tipo: " + req.method);
  const msgService = inject(MessageService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);

      if (err.status === 0){
        msgService.add({
          severity: 'error',
          summary: 'Server irraggiungibile',
          detail: 'Impossibile contattare i servizi del SIO. Verificare la connessione'
        })
      }
      else if (isSIOErrorPayload(err.error)){

      }
    })
  );
};

type TApiResponseError = Pick<ApiResponseVoid, "status" | "statusCode" | "message" | "errorCode">

function isSIOErrorPayload(payload: unknown):payload is TApiResponseError{
  return (payload);
}
