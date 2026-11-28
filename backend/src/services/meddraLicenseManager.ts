import fs from 'fs';
import path from 'path';
import { MedDraLicense, MedDraCodeEntry, MedDraLevel, MedDraCoding, MedDraExportRow } from '../../../shared/types';

/**
 * MedDRA License Manager
 * Handles BYOL connections: ASCII file upload parsing and API endpoint connections.
 * All MedDRA data comes from the user's licensed source — no hardcoded mock data.
 */

export interface MedDraDictionary {
  subscriberId: string;
  version: string;
  llt: Map<string, MedDraCodeEntry[]>;
  pt: Map<string, MedDraCodeEntry[]>;
  hlt: Map<string, MedDraCodeEntry[]>;
  hlgt: Map<string, MedDraCodeEntry[]>;
  soc: Map<string, MedDraCodeEntry[]>;
  hierarchy: {
    lltToPt: Map<string, string[]>;
    ptToHlt: Map<string, string[]>;
    hltToHlgt: Map<string, string[]>;
    hlgtToSoc: Map<string, string[]>;
    socToSecondary: Map<string, string[]>;
  };
  currency: Map<string, 'Y' | 'N'>; // LLT code -> currency flag
  loadedAt: Date;
  fileCount: number;
}

/**
 * In-memory store of connected MedDRA dictionaries per session/subscriber
 * In production, this would be a proper database (PostgreSQL, Redis, etc.)
 */
const medDRAStore = new Map<string, MedDraDictionary>();

/**
 * Parse MedDRA ASCII .asc file content
 * Official MedDRA ASCII files are pipe-delimited with specific column layouts
 */
function parseMedDraASCII(content: string, fileType: string): Map<string, any[]> {
  const lines = content.split('\n').filter((line) => line.trim().length > 0);
  const result = new Map<string, any[]>();

  // Official MedDRA ASCII format varies by version. Common structure:
  // Fields are separated by pipe (|) or sometimes by fixed width
  // This is a flexible parser that handles common MedDRA ASCII layouts

  lines.forEach((line) => {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2) return;

    // First column is typically the code
    const code = parts[0];
    const term = parts[1] || '';
    const currency = parts[2] ? (parts[2] === 'Y' ? 'Y' : 'N') : 'Y';

    const entry: any = { code, term, currency, raw: parts };

    if (!result.has(code)) {
      result.set(code, []);
    }
    result.get(code)!.push(entry);
  });

  return result;
}

/**
 * Load MedDRA dictionary from uploaded ASCII files
 */
export function loadMedDraFromASCII(
  subscriberId: string,
  version: string,
  files: { [key: string]: string } // filename -> content
): MedDraDictionary {
  const dict: MedDraDictionary = {
    subscriberId,
    version,
    llt: new Map(),
    pt: new Map(),
    hlt: new Map(),
    hlgt: new Map(),
    soc: new Map(),
    hierarchy: {
      lltToPt: new Map(),
      ptToHlt: new Map(),
      hltToHlgt: new Map(),
      hlgtToSoc: new Map(),
      socToSecondary: new Map(),
    },
    currency: new Map(),
    loadedAt: new Date(),
    fileCount: Object.keys(files).length,
  };

  // Parse each ASCII file type
  const fileMappings: Record<string, 'llt' | 'pt' | 'hlt' | 'hlgt' | 'soc'> = {
    'llt.asc': 'llt',
    'pt.asc': 'pt',
    'hlt.asc': 'hlt',
    'hlgt.asc': 'hlgt',
    'soc.asc': 'soc',
  };

  Object.entries(files).forEach(([fileName, content]) => {
    const type = fileMappings[fileName];
    if (type) {
      const parsed = parseMedDraASCII(content, type);
      parsed.forEach((entries, code) => {
        entries.forEach((entry) => {
          const codeEntry: MedDraCodeEntry = {
            level: type as MedDraLevel,
            code: entry.code,
            term: entry.term,
            currency: entry.currency as 'Y' | 'N',
          };

          // Add to level map
          const levelKey = type as keyof Omit<MedDraDictionary, 'subscriberId' | 'version' | 'hierarchy' | 'currency' | 'loadedAt' | 'fileCount'>;
          const existing = dict[levelKey]?.get(code.toLowerCase()) || [];
          existing.push(codeEntry);
          dict[levelKey].set(
            code.toLowerCase(),
            existing
          );

          // Track currency for LLTs
          if (type === 'llt') {
            dict.currency.set(entry.code, entry.currency as 'Y' | 'N');
          }
        });
      });
    }
  });

  // Parse hierarchy mapping files if present
  const hierarchyFiles: Record<string, keyof MedDraDictionary['hierarchy']> = {
    'llt_pt.asc': 'lltToPt',
    'hlt_pt.asc': 'ptToHlt',
    'hlgt_hlt.asc': 'hltToHlgt',
    'soc_hlgt.asc': 'hlgtToSoc',
  };

  Object.entries(hierarchyFiles).forEach(([fileName, hierarchyKey]) => {
    if (files[fileName]) {
      const parsed = parseMedDraASCII(files[fileName], 'llt'); // reuse parser
      parsed.forEach((entries, code) => {
        entries.forEach((entry) => {
          // Second column is typically the mapped code
          const mappedCode = entry.raw[1] || '';
          const sourceKey = code.toLowerCase();
          const targets = dict.hierarchy[hierarchyKey].get(sourceKey) || [];
          targets.push(mappedCode);
          dict.hierarchy[hierarchyKey].set(sourceKey, targets);
        });
      });
    }
  });

  medDRAStore.set(subscriberId, dict);
  return dict;
}

