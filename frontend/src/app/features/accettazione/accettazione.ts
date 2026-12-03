import { Component, inject, signal } from '@angular/core';

import { ButtonDirective } from '@openng/optimus-ui/button';
import {
  AdmissionControllerService,
  AdmissionRequestDTO,
  PatientControllerService,
} from '../../core/api';
import {
  FieldState,
  form, FormField, FormRoot,
  maxLength,
  minLength,
  pattern,
  required,
} from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { Admissions } from '../../core/admissions/admissions';
import { Toast } from '@openng/optimus-ui/toast';
import { Tag } from '@openng/optimus-ui/tag';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageService } from '@openng/optimus-ui/api';

type DeepRequired<T> = {
  [K in keyof T]-?: T[K] extends object ? DeepRequired<T[K]> : T[K];
};

type AdmissionFormModel = DeepRequired<AdmissionRequestDTO>;

function createInitialAdmission(): AdmissionFormModel {
  return {
    paziente: {
      codiceFiscale: '',
      nome: '',
      cognome: '',
      dataNascita: '',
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
  imports: [ButtonDirective, Toast, FormRoot, Tag, InputTextModule, FormField, ButtonDirective],
  selector: 'sio-accettazione',
  styleUrl: './accettazione.css',
  templateUrl: './accettazione.html',
  providers: [MessageService]
})
export class Accettazione {
  readonly #admService = inject(Admissions);
  readonly #admController = inject(AdmissionControllerService);
  readonly #patientController = inject(PatientControllerService);

  protected readonly statoFormPaziente = signal<'IDLE' | 'FOUND' | 'NEW'>('FOUND');
  protected readonly ricercaPzInCorso = signal<boolean>(false);

  protected readonly admissionModel = signal<AdmissionFormModel>(createInitialAdmission());

  protected readonly admissionForm = form(
    this.admissionModel,
    (schemaPath) => {
      // ARRIVAL_MODE
      required(schemaPath.arrivalModeCode, {
        message: 'Campo obbligatorio',
      });
      maxLength(schemaPath.arrivalModeCode, 10, { message: 'Il valore massimo è di 10 caratteri' });

      // CF
      required(schemaPath.paziente.codiceFiscale, {
        message: 'Il campo Codice Fiscale è obbligatorio',
      });
      minLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il campo Codice Fiscale deve essere di 16 caratteri',
      });
      maxLength(schemaPath.paziente.codiceFiscale, 16, {
        message: 'Il campo Codice Fiscale deve essere di 16 caratteri',
      });
      pattern(schemaPath.paziente.codiceFiscale, /^[A-Z0-9]{16}$/, {
        message: 'Il campo codice fiscale non è valido',
      });

      // ANAGRAFICA
      required(schemaPath.paziente.nome, { message: 'Il campo Nome è obbligatorio' });
      required(schemaPath.paziente.cognome, { message: 'Il campo Cognome è obbligatorio' });
      required(schemaPath.paziente.dataNascita, {
        message: 'Il campo Data di Nascita è obbligatorio',
      });
      required(schemaPath.paziente.sex, { message: 'Il campo Sesso è obbligatorio' });

      // RESIDENZA
      maxLength(schemaPath.paziente.indirizzoVia, 255, { message: 'Massimo 255 caratteri' });
      maxLength(schemaPath.paziente.indirizzoCivico, 20, { message: 'Massimo 20 caratteri' });
      maxLength(schemaPath.paziente.comune, 100, { message: 'Massimo 100 caratteri' });
      maxLength(schemaPath.paziente.provincia, 5, { message: 'Massimo 5 caratteri' });

      // TRIAGE
      required(schemaPath.pathologyCode, { message: 'La patologia è obbligatoria' });
      required(schemaPath.triageColorCode, { message: 'Il codice colore è obbligatorio' });
    },
    {
      submission: {
        action: async (field) => {
          const raw = field().value();

          const adm: AdmissionRequestDTO = {
            paziente: {
              codiceFiscale: raw.paziente.codiceFiscale.toUpperCase().trim(),
              nome: raw.paziente.nome.trim(),
              cognome: raw.paziente.cognome.trim(),
              dataNascita: raw.paziente.dataNascita,
              sex: raw.paziente.sex,
              indirizzoVia: raw.paziente.indirizzoVia.trim() || undefined,
              indirizzoCivico: raw.paziente.indirizzoCivico.trim() || undefined,
              comune: raw.paziente.comune.trim() || undefined,
              provincia: raw.paziente.provincia.trim() || undefined,
            },
            arrivalModeCode: raw.arrivalModeCode,
            noteTriage: raw.noteTriage.trim() || undefined,
            pathologyCode: raw.pathologyCode,
            triageColorCode: raw.triageColorCode,
          };
          this.#admController.accettaPaziente(adm);
        },
      },
    },
  );

  protected cercaPazientePerCF(): void {
    const cf = this.admissionForm.paziente.codiceFiscale().value().trim().toUpperCase();
    if (this.admissionForm.paziente.codiceFiscale().invalid()) {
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
              dataNascita: data.dataNascita ?? '',
              sex: data.sex ?? 'M',
              indirizzoVia: data.indirizzoVia ?? '',
              indirizzoCivico: data.indirizzoCivico ?? '',
              provincia: data.provincia ?? '',
              comune: data.cognome ?? '',
            },
          }));

          this.statoFormPaziente.set('FOUND');
        },
        error: () => this.statoFormPaziente.set('NEW'),
      });
  }

  protected checkIfFormFieldIsInvalid(ff: FieldState<string, string>) {
    return ff.touched() && ff.invalid();
  }
}
