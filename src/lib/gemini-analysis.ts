type Schema = Record<string, unknown>;

/** This adapter only needs the schema vocabulary used by the AdSeeQ analysis routes. */
function conforms(value: unknown, schema: Schema): boolean {
  switch (schema.type) {
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value)) return false;
      const data = value as Record<string, unknown>;
      const properties = (schema.properties ?? {}) as Record<string, Schema>;
      return ((schema.required ?? []) as string[]).every(key => Object.hasOwn(data, key))
        && Object.entries(data).every(([key, child]) => Object.hasOwn(properties, key)
          ? conforms(child, properties[key]) : schema.additionalProperties !== false);
    }
    case "array":
      return Array.isArray(value) && value.length >= Number(schema.minItems ?? 0)
        && value.length <= Number(schema.maxItems ?? Infinity)
        && value.every(child => conforms(child, schema.items as Schema));
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        && value >= Number(schema.minimum ?? -Infinity) && value <= Number(schema.maximum ?? Infinity);
    case "string":
      return typeof value === "string";
    default:
      return false;
  }
}

export function useGeminiAnalysis(): boolean {
  return process.env.ADSEEQ_AI_PROVIDER?.trim().toLowerCase() === "gemini";
}

export async function geminiAnalysis<T>(
  system: string, payload: unknown, schema: Schema, maxTokens: number,
  model = process.env.GEMINI_MODEL?.trim() || "gemini-4-neon"
): Promise<{ data: T; model: string }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_NOT_CONFIGURED");
  if (!/^gemini-[a-z0-9.-]+$/.test(model)) throw new Error("GEMINI_NOT_CONFIGURED");
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 45_000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(payload) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          maxOutputTokens: maxTokens,
          ...(model.startsWith("gemini-4-") ? { thinkingConfig: { thinkingLevel: "low" } } : {})
        }
      }),
      signal: control.signal,
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`GEMINI_HTTP_${response.status}`);
    const body = await response.json() as {
      modelVersion?: string;
      candidates?: Array<{finishReason?: string; content?: {parts?: Array<{text?: string; thought?: boolean}>}}>;
    };
    const candidate = body.candidates?.[0];
    if (!candidate || candidate.finishReason !== "STOP") throw new Error("GEMINI_INCOMPLETE_RESPONSE");
    const raw = candidate.content?.parts?.filter(part => !part.thought).map(part => part.text ?? "").join("");
    if (!raw) throw new Error("GEMINI_INVALID_RESPONSE");
    const data: unknown = JSON.parse(raw);
    if (!conforms(data, schema)) throw new Error("GEMINI_INVALID_RESPONSE");
    const reported = body.modelVersion;
    return { data: data as T, model: typeof reported === "string" && /^gemini-[a-z0-9.-]+$/.test(reported) ? reported : model };
  } catch (error) {
    if (control.signal.aborted) throw new Error("GEMINI_TIMEOUT");
    if (error instanceof SyntaxError) throw new Error("GEMINI_INVALID_RESPONSE");
    if (error instanceof Error && /^GEMINI_(HTTP_\d+|INCOMPLETE_RESPONSE|INVALID_RESPONSE)$/.test(error.message)) throw error;
    throw new Error("GEMINI_UNAVAILABLE");
  } finally {
    clearTimeout(timer);
  }
}
