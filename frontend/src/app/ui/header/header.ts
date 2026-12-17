import { Component, computed, inject, signal } from '@angular/core';
import { Divider } from 'primeng/divider';
import { ToggleTheme } from '@ui/toggle-theme/toggle-theme';
import { NgOptimizedImage } from '@angular/common';
import { Resources } from '@core/resources/resources';
import { AuthStore } from '@core/auth/auth-store/auth-store';
import { PIcon } from '@primeicons/angular';
import { ButtonDirective } from 'primeng/button';
import { UserRole } from '@core/api';
import { Tag } from 'primeng/tag';

@Component({
  imports: [Divider, ToggleTheme, NgOptimizedImage, PIcon, ButtonDirective, Tag],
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

  protected readonly roleBadge = computed<{
    label: string;
    severity: 'info' | 'success' | 'warn' | 'secondary';
  }>(() => {
    switch (this.authStore.userRole()) {
      case UserRole.DOC:
        return { label: 'Medico', severity: 'info' };
      case UserRole.INF:
        return { label: 'Infermiere', severity: 'success' };
      case UserRole.AMM:
        return { label: 'Amministrativo', severity: 'warn' };
      default:
        return { label: 'Ospite', severity: 'secondary' };
    }
  });

  constructor() {
    this.res.fetchPatologie();
  }

  protected onLogout(): void {
    this.authStore.logout().subscribe();
  }
}
