import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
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
import { MessageService } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { Textarea } from 'primeng/textarea';
import {
  AdmissionRequestDTO,
  ArrivalModeDTO,
  GestioneRisorseSIOService,
  PathologyDTO,
  PatientControllerService,
  TriageColorDTO,
} from '../../core/api';
import { Admissions } from '../../core/admissions/admissions';
import { Row } from '../../core/directives/row';
import { Toast } from 'primeng/toast';

type DeepRequired<T> = {
  [K in keyof T]-?: T[K] extends object ? DeepRequired<T[K]> : T[K];
};

type AdmissionFormModel = Omit<DeepRequired<AdmissionRequestDTO>, 'paziente'> & {
  paziente: Omit<DeepRequired<AdmissionRequestDTO>['paziente'], 'dataNascita'> & {
    dataNascita: Date | null;
  };
};

function createInitialAdmission(): AdmissionFormModel {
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
    arrivalModeCode: '',
    noteTriage: '',
    pathologyCode: '',
    triageColorCode: '',
  };
}

@Component({
  selector: 'sio-accettazione',
  imports: [
    ButtonDirective,
    FormRoot,
    FormField,
    Tag,
    InputTextModule,
    Toast,
    MessageModule,
    DatePicker,
    Select,
    Row,
    Textarea,
  ],
  templateUrl: './accettazione.html',
  styleUrl: './accettazione.css',
})
export class Accettazione {
  readonly #admService = inject(Admissions);
  readonly #patientController = inject(PatientControllerService);
  readonly #risorseService = inject(GestioneRisorseSIOService);
  readonly #msgService = inject(MessageService);
  readonly #router = inject(Router);

  protected readonly today = new Date();

  protected readonly statoFormPaziente = signal<'IDLE' | 'FOUND' | 'NEW'>('IDLE');
  protected readonly ricercaPzInCorso = signal<boolean>(false);

  protected readonly triageColors = toSignal(
    this.#risorseService.getAllTriageColors().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([] as TriageColorDTO[])),
    ),
    { initialValue: [] },
  );

  protected readonly pathologies = toSignal(
    this.#risorseService.getAllPathologies().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([] as PathologyDTO[])),
    ),
    { initialValue: [] },
  );

  protected readonly arrivalModes = toSignal(
    this.#risorseService.getAllArrivalModes().pipe(
      map((res) => res.data ?? []),
      catchError(() => of([] as ArrivalModeDTO[])),
    ),
    { initialValue: [] },
  );

  protected readonly admissionModel = signal<AdmissionFormModel>(createInitialAdmission());

  protected readonly admissionForm = form(
    this.admissionModel,
    (schemaPath) => {
      // ARRIVAL_MODE
      required(schemaPath.arrivalModeCode, {
        when: ({ state }) => state.touched(),
        message: 'Campo obbligatorio',
      });
      maxLength(schemaPath.arrivalModeCode, 10, {
        message: 'Il valore massimo è di 10 caratteri',
      });

      // CF
      required(schemaPath.paziente.codiceFiscale, {
        when: ({ state }) => state.touched(),
        message: 'Il campo Codice Fiscale è obbligatorio',
      });
      minLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il campo Codice Fiscale deve essere di 16 caratteri',
      });
      maxLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il campo Codice Fiscale deve essere di 16 caratteri',
      });
      pattern(schemaPath.paziente.codiceFiscale, /^[A-Za-z0-9]{16}$/, {
        message: 'Il campo codice fiscale non è valido',
      });

      // ANAGRAFICA
      required(schemaPath.paziente.nome, {
        when: ({ state }) => state.touched(),
        message: 'Il campo Nome è obbligatorio',
      });
      required(schemaPath.paziente.cognome, {
        when: ({ state }) => state.touched(),
        message: 'Il campo Cognome è obbligatorio',
      });
      required(schemaPath.paziente.dataNascita, {
        when: ({ state }) => state.touched(),
        message: 'Il campo Data di Nascita è obbligatorio',
      });
      required(schemaPath.paziente.sex, {
        message: 'Il campo Sesso è obbligatorio',
      });

      // RESIDENZA
      maxLength(schemaPath.paziente.indirizzoVia, 255, { message: 'Massimo 255 caratteri' });
      maxLength(schemaPath.paziente.indirizzoCivico, 20, { message: 'Massimo 20 caratteri' });
      maxLength(schemaPath.paziente.comune, 100, { message: 'Massimo 100 caratteri' });
      maxLength(schemaPath.paziente.provincia, 5, { message: 'Massimo 5 caratteri' });

      // TRIAGE
      required(schemaPath.pathologyCode, {
        when: ({ state }) => state.touched(),
        message: 'La patologia è obbligatoria',
      });
      required(schemaPath.triageColorCode, {
        when: ({ state }) => state.touched(),
        message: 'Il codice colore è obbligatorio',
      });
    },
    {
      submission: {
        action: async (field) => {
          const raw = field().value();
          if (!raw.paziente.dataNascita) return;

          const adm: AdmissionRequestDTO = {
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
            arrivalModeCode: raw.arrivalModeCode,
            noteTriage: raw.noteTriage.trim() || undefined,
            pathologyCode: raw.pathologyCode,
            triageColorCode: raw.triageColorCode,
          };

          const created = await this.#admService.accettaPaziente(adm);

          this.#msgService.add({
            severity: 'success',
            summary: 'Accettazione Completata',
            detail: `Assegnato braccialetto ${created?.braccialetto ?? ''}`,
          });

          await this.#router.navigate(['/lista-pz']);
        },
      },
    },
  );

  protected cercaPazientePerCF(): void {
    const cf = this.admissionForm.paziente.codiceFiscale().value().trim().toUpperCase();
    if (cf.length !== 16 || this.admissionForm.paziente.codiceFiscale().invalid()) {
      this.admissionForm.paziente.codiceFiscale().markAsTouched();
      return;
    }

    this.ricercaPzInCorso.set(true);

    this.#patientController
      .getPatientByCF(cf)
      .pipe(finalize(() => this.ricercaPzInCorso.set(false)))
      .subscribe({
        next: (res) => {
          const data = res.data;
          if (!data) return;

          this.admissionModel.update((curr) => ({
            ...curr,
            paziente: {
              codiceFiscale: data.codiceFiscale ?? cf,
              nome: data.nome ?? '',
              cognome: data.cognome ?? '',
              dataNascita: data.dataNascita ? new Date(`${data.dataNascita}T00:00:00`) : null,
              sex: data.sex ?? 'M',
              indirizzoVia: data.indirizzoVia ?? '',
              indirizzoCivico: data.indirizzoCivico ?? '',
              comune: data.comune ?? '',
              provincia: data.provincia ?? '',
            },
          }));

          this.statoFormPaziente.set('FOUND');
        },
        error: () => this.statoFormPaziente.set('NEW'),
      });
  }

  #formatDateToIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
