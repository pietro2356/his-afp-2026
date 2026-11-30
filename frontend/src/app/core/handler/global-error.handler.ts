import { ErrorHandler, inject, Injectable, NgZone } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MessageService } from '@openng/optimus-ui/api';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  readonly #messageService = inject(MessageService);
  readonly #ngZone = inject(NgZone);

  public handleError(error: unknown): void {
    const unwrappedError = this.#unwrapError(error);

    // Log tecnico completo in console per il debug
    console.error('[SIO GlobalErrorHandler]', unwrappedError);

    // Se è un errore HTTP, l'httpErrorInterceptor ha già mostrato il Toast all'utente
    if (unwrappedError instanceof HttpErrorResponse) {
      return;
    }

    const detailMessage =
      unwrappedError instanceof Error
        ? unwrappedError.message
        : 'Si è verificato un errore imprevisto nell’interfaccia.';

    this.#ngZone.run(() => {
      this.#messageService.add({
        severity: 'error',
        summary: 'Errore Applicativo',
        detail: detailMessage,
      });
    });
  }

  #unwrapError(error: unknown): unknown {
    if (typeof error === 'object' && error !== null && 'rejection' in error) {
      return (error as { rejection: unknown }).rejection;
    }
    return error;
  }
}
