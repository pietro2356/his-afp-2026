import { Routes } from '@angular/router';
import { MainLayout } from '@layout/main-layout/main-layout';
import { RisLayout } from '@layout/ris-layout/ris-layout';
import { StatoServiziSio } from './features/stato-sio/stato-servizi-sio/stato-servizi-sio';
import { RoutingError } from '@ui/errors/routing-error/routing-error';
import { roleGuard } from '@core/guard/role-guard';
import { UserRole } from '@core/api';
import { authGuard } from '@core/guard/auth-guard';
import { guestGuard } from '@core/guard/guest-guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then(m => m.Login)
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'lista-pz',
        pathMatch: 'full',
      },
      {
        path: 'lista-pz',
        loadComponent: () =>
          import('./features/lista-pz/lista-pz').then((m) => m.ListaPz)
      },
      {
        path: 'accettazione',
        canActivate: [roleGuard],
        data: {roles: [UserRole.DOC, UserRole.INF]},
        loadComponent: () =>
          import('./features/accettazione/accettazione').then((m) => m.Accettazione),
      },
      {
        path: 'stato-servizi-sio',
        providers: [StatoServiziSio],
        canActivate: [roleGuard],
        data: {roles: [UserRole.AMM]},
        loadComponent: () =>
          import('./features/stato-sio/stato-sio').then((m) => m.StatoSio),
        errorComponent: RoutingError
      },
    ],
  },
  {
    path: 'ris',
    canActivate: [authGuard],
    component: RisLayout,
  },
  {
    path: '**',
    redirectTo: 'lista-pz',
    pathMatch: 'full'
  }
];
