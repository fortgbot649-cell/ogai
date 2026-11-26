import type { VercelRequest, VercelResponse } from "@vercel/node";

const MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-latest", "gemini-2.0-flash"] as const;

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

  if (!Array.isArray(body?.contents) || body.contents.length === 0) {
    return res.status(400).json({ error: "Chat xabarlari topilmadi." });
  }
  const payload: Record<string, unknown> = {
    contents: body.contents,
    generationConfig: { temperature: 0.8, maxOutputTokens: 8192 }
  };
  if (typeof body.systemPrompt === "string" && body.systemPrompt.trim()) {
    payload.systemInstruction = { parts: [{ text: body.systemPrompt.slice(0, 6000) }] };
  }

  for (const model of MODELS) {
    try {
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(payload)
      });
      const data = await upstream.json() as any;
      if (upstream.ok) return res.status(200).json({ data, model });
      const message = data?.error?.message || `Gemini API xatosi: HTTP ${upstream.status}`;
      if (upstream.status === 404 && model !== MODELS[MODELS.length - 1]) continue;
      return res.status(upstream.status).json({ error: message });
    } catch (error) {
      console.error("OgAI chat upstream error:", error);
      return res.status(502).json({ error: "Gemini serveriga ulanib bo‘lmadi." });
    }
  }
  return res.status(502).json({ error: "Gemini modellari bilan bog‘lanib bo‘lmadi." });
}
