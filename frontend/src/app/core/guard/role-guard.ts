import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthStore } from '@core/auth/auth-store/auth-store';
import { UserRole } from '@core/api';

export const roleGuard: CanActivateFn = (route, state) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  const allowedRoles = route.data?.['roles'] as UserRole[] | undefined;
  if (!allowedRoles || allowedRoles.length === 0) return true;

  const currentRole = authStore.userRole();
  if (currentRole && allowedRoles.includes(currentRole)) return true;

  return router.createUrlTree(['/lista-pz']);
};
