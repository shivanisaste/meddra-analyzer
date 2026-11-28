/**
 * MedDRA Hierarchy Levels
 *
 * MedDRA (Medical Dictionary for Regulatory Activities) is a hierarchical terminology.
 * This file defines the hierarchy levels and their relationships.
 *
 * OFFICIAL MEDDRA LICENSE REQUIRED FOR PRODUCTION USE
 * This is a reference structure only - NOT a licensed MedDRA database
 */

export const MEDDRA_HIERARCHY_LEVELS = [
  'LLT',  // Lowest Level Term
  'PT',   // Preferred Term
  'HLT',  // High Level Term
  'HLGT', // High Level Group Term
  'SOC',  // System Organ Class
] as const;

export type MedDraLevel = typeof MEDDRA_HIERARCHY_LEVELS[number];

export const SYSTEM_ORGAN_CLASSES = [
  'Blood and lymphatic system disorders',
  'Cardiac disorders',
  'Congenital, familial and genetic disorders',
  'Ear and labyrinth disorders',
  'Endocrine disorders',
  'Eye disorders',
  'Gastrointestinal disorders',
  'General disorders and administration site conditions',
  'Hepatobiliary disorders',
  'Immune system disorders',
  'Infections and infestations',
  'Injury, poisoning and procedural complications',
  'Investigations',
  'Metabolism and nutrition disorders',
  'Musculoskeletal and connective tissue disorders',
  'Neoplasms benign, malignant and unspecified (incl cysts and polyps)',
  'Nervous system disorders',
  'Pregnancy, puerperium and perinatal conditions',
  'Psychiatric disorders',
  'Renal and urinary disorders',
  'Reproductive system and breast disorders',
  'Respiratory, thoracic and mediastinal disorders',
  'Skin and subcutaneous tissue disorders',
  'Social circumstances',
  'Surgical and medical procedures',
  'Vascular disorders',
] as const;

export type SystemOrganClass = typeof SYSTEM_ORGAN_CLASSES[number];

export const TERM_CATEGORIES = [
  'disease',
  'symptom',
  'diagnosis',
  'adverse_event',
  'medical_condition',
] as const;

export type TermCategory = typeof TERM_CATEGORIES[number];

export const TERM_STATUS = [
  'pending',
  'approved',
  'rejected',
  'modified',
] as const;

export type TermStatus = typeof TERM_STATUS[number];

/**
 * Configuration for MedDRA integration
 * Update these values when integrating with licensed MedDRA
 */
export const MEDDRA_CONFIG = {
  // License information (replace with actual license)
  license: {
    organization: 'YOUR_ORGANIZATION',
    version: 'VERSION_NUMBER',
    expirationDate: 'YYYY-MM-DD',
    mssioAccount: 'MSSO_ACCOUNT_ID',
  },

  // Database connection (when using SQL format)
  database: {
    host: process.env.MEDDRA_DB_HOST || 'localhost',
    port: parseInt(process.env.MEDDRA_DB_PORT || '5432'),
    name: process.env.MEDDRA_DB_NAME || 'meddra',
    user: process.env.MEDDRA_DB_USER || 'postgres',
    password: process.env.MEDDRA_DB_PASSWORD || '',
  },

  // File paths (when using ASCII/Delimited format)
  files: {
    llt: './data/meddra/llt.asc',
    pt: './data/meddra/pt.asc',
    hlt: './data/meddra/hlt.asc',
    hlgt: './data/meddra/hlgt.asc',
    soc: './data/meddra/soc.asc',
    hierarchy: './data/meddra/hierarchy.asc',
  },

  // Search settings
  search: {
    maxResults: 50,
    fuzzyThreshold: 0.8,
    enableExactMatch: true,
    enableFuzzyMatch: true,
  },

  // Export settings
  export: {
    includeCodes: true,
    includeHierarchy: true,
    defaultFormat: 'excel', // 'excel' | 'pdf' | 'csv'
  },
};

/**
 * Validation utilities for MedDRA codes
 */
export function isValidMedDraCode(code: string): boolean {
  // MedDRA codes are 8-digit numeric strings
  return /^\d{8}$/.test(code);
}

export function getLevelFromCode(code: string): MedDraLevel | null {
  // In official MedDRA, codes don't inherently indicate level
  // This is a placeholder - actual implementation needs database lookup
  return null;
}