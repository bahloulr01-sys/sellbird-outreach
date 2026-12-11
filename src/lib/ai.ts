import type { AIProvider } from "./types";

export interface AIResult {
  ok: boolean;
  text: string;
  error?: string;
}

/** Returns the first connected AI provider from the DB. */
export function getConnectedProvider(providers: AIProvider[]): AIProvider | null {
  const p = providers.find((a) => a.status === "connected" && a.apiKey);
  return p ?? null;
}

/** Single real call to the configured provider. Uses each vendor's chat API directly. */
export async function callAI(
  provider: AIProvider,
  prompt: string,
  opts?: { system?: string; maxTokens?: number; json?: boolean }
): Promise<AIResult> {
  const maxTokens = opts?.maxTokens ?? 1600;
  const system = opts?.system;
  try {
    if (provider.key === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": provider.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: provider.model || "claude-sonnet-4-5",
          max_tokens: maxTokens,
          ...(system ? { system } : {}),
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return { ok: false, text: "", error: `Anthropic ${res.status}: ${(await res.text()).slice(0, 200)}` };
      const data = await res.json();
      return { ok: true, text: (data.content?.[0]?.text ?? "").trim() };
    }

    if (provider.key === "gemini") {
      const model = provider.model || "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: system ? `${system}\n\n${prompt}` : prompt }] }],
            generationConfig: { maxOutputTokens: maxTokens },
          }),
        }
      );
      if (!res.ok) return { ok: false, text: "", error: `Gemini ${res.status}: ${(await res.text()).slice(0, 200)}` };
      const data = await res.json();
      return { ok: true, text: (data.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim() };
    }

    // openai + any OpenAI-compatible custom endpoint
    const url =
      provider.key === "custom" && provider.baseUrl
        ? `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`
        : "https://api.openai.com/v1/chat/completions";
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model || "gpt-4o",
        max_tokens: maxTokens,
        ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) return { ok: false, text: "", error: `${provider.name} ${res.status}: ${(await res.text()).slice(0, 200)}` };
    const data = await res.json();
    return { ok: true, text: (data.choices?.[0]?.message?.content ?? "").trim() };
  } catch (e: unknown) {
    return { ok: false, text: "", error: e instanceof Error ? e.message : "Unknown AI error" };
  }
}

/** Real connection test: asks the model to reply with the single word "pong". */
export async function testProvider(provider: AIProvider): Promise<AIResult> {
  return callAI(provider, 'Reply with exactly one word: pong', { maxTokens: 10 });
}

/** Extract the first JSON object from an LLM reply (tolerates code fences). */
export function parseJSON<T>(text: string): T | null {
  const cleaned = text.replace(/```(?:json)?/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
