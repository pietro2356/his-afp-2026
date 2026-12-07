import { Component } from '@angular/core';
import { ButtonDirective } from 'primeng/button';
import { PIcon } from '@primeicons/angular';


@Component({
  imports: [ButtonDirective, PIcon],
  selector: 'sio-toggle-theme',
  styleUrl: './toggle-theme.css',
  template: `<button
    pButton
    (click)="toggleDarkMode()"
    [rounded]="true"
    [text]="true"
    severity="secondary"
  >
    <svg pIcon="sun"></svg>
  </button>`,
})
export class ToggleTheme {
  toggleDarkMode() {
    const element = document.querySelector('html');
    element?.classList.toggle('my-app-dark');
  }
}

