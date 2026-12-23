CREATE SCHEMA IF NOT EXISTS sio;
SET search_path TO sio;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Creazione Tipi Enumerati
DO
$$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
            CREATE TYPE user_role AS ENUM ('DOC', 'INF', 'AMM');
        END IF;
    END
$$;

DO
$$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admission_status') THEN
            CREATE TYPE admission_status AS ENUM ('ATT', 'VIS', 'OBI', 'RIC', 'DIM');
        END IF;
    END
$$;

DO
$$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'patient_sex') THEN
            CREATE TYPE patient_sex AS ENUM ('M', 'F');
        END IF;
    END
$$;

-- Enum dedicato alla Task 4 (RIS)
DO
$$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'radiology_exam_status') THEN
            CREATE TYPE radiology_exam_status AS ENUM ('RICHIESTA', 'ESEGUITA');
        END IF;
    END
$$;

-- 2. Tabelle di Lookup (Dizionari)

-- A. Colori Triage
CREATE TABLE IF NOT EXISTS triage_colors
(
    code         VARCHAR(20) PRIMARY KEY,
    display_name VARCHAR(50) NOT NULL,
    priority     INTEGER     NOT NULL,
    hex_value    VARCHAR(7)  NOT NULL,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- B. Patologie
CREATE TABLE IF NOT EXISTS pathologies
(
    code        VARCHAR(10) PRIMARY KEY, -- es. 'C01'
    description VARCHAR(100) NOT NULL,   -- es. 'Traumatica'
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- C. Modalità Arrivo
CREATE TABLE IF NOT EXISTS arrival_modes
(
    code        VARCHAR(10) PRIMARY KEY, -- es. 'AMB'
    description VARCHAR(50) NOT NULL,    -- es. 'Ambulanza 118'
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Utenti e Pazienti
CREATE TABLE IF NOT EXISTS users
(
    id         SERIAL PRIMARY KEY,
    username   VARCHAR(50) UNIQUE NOT NULL,
    password   VARCHAR(255)       NOT NULL,
    role       user_role          NOT NULL,
    created_at TIMESTAMP                   DEFAULT CURRENT_TIMESTAMP,
    is_active  BOOLEAN            NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS patients
(
    id               SERIAL PRIMARY KEY,
    codice_fiscale   VARCHAR(16) UNIQUE NOT NULL,
    nome             VARCHAR(100)       NOT NULL,
    cognome          VARCHAR(100)       NOT NULL,
    data_nascita     DATE               NOT NULL,
    sex              patient_sex        NOT NULL DEFAULT 'M',
    indirizzo_via    VARCHAR(255),
    indirizzo_civico VARCHAR(20),
    comune           VARCHAR(100),
    provincia        VARCHAR(5),
    created_at       TIMESTAMP                   DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_patients_cf ON patients (codice_fiscale);

-- 4. Tabella Accessi (Admissions)
CREATE TABLE IF NOT EXISTS admissions
(
    id                   SERIAL PRIMARY KEY,
    patient_id           INTEGER REFERENCES patients (id) ON DELETE RESTRICT,
    braccialetto         VARCHAR(20) UNIQUE NOT NULL,
    data_ora_ingresso    TIMESTAMP                   DEFAULT CURRENT_TIMESTAMP,
    stato                admission_status   NOT NULL DEFAULT 'ATT',

    -- Foreign Keys
    patologia_code       VARCHAR(10) REFERENCES pathologies (code) ON DELETE RESTRICT,
    codice_colore        VARCHAR(20)        REFERENCES triage_colors (code) ON DELETE SET NULL,
    modalita_arrivo_code VARCHAR(10) REFERENCES arrival_modes (code) ON DELETE RESTRICT,

    note_triage          TEXT,
    updated_at           TIMESTAMP                   DEFAULT CURRENT_TIMESTAMP,

    -- Task 2 (Monitor Dimessi)
    data_ora_dimissione  TIMESTAMP,

    -- Task 3 (Chiusura Verbale DIM / RIC)
    diagnosi_dimissione  TEXT,
    reparto_destinazione VARCHAR(100),
    chiuso_da            VARCHAR(50)
);
CREATE INDEX IF NOT EXISTS idx_admissions_braccialetto ON admissions (braccialetto);

-- 5. Tabella Refresh Tokens (Rotation & Reuse Detection)
CREATE TABLE IF NOT EXISTS refresh_tokens
(
    id         SERIAL PRIMARY KEY,
    token      VARCHAR(128) UNIQUE NOT NULL,
    family_id  UUID                NOT NULL,
    user_id    INTEGER             NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at TIMESTAMP           NOT NULL,
    revoked    BOOLEAN             NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP                    DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens (token);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON refresh_tokens (family_id);

-- 6. Task 4 — Tabella Esami Radiologici (RIS)
CREATE TABLE IF NOT EXISTS radiology_exams
(
    id                  SERIAL PRIMARY KEY,
    admission_id        INTEGER               NOT NULL REFERENCES admissions (id) ON DELETE CASCADE,
    tipologia_esame     VARCHAR(100)          NOT NULL, -- es. 'RX Torace', 'TC Cranio'
    quesito_clinico     TEXT                  NOT NULL,
    stato               radiology_exam_status NOT NULL DEFAULT 'RICHIESTA',
    note_esecuzione     TEXT,
    data_ora_richiesta  TIMESTAMP             NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_ora_esecuzione TIMESTAMP,
    richiesto_da        VARCHAR(50)           NOT NULL,
    eseguito_da         VARCHAR(50)
);
CREATE INDEX IF NOT EXISTS idx_radiology_exams_admission ON radiology_exams (admission_id);
CREATE INDEX IF NOT EXISTS idx_radiology_exams_stato ON radiology_exams (stato);

-- 7. Task 3 — Tabella Parametri Vitali
CREATE TABLE IF NOT EXISTS vital_signs
(
    id                   SERIAL PRIMARY KEY,
    admission_id         INTEGER       NOT NULL REFERENCES admissions (id) ON DELETE CASCADE,
    pressione_sistolica  INTEGER       NOT NULL, -- mmHg
    pressione_diastolica INTEGER       NOT NULL, -- mmHg
    frequenza_cardiaca   INTEGER       NOT NULL, -- bpm
    spo2                 INTEGER       NOT NULL, -- %
    temperatura          NUMERIC(4, 1) NOT NULL, -- °C
    dolore_nrs           INTEGER       NOT NULL, -- scala 0-10
    rilevato_da          VARCHAR(50)   NOT NULL,
    data_ora_rilevazione TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vital_signs_admission ON vital_signs (admission_id);

-- 8. Task 3 — Tabella Diario Medico / Note Cliniche
CREATE TABLE IF NOT EXISTS clinical_notes
(
    id                 SERIAL PRIMARY KEY,
    admission_id       INTEGER     NOT NULL REFERENCES admissions (id) ON DELETE CASCADE,
    testo              TEXT        NOT NULL,
    scritto_da         VARCHAR(50) NOT NULL,
    data_ora_creazione TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_admission ON clinical_notes (admission_id);


-- --- SEEDING ---

-- Colori
INSERT INTO triage_colors (code, display_name, priority, hex_value)
VALUES ('ROSSO', 'Emergenza', 1, '#FF4E4A'),
       ('ARANCIONE', 'Urgenza Indifferibile', 2, '#FFB053'),
       ('AZZURRO', 'Urgenza Differibile', 3, '#61AFEF'),
       ('VERDE', 'Urgenza Minore', 4, '#A5ED72'),
       ('BIANCO', 'Non Urgente', 5, '#DCDFE4')
ON CONFLICT (code) DO UPDATE SET hex_value = EXCLUDED.hex_value;

-- Patologie
INSERT INTO pathologies (code, description)
VALUES ('C01', 'Traumatica'),
       ('C02', 'Cardiocircolatoria'),
       ('C03', 'Respiratoria'),
       ('C04', 'Neurologica'),
       ('C05', 'Psichiatrica'),
       ('C19', 'Altra Patologia')
ON CONFLICT (code) DO NOTHING;

-- Modalità Arrivo
INSERT INTO arrival_modes (code, description)
VALUES ('AUT', 'Autonomo'),
       ('AMB', 'Ambulanza 118'),
       ('ELI', 'Elisoccorso')
ON CONFLICT (code) DO NOTHING;

-- Utenti (Task 1)
INSERT INTO users (username, password, role)
VALUES ('medico', crypt('1234', gen_salt('bf', 10)), 'DOC'),
       ('infermiere', crypt('1234', gen_salt('bf', 10)), 'INF'),
       ('amministrativo', crypt('1234', gen_salt('bf', 10)), 'AMM')
ON CONFLICT (username) DO NOTHING;

-- Pazienti Demo
INSERT INTO patients (nome, cognome, data_nascita, sex, codice_fiscale, indirizzo_via, indirizzo_civico, comune, provincia)
VALUES ('Mario', 'Rossi', '1980-05-20', 'M', 'RSSMRA80E20H501U', 'Via Roma', '10', 'Milano', 'MI'),
       ('Luigi', 'Verdi', '1970-12-20', 'M', 'LUGVRDA70F234KK3', 'Via Molinari', '23', 'Trento', 'TN'),
       ('Anna', 'Bianchi', '1990-03-15', 'F', 'BNCNNA90C55H501A', 'Via Garibaldi', '5', 'Roma', 'RM'),
       ('Giovanni', 'Neri', '1955-11-30', 'M', 'NREGNN55S30F205Z', 'Corso Umberto', '12', 'Napoli', 'NA'),
       ('Francesca', 'Romani', '1985-07-22', 'F', 'RMNFNC85L62L219K', 'Via Po', '45', 'Torino', 'TO'),
       ('Marco', 'Esposito', '2000-01-10', 'M', 'SPSMRC00A10F839V', 'Piazza Trieste', '8', 'Venezia', 'VE'),
       ('Elena', 'Ferrari', '1975-09-05', 'F', 'FRRLNE75P45D612J', 'Viale dei Pini', '33', 'Firenze', 'FI'),
       ('Paolo', 'Galli', '1968-04-18', 'M', 'GLLPLA68D18L378X', 'Via Verdi', '14', 'Rovereto', 'TN')
ON CONFLICT (codice_fiscale) DO NOTHING;

-- Accessi Demo
INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0001', 'ATT', 'C02', 'ROSSO', 'AMB',
       'Difficoltà respiratoria con dolore mandibolare irradiato all''arto sup. sx. di 9'
FROM patients WHERE codice_fiscale = 'RSSMRA80E20H501U'
ON CONFLICT (braccialetto) DO NOTHING;

INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0002', 'ATT', 'C01', 'AZZURRO', 'AMB',
       'Trauma lieve alla caviglia'
FROM patients WHERE codice_fiscale = 'LUGVRDA70F234KK3'
ON CONFLICT (braccialetto) DO NOTHING;

INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0003', 'ATT', 'C03', 'VERDE', 'AUT',
       'Tosse persistente da 3 giorni'
FROM patients WHERE codice_fiscale = 'BNCNNA90C55H501A'
ON CONFLICT (braccialetto) DO NOTHING;

INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0004', 'VIS', 'C02', 'ARANCIONE', 'AMB',
       'Dolore toracico oppressivo'
FROM patients WHERE codice_fiscale = 'NREGNN55S30F205Z'
ON CONFLICT (braccialetto) DO NOTHING;

INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage,
                        reparto_destinazione, chiuso_da)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0005', 'RIC', 'C04', 'ROSSO', 'ELI',
       'Perdita di coscienza prolungata', 'Neurologia', 'medico'
FROM patients WHERE codice_fiscale = 'RMNFNC85L62L219K'
ON CONFLICT (braccialetto) DO NOTHING;

INSERT INTO admissions (patient_id, braccialetto, stato, patologia_code, codice_colore, modalita_arrivo_code, note_triage)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0006', 'OBI', 'C05', 'BIANCO', 'AUT',
       'Stato ansioso lieve'
FROM patients WHERE codice_fiscale = 'SPSMRC00A10F839V'
ON CONFLICT (braccialetto) DO NOTHING;

-- Dimesso nelle ultime 24 ore (DEVE comparire in Task 2 - Monitor Dimessi)
INSERT INTO admissions (patient_id, braccialetto, data_ora_ingresso, stato, patologia_code, codice_colore,
                        modalita_arrivo_code, note_triage, data_ora_dimissione, diagnosi_dimissione, chiuso_da)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0007', NOW() - INTERVAL '4 hours', 'DIM', 'C19', 'AZZURRO', 'AMB',
       'Febbre alta e dolori articolari', NOW() - INTERVAL '1 hour', 'Sindrome influenzale non complicata', 'medico'
FROM patients WHERE codice_fiscale = 'FRRLNE75P45D612J'
ON CONFLICT (braccialetto) DO NOTHING;

-- Dimesso OLTRE 24 ore fa (NON deve comparire in Task 2 - utile per testare il filtro!)
INSERT INTO admissions (patient_id, braccialetto, data_ora_ingresso, stato, patologia_code, codice_colore,
                        modalita_arrivo_code, note_triage, data_ora_dimissione, diagnosi_dimissione, chiuso_da)
SELECT id, TO_CHAR(CURRENT_DATE, 'YYYY') || '-0008', NOW() - INTERVAL '40 hours', 'DIM', 'C01', 'VERDE', 'AUT',
       'Ferita superficiale avambraccio sx', NOW() - INTERVAL '36 hours', 'Sutura semplice, rimozione punti in 7 gg', 'medico'
FROM patients WHERE codice_fiscale = 'GLLPLA68D18L378X'
ON CONFLICT (braccialetto) DO NOTHING;

-- --- SEEDING TASK 4 (Esami Radiologici RIS) ---
INSERT INTO radiology_exams (admission_id, tipologia_esame, quesito_clinico, stato, note_esecuzione,
                             data_ora_richiesta, data_ora_esecuzione, richiesto_da, eseguito_da)
SELECT a.id, 'RX Torace', 'Sospetto addensamento polmonare basale dx', 'RICHIESTA', NULL,
       NOW() - INTERVAL '30 minutes', NULL, 'medico', NULL
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0004'
  AND NOT EXISTS (SELECT 1 FROM radiology_exams r WHERE r.admission_id = a.id AND r.tipologia_esame = 'RX Torace');

INSERT INTO radiology_exams (admission_id, tipologia_esame, quesito_clinico, stato, note_esecuzione,
                             data_ora_richiesta, data_ora_esecuzione, richiesto_da, eseguito_da)
SELECT a.id, 'RX Caviglia Sx', 'Esclusione frattura malleolare post-trauma', 'ESEGUITA',
       'Eseguite 2 proiezioni standard senza complicanze.',
       NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour', 'medico', 'infermiere'
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0002'
  AND NOT EXISTS (SELECT 1 FROM radiology_exams r WHERE r.admission_id = a.id AND r.tipologia_esame = 'RX Caviglia Sx');

-- --- SEEDING TASK 3 (Parametri Vitali & Diario Medico) ---
-- Paziente 0004 (Giovanni Neri - VIS) con valori fuori soglia (SpO2 88%, FC 118, PA 165/95)
INSERT INTO vital_signs (admission_id, pressione_sistolica, pressione_diastolica, frequenza_cardiaca, spo2,
                         temperatura, dolore_nrs, rilevato_da, data_ora_rilevazione)
SELECT a.id, 165, 95, 118, 88, 37.1, 8, 'infermiere', NOW() - INTERVAL '45 minutes'
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0004'
  AND NOT EXISTS (SELECT 1 FROM vital_signs v WHERE v.admission_id = a.id);

-- Paziente 0006 (Marco Esposito - OBI) con parametri nella norma
INSERT INTO vital_signs (admission_id, pressione_sistolica, pressione_diastolica, frequenza_cardiaca, spo2,
                         temperatura, dolore_nrs, rilevato_da, data_ora_rilevazione)
SELECT a.id, 120, 75, 78, 99, 36.5, 1, 'infermiere', NOW() - INTERVAL '1 hour'
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0006'
  AND NOT EXISTS (SELECT 1 FROM vital_signs v WHERE v.admission_id = a.id);

INSERT INTO clinical_notes (admission_id, testo, scritto_da, data_ora_creazione)
SELECT a.id, 'Paziente vigile e orientato. Eseguito ECG a 12 derivazioni, in attesa di enzimi cardiaci e RX torace.',
       'medico', NOW() - INTERVAL '25 minutes'
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0004'
  AND NOT EXISTS (SELECT 1 FROM clinical_notes n WHERE n.admission_id = a.id);

INSERT INTO clinical_notes (admission_id, testo, scritto_da, data_ora_creazione)
SELECT a.id, 'In osservazione breve intensiva. Parametri emodinamici stabili, paziente tranquillizzato.',
       'medico', NOW() - INTERVAL '50 minutes'
FROM admissions a
WHERE a.braccialetto = TO_CHAR(CURRENT_DATE, 'YYYY') || '-0006'
  AND NOT EXISTS (SELECT 1 FROM clinical_notes n WHERE n.admission_id = a.id);
