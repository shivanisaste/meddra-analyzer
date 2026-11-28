import express from 'express';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import sharp from 'sharp';

const router = express.Router();

// POST /api/analysis/extract-text - Extract text from uploaded file
router.post('/extract-text', async (req, res) => {
  try {
    const { buffer, fileType } = req.body;

    if (!buffer || !fileType) {
      return res.status(400).json({ error: 'Missing buffer or fileType' });
    }

    const buf = Buffer.from(buffer, 'base64');
    let text = '';

    switch (fileType) {
      case 'pdf':
        const pdfData = await pdfParse(buf);
        text = pdfData.text;
        break;
      case 'docx':
        const docxResult = await mammoth.extractRawText({ buffer: buf });
        text = docxResult.value;
        break;
      case 'jpg':
      case 'jpeg':
      case 'png': {
        // OCR - in production, use tesseract.js or cloud OCR service
        const metadata = await sharp(buf).metadata();
        text = `[OCR text extraction for image (${metadata.width}x${metadata.height})]\n\nNote: Full OCR requires Tesseract.js or cloud OCR service integration.\n`;
        break;
      }
      default:
        return res.status(400).json({ error: 'Unsupported file type' });
    }

    res.json({ text, characters: text.length });
  } catch (error) {
    console.error('Text extraction error:', error);
    res.status(500).json({ error: 'Failed to extract text' });
  }
});

export { router as analysisRoutes };