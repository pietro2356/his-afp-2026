import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ApiResponseVoid } from '../api';

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  console.log("Eseguita richiesta di tipo: " + req.method);
  const msgService = inject(MessageService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);

      if (err.status === HttpStatusCode.Unauthorized &&
        (/(^|\/)auth\/refresh(\/|$)/.test(req.url)) || (/(^|\/)auth\/login(\/|$)/.test(req.url))
      ){
        return throwError(() => err);
      }

      if (err.status === 0){
        msgService.add({
          severity: 'error',
          summary: 'Server irraggiungibile',
          detail: 'Impossibile contattare i servizi del SIO. Verificare la connessione',
        });
      }
      else if (isSIOErrorPayload(err.error)){
        const isClientFail = err.error.status === 'FAIL';
        const codeSuffix = err.error.errorCode ? `(${err.error.errorCode})` : '';

        msgService.add({
          severity: isClientFail ? 'warn' : 'error',
          summary: `Errore ${err.error.statusCode}${codeSuffix}`,
          detail: err.error.message ?? 'Operazione non riuscita'
        })
      }else{
        msgService.add({
          severity: 'error',
          summary: `Errore HTTP ${err.status}`,
          detail: HttpStatusCode[err.status] || 'Errore imprevisto durante la comunicazione col server'
        });
      }

      return throwError(() => err);
    })
  );
};

type TApiResponseError = Pick<ApiResponseVoid, "status" | "statusCode" | "message" | "errorCode">

function isSIOErrorPayload(payload: unknown):payload is TApiResponseError{
  return (
    typeof payload === 'object' &&
      payload !== null &&
      'status' in payload &&
      'statusCode' in payload
  )
}
