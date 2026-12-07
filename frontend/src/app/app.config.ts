import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withErrorBoundaries } from '@angular/router';
import { routes } from './app.routes';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@primeuix/themes/aura';
import { provideApi } from './core/api';
import { environment } from '../environments/environment';
import { MessageService } from 'primeng/api';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { httpErrorInterceptor } from './core/interceptor/http-error-interceptor';
import { GlobalErrorHandler } from './core/handler/global-error-handler';
import { providePrimeNG } from 'primeng/config';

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
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },
  ],
};
