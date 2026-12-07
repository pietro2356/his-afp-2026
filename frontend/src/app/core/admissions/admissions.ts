import { inject, Service, signal } from '@angular/core';
import { AdmissionControllerService, AdmissionRequestDTO, AdmissionResponseDTO } from '../api';
import { finalize, firstValueFrom } from 'rxjs';
import StatoEnum = AdmissionResponseDTO.StatoEnum;

@Service()
export class Admissions {
  readonly #admController = inject(AdmissionControllerService);

  readonly #listaPz = signal<AdmissionResponseDTO[]>([]);
  readonly listaPz = this.#listaPz.asReadonly();

  readonly #loading = signal<boolean>(false);
  readonly loading = this.#loading.asReadonly();

  constructor() {
    this.fetchAdmissions();
  }

  public fetchAdmissions(): void {
    this.#loading.set(true);
    this.#admController
      .getActiveAdmissions()
      .pipe(finalize(() => this.#loading.set(false)))
      .subscribe({
        next: (res) => {
          console.log(res);
          this.#listaPz.set(res.data ?? []);
        },
        error: (err) => {
          this.#listaPz.set([]);
        },
      });
  }

  public changeStato(id: number, nuovoStato: StatoEnum, onSuccess?: () => void): void {
    this.#admController.updateStato(id, nuovoStato).subscribe({
      next: (res) => {
        const data = res.data;
        if (!data) return;

        if (nuovoStato === StatoEnum.Dim) {
          // const nuovaListaPz
          //   = this.#listaPz().filter((item) => item.id !== id);
          //
          // this.#listaPz.set(nuovaListaPz);

          this.#listaPz.update((list) => list.filter((item) => item.id !== id));
        } else {
          this.#listaPz.update((list) => list.map((pz) => (pz.id === id ? data : pz)));
        }

        onSuccess?.();
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  public async accettaPaziente(
    request: AdmissionRequestDTO,
  ): Promise<AdmissionResponseDTO | undefined> {
    const res = await firstValueFrom(this.#admController.accettaPaziente(request));
    const created = res.data;

    if (created) {
      this.#listaPz.update((list) =>
        [...list, created].sort((a, b) => {
          const prioA = a.triageColor?.priority ?? 99;
          const prioB = b.triageColor?.priority ?? 99;
          if (prioA !== prioB) return prioA - prioB;
          return (a.dataOraIngresso ?? '').localeCompare(b.dataOraIngresso ?? '');
        }),
      );
    }

    return created;
  }
}
