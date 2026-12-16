import { Component, inject, signal } from '@angular/core';
import { AuthStore } from '@core/auth/auth-store/auth-store';
import { ActivatedRoute, Router } from '@angular/router';
import { LoginRequestDTO } from '@core/api';
import { form, required } from '@angular/forms/signals';
import { async } from 'rxjs';

function createInitialLogin(): LoginRequestDTO{
  return {
    username: '',
    password: ''
  }
}

@Component({
  imports: [],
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
        when: ({state}) => state.touched(),
        message: "Campo username obbligatorio"
      });

      required(schema.password, {
        when: ({state}) => state.touched(),
        message: "Campo password obbligatorio"
      })
    },
    {
      submission: {
        action: async (field) => {
          this.errorMessage.set(null);
          const {username, password} = field().value();

          try{
            this.#authStore.login({username, password});
          }catch (){

          }
        }
      }
    }
  )
}
