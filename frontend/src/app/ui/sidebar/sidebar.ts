import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Tooltip } from 'primeng/tooltip';
import { PIcon } from '@primeicons/angular';
import { Divider } from 'primeng/divider';

interface INavItem{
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
  readonly navItems = signal<INavItem[]>([
    {
      label: 'Lista pazienti',
      icon: 'user',
      route: '/lista-pz',
    },
    {
      label: 'Accettazione',
      icon: 'user-plus',
      route: '/accettazione',
    },
    {
      label: 'Stato SIO',
      icon: 'server',
      route: '/stato-servizi-sio',
    },
  ]);
  readonly versione = signal('v0.0.1');
  readonly ambiente = signal<TAmbiente>('T');
}










