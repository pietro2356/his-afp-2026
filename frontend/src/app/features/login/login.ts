import { Component, inject, signal } from '@angular/core';
import { AuthStore } from '@core/auth/auth-store/auth-store';
import { ActivatedRoute, Router } from '@angular/router';
import { LoginRequestDTO } from '@core/api';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Message } from 'primeng/message';
import { InputText } from 'primeng/inputtext';
import { InputPassword } from 'primeng/inputpassword';
import { InputIcon } from 'primeng/inputicon';
import { PIcon } from '@primeicons/angular';
import { IconField } from 'primeng/iconfield';
import { ButtonDirective } from 'primeng/button';

function createInitialLogin(): LoginRequestDTO{
  return {
    username: '',
    password: ''
  }
}

@Component({
  imports: [
    Message,
    FormRoot,
    InputText,
    FormField,
    InputPassword,
    InputIcon,
    PIcon,
    IconField,
    ButtonDirective,
  ],
  selector: 'sio-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  readonly #authStore = inject(AuthStore);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly loginModel = signal<LoginRequestDTO>(createInitialLogin());

  protected mask = true;

  protected readonly loginForm = form(
    this.loginModel,
    (schema) => {
      required(schema.username, {
        when: ({ state }) => state.touched(),
        message: 'Campo username obbligatorio',
      });

      required(schema.password, {
        when: ({ state }) => state.touched(),
        message: 'Campo password obbligatorio',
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
                err.error.message ?? 'Credenziali non valide o utenza disattivata',
              );
            } else {
              this.errorMessage.set("Impossibile completare l'accesso, Riprova tra poco");
            }
          }
        },
      },
    },
  );
}
