import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  form,
  FormField,
  FormRoot,
  maxLength,
  minLength,
  pattern,
  required,
} from '@angular/forms/signals';
import { catchError, finalize, map, of } from 'rxjs';
import { MessageService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Toast } from '@openng/optimus-ui/toast';
import {
  AdmissionRequestDTO,
  GestioneRisorseSIOService,
  PatientControllerService,
  PatientDTO,
  TriageColorDTO,
} from '../../core/api';
import { Admissions } from '../../core/admissions/admissions';
import { FormsModule } from '@angular/forms';

interface AdmissionFormModel {
  paziente: {
    codiceFiscale: string;
    nome: string;
    cognome: string;
    dataNascita: Date | null;
    sex: PatientDTO.SexEnum;
    indirizzoVia: string;
    indirizzoCivico: string;
    comune: string;
    provincia: string;
  };
  codiceColore: string;
  patologiaCode: string;
  modalitaArrivoCode: string;
  noteTriage: string;
}

function createInitialModel(): AdmissionFormModel {
  return {
    paziente: {
      codiceFiscale: '',
      nome: '',
      cognome: '',
      dataNascita: null,
      sex: 'M',
      indirizzoVia: '',
      indirizzoCivico: '',
      comune: '',
      provincia: '',
    },
    codiceColore: '',
    patologiaCode: '',
    modalitaArrivoCode: 'AUT',
    noteTriage: '',
  };
}

@Component({
  selector: 'sio-accettazione',
  imports: [
    FormRoot,
    FormField,
    Button,
    DatePicker,
    InputText,
    Select,
    Tag,
    Textarea,
    RouterLink,
    Toast,
    FormsModule,
  ],
  templateUrl: './accettazione.html',
  styleUrl: './accettazione.css',
})
export class Accettazione {
  readonly #admissionsService = inject(Admissions);
  readonly #patientController = inject(PatientControllerService);
  readonly #risorseService = inject(GestioneRisorseSIOService);
  readonly #messageService = inject(MessageService);
  readonly #router = inject(Router);

  protected readonly today = new Date();
  protected readonly searchingCf = signal(false);
  protected readonly patientLookupStatus = signal<'IDLE' | 'FOUND' | 'NEW'>('IDLE');

  protected readonly triageColors = toSignal(
    this.#risorseService.getAllTriageColors().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([] as TriageColorDTO[])),
    ),
    { initialValue: [] as TriageColorDTO[] },
  );

  protected readonly pathologies = toSignal(
    this.#risorseService.getAllPathologies().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([])),
    ),
    { initialValue: [] },
  );

  protected readonly arrivalModes = toSignal(
    this.#risorseService.getAllArrivalModes().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([])),
    ),
    { initialValue: [] },
  );

  protected readonly admissionModel = signal<AdmissionFormModel>(createInitialModel());

  protected readonly admissionForm = form(
    this.admissionModel,
    (schemaPath) => {
      // Validazioni Dati Anagrafici
      required(schemaPath.paziente.codiceFiscale, {
        message: 'Il Codice Fiscale è obbligatorio',
      });
      minLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il Codice Fiscale deve essere di 16 caratteri',
      });
      maxLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il Codice Fiscale deve essere di 16 caratteri',
      });
      pattern(schemaPath.paziente.codiceFiscale, /^[A-Za-z0-9]{16}$/, {
        message: 'Formato Codice Fiscale non valido',
      });

      required(schemaPath.paziente.nome, { message: 'Il nome è obbligatorio' });
      required(schemaPath.paziente.cognome, { message: 'Il cognome è obbligatorio' });
      required(schemaPath.paziente.dataNascita, {
        message: 'La data di nascita è obbligatoria',
      });
      required(schemaPath.paziente.sex, { message: 'Il sesso è obbligatorio' });

      // Validazioni Residenza
      maxLength(schemaPath.paziente.indirizzoVia, 255, {
        message: 'Massimo 255 caratteri',
      });
      maxLength(schemaPath.paziente.indirizzoCivico, 20, {
        message: 'Massimo 20 caratteri',
      });
      maxLength(schemaPath.paziente.comune, 100, {
        message: 'Massimo 100 caratteri',
      });
      maxLength(schemaPath.paziente.provincia, 5, {
        message: 'Massimo 5 caratteri (es. MI, TN)',
      });

      // Validazioni Valutazione Triage
      required(schemaPath.codiceColore, {
        message: 'Seleziona un codice colore triage',
      });
      required(schemaPath.patologiaCode, {
        message: 'Seleziona la patologia sospetta',
      });
      required(schemaPath.modalitaArrivoCode, {
        message: 'Seleziona la modalità di arrivo',
      });
    },
    {
      submission: {
        action: async (field) => {
          const raw = field().value();
          if (!raw.paziente.dataNascita) return;

          const payload: AdmissionRequestDTO = {
            paziente: {
              codiceFiscale: raw.paziente.codiceFiscale.toUpperCase().trim(),
              nome: raw.paziente.nome.trim(),
              cognome: raw.paziente.cognome.trim(),
              dataNascita: this.#formatDateToIso(raw.paziente.dataNascita),
              sex: raw.paziente.sex,
              indirizzoVia: raw.paziente.indirizzoVia.trim() || undefined,
              indirizzoCivico: raw.paziente.indirizzoCivico.trim() || undefined,
              comune: raw.paziente.comune.trim() || undefined,
              provincia: raw.paziente.provincia.toUpperCase().trim() || undefined,
            },
            triageColorCode: raw.codiceColore,
            pathologyCode: raw.patologiaCode,
            arrivalModeCode: raw.modalitaArrivoCode,
            noteTriage: raw.noteTriage.trim() || undefined,
          };

          const created = await this.#admissionsService.accettaPaziente(payload);

          this.#messageService.add({
            severity: 'success',
            summary: 'Accettazione Completata',
            detail: `Assegnato braccialetto ${created?.braccialetto ?? ''}`,
          });

          await this.#router.navigate(['/lista-pz']);
        },
      },
    },
  );

  protected cercaPazientePerCf(): void {
    const cf = this.admissionForm.paziente.codiceFiscale().value().trim().toUpperCase();
    if (cf.length !== 16) {
      this.admissionForm.paziente.codiceFiscale().markAsTouched();
      return;
    }

    this.searchingCf.set(true);

    this.#patientController
      .getPatientByCF(cf)
      .pipe(finalize(() => this.searchingCf.set(false)))
      .subscribe({
        next: (res) => {
          const pt = res.data;
          if (!pt) return;

          this.admissionModel.update((curr) => ({
            ...curr,
            paziente: {
              codiceFiscale: pt.codiceFiscale ?? cf,
              nome: pt.nome ?? '',
              cognome: pt.cognome ?? '',
              dataNascita: pt.dataNascita ? new Date(`${pt.dataNascita}T00:00:00`) : null,
              sex: pt.sex ?? 'M',
              indirizzoVia: pt.indirizzoVia ?? '',
              indirizzoCivico: pt.indirizzoCivico ?? '',
              comune: pt.comune ?? '',
              provincia: pt.provincia ?? '',
            },
          }));
          this.patientLookupStatus.set('FOUND');
        },
        error: () => {
          this.patientLookupStatus.set('NEW');
        },
      });
  }

  protected resetForm(): void {
    this.admissionModel.set(createInitialModel());
    this.patientLookupStatus.set('IDLE');
  }

  #formatDateToIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
