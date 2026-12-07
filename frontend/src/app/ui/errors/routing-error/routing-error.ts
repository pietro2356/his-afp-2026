import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonDirective } from 'primeng/button';

@Component({
  imports: [ButtonDirective],
  selector: 'sio-routing-error',
  styleUrl: './routing-error.css',
  templateUrl: './routing-error.html',
})
export class RoutingError {
  readonly error = input<Error>();

  readonly #router = inject(Router);

  protected redirectToListaPz() {
    this.#router.navigate(['/lista-pz']);
  }
}
