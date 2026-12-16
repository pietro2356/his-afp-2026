import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStore, TAccessToken } from '@core/auth/auth-store/auth-store';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, shareReplay, switchMap, throwError } from 'rxjs';

let refreshInProgress$: Observable<TAccessToken> | null = null;


export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  // CASO 1: EndPoint Auth
  if (isAuthEndpoint(req.url)){
    const authReq = req.clone({withCredentials: true});
    return next(authReq);
  }

  // CASO 2: JWT

  const token = authStore.accessToken();
  const outGoingReq = token ? addBearerToken(req, token) : req;

  return next(outGoingReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === HttpStatusCode.Unauthorized){
        return handle401AndRetry(outGoingReq, next, authStore, router, err);
      }
      return throwError(() => err);
    })
  )
};

function isAuthEndpoint(url: string): boolean{
  return /(^|\/)auth(\/|$)/.test(url);
}

function addBearerToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown>{
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    }
  })
}

function handle401AndRetry(
  outGoingReq: HttpRequest<unknown>,
  next: Parameters<HttpInterceptorFn>[1],
  authStore: AuthStore,
  router: Router,
  err: HttpErrorResponse,
) {
  if (!refreshInProgress$){
    refreshInProgress$ = authStore.refreshSession()
      .pipe(
        map((dto) => dto?.accessToken ?? null),
        finalize(() => refreshInProgress$ = null),
        shareReplay(1)
      )
  }

  return refreshInProgress$.pipe(
    switchMap((newToken) => {
      if (!newToken){
        void router.navigate(['/login'],{
          queryParams: {returnUrl: router.url}
        });
        return throwError(() => err);
      }
      return next(addBearerToken(outGoingReq, newToken));
    })
  )
}

