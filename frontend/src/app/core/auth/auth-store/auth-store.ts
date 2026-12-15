import { computed, inject, Service, signal } from '@angular/core';
import { AuthControllerService, LoginRequestDTO, LoginResponseDTO, UserRole } from '@core/api';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';

export type TAccessToken = string | null;
export interface IAuthenticatedUser{
  username: string;
  role: UserRole;
}

@Service()
export class AuthStore {
  private readonly authApi = inject(AuthControllerService);
  private readonly router = inject(Router);

  private readonly _accessToken = signal<TAccessToken>(null);
  private readonly _currentUser = signal<IAuthenticatedUser | null>(null);

  readonly accessToken = this._accessToken.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();

  readonly isAuthenticated = computed<boolean>(
    () => this._accessToken() !== null && this._currentUser() !== null,
  );

  readonly userRole = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  // RBAC
  readonly canAcceptPatient = computed(() => {
    const role = this.userRole.toString();
    return role === UserRole.DOC || role === UserRole.INF;
  });

  readonly canSetVisitOrObi = computed(() => {
    const role = this.userRole.toString();
    return role === UserRole.DOC || role === UserRole.INF;
  });

  readonly canDischargeOrAdmit = computed(() => this.userRole.toString() === UserRole.DOC);
  readonly canViewSystemStatus = computed(() => this.userRole.toString() === UserRole.AMM);

  // LOGIN
  login(credential: LoginRequestDTO): Observable<LoginResponseDTO>{
    return this.authApi.login(credential)
      .pipe(
        map((res) => {
          if (!res.data) throw new Error("Risposta di login priva di payload");

          return res.data;
        }),
        tap((dto) => this.setSession(dto))
      );
  }

  logout(): Observable<void>{
    return this.authApi.logout().pipe(
      map(() => void 0),
      catchError(() => of(void 0)),
      finalize(() => {
        this.clearSession();
        void this.router.navigate(['/login']);
      })
    );
  }

  refreshSession(): Observable<LoginResponseDTO | null> {
    return this.authApi.refresh()
      .pipe(
        map((res) => res.data ?? null),
        tap((dto) => {
          if (dto){
            this.setSession(dto)
          }else{
            this.clearSession();
          }
        }),
        catchError(() => {
          this.clearSession();
          return of(null)
        })
      )
  }

  setSession(dto: LoginResponseDTO): void{
    this._accessToken.set(dto.accessToken);
    this._currentUser.set({
      username: dto.username,
      role: dto.role
    })
  }

  clearSession(): void{
    this._accessToken.set(null);
    this._currentUser.set(null);
  }
}
