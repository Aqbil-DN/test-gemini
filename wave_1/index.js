import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { GoogleGenAI } from '@google/genai';

const app = express();
const upload = multer();
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(express.json());

const generateGeminiContent = async({ prompt, file }) => {
    const parts = [];

    if (prompt && typeof prompt === 'string') {
        parts.push({ text: prompt });
    }

    if (file) {
        parts.push({
            inlineData: {
                data: file.buffer.toString('base64'),
                mimeType: file.mimetype,
            }
        });
    }

    if (parts.length === 0) {
        throw new Error('prompt or file is required');
    }

    return ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: 'user', parts }]
    });
};

app.post('/generate-text', async(req, res) => {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'prompt is required and must be a string' });
    }

    try {
        const response = await generateGeminiContent({ prompt });
        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json(e);
    }
});

app.post('/generate-image', upload.single("image"), async(req, res) => {
    const { prompt } = req.body;
    const image = req.file;

    if (!image) {
        return res.status(400).json({ error: 'image is required' });
    }

    try {
        const response = await generateGeminiContent({ prompt, file: image });
        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json(e);
    }
});

app.post('/generate-from-document', upload.single("document"), async(req, res) => {
    const { prompt } = req.body;
    const document = req.file;

    if (!document) {
        return res.status(400).json({ error: 'document is required' });
    }

    try {
        const response = await generateGeminiContent({
            prompt: prompt || "Tolong buat ringkasan untuk document berikut",
            file: document
        });
        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json(e);
    }
});

app.post('/generate-from-audio', upload.single("audio"), async(req, res) => {
    const { prompt } = req.body;
    const audio = req.file;

    if (!audio) {
        return res.status(400).json({ error: 'audio is required' });
    }

    try {
        const response = await generateGeminiContent({
            prompt: prompt || "Tolong buat transkip dari audio berikut",
            file: audio
        });
        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json(e);
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`)
});