import { ApplicationConfig, ErrorHandler, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withErrorBoundaries } from '@angular/router';
import { routes } from './app.routes';
import Aura from '@primeuix/themes/aura';
import { provideApi } from '@core/api';
import { environment } from '../environments/environment';
import { MessageService } from 'primeng/api';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { httpErrorInterceptor } from '@core/interceptor/http-error-interceptor';
import { GlobalErrorHandler } from '@core/handler/global-error-handler';
import { providePrimeNG } from 'primeng/config';
import { authInterceptor } from '@core/interceptor/auth-interceptor';
import { AuthStore } from '@core/auth/auth.store/auth.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withErrorBoundaries()),
    providePrimeNG({
      license:environment.primeUiLicense,
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.my-app-dark',
        },
      },
    }),
    provideApi(environment.apiUrl),
    MessageService,
    provideHttpClient(withInterceptors([httpErrorInterceptor, authInterceptor])),
    provideAppInitializer(() => inject(AuthStore).refreshSession()),
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },
  ],
};
