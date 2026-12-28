type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function aiConfigured(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
}

export async function chatJson<T>(messages: ChatMessage[]): Promise<T | null> {
  const xai = process.env.XAI_API_KEY?.trim();
  const openai = process.env.OPENAI_API_KEY?.trim();
  if (!xai && !openai) return null;

  const endpoint = xai ? "https://api.x.ai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions";
  const key = xai || openai || "";
  const model = xai ? "grok-3-mini" : "gpt-4o-mini";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
