import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store/auth.store';

// Semaforo condiviso per accodare richieste concorrenti durante un singolo refresh
let refreshInProgress$: Observable<string | null> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (isAuthEndpoint(req.url)) {
    const authReq = req.clone({ withCredentials: true });
    return next(authReq);
  }

  const token = authStore.accessToken();
  const outgoingReq = token ? addBearerToken(req, token) : req;

  return next(outgoingReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Unauthorized) {
        return handle401AndRetry(outgoingReq, next, authStore, router, error);
      }
      return throwError(() => error);
    }),
  );
};

function handle401AndRetry(
  req: HttpRequest<unknown>,
  next: Parameters<HttpInterceptorFn>[1],
  authStore: AuthStore,
  router: Router,
  originalError: HttpErrorResponse,
) {
  if (!refreshInProgress$) {
    refreshInProgress$ = authStore.refreshSession().pipe(
      map((dto) => dto?.accessToken ?? null),
      finalize(() => {
        refreshInProgress$ = null;
      }),
      shareReplay(1),
    );
  }

  return refreshInProgress$.pipe(
    switchMap((newToken) => {
      if (!newToken) {
        void router.navigate(['/login'], {
          queryParams: { returnUrl: router.url },
        });
        return throwError(() => originalError);
      }
      return next(addBearerToken(req, newToken));
    }),
  );
}

function addBearerToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}

function isAuthEndpoint(url: string): boolean {
  return /(^|\/)auth(\/|$)/.test(url);
}
