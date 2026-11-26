# OgAI — Gemini TTS MCP for Vercel

This repository contains a Vercel Node.js function exposing OgAI Gemini TTS as a remote MCP server.

## Tools
- `ogai_get_voices`: returns the supported voice list.
- `ogai_generate_tts`: generates speech and returns audio content.

## Deploy
1. Import this repository into Vercel.
2. Add Environment Variables:
   - `GEMINI_API_KEY`: your Google AI Studio / Gemini API key.
   - `MCP_SHARED_SECRET`: a long random bearer secret.
   - `GEMINI_TTS_MODEL`: optional; defaults to `gemini-3.8-flash-tts`.
3. Deploy. The MCP endpoint is `https://YOUR-VERCEL-DOMAIN/api/mcp`.
4. Configure your MCP client with Streamable HTTP and header `Authorization: Bearer YOUR_MCP_SHARED_SECRET`.

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Important
- Never commit real API keys or secrets.
- The original OgAI front-end HTML must be placed at the repository root as `index.html` before frontend deployment. The previous HTML upload was not available to this GitHub write operation, so the current `index.html` is a placeholder. Keep any newer production copy instead.
- This starter exposes Gemini TTS through MCP; HyperFrames video authoring/rendering is not implemented in this commit.
- The browser-side TTS integration has not yet been migrated to a server endpoint. Remove any API key stored in browser localStorage and route browser TTS through a protected server endpoint before making the site public.