/**
 * Get the connected MedDRA dictionary for a subscriber
 */
export function getMedDraDictionary(subscriberId: string): MedDraDictionary | null {
  return medDRAStore.get(subscriberId) || null;
}

/**
 * Check if a MedDRA license is connected
 */
export function hasMedDraConnection(subscriberId: string): boolean {
  return medDRAStore.has(subscriberId);
}

/**
 * Disconnect / remove a MedDRA license
 */
export function disconnectMedDra(subscriberId: string): boolean {
  return medDRAStore.delete(subscriberId);
}

/**
 * List all connected subscribers (for admin debugging)
 */
export function listConnectedSubscribers(): string[] {
  return Array.from(medDRAStore.keys());
}

/**
 * Resolve a verbatim term against the user's MedDRA dictionary
 * Follows ICH MedDRA Term Selection: Points to Consider (PTC)
 */
export function resolveTermAgainstMedDra(
  verbatimTerm: string,
  subscriberId: string,
  startIndex: number,
  endIndex: number
): MedDraCoding | null {
  const dict = getMedDraDictionary(subscriberId);
  if (!dict) return null;

  const lowerTerm = verbatimTerm.toLowerCase().trim();

  // Step 1: Try exact match on LLT first (most specific per PTC)
  let bestMatch: MedDraCoding | null = null;

  // Check exact LLT match
  const exactLLT = dict.llt.get(lowerTerm);
  if (exactLLT && exactLLT.length > 0) {
    const lltEntry = exactLLT[0]; // Take first match
    const currency = dict.currency.get(lltEntry.code) || 'Y';

    // Resolve hierarchy: LLT -> PT -> HLT -> HLGT -> SOC
    const ptCode = dict.hierarchy.lltToPt.get(lltEntry.code.toLowerCase())?.[0] || lltEntry.code;
    const ptEntries = dict.pt.get(ptCode.toLowerCase());
    const ptEntry = ptEntries?.[0] || { code: ptCode, term: ptCode, currency: 'Y' };

    const hltCode = dict.hierarchy.ptToHlt.get(ptEntry.code.toLowerCase())?.[0] || ptEntry.code;
    const hltEntries = dict.hlt.get(hltCode.toLowerCase());
    const hltEntry = hltEntries?.[0] || { code: hltCode, term: hltCode, currency: 'Y' };

    const hlgtCode = dict.hierarchy.hltToHlgt.get(hltEntry.code.toLowerCase())?.[0] || hltEntry.code;
    const hlgtEntries = dict.hlgt.get(hlgtCode.toLowerCase());
    const hlgtEntry = hlgtEntries?.[0] || { code: hlgtCode, term: hlgtCode, currency: 'Y' };

    const socCode = dict.hierarchy.hlgtToSoc.get(hlgtEntry.code.toLowerCase())?.[0] || hlgtEntry.code;
    const socEntries = dict.soc.get(socCode.toLowerCase());
    const socEntry = socEntries?.[0] || { code: socCode, term: socCode, currency: 'Y' };

    bestMatch = {
      verbatimTerm,
      llt: { level: 'LLT', code: lltEntry.code, term: lltEntry.term, currency },
      pt: { level: 'PT', code: ptEntry.code, term: ptEntry.term, currency: ptEntry.currency },
      hlt: { level: 'HLT', code: hltEntry.code, term: hltEntry.term, currency: hltEntry.currency },
      hlgt: { level: 'HLGT', code: hlgtEntry.code, term: hlgtEntry.term, currency: hlgtEntry.currency },
      soc: { level: 'SOC', code: socEntry.code, term: socEntry.term, currency: socEntry.currency },
      matchType: 'exact',
      confidenceScore: currency === 'N' ? 70 : 100,
      matchedIndex: startIndex,
      startIndex,
      endIndex,
    };
  }

  // Step 2: If no exact match, try partial/fuzzy matching on LLT and PT
  if (!bestMatch) {
    const partialLLT = findPartialMatch(dict.llt, lowerTerm);
    if (partialLLT) {
      bestMatch = buildCodingFromLLT(partialLLT, dict, verbatimTerm, startIndex, endIndex);
      if (bestMatch) {
        bestMatch.matchType = 'suggested';
        bestMatch.confidenceScore = 75;
      }
    }

    if (!bestMatch) {
      const partialPT = findPartialMatch(dict.pt, lowerTerm);
      if (partialPT) {
        bestMatch = buildCodingFromPT(partialPT, dict, verbatimTerm, startIndex, endIndex);
        if (bestMatch) {
          bestMatch.matchType = 'suggested';
          bestMatch.confidenceScore = 60;
        }
      }
    }
  }

  // Step 3: No match found
  if (!bestMatch) {
    bestMatch = {
      verbatimTerm,
      llt: { level: 'LLT', code: '', term: '', currency: 'Y' },
      pt: { level: 'PT', code: '', term: '', currency: 'Y' },
      hlt: { level: 'HLT', code: '', term: '', currency: 'Y' },
      hlgt: { level: 'HLGT', code: '', term: '', currency: 'Y' },
      soc: { level: 'SOC', code: '', term: '', currency: 'Y' },
      matchType: 'no_match',
      confidenceScore: 0,
      matchedIndex: startIndex,
      startIndex,
      endIndex,
    };
  }

  return bestMatch;
}

