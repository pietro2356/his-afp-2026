import { Component, inject, signal } from '@angular/core';
import { Divider } from 'primeng/divider';
import { ToggleTheme } from '@ui/toggle-theme/toggle-theme';
import { NgOptimizedImage } from '@angular/common';
import { Resources } from '@core/resources/resources';
import { AuthStore } from '@core/auth/auth-store/auth-store';
import { PIcon } from '@primeicons/angular';
import { ButtonDirective } from 'primeng/button';

@Component({
  imports: [Divider, ToggleTheme, NgOptimizedImage, PIcon, ButtonDirective],
  selector: 'sio-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  protected readonly authStore = inject(AuthStore);
  readonly reparto = signal('Pronto Soccorso');
  readonly struttura = signal('Presidio Ospedaliero di Arco');

  res = inject(Resources);
  readonly patho = signal<string>('');

  constructor() {
    this.res.fetchPatologie();
  }

  protected onLogout(): void {
    this.authStore.logout().subscribe();
  }
}
