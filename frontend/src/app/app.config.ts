import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withErrorBoundaries } from '@angular/router';
import { routes } from './app.routes';
import { provideOptimus } from '@openng/optimus-ui/config';
import Material from '@openng/optimus-ui-themes/material';
import Aura from '@primeuix/themes/aura';
import { provideApi } from './core/api';
import { environment } from '../environments/environment';
import { MessageService } from '@openng/optimus-ui/api';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { httpErrorInterceptor } from './core/interceptor/http-error-interceptor';
import { GlobalErrorHandler } from './core/handler/global-error-handler';
import { providePrimeNG } from 'primeng/config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withErrorBoundaries()),
    provideOptimus({
      theme: {
        preset: Material,
        options: {
          darkModeSelector: '.my-app-dark',
        },
      },
    }),
    providePrimeNG({
      license:
        'eyJpZCI6ImVkMDczM2YzLTRiZjQtNGU0My04MmU1LTAzZTNlZDRiOTMxMCIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3OTU5NTQ3NDQsImV4cCI6MTgyNzQ5MDc0NH0.9e60HDCrRs9PMxdqnktrgO-SW8z597zJIWMf7ztho8j_VfV3rZpP6hg1hX-TXEYCfAakujPbB1krPwxYvVGgBQ',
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
