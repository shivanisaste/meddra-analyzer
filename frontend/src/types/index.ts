import {
  MedDraCoding,
  MedDraCodeEntry,
  MedDraLevel,
  MedDraLicense,
  MedDraLicenseFormInput,
  MedDraSearchQuery,
  MedDraSearchResult,
  MedDraExportRow,
  IdentifiedTerm as IdentifiedTermBase,
  MedicalReport as MedicalReportBase,
} from '../../../shared/types';
import { MedDraLicenseSchema } from '../../../shared/types';

// Re-export shared types
export type {
  MedDraCoding,
  MedDraCodeEntry,
  MedDraLevel,
  MedDraLicense,
  MedDraLicenseFormInput,
  MedDraSearchQuery,
  MedDraSearchResult,
  MedDraExportRow,
  IdentifiedTermBase as IdentifiedTerm,
  MedicalReportBase as MedicalReport,
};
export { MedDraLicenseSchema };

export interface MedDraSearchOptions {
  term: string;
  level?: MedDraLevel;
  exactOnly?: boolean;
  subscriberId: string;
}

export const SAMPLE_REPORT_TEXT = `Patient: John Smith
Age: 65
Gender: Male

History: Patient presented to the emergency department with chest pain and shortness of breath.
Initial ECG showed ST-segment elevation in leads II, III, and aVF. Patient was diagnosed with
acute myocardial infarction and admitted to the cardiology unit.

Symptoms reported:
- Chest pain, described as pressure and tightness in the chest area
- Shortness of breath, worse with exertion
- Nausea and vomiting
- Dizziness and lightheadedness
- Fatigue over the past 2 weeks

Patient also reported a history of hypertension and type 2 diabetes.
Blood pressure was elevated at 160/95 mmHg. Patient was started on aspirin and
nitroglycerin. Cardiology consult recommended immediate catheterization.

Post-procedure course: Patient tolerated cath lab procedure well.
Discussed risk of bleeding. Patient will need follow-up for hypertension management.`;

export const SAMPLE_PATIENT_INFO = {
  id: 'patient-001',
  name: 'John Smith',
  age: 65,
  gender: 'Male' as const,
  medicalRecordNumber: 'MRN-2026-001',
};