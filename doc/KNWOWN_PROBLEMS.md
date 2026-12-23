# Problemi noti dell'applicativo SIO

Problemi trovati nel codice di base e corretti (branch delle tasProblemi trovati nel codice di base e corretti (branch delle task e fix/base-project):

|ID| Problema | Effetto | Correzione |
|---|----------|---------|------------|
|1| User non sovrascriveva isEnabled() | un'utenza con is_active = false poteva ancora fare login | isEnabled() restituisce isActive |
|2| GET /admissions/{id} e /braccialetto/{code} aperti ad AMM | dati clinici visibili al ruolo amministrativo | ristretti a DOC/INF |
|3| PUT /admissions/{id}/stato accettava DIM/RIC | chiusura senza verbale; da RIC si poteva cambiare stato | DIM/RIC solo via verbale, accessi chiusi immutabili |
|4| ResourcesController senza @PreAuthorize | qualunque utente autenticato poteva creare/modificare/cancellare patologie e chiamare /sim-error | letture per tutti i ruoli, scritture e /sim-error solo AMM |
|5| @CrossOrigin sui controller | configurazione CORS ridondante rispetto alla CorsConfigurationSource di Spring Security | rimossi: la policy CORS è definita in un solo punto |
|6| Handler di validazione restituiva ex.getMessage() | messaggio tecnico illeggibile nei toast | messaggi per campo + errorCode VALIDATION_ERROR |
|7| Resources.fetchPatologie() con URL assoluto e tipo Page | chiamata che bypassava il proxy e salvava undefined (l'endpoint restituisce una lista) | usa il client generato; rimossa la chiamata inutilizzata dall'header |
|8| computed triageColorBtn faceva push sull'array del signal | "Tutto" aggiunto a ogni ricalcolo, mutazione dello stato | nuovo array con spread |
|9| Lista Pazienti caricata solo nel costruttore del servizio | dati non aggiornati tornando sulla lista | ricarica a ogni ingresso nella vista |
|10| GlobalErrorHandler.onViewError lanciava Method not implemented | errore secondario durante la gestione degli errori di vista | registra l'errore in console |
|11| angular.json richiede environment.local.ts, ignorato da git e senza esempio | ng build --configuration development / ng serve falliscono su un clone pulito | aggiunto environment.local.example.ts |
|12| init.sql: etichette Task 3/Task 4 invertite nei commenti | confusione tra RIS e parametri/diario | commenti allineati alla traccia |
|13| Placeholder RisLayout su /ris | rotta senza contenuto e senza controllo di ruolo | /ris è ora la worklist con roleGuard DOC/INF |

Modifiche di progetto conseguenti alle task (non difetti del codice di partenza):

- un episodio "aperto" ora è ATT/VIS/OBI (prima: tutto tranne DIM), così un paziente ricoverato (RIC)
  può essere riaccettato in futuro;
- le liste accessi non espongono più i dati del verbale né, ad AMM, le note di triage.

Note non corrette perché fuori dallo scopo:

- il frontend mostra il toast "Invalid PrimeUI License" perché primeUiLicense è vuota (comportamento
  del progetto base, nessuna licenza va committata);
- il build di produzione segnala il superamento del budget iniziale di 500 kB (già presente nel progetto
  di partenza: 802 kB, ora 830 kB);
- la chiave JWT di default in application.yaml è un valore di sviluppo; in produzione va fornita con
  la variabile d'ambiente JWT_SECRET (vedi backend/.env.example).Problemi trovati nel codice di base e corretti (branch delle task e fix/base-project):
