import Anthropic from "@anthropic-ai/sdk";

// Singleton Anthropic client
let _client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY environment variable is required");
    }
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

// Model constants — Haiku for volume, Sonnet for quality
export const MODELS = {
  HAIKU: "claude-haiku-4-5-20251001",
  SONNET: "claude-sonnet-4-6",
} as const;

// Helper: call LLM with retry logic
export async function callLLM({
  model,
  system,
  prompt,
  maxTokens = 4096,
  retries = 3,
}: {
  model: string;
  system: string;
  prompt: string;
  maxTokens?: number;
  retries?: number;
}): Promise<string> {
  const client = getAnthropicClient();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: prompt }],
      });

      const content = response.content[0];
      if (content.type !== "text") {
        throw new Error("Unexpected response type from Claude");
      }

      return content.text;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < retries - 1) {
        // Exponential backoff: 1s, 2s, 4s
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError ?? new Error("LLM call failed after retries");
}

// Parse JSON from LLM response safely
// Handles: plain JSON, ```json ... ```, text before/after JSON, trailing commentary
export function parseJsonResponse<T>(text: string): T {
  let cleaned = text.trim();

  // 1. Extract content from inside a code fence if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  // 2. Locate the start of the outermost JSON object or array
  const objStart = cleaned.indexOf("{");
  const arrStart = cleaned.indexOf("[");
  let start = -1;
  if (objStart >= 0 && arrStart >= 0) start = Math.min(objStart, arrStart);
  else if (objStart >= 0) start = objStart;
  else if (arrStart >= 0) start = arrStart;

  if (start > 0) cleaned = cleaned.slice(start);

  // 3. Find the matching closing bracket using a depth counter
  //    (handles any trailing text / commentary after the JSON)
  if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
    const open = cleaned[0] === "{" ? "{" : "[";
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escape = false;
    let end = -1;

    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (escape) { escape = false; continue; }
      if (ch === "\\" && inString) { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === open) depth++;
      if (ch === close) { depth--; if (depth === 0) { end = i; break; } }
    }

    if (end >= 0) cleaned = cleaned.slice(0, end + 1);
  }

  return JSON.parse(cleaned) as T;
}
