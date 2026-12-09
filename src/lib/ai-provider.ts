// Unified structured JSON LLM caller: prefers OpenAI when OPENAI_API_KEY is configured,
// falls back to Gemini REST API when GEMINI_API_KEY is configured, and returns null cleanly
// if neither provider key is configured so deterministic frameworks can run seamlessly.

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

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: params.system }] },
          contents: [{ role: "user", parts: [{ text: JSON.stringify(params.payload) }] }],
          generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: maxTokens
          }
        }),
        signal: controller.signal,
        cache: "no-store"
      });
      if (response.ok) {
        const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { data: JSON.parse(text) as T, provider: "gemini", model };
      }
    } catch {
      // Fallback cleanly to deterministic layer
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}
