import { Component, computed, inject, signal } from '@angular/core';
import { Resources } from '../../core/resources/resources';
import { Admissions } from '../../core/admissions/admissions';
import { TableModule } from '@openng/optimus-ui/table';
import { Row } from '../../core/directives/row';
import { DatePipe } from '@angular/common';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { Tag } from '@openng/optimus-ui/tag';
import { defaultUrlMatcher } from '@angular/router';
import { AdmissionResponseDTO, GestioneRisorseSIOService, TriageColorDTO } from '../../core/api';
import StatoEnum = AdmissionResponseDTO.StatoEnum;
import { Button } from '@openng/optimus-ui/button';
import { MessageService } from '@openng/optimus-ui/api';
import { Toast } from '@openng/optimus-ui/toast';
import { InputText } from '@openng/optimus-ui/inputtext';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';

@Component({
  imports: [TableModule, Row, DatePipe, Tooltip, Tag, Button, Toast, InputText, FormsModule],
  selector: 'sio-lista-pz',
  styleUrl: './lista-pz.css',
  templateUrl: './lista-pz.html',
})
export class ListaPz {
  protected readonly admService = inject(Admissions);
  readonly #risorseService = inject(GestioneRisorseSIOService);
  readonly #msgService = inject(MessageService);

  protected searchQuery = signal<string>('');
  protected readonly selectedColorCode = signal<string>('ALL');

  protected readonly triageColors = toSignal(
    this.#risorseService.getAllTriageColors()
      .pipe(
        map((res) => res.data ?? []),
        catchError(() => of([] as TriageColorDTO[]))
      ),
    {
      initialValue: [],
    }
  );

  protected readonly triageColorBtn = computed(() => {
    const tc= this.triageColors();
    tc.push({
      code: 'ALL',
      displayName: 'Tutto',
      priority: 0,
      hexValue: '#EEE',
    });

    return tc;
  })

  protected readonly filteredAdmissions = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const color = this.selectedColorCode();

    return this.admService.listaPz().filter((adm) => {
      const matchColors = color === 'ALL' || adm.triageColor.code === color;
      if (!matchColors) return false;
      if (!query) return true;

      const nome = adm.paziente.nome ?? '';
      const cognome = adm.paziente.cognome ?? '';
      const cf = adm.paziente.codiceFiscale ?? '';
      const braccialetto = adm.braccialetto ?? '';

      return (
        `${cognome} ${nome}`.toLowerCase().includes(query) ||
        cf.toLowerCase().includes(query) ||
        braccialetto.toLowerCase().includes(query)
      );
    });
  });

  protected getArrivalModeIcon(code?: string) {
    switch (code) {
      case 'AMB':
        return '🚑';
      case 'ELI':
        return '🚁';
      case 'AUT':
        return '🚶';
      default:
        return '🚶';
    }
  }

  protected getStatoSeverity(stato: StatoEnum) {
    switch (stato) {
      case 'ATT':
        return 'warn'; // Arancione
      case 'VIS':
        return 'info'; // Blu
      case 'OBI':
        return 'secondary'; // Grigio
      case 'RIC':
        return 'danger'; // Rosso
      case 'DIM':
        return 'success'; // Verde
      default:
        return 'contrast'; // Nero/Bianco
    }
  }

  protected getStatoValue(stato: StatoEnum) {
    switch (stato) {
      case 'ATT':
        return 'In attesa';
      case 'VIS':
        return 'In visita';
      case 'OBI':
        return 'In osservazione';
      case 'RIC':
        return 'In Ricovero';
      case 'DIM':
        return 'Dimesso';
      default:
        return 'In attesa';
    }
  }

  protected onChangeStatus(id: number, nuovoStato: StatoEnum) {
    if (id === undefined) return;

    this.admService.changeStato(id, nuovoStato, () => {
      this.#msgService.add({
        severity: 'success',
        summary: 'Paziente aggiornato',
        detail: `Paziente spostato in: ${this.getStatoValue(nuovoStato)}`,
      });
    });
  }

  protected readonly StatoEnum = StatoEnum;

  protected selectColorCodeFilter(code: string) {
    if (code === this.selectedColorCode()){
      this.selectedColorCode.set('ALL');
    }else {
      this.selectedColorCode.set(code);
    }
  }
}
