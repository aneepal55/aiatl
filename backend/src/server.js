import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const DEFAULT_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
const DEFAULT_MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';
const allowedOrigins = process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean);

app.use(cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
}));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.post('/api/reminders/audio', async (req, res) => {
    const { text, voiceId, modelId, stability, similarityBoost } = req.body || {};

    if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'A text field is required in the request body.' });
    }

    if (!ELEVENLABS_API_KEY) {
        return res.status(500).json({ error: 'Missing ELEVENLABS_API_KEY environment variable.' });
    }

    const targetVoiceId = voiceId || DEFAULT_VOICE_ID;
    const targetModelId = modelId || DEFAULT_MODEL_ID;

    try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'xi-api-key': ELEVENLABS_API_KEY,
            },
            body: JSON.stringify({
                text,
                model_id: targetModelId,
                voice_settings: {
                    stability: typeof stability === 'number' ? stability : 0.5,
                    similarity_boost: typeof similarityBoost === 'number' ? similarityBoost : 0.75,
                },
            }),
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            console.error('ElevenLabs API error', response.status, errorBody);
            return res.status(response.status).json({
                error: 'Failed to synthesize speech with ElevenLabs.',
                details: errorBody,
            });
        }

        const arrayBuffer = await response.arrayBuffer();
        const base64Audio = Buffer.from(arrayBuffer).toString('base64');

        res.json({
            audioContent: `data:audio/mpeg;base64,${base64Audio}`,
            voiceId: targetVoiceId,
            modelId: targetModelId,
        });
    } catch (error) {
        console.error('Unexpected error calling ElevenLabs', error);
        res.status(500).json({ error: 'Unexpected error synthesizing speech.' });
    }
});

app.listen(PORT, () => {
    console.log(`Reminder audio backend running on port ${PORT}`);
});
