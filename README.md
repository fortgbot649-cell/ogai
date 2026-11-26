# OgAI — Personal AI Studio + Gemini TTS MCP

Gemini API keys are read only by server functions; they are not stored in browser settings.

## Vercel environment variables — values you must provide

Open **Vercel → OgAI Project → Settings → Environment Variables** and add:

| Name | What to enter |
|---|---|
| GEMINI_API_KEY | Your real Google AI Studio API key from https://aistudio.google.com/apikey |
| MCP_SHARED_SECRET | A long random secret you create. Use the same value in the MCP client's Authorization: Bearer ... header. |
| GEMINI_TTS_MODEL | gemini-3.8-flash-tts |

Add variables to Production, Preview, and Development as needed, then redeploy. Never put real keys in GitHub or index.html.

## API routes
- POST /api/chat — Gemini chat proxy; key stays server-side.
- POST /api/tts — website TTS proxy; returns WAV audio as base64 JSON.
- POST /api/mcp — remote MCP endpoint protected by MCP_SHARED_SECRET.

## MCP tools
- ogai_get_voices
- ogai_generate_tts (up to 5,000 characters; Kore, Puck, Charon, Fenrir, Aoede, Zephyr, Leda, Orus)

Endpoint: https://YOUR-VERCEL-DOMAIN/api/mcp
Transport: Streamable HTTP
Header: Authorization: Bearer YOUR_MCP_SHARED_SECRET

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Fill real values in .env.local only for local testing. Never commit .env.local.

## Notes
- Original OgAI HTML is at repository root as index.html.
- Pollinations image key remains in browser settings; this change moves Gemini chat and TTS credentials server-side.
- HyperFrames video creation/rendering is not implemented yet.
