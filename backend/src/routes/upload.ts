import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// Temporary upload directory
const UPLOAD_DIR = path.join(__dirname, '../../temp_uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// POST /api/upload - Upload a medical report
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { file } = req;
    const fileExtension = file.originalname.split('.').pop()?.toLowerCase();

    // Save file temporarily (in production, process immediately and delete)
    const tempPath = path.join(UPLOAD_DIR, `${Date.now()}_${file.originalname}`);
    fs.writeFileSync(tempPath, file.buffer);

    // Return file info - actual text extraction happens in analysis route
    res.json({
      fileId: path.basename(tempPath),
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      fileType: fileExtension,
      message: 'File uploaded successfully. Use /api/analysis to extract text.',
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

export { router as uploadRoutes };