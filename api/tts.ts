import type { VercelRequest, VercelResponse } from "@vercel/node";

const VOICES = ["Kore", "Puck", "Charon", "Fenrir", "Aoede", "Zephyr", "Leda", "Orus"] as const;
const MODEL = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";

function sameOrigin(req: VercelRequest) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; }
  catch { return false; }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: "Cross-origin request blocked." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Vercel sozlamalarida GEMINI_API_KEY kiritilmagan." });

  let body: any;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: "Noto‘g‘ri JSON so‘rovi." }); }
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const voice = VOICES.includes(body?.voice) ? body.voice : "Kore";
  const style = typeof body?.style === "string" ? body.style.trim().slice(0, 500) : "";
  if (!text || text.length > 5000) {
    return res.status(400).json({ error: "Matn 1–5000 belgi oralig‘ida bo‘lishi kerak." });
  }

  const content: Record<string, unknown> = { type: "text", text };
  if (style) content.annotations = [{ type: "speech_metadata", style }];

  try {
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        model: MODEL,
        input: [{ type: "user_input", content: [content] }],
        response_format: { type: "audio" },
        generation_config: { speech_config: [{ voice }] }
      })
    });
    const result = await upstream.json() as any;
    if (!upstream.ok) {
      const message = result?.error?.message || `Gemini API xatosi: HTTP ${upstream.status}`;
      return res.status(upstream.status).json({ error: message });
    }
    const audio = result?.output_audio?.data;
    if (typeof audio !== "string" || !audio.length) {
      return res.status(502).json({ error: "Gemini audio qaytarmadi." });
    }
    return res.status(200).json({
      audio,
      mimeType: result?.output_audio?.mime_type || "audio/wav",
      model: MODEL,
      voice
    });
  } catch (error) {
    console.error("OgAI TTS error:", error);
    return res.status(502).json({ error: "Gemini TTS bilan bog‘lanib bo‘lmadi." });
  }
}
