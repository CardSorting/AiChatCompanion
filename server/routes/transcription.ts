import { Router } from 'express';
import multer from 'multer';
import { OpenAI } from 'openai';
import { Readable } from 'stream';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Supported audio formats by OpenAI Whisper API
const SUPPORTED_FORMATS = ['audio/mp3', 'audio/mp4', 'audio/mpeg', 'audio/mpga', 'audio/m4a', 'audio/wav', 'audio/webm'];

router.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    console.log('Starting transcription request...');

    if (!req.file) {
      console.error('No audio file provided');
      return res.status(400).json({ error: 'No audio file provided' });
    }

    console.log('File received:', {
      mimetype: req.file.mimetype,
      size: req.file.size,
    });

    // Check if the file format is supported
    if (!SUPPORTED_FORMATS.includes(req.file.mimetype)) {
      const error = `Unsupported file format: ${req.file.mimetype}. Supported formats are: ${SUPPORTED_FORMATS.join(', ')}`;
      console.error(error);
      return res.status(400).json({ error });
    }

    const buffer = req.file.buffer;
    const stream = Readable.from(buffer);
    const fileExtension = req.file.mimetype.split('/')[1];

    // Add a .path property to the stream to make it compatible with the OpenAI API
    Object.defineProperty(stream, 'path', {
      value: `audio.${fileExtension}`,
    });

    console.log('Sending request to OpenAI Whisper API...');
    const transcription = await openai.audio.transcriptions.create({
      file: stream as any,
      model: "whisper-1",
      response_format: "json",
    });

    console.log('Transcription successful:', transcription);
    res.json({ text: transcription.text });
  } catch (error) {
    console.error('Transcription error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to transcribe audio';
    res.status(500).json({ 
      error: errorMessage,
      details: error instanceof Error ? error.stack : undefined
    });
  }
});

export default router;