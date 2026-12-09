import { z } from "zod";

export class LLMError extends Error {
  public readonly statusCode: number;
  public readonly isRetryable: boolean;

  constructor(message: string, statusCode = 500, isRetryable = false) {
    super(message);
    this.name = "LLMError";
    this.statusCode = statusCode;
    this.isRetryable = isRetryable;
  }
}

interface LLMConfig {
  provider: "gemini" | "openai" | "anthropic";
  model: string;
  apiKey: string;
}

function getLLMConfig(): LLMConfig {
  const rawProvider = (process.env.LLM_PROVIDER || "gemini").toLowerCase().trim();
  const provider: LLMConfig["provider"] =
    rawProvider === "openai" || rawProvider === "anthropic"
      ? rawProvider
      : "gemini";

  const defaultModels: Record<LLMConfig["provider"], string> = {
    gemini: "gemini-3.5-flash-lite",
    openai: "gpt-4o-mini",
    anthropic: "claude-3-5-haiku-latest",
  };

  const model = process.env.LLM_MODEL?.trim() || defaultModels[provider];
  const apiKey = process.env.LLM_API_KEY?.trim() || "";

  if (!apiKey || apiKey === "your_api_key_here") {
    throw new LLMError(
      "LLM_API_KEY is not configured. Add your API key to .env.local to run the agent pipeline.",
      503,
      false
    );
  }

  return { provider, model, apiKey };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callProviderRaw(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string,
  temperature: number,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (config.provider === "gemini") {
      const normalizedModel = config.model.replace(/^models\//i, "");
      const candidateModels = Array.from(
        new Set([
          normalizedModel,
          "gemini-3.5-flash-lite",
          "gemini-3.5-flash",
          "gemini-flash-latest",
        ])
      );

      let lastStatus = 404;
      let lastDetail = "";
      for (const modelName of candidateModels) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelName
        )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        });

        if (!res.ok) {
          const detail = await readProviderErrorMessage(res);
          console.error(
            `[LLM] Gemini HTTP ${res.status} (model=${modelName}): ${detail}`
          );
          if (res.status === 404) {
            lastStatus = 404;
            lastDetail = detail;
            continue;
          }
          handleHttpError(res.status, "Gemini", modelName, detail);
        }

        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          throw new LLMError("Gemini returned an empty response.", 502, true);
        }
        return text;
      }

      handleHttpError(lastStatus, "Gemini", normalizedModel, lastDetail);
    }

    if (config.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model,
          temperature,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!res.ok) {
        const detail = await readProviderErrorMessage(res);
        console.error(
          `[LLM] OpenAI HTTP ${res.status} (model=${config.model}): ${detail}`
        );
        handleHttpError(res.status, "OpenAI", config.model, detail);
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content;
      if (!text) {
        throw new LLMError("OpenAI returned an empty response.", 502, true);
      }
      return text;
    }

    // Anthropic
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        max_tokens: 4096,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const detail = await readProviderErrorMessage(res);
      console.error(
        `[LLM] Anthropic HTTP ${res.status} (model=${config.model}): ${detail}`
      );
      handleHttpError(res.status, "Anthropic", config.model, detail);
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) {
      throw new LLMError("Anthropic returned an empty response.", 502, true);
    }
    return text;
  } catch (err) {
    if (err instanceof LLMError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new LLMError(
        "The AI provider took too long to respond. Please try again.",
        504,
        true
      );
    }
    throw new LLMError(
      "Could not reach the AI provider. Check your network connection and try again.",
      502,
      true
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readProviderErrorMessage(res: Response): Promise<string> {
  try {
    const raw = await res.text();
    const parsed = JSON.parse(raw) as {
      error?: { message?: string };
      message?: string;
    };
    return (
      parsed.error?.message ||
      parsed.message ||
      raw.slice(0, 200) ||
      res.statusText
    );
  } catch {
    return res.statusText || "Unknown provider error";
  }
}

function handleHttpError(
  status: number,
  providerName: string,
  modelName?: string,
  detail?: string
): never {
  const detailSuffix = detail ? ` (${detail})` : "";
  if (status === 404) {
    throw new LLMError(
      `${providerName} model "${modelName ?? "unknown"}" was not found (404). Update LLM_MODEL in .env.local (e.g. gemini-3.5-flash-lite).${detailSuffix}`,
      404,
      false
    );
  }
  if (status === 429) {
    throw new LLMError(
      `${providerName} rate limit reached. Please wait a few seconds and try again.`,
      429,
      true
    );
  }
  if (status === 401 || status === 403) {
    throw new LLMError(
      `${providerName} rejected the API key. Check LLM_API_KEY in your environment.`,
      401,
      false
    );
  }
  if (status >= 500) {
    throw new LLMError(
      `${providerName} is temporarily unavailable (${status}). Please try again.`,
      503,
      true
    );
  }
  throw new LLMError(
    `${providerName} request failed with status ${status}${detailSuffix}.`,
    502,
    false
  );
}

export async function generateStructuredJson<T>({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.4,
  timeoutMs = 35000,
}: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T, z.ZodTypeDef, any>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  const config = getLLMConfig();
  let lastError = "Invalid JSON";

  for (let attempt = 0; attempt < 2; attempt++) {
    const promptForAttempt =
      attempt === 0
        ? userPrompt
        : `${userPrompt}\n\nPREVIOUS RESPONSE WAS INVALID (${lastError}). Fix the structure and return ONLY valid JSON matching the exact schema.`;

    const rawText = await callProviderRaw(
      config,
      systemPrompt,
      promptForAttempt,
      attempt === 0 ? temperature : 0.2,
      timeoutMs
    );

    const jsonText = extractJsonText(rawText);
    try {
      const parsed: unknown = JSON.parse(jsonText);
      const result = schema.safeParse(parsed);
      if (result.success) {
        return result.data;
      }
      lastError = result.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch {
      lastError = "Malformed JSON syntax";
    }
  }

  throw new LLMError(
    `AI returned invalid structured data after retry (${lastError}). Please regenerate.`,
    502,
    true
  );
}
