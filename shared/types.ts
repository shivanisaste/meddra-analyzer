import { z } from 'zod';

/**
 * MedDRA Hierarchy Level
 */
export type MedDraLevel = 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC';

export const MEDDRA_LEVELS: MedDraLevel[] = ['LLT', 'PT', 'HLT', 'HLGT', 'SOC'];

/**
 * MedDRA Code Level Entry
 */
export interface MedDraCodeEntry {
  level: MedDraLevel;
  code: string;
  term: string;
  currency?: 'Y' | 'N';
}

/**
 * Full MedDRA Coding Resolution for a single verbatim term
 */
export interface MedDraCoding {
  verbatimTerm: string;
  llt: MedDraCodeEntry;
  pt: MedDraCodeEntry;
  hlt: MedDraCodeEntry;
  hlgt: MedDraCodeEntry;
  soc: MedDraCodeEntry;
  secondarySOCs?: MedDraCodeEntry[];
  matchType: 'exact' | 'suggested' | 'manual' | 'no_match';
  confidenceScore: number; // 0-100
  matchedIndex: number;
  startIndex: number;
  endIndex: number;
}

/**
 * Identified Term in a Report
 */
export interface IdentifiedTerm {
  id: string;
  verbatimTerm: string;
  category: 'disease' | 'symptom' | 'diagnosis' | 'adverse_event' | 'medical_condition';
  startIndex: number;
  endIndex: number;
  meddraCoding?: MedDraCoding;
  status: 'pending' | 'approved' | 'rejected' | 'modified';
  userNotes?: string;
  customPt?: string;
  modifiedBy?: string;
  modifiedAt?: string;
}

/**
 * Medical Report
 */
export interface MedicalReport {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'image';
  fileSize: number;
  uploadDate: string;
  extractedText: string;
  identifiedTerms: IdentifiedTerm[];
  totalTerms: number;
  codedTermsCount: number;
  approvedTermsCount: number;
  patientId?: string;
  patientName?: string;
  reportDate?: string;
  reportingPhysician?: string;
  institution?: string;
}

/**
 * MedDRA License Connection State
 */
export interface MedDraLicense {
  id: string;
  subscriberId: string;
  organizationName?: string;
  version: string; // e.g., "v27.1", "v28.0"
  connectionType: 'ascii_upload' | 'api_endpoint' | 'demo';
  apiEndpoint?: string;
  apiKey?: string;
  connectedAt: string;
  expiresAt?: string;
  fileNames?: string[]; // ASCII files uploaded
  isValid: boolean;
  termsCount?: number;
}

/**
 * License Onboarding Form Data
 */
export interface MedDraLicenseForm {
  subscriberId: string;
  organizationName: string;
  version: string;
  connectionType: 'ascii_upload' | 'api_endpoint' | 'demo';
  apiEndpoint?: string;
  apiKey?: string;
  acceptTerms: boolean;
  asciiFiles?: FileList;
}

/**
 * MedDRA Search Query
 */
export interface MedDraSearchQuery {
  term: string;
  level?: MedDraLevel;
  exactOnly?: boolean;
  subscriberId?: string;
  version?: string;
}

/**
 * MedDRA Search Result
 */
export interface MedDraSearchResult {
  results: MedDraCoding[];
  totalMatches: number;
  subscriberId: string;
  version: string;
}

/**
 * MedDRA License Form Input Type Alias (for react-hook-form)
 */
export type MedDraLicenseFormInput = MedDraLicenseForm;

export const MedDraLicenseSchema = z.object({
  subscriberId: z.string().min(1, 'Subscriber ID is required'),
  organizationName: z.string().min(1, 'Organization name is required'),
  version: z.string().min(1, 'MedDRA version is required'),
  connectionType: z.enum(['ascii_upload', 'api_endpoint', 'demo']),
  apiEndpoint: z.string().optional(),
  apiKey: z.string().optional(),
  acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the MSSO licensing terms'),
  asciiFiles: z.any().optional(),
});

/**
 * Export Row for CSV/Excel
 */
export interface MedDraExportRow {
  verbatimTerm: string;
  category: string;
  lltCode: string;
  lltName: string;
  ptCode: string;
  ptName: string;
  hlt: string;
  hltCode: string;
  hlgt: string;
  hlgtCode: string;
  primarySOC: string;
  socCode: string;
  secondarySOCs?: string;
  matchType: string;
  confidenceScore: number;
  status: string;
  meddraVersion: string;
  subscriberId: string;
}
