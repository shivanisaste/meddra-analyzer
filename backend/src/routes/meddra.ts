import express from 'express';
import {
  getMedDraDictionary,
  hasMedDraConnection,
  resolveTermAgainstMedDra,
  exportToCSV,
} from '../services/meddraLicenseManager';
import { MedDraCodeEntry, MedDraExportRow } from '../../../shared/types';

const router = express.Router();

// GET /api/meddra/search - Search MedDRA terms in user's connected dictionary
router.get('/search', (req, res) => {
  const { term, subscriberId, level, exactOnly } = req.query;

  if (!subscriberId || typeof subscriberId !== 'string') {
    return res.status(400).json({ error: 'subscriberId query parameter is required' });
  }

  if (!hasMedDraConnection(subscriberId)) {
    return res.status(401).json({
      error: 'No MedDRA license connected',
      message: 'Please connect your MedDRA license before searching',
    });
  }

  if (!term || typeof term !== 'string') {
    return res.status(400).json({ error: 'term query parameter is required' });
  }

  const dict = getMedDraDictionary(subscriberId);
  if (!dict) {
    return res.status(500).json({ error: 'MedDRA dictionary not found' });
  }

  const searchTerm = term.toLowerCase().trim();
  const levelFilter = level as 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC' | undefined;
  const exact = exactOnly === 'true';

  const levelMaps: Record<string, Map<string, MedDraCodeEntry[]>> = {
    LLT: dict.llt,
    PT: dict.pt,
    HLT: dict.hlt,
    HLGT: dict.hlgt,
    SOC: dict.soc,
  };

  let results: MedDraCodeEntry[] = [];

  if (levelFilter && levelMaps[levelFilter]) {
    // Search within specific level
    const map = levelMaps[levelFilter];
    map.forEach((entries) => {
      entries.forEach((entry) => {
        const matches = exact
          ? entry.term.toLowerCase() === searchTerm
          : entry.term.toLowerCase().includes(searchTerm);
        if (matches) results.push(entry);
      });
    });
  } else {
    // Search all levels
    Object.values(levelMaps).forEach((map) => {
      map.forEach((entries) => {
        entries.forEach((entry) => {
          if (entry.term.toLowerCase().includes(searchTerm)) {
            results.push(entry);
          }
        });
      });
    });
  }

  // Sort exact matches first
  results.sort((a, b) => {
    const aExact = a.term.toLowerCase() === searchTerm;
    const bExact = b.term.toLowerCase() === searchTerm;
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;
    return 0;
  });

  const limitedResults = results.slice(0, 50);

  res.json({
    results: limitedResults,
    totalMatches: results.length,
    subscriberId,
    version: dict.version,
  });
});

// GET /api/meddra/term/:code - Get term details by code
router.get('/term/:code', (req, res) => {
  const { code } = req.params;
  const { subscriberId } = req.query;

  if (!subscriberId || typeof subscriberId !== 'string') {
    return res.status(400).json({ error: 'subscriberId query parameter is required' });
  }

  if (!hasMedDraConnection(subscriberId)) {
    return res.status(401).json({
      error: 'No MedDRA license connected',
      message: 'Please connect your MedDRA license before querying terms',
    });
  }

  const dict = getMedDraDictionary(subscriberId);
  if (!dict) {
    return res.status(500).json({ error: 'MedDRA dictionary not found' });
  }

  const codeLower = code.toLowerCase();
  let found: MedDraCodeEntry | null = null;
  let foundLevel: 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC' | null = null;

  // Search all levels for the code
  const levelMaps: Record<string, { map: Map<string, MedDraCodeEntry[]>; level: 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC' }> = {
    LLT: { map: dict.llt, level: 'LLT' },
    PT: { map: dict.pt, level: 'PT' },
    HLT: { map: dict.hlt, level: 'HLT' },
    HLGT: { map: dict.hlgt, level: 'HLGT' },
    SOC: { map: dict.soc, level: 'SOC' },
  };

  for (const [, { map, level }] of Object.entries(levelMaps)) {
    const entries = map.get(codeLower);
    if (entries && entries.length > 0) {
      found = entries[0];
      foundLevel = level as 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC';
      break;
    }
  }

  if (!found) {
    return res.status(404).json({ error: `Term with code ${code} not found` });
  }

  res.json({
    code: found.code,
    term: found.term,
    level: foundLevel,
    currency: found.currency,
    subscriberId,
    version: dict.version,
  });
});

// POST /api/meddra/resolve - Resolve a verbatim term against user's MedDRA dictionary (ICH PTC)
router.post('/resolve', (req, res) => {
  const { verbatimTerm, subscriberId, startIndex, endIndex } = req.body as {
    verbatimTerm?: string;
    subscriberId?: string;
    startIndex?: number;
    endIndex?: number;
  };

  if (!subscriberId) {
    return res.status(400).json({ error: 'subscriberId is required' });
  }

  if (!hasMedDraConnection(subscriberId)) {
    return res.status(401).json({
      error: 'No MedDRA license connected',
      message: 'Please connect your MedDRA license before resolving terms',
    });
  }

  if (!verbatimTerm) {
    return res.status(400).json({ error: 'verbatimTerm is required' });
  }

  const coding = resolveTermAgainstMedDra(
    verbatimTerm,
    subscriberId,
    startIndex || 0,
    endIndex || verbatimTerm.length
  );

  if (!coding) {
    return res.status(500).json({ error: 'Failed to resolve term against MedDRA dictionary' });
  }

  res.json({ coding });
});

/**
 * POST /api/meddra/export - Export coded terms to CSV
 */
router.post('/export', (req, res) => {
  const { rows, subscriberId, version } = req.body as {
    rows: MedDraExportRow[];
    subscriberId: string;
    version: string;
  };

  if (!subscriberId || !version || !rows) {
    return res.status(400).json({ error: 'subscriberId, version, and rows are required' });
  }

  const csv = exportToCSV(rows, subscriberId, version);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="meddra-coding-${subscriberId}-${version}.csv"`);
  res.send(csv);
});

function verbatitermLength(term: string): number {
  return term.length;
}

export { router as meddraRoutes };
