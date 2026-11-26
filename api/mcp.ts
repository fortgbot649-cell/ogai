import type { VercelRequest, VercelResponse } from "@vercel/node";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const VOICES = ["Kore", "Puck", "Charon", "Fenrir", "Aoede", "Zephyr", "Leda", "Orus"] as const;
const MODEL = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";

function createServer() {
  const server = new McpServer({ name: "ogai-mcp", version: "1.0.0" });
  server.tool("ogai_get_voices", "List voices available in OgAI Gemini TTS.", {}, async () => ({
    content: [{ type: "text", text: JSON.stringify({ model: MODEL, voices: VOICES }, null, 2) }]
  }));

  server.tool(
    "ogai_generate_tts",
    "Generate speech audio using OgAI's Gemini TTS model.",
    {
      text: z.string().min(1).max(5000).describe("Text to speak"),
      voice: z.enum(VOICES).default("Kore"),
      style: z.string().max(500).optional().describe("Optional speaking style instructions")
    },
    async ({ text, voice, style }) => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("GEMINI_API_KEY is not configured on the server.");
      const prompt = style ? `${style}\n\n${text}` : text;
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          model: MODEL,
          input: prompt,
          response_format: { type: "audio", audio: { voice } }
        })
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Gemini TTS error (${response.status}): ${detail.slice(0, 1200)}`);
      }
      const data = await response.json() as any;
      const audio = data.output?.find((item: any) => item.type === "audio" || item.audio)?.audio
        ?? data.output_audio
        ?? data.audio;
      if (!audio) throw new Error("Gemini response did not contain audio output.");
      const audioBytes = typeof audio === "string" ? Buffer.from(audio, "base64") : Buffer.from(audio.data || "", "base64");
      if (!audioBytes.length) throw new Error("Gemini returned empty audio.");
      return {
        content: [
          { type: "text", text: JSON.stringify({ model: MODEL, voice, format: "audio/wav", bytes: audioBytes.length }) },
          { type: "audio", data: audioBytes.toString("base64"), mimeType: "audio/wav" }
        ]
      };
    }
  );
  return server;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const secret = process.env.MCP_SHARED_SECRET;
  if (!secret) return res.status(500).json({ error: "MCP_SHARED_SECRET is not configured." });
  if (req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("OgAI MCP request failed:", error);
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed." });
  } finally {
    await transport.close();
    await server.close();
  }
}
