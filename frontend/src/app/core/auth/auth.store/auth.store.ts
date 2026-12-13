import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthControllerService, LoginRequestDTO, LoginResponseDTO, UserRole } from '@core/api';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';

export interface AuthenticatedUser {
  username: string;
  role: UserRole;
}

@Injectable({
  providedIn: 'root',
})
export class AuthStore {
  private readonly authApi = inject(AuthControllerService);
  private readonly router = inject(Router);

  // Stato privato mantenuto esclusivamente in memoria RAM
  private readonly _accessToken = signal<string | null>(null);
  private readonly _currentUser = signal<AuthenticatedUser | null>(null);

  // Selettori pubblici in sola lettura
  readonly accessToken = this._accessToken.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();

  readonly isAuthenticated = computed(
    () => this._accessToken() !== null && this._currentUser() !== null,
  );

  readonly userRole = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  // Permessi RBAC derivati (allineati alla matrice @PreAuthorize del backend)
  readonly canAcceptPatients = computed(() => {
    const role = this.userRole();
    return role === UserRole.DOC || role === UserRole.INF;
  });

  readonly canSetVisitOrObi = computed(() => {
    const role = this.userRole();
    return role === UserRole.DOC || role === UserRole.INF;
  });

  readonly canDischargeOrAdmit = computed(() => this.userRole() === UserRole.DOC);

  readonly canViewSystemStatus = computed(() => this.userRole() === UserRole.AMM);

  login(credentials: LoginRequestDTO): Observable<LoginResponseDTO> {
    return this.authApi.login(credentials).pipe(
      map((res) => {
        if (!res.data) {
          throw new Error('Risposta di login priva di payload');
        }
        return res.data;
      }),
      tap((dto) => this.setSession(dto)),
    );
  }

  /**
   * Tenta il rinnovo silenzioso tramite cookie HttpOnly sio_refresh.
   * Restituisce null (senza propagare errori) se non esiste una sessione valida,
   * consentendo l'uso sicuro sia in APP_INITIALIZER sia nell'authInterceptor.
   */
  refreshSession(): Observable<LoginResponseDTO | null> {
    return this.authApi.refresh().pipe(
      map((res) => res.data ?? null),
      tap((dto) => {
        if (dto) {
          this.setSession(dto);
        } else {
          this.clearSession();
        }
      }),
      catchError(() => {
        this.clearSession();
        return of(null);
      }),
    );
  }

  logout(): Observable<void> {
    return this.authApi.logout().pipe(
      map(() => void 0),
      catchError(() => of(void 0)),
      finalize(() => {
        this.clearSession();
        void this.router.navigate(['/login']);
      }),
    );
  }

  setSession(dto: LoginResponseDTO): void {
    this._accessToken.set(dto.accessToken);
    this._currentUser.set({
      username: dto.username,
      role: dto.role,
    });
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._currentUser.set(null);
  }
}
