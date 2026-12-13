import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store/auth.store';
import { PIcon } from '@primeicons/angular';
import { Divider } from 'primeng/divider';
import { Tooltip } from 'primeng/tooltip';

interface INavItem {
  label: string;
  icon: string;
  route: string;
}
type TAmbiente = 'S' | 'T' | 'P';

@Component({
  imports: [RouterLink, RouterLinkActive, Tooltip, PIcon, Divider],
  selector: 'sio-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly #authStore = inject(AuthStore);

  readonly navItems = computed<INavItem[]>(() => {
    const items: INavItem[] = [
      {
        label: 'Lista pazienti',
        icon: 'user',
        route: '/lista-pz',
      },
    ];

    if (this.#authStore.canAcceptPatients()) {
      items.push({
        label: 'Accettazione',
        icon: 'user-plus',
        route: '/accettazione',
      });
    }

    if (this.#authStore.canViewSystemStatus()) {
      items.push({
        label: 'Stato SIO',
        icon: 'server',
        route: '/stato-servizi-sio',
      });
    }

    return items;
  });

  readonly versione = signal('v0.0.1');
  readonly ambiente = signal<TAmbiente>('T');
}
