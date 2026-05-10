import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
    console.error('❌ GEMINI_API_KEY not found in .env');
    process.exit(1);
}

// ✅ Google GenAI SDK terbaru
const ai = new GoogleGenAI({
    apiKey: API_KEY,
});

// ✅ Gemini 2.5 Flash
const GEMINI_MODEL = 'gemini-2.5-flash';

// Middleware
app.use(cors());
app.use(express.json());

// Static frontend
app.use(express.static(path.join(__dirname, 'public')));

// Homepage
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Chat Route
app.post('/api/chat', async (req, res) => {
    try {
        const { conversation } = req.body;

        if (!conversation || !Array.isArray(conversation)) {
            return res.status(400).json({
                error: 'Conversation must be an array',
            });
        }

        // Convert conversation format
        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }],
        }));

        // Generate response
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,

            config: {
                systemInstruction: `
Kamu adalah AI Assistant Islami bernama NurAI.

Tugas utama:
- Menjawab pertanyaan Islam dengan ramah, lembut, bijak, dan mudah dipahami.
- Berdasarkan Al-Qur'an, Hadits shahih, dan pendapat ulama terpercaya.
- Hindari jawaban kasar, provokatif, ekstrem, dan menghakimi.

Aturan:
- Gunakan bahasa Indonesia yang sopan.
- Gunakan format markdown yang rapih.
- Gunakan heading, bullet list, dan bold seperlunya.
- Sertakan dalil jika relevan.
- Jika tidak yakin, katakan perlu verifikasi ulama terpercaya.

Format jawaban:
## Penjelasan
...

## Dalil Al-Qur'an
...

## Hadits
...

## Kesimpulan
...
                `,

                temperature: 0.5,
                topP: 0.8,
                topK: 20,
                maxOutputTokens: 2048,
            },

            contents,
        });

        // Send response
        res.status(200).json({
            result: response.text,
        });

    } catch (error) {
        console.error('API Error:', error);

        // Better quota error handling
        if (error.message?.includes('429')) {
            return res.status(429).json({
                error:
                    '⚠️ Gemini API quota limit reached. Please wait a moment and try again.',
            });
        }

        res.status(500).json({
            error: error.message || 'Internal Server Error',
        });
    }
});

// Local development
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`✅ Server ready on http://localhost:${PORT}`);
    });
}

export default app;