function findPartialMatch(
  map: Map<string, MedDraCodeEntry[]>,
  searchTerm: string
): MedDraCodeEntry | null {
  let best: MedDraCodeEntry | null = null;
  let bestScore = 0;

  map.forEach((entries) => {
    entries.forEach((entry) => {
      const termLower = entry.term.toLowerCase();
      if (termLower.includes(searchTerm) || searchTerm.includes(termLower)) {
        // Simple scoring: longer exact substring = higher score
        const score = termLower.length;
        if (score > bestScore) {
          bestScore = score;
          best = entry;
        }
      }
    });
  });

  return best;
}

function buildCodingFromLLT(
  lltEntry: MedDraCodeEntry,
  dict: MedDraDictionary,
  verbatimTerm: string,
  startIndex: number,
  endIndex: number
): MedDraCoding | null {
  const ptCode = dict.hierarchy.lltToPt.get(lltEntry.code.toLowerCase())?.[0] || lltEntry.code;
  const ptEntries = dict.pt.get(ptCode.toLowerCase());
  const ptEntry = ptEntries?.[0] || { code: ptCode, term: ptCode, currency: 'Y' };

  const hltCode = dict.hierarchy.ptToHlt.get(ptEntry.code.toLowerCase())?.[0] || ptEntry.code;
  const hltEntries = dict.hlt.get(hltCode.toLowerCase());
  const hltEntry = hltEntries?.[0] || { code: hltCode, term: hltCode, currency: 'Y' };

  const hlgtCode = dict.hierarchy.hltToHlgt.get(hltEntry.code.toLowerCase())?.[0] || hltEntry.code;
  const hlgtEntries = dict.hlgt.get(hlgtCode.toLowerCase());
  const hlgtEntry = hlgtEntries?.[0] || { code: hlgtCode, term: hlgtCode, currency: 'Y' };

  const socCode = dict.hierarchy.hlgtToSoc.get(hlgtEntry.code.toLowerCase())?.[0] || hlgtEntry.code;
  const socEntries = dict.soc.get(socCode.toLowerCase());
  const socEntry = socEntries?.[0] || { code: socCode, term: socCode, currency: 'Y' };

  return {
    verbatimTerm,
    llt: { level: 'LLT', code: lltEntry.code, term: lltEntry.term, currency: lltEntry.currency },
    pt: { level: 'PT', code: ptEntry.code, term: ptEntry.term, currency: ptEntry.currency },
    hlt: { level: 'HLT', code: hltEntry.code, term: hltEntry.term, currency: hltEntry.currency },
    hlgt: { level: 'HLGT', code: hlgtEntry.code, term: hlgtEntry.term, currency: hlgtEntry.currency },
    soc: { level: 'SOC', code: socEntry.code, term: socEntry.term, currency: socEntry.currency },
    matchType: 'suggested',
    confidenceScore: 75,
    matchedIndex: startIndex,
    startIndex,
    endIndex,
  };
}

function buildCodingFromPT(
  ptEntry: MedDraCodeEntry,
  dict: MedDraDictionary,
  verbatimTerm: string,
  startIndex: number,
  endIndex: number
): MedDraCoding | null {
  const hltCode = dict.hierarchy.ptToHlt.get(ptEntry.code.toLowerCase())?.[0] || ptEntry.code;
  const hltEntries = dict.hlt.get(hltCode.toLowerCase());
  const hltEntry = hltEntries?.[0] || { code: hltCode, term: hltCode, currency: 'Y' };

  const hlgtCode = dict.hierarchy.hltToHlgt.get(hltEntry.code.toLowerCase())?.[0] || hltEntry.code;
  const hlgtEntries = dict.hlgt.get(hlgtCode.toLowerCase());
  const hlgtEntry = hlgtEntries?.[0] || { code: hlgtCode, term: hlgtCode, currency: 'Y' };

  const socCode = dict.hierarchy.hlgtToSoc.get(hlgtEntry.code.toLowerCase())?.[0] || hlgtEntry.code;
  const socEntries = dict.soc.get(socCode.toLowerCase());
  const socEntry = socEntries?.[0] || { code: socCode, term: socCode, currency: 'Y' };

  return {
    verbatimTerm,
    llt: { level: 'LLT', code: '', term: '', currency: 'Y' },
    pt: { level: 'PT', code: ptEntry.code, term: ptEntry.term, currency: ptEntry.currency },
    hlt: { level: 'HLT', code: hltEntry.code, term: hltEntry.term, currency: hltEntry.currency },
    hlgt: { level: 'HLGT', code: hlgtEntry.code, term: hlgtEntry.term, currency: hlgtEntry.currency },
    soc: { level: 'SOC', code: socEntry.code, term: socEntry.term, currency: socEntry.currency },
    matchType: 'suggested',
    confidenceScore: 60,
    matchedIndex: startIndex,
    startIndex,
    endIndex,
  };
}

/**
 * Convert MedDRA coding to export row format
 */
export function codingToExportRow(
  coding: MedDraCoding,
  subscriberId: string,
  version: string,
  category: string = '',
  status: string = 'pending'
): MedDraExportRow {
  return {
    verbatimTerm: coding.verbatimTerm,
    category,
    lltCode: coding.llt.code,
    lltName: coding.llt.term,
    ptCode: coding.pt.code,
    ptName: coding.pt.term,
    hlt: coding.hlt.term,
    hltCode: coding.hlt.code,
    hlgt: coding.hlgt.term,
    hlgtCode: coding.hlgt.code,
    primarySOC: coding.soc.term,
    socCode: coding.soc.code,
    secondarySOCs: coding.secondarySOCs?.map((s: MedDraCodeEntry) => `${s.term} (${s.code})`).join('; '),
    matchType: coding.matchType,
    confidenceScore: coding.confidenceScore,
    status,
    meddraVersion: version,
    subscriberId,
  };
}

/**
 * Export coding results to CSV format
 */
export function exportToCSV(
  rows: MedDraExportRow[],
  subscriberId: string,
  version: string
): string {
  const headers = [
    'Verbatim Term',
    'Category',
    'LLT Code',
    'LLT Name',
    'PT Code',
    'PT Name',
    'HLT',
    'HLT Code',
    'HLGT',
    'HLGT Code',
    'Primary SOC',
    'SOC Code',
    'Secondary SOCs',
    'Match Type',
    'Confidence Score',
    'Status',
    'MedDRA Version',
    'Subscriber ID',
  ];

  const csvRows = [headers.join(',')];

  rows.forEach((row) => {
    const values = [
      `"${row.verbatimTerm.replace(/"/g, '""')}"`,
      `"${row.category}"`,
      `"${row.lltCode}"`,
      `"${row.lltName.replace(/"/g, '""')}"`,
      `"${row.ptCode}"`,
      `"${row.ptName.replace(/"/g, '""')}"`,
      `"${row.hlt.replace(/"/g, '""')}"`,
      `"${row.hltCode}"`,
      `"${row.hlgt.replace(/"/g, '""')}"`,
      `"${row.hlgtCode}"`,
      `"${row.primarySOC.replace(/"/g, '""')}"`,
      `"${row.socCode}"`,
      `"${row.secondarySOCs?.replace(/"/g, '""') || ''}"`,
      `"${row.matchType}"`,
      String(row.confidenceScore),
      `"${row.status}"`,
      `"${row.meddraVersion}"`,
      `"${row.subscriberId}"`,
    ];
    csvRows.push(values.join(','));
  });

  return csvRows.join('\n');
}
