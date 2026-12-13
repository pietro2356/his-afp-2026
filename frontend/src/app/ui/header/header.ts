import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UserRole } from '@core/api';
import { AuthStore } from '@core/auth/auth.store/auth.store';
import { Resources } from '@core/resources/resources';
import { PIcon } from '@primeicons/angular';
import { ToggleTheme } from '@ui/toggle-theme/toggle-theme';
import { ButtonDirective } from 'primeng/button';
import { Divider } from 'primeng/divider';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';

@Component({
  imports: [
    Divider,
    ToggleTheme,
    NgOptimizedImage,
    RouterLink,
    RouterLinkActive,
    Tag,
    ButtonDirective,
    Tooltip,
    PIcon,
  ],
  selector: 'sio-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  readonly reparto = signal('Pronto Soccorso');
  readonly struttura = signal('Presidio Ospedaliero di Arco');

  protected readonly authStore = inject(AuthStore);
  readonly res = inject(Resources);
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
