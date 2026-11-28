import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  loadMedDraFromASCII,
  getMedDraDictionary,
  hasMedDraConnection,
  disconnectMedDra,
  listConnectedSubscribers,
} from '../services/meddraLicenseManager';
import { MedDraLicense, MedDraLicenseForm } from '../../../shared/types';

const router = express.Router();

// Configure multer for ASCII file uploads (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for MedDRA ASCII files
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = [
      '.asc', '.txt', '.csv',
    ];
    const ext = file.originalname.toLowerCase().endsWith('.asc') ||
      file.originalname.toLowerCase().endsWith('.txt') ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (ext) {
      cb(null, true);
    } else {
      cb(new Error('Only ASCII .asc, .txt, or .csv files are allowed'));
    }
  },
});

// License connect request body validation (for API endpoint connections)
const LicenseConnectSchema = z.object({
  subscriberId: z.string().min(1, 'Subscriber ID is required'),
  organizationName: z.string().min(1, 'Organization name is required'),
  version: z.string().min(1, 'MedDRA version is required'),
  connectionType: z.enum(['ascii_upload', 'api_endpoint', 'demo']),
  apiEndpoint: z.string().optional(),
  apiKey: z.string().optional(),
  acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the MSSO licensing terms'),
});

type LicenseConnectRequest = z.infer<typeof LicenseConnectSchema>;

// In-memory license metadata (session-based, in production use proper DB)
const licenseMetadata = new Map<string, MedDraLicense>();

/**
 * POST /api/license/connect
 * Connect a MedDRA license via ASCII file upload or API endpoint
 */
router.post('/connect', upload.array('asciiFiles', 20), async (req, res) => {
  try {
    // Parse form fields (submitted as JSON string or form fields)
    const {
      subscriberId,
      organizationName,
      version,
      connectionType,
      apiEndpoint,
      apiKey,
      acceptTerms,
    } = req.body as MedDraLicenseForm;

    // Validate required fields
    if (!subscriberId || !organizationName || !version || !connectionType) {
      return res.status(400).json({ error: 'Missing required fields: subscriberId, organizationName, version, connectionType' });
    }

    if (!acceptTerms) {
      return res.status(400).json({ error: 'You must accept the MSSO licensing terms' });
    }

    if (connectionType === 'ascii_upload') {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'ASCII files are required for ascii_upload connection type' });
      }

      // Build files map from uploaded buffers
      const filesMap: { [key: string]: string } = {};
      files.forEach((file) => {
        filesMap[file.originalname] = file.buffer.toString('utf-8');
      });

      // Load MedDRA dictionary from ASCII files
      const dict = loadMedDraFromASCII(subscriberId, version, filesMap);

      // Store license metadata
      const license: MedDraLicense = {
        id: `license-${subscriberId}-${Date.now()}`,
        subscriberId,
        organizationName,
        version,
        connectionType: 'ascii_upload',
        connectedAt: new Date().toISOString(),
        isValid: true,
        fileNames: files.map((f) => f.originalname),
        termsCount: dict.llt.size + dict.pt.size + dict.hlt.size + dict.hlgt.size + dict.soc.size,
      };
      licenseMetadata.set(subscriberId, license);

      return res.json({
        success: true,
        message: 'MedDRA license connected successfully via ASCII upload',
        license,
        stats: {
          lltTerms: dict.llt.size,
          ptTerms: dict.pt.size,
          hltTerms: dict.hlt.size,
          hlgtTerms: dict.hlgt.size,
          socTerms: dict.soc.size,
          fileCount: dict.fileCount,
        },
      });
    }

    if (connectionType === 'api_endpoint') {
      if (!apiEndpoint) {
        return res.status(400).json({ error: 'API endpoint is required for api_endpoint connection type' });
      }

      // Store license metadata (API connection - dictionary loaded lazily via API calls)
      const license: MedDraLicense = {
        id: `license-${subscriberId}-${Date.now()}`,
        subscriberId,
        organizationName,
        version,
        connectionType: 'api_endpoint',
        apiEndpoint,
        apiKey,
        connectedAt: new Date().toISOString(),
        isValid: true,
        termsCount: undefined,
      };
      licenseMetadata.set(subscriberId, license);

      return res.json({
        success: true,
        message: 'MedDRA license connected successfully via API endpoint',
        license,
      });
    }

    if (connectionType === 'demo') {
      // Demo mode - clearly labeled as sample data, NOT official MedDRA
      const license: MedDraLicense = {
        id: `license-demo-${subscriberId}-${Date.now()}`,
        subscriberId,
        organizationName,
        version: 'demo-v28.0',
        connectionType: 'demo',
        connectedAt: new Date().toISOString(),
        isValid: true,
        termsCount: 0,
      };
      licenseMetadata.set(subscriberId, license);

      return res.json({
        success: true,
        message: 'Demo mode activated - using sample MedDRA data (NOT official MedDRA)',
        license,
        warning: 'This demo data is for evaluation only. Not official MedDRA terminology. Do not use for regulatory submissions.',
      });
    }

    return res.status(400).json({ error: 'Invalid connection type' });
  } catch (error) {
    console.error('License connect error:', error);
    res.status(500).json({ error: 'Failed to connect MedDRA license' });
  }
});

/**
 * GET /api/license/status
 * Check if a MedDRA license is connected for the given subscriber
 */
router.get('/status', (req, res) => {
  const { subscriberId } = req.query;

  if (!subscriberId || typeof subscriberId !== 'string') {
    return res.status(400).json({ error: 'subscriberId query parameter is required' });
  }

  const connected = hasMedDraConnection(subscriberId);
  const license = licenseMetadata.get(subscriberId);
  const dict = connected ? getMedDraDictionary(subscriberId) : null;

  res.json({
    connected,
    subscriberId,
    license: license || null,
    stats: dict ? {
      lltTerms: dict.llt.size,
      ptTerms: dict.pt.size,
      hltTerms: dict.hlt.size,
      hlgtTerms: dict.hlgt.size,
      socTerms: dict.soc.size,
      loadedAt: dict.loadedAt,
      fileCount: dict.fileCount,
    } : null,
  });
});

/**
 * POST /api/license/disconnect
 * Disconnect / switch MedDRA license
 */
router.post('/disconnect', (req, res) => {
  const { subscriberId } = req.body as { subscriberId?: string };

  if (!subscriberId) {
    return res.status(400).json({ error: 'subscriberId is required' });
  }

  const wasConnected = disconnectMedDra(subscriberId);
  licenseMetadata.delete(subscriberId);

  res.json({
    success: wasConnected,
    message: wasConnected ? 'MedDRA license disconnected' : 'No active license found',
  });
});

/**
 * GET /api/license/subscribers
 * List all connected subscribers (admin debugging)
 */
router.get('/subscribers', (_req, res) => {
  const subscribers = listConnectedSubscribers().map((subId) => ({
    subscriberId: subId,
    license: licenseMetadata.get(subId) || null,
  }));
  res.json({ subscribers, count: subscribers.length });
});

export { router as licenseRoutes };
