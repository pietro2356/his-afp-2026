import { ErrorDetails, ErrorHandler, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    if (error instanceof Error){
      console.error(`[SIO GEH]`, error);
    }else if (error instanceof HttpErrorResponse){
      console.error(`[SIO RSP]`, error);
    }else{
      console.error(`[SIO]`, error);
    }
  }
  onViewError?(error: Error, details: ErrorDetails): void {
    throw new Error('Method not implemented.');
  }
}
