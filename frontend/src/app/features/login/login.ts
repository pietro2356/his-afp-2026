import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store/auth.store';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { firstValueFrom } from 'rxjs';
import { LoginRequestDTO } from '@core/api';
import { InputPassword } from 'primeng/inputpassword';
import { InputIcon } from 'primeng/inputicon';
import { PIcon } from '@primeicons/angular';
import { IconField } from 'primeng/iconfield';

function createInitialLogin(): LoginRequestDTO {
  return {
    username: '',
    password: '',
  };
}

@Component({
  selector: 'sio-login',
  imports: [
    FormRoot,
    FormField,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    MessageModule,
    InputPassword,
    InputIcon,
    PIcon,
    IconField,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  readonly #authStore = inject(AuthStore);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly loginModel = signal<LoginRequestDTO>(createInitialLogin());

  // protected mask = signal<boolean>(false);
  protected mask = true;

  protected readonly loginForm = form(
    this.loginModel,
    (schemaPath) => {
      required(schemaPath.username, {
        when: ({ state }) => state.touched(),
        message: 'Inserisci il nome utente.',
      });
      required(schemaPath.password, {
        when: ({ state }) => state.touched(),
        message: 'Inserisci la password.',
      });
    },
    {
      submission: {
        action: async (field) => {
          this.errorMessage.set(null);
          const { username, password } = field().value();

          try {
            await firstValueFrom(
              this.#authStore.login({
                username: username.trim(),
                password,
              }),
            );

            const rawReturnUrl = this.#route.snapshot.queryParamMap.get('returnUrl');
            const safeTarget =
              rawReturnUrl && rawReturnUrl.startsWith('/') && !rawReturnUrl.startsWith('//')
                ? rawReturnUrl
                : '/lista-pz';

            await this.#router.navigateByUrl(safeTarget);
          } catch (err: unknown) {
            if (err instanceof HttpErrorResponse && err.status === 401) {
              this.errorMessage.set(
                err.error?.message ?? 'Credenziali non valide o utenza disattivata',
              );
            } else {
              this.errorMessage.set(
                'Impossibile completare l’accesso. Riprova tra qualche istante.',
              );
            }
          }
        },
      },
    },
  );
}
