import type { JarvisModelId } from "./jarvis-models";

export interface OutgoingMessage {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

export class ChatStreamError extends Error {}

/** Streams plain-text deltas from /api/chat. */
export async function streamChat(opts: {
  messages: OutgoingMessage[];
  model: JarvisModelId;
  mode?: "chat" | "voice";
  preferVisual?: boolean;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
}): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: opts.messages,
      model: opts.model,
      mode: opts.mode ?? "chat",
      preferVisual: opts.preferVisual ?? false,
    }),
    ...(opts.signal ? { signal: opts.signal } : {}),
  });
  if (!res.ok || !res.body) throw new ChatStreamError("Não foi possível conectar ao JARVIS.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });
    const errAt = pending.indexOf("\u0000ERROR:");
    if (errAt >= 0) {
      if (errAt > 0) opts.onDelta(pending.slice(0, errAt));
      throw new ChatStreamError(pending.slice(errAt + 7));
    }
    opts.onDelta(pending);
    pending = "";
  }
}
