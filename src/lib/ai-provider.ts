import { geminiAnalysis, useGeminiAnalysis } from "./gemini-analysis";

// Explicit Gemini selection never sends data to a second provider. The default
// path retains the existing OpenAI-first behavior and local framework fallback.

export type StructuredAiResult<T> = {
  data: T;
  provider: "openai" | "gemini";
  model: string;
};

export async function callStructuredAi<T>(params: {
  system: string;
  payload: unknown;
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<StructuredAiResult<T> | null> {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const maxTokens = params.maxTokens ?? 2600;

  if (useGeminiAnalysis()) {
    try {
      const result = await geminiAnalysis<T>(params.system, params.payload, params.schema, maxTokens);
      return { ...result, provider: "gemini" };
    } catch {
      // Keep the visible framework fallback; do not silently send to a second provider.
      return null;
    }
  }

  if (openAiKey) {
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-5";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { authorization: `Bearer ${openAiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          input: [
            { role: "system", content: [{ type: "input_text", text: params.system }] },
            { role: "user", content: [{ type: "input_text", text: JSON.stringify(params.payload) }] }
          ],
          text: { format: { type: "json_schema", name: params.schemaName, strict: true, schema: params.schema } },
          reasoning: { effort: "minimal" },
          max_output_tokens: maxTokens
        }),
        signal: controller.signal,
        cache: "no-store"
      });
      if (response.ok) {
        const body = await response.json() as { output_text?: string; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
        const text = body.output_text || body.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
        if (text) return { data: JSON.parse(text) as T, provider: "openai", model };
      }
    } catch {
      // Fall through to Gemini or null
    } finally {
      clearTimeout(timer);
    }
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
      const result = await geminiAnalysis<T>(params.system, params.payload, params.schema, maxTokens, model);
      return { ...result, provider: "gemini" };
    } catch {
      // Fallback cleanly to deterministic layer.
    }
  }

  return null;
}
