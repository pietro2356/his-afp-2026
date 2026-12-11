export * from './admissionController.service';
import { AdmissionControllerService } from './admissionController.service';
export * from './authController.service';
import { AuthControllerService } from './authController.service';
export * from './gestioneRisorseSIO.service';
import { GestioneRisorseSIOService } from './gestioneRisorseSIO.service';
export * from './patientController.service';
import { PatientControllerService } from './patientController.service';
export const APIS = [AdmissionControllerService, AuthControllerService, GestioneRisorseSIOService, PatientControllerService];
