import { Component, computed, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ButtonDirective } from 'primeng/button';
import { ProgressBar } from 'primeng/progressbar';
import { Tag } from 'primeng/tag';
import { PIcon } from '@primeicons/angular';
import { StatoServiziSio } from './stato-servizi-sio/stato-servizi-sio';
import { IStatoSio } from './stato-servizi-sio/stato-servizi-sio.models';

@Component({
  selector: 'sio-stato-servizi-sio',
  imports: [DatePipe, DecimalPipe, Tag, ProgressBar, PIcon, ButtonDirective],
  templateUrl: './stato-sio.html',
  styleUrl: './stato-sio.css',
})
export class StatoSio {
  readonly statoSioSrv = inject(StatoServiziSio);

  protected readonly statoGenerale = computed(() => this.statoSioSrv.statoSio().status);

  protected readonly statoDb = computed(() => this.statoSioSrv.statoSio().components.db);

  protected readonly statoDisco = computed(() => this.statoSioSrv.statoSio().components.diskSpace);

  protected readonly calcDiskSpace = computed(() => {
    const dettagliDisco = this.statoDisco().details;
    if (!dettagliDisco || dettagliDisco.total <= 0) {
      return { gbFree: 0, gbTot: 0, gbOccupied: 0, gbUsedPercent: 0 };
    }

    const gbFactor = 1024 ** 3;
    const gbTot = dettagliDisco.total / gbFactor;
    const gbFree = dettagliDisco.free / gbFactor;
    const gbOccupied = gbTot - gbFree;
    const gbUsedPercent = Math.round((gbOccupied / gbTot) * 100);

    return { gbFree, gbTot, gbOccupied, gbUsedPercent };
  });

  protected getSeverity(status: IStatoSio) {
    switch (status) {
      case 'UP':
        return 'success';
      case 'DOWN':
      case 'OUT_OF_SERVICE':
        return 'danger';
      case 'UNKNOWN':
        return 'warn';
      default:
        return 'secondary';
    }
  }
}
