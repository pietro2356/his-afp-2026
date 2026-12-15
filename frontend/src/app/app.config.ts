import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withErrorBoundaries } from '@angular/router';
import { routes } from './app.routes';
import Aura from '@primeuix/themes/aura';
import { provideApi } from '@core/api';
import { environment } from '@env/environment';
import { MessageService } from 'primeng/api';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { httpErrorInterceptor } from '@core/interceptor/http-error-interceptor';
import { GlobalErrorHandler } from '@core/handler/global-error-handler';
import { providePrimeNG } from 'primeng/config';
import { authInterceptor } from '@core/interceptor/auth-interceptor';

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
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },
  ],
};
