import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ChatStreamError, streamChat, type OutgoingMessage } from "./chat-client";
import { DEFAULT_MODEL, isJarvisModel, type JarvisModelId } from "./jarvis-models";

export interface Attachment {
  name: string;
  mediaType: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  attachments?: Attachment[];
  error?: string;
}

export interface Thread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  source: "chat" | "voice";
  messages: ChatMessage[];
}

export type ThreadStatus = "ready" | "submitted" | "streaming" | "error";

export interface SendOptions {
  /** text-file contents appended to the prompt sent to the model (not stored) */
  extraContext?: string;
  images?: string[];
  attachments?: Attachment[];
  preferVisual?: boolean;
  mode?: "chat" | "voice";
}

interface JarvisState {
  hydrated: boolean;
  threads: Thread[];
  model: JarvisModelId;
  orbSpeed: number;
  orbSparkles: boolean;
  status: Record<string, ThreadStatus>;
  pending: Record<string, { text: string; options: SendOptions } | undefined>;

  setModel: (m: JarvisModelId) => void;
  setOrbSpeed: (v: number) => void;
  setOrbSparkles: (v: boolean) => void;
  createThread: (source?: Thread["source"]) => string;
  renameThread: (id: string, title: string) => void;
  deleteThread: (id: string) => void;
  queueMessage: (id: string, text: string, options: SendOptions) => void;
  takePending: (id: string) => { text: string; options: SendOptions } | undefined;
  sendMessage: (id: string, text: string, options?: SendOptions) => Promise<string | null>;
  regenerate: (id: string) => Promise<void>;
  stop: (id: string) => void;
}

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
const controllers = new Map<string, AbortController>();

export function titleFrom(text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return "Nova conversa";
  return t.length > 48 ? `${t.slice(0, 48)}…` : t;
}

export const useJarvis = create<JarvisState>()(
  persist(
    (set, get) => {
      const patchThread = (id: string, fn: (t: Thread) => Thread) =>
        set((s) => ({ threads: s.threads.map((t) => (t.id === id ? fn(t) : t)) }));

      const runAssistant = async (threadId: string, history: ChatMessage[], options: SendOptions, lastExtras?: { images?: string[]; extraContext?: string }) => {
        const assistant: ChatMessage = { id: uid(), role: "assistant", content: "", createdAt: Date.now() };
        patchThread(threadId, (t) => ({ ...t, messages: [...t.messages, assistant], updatedAt: Date.now() }));
        set((s) => ({ status: { ...s.status, [threadId]: "submitted" } }));
        const controller = new AbortController();
        controllers.set(threadId, controller);
        const outgoing: OutgoingMessage[] = history
          .filter((m) => !m.error && m.content.trim().length > 0)
          .slice(-30)
          .map((m) => ({ role: m.role, content: m.content }));
        const last = outgoing[outgoing.length - 1];
        if (last && last.role === "user" && lastExtras) {
          if (lastExtras.extraContext) last.content += `\n\n${lastExtras.extraContext}`;
          if (lastExtras.images?.length) last.images = lastExtras.images;
        }
        let full = "";
        try {
          await streamChat({
            messages: outgoing,
            model: get().model,
            mode: options.mode ?? "chat",
            preferVisual: options.preferVisual ?? false,
            signal: controller.signal,
            onDelta: (d) => {
              full += d;
              set((s) => ({ status: { ...s.status, [threadId]: "streaming" } }));
              patchThread(threadId, (t) => ({
                ...t,
                messages: t.messages.map((m) => (m.id === assistant.id ? { ...m, content: full } : m)),
              }));
            },
          });
          set((s) => ({ status: { ...s.status, [threadId]: "ready" } }));
          return full;
        } catch (err) {
          const aborted = err instanceof DOMException && err.name === "AbortError";
          const message = aborted
            ? undefined
            : err instanceof ChatStreamError
              ? err.message
              : "A conexão com o JARVIS falhou. Tente novamente.";
          patchThread(threadId, (t) => ({
            ...t,
            messages: t.messages
              .map((m) => (m.id === assistant.id ? { ...m, content: full, ...(message ? { error: message } : {}) } : m))
              .filter((m) => !(m.id === assistant.id && !m.content && !message)),
          }));
          set((s) => ({ status: { ...s.status, [threadId]: aborted ? "ready" : "error" } }));
          return aborted ? full || null : null;
        } finally {
          controllers.delete(threadId);
        }
      };

      return {
        hydrated: false,
        threads: [],
        model: DEFAULT_MODEL,
        orbSpeed: 1,
        orbSparkles: true,
        status: {},
        pending: {},

        setModel: (model) => set({ model }),
        setOrbSpeed: (orbSpeed) => set({ orbSpeed }),
        setOrbSparkles: (orbSparkles) => set({ orbSparkles }),
        createThread: (source = "chat") => {
          const id = uid().slice(0, 12);
          const now = Date.now();
          set((s) => ({
            threads: [
              { id, title: source === "voice" ? "Conversa por voz" : "Nova conversa", createdAt: now, updatedAt: now, source, messages: [] },
              ...s.threads,
            ],
          }));
          return id;
        },
        renameThread: (id, title) => patchThread(id, (t) => ({ ...t, title: title.trim() || t.title })),
        deleteThread: (id) => {
          controllers.get(id)?.abort();
          set((s) => ({ threads: s.threads.filter((t) => t.id !== id) }));
        },
        queueMessage: (id, text, options) => set((s) => ({ pending: { ...s.pending, [id]: { text, options } } })),
        takePending: (id) => {
          const p = get().pending[id];
          if (p) set((s) => ({ pending: { ...s.pending, [id]: undefined } }));
          return p;
        },
        sendMessage: async (id, text, options = {}) => {
          const thread = get().threads.find((t) => t.id === id);
          if (!thread) return null;
          const st = get().status[id];
          if (st === "submitted" || st === "streaming") return null;
          const userMsg: ChatMessage = {
            id: uid(),
            role: "user",
            content: text,
            createdAt: Date.now(),
            ...(options.attachments?.length ? { attachments: options.attachments } : {}),
          };
          const isFirst = thread.messages.length === 0;
          patchThread(id, (t) => ({
            ...t,
            title: isFirst ? (t.source === "voice" ? `🎙 ${titleFrom(text)}` : titleFrom(text || options.attachments?.[0]?.name || "")) : t.title,
            messages: [...t.messages, userMsg],
            updatedAt: Date.now(),
          }));
          return runAssistant(id, [...thread.messages, userMsg], options, {
            ...(options.images ? { images: options.images } : {}),
            ...(options.extraContext ? { extraContext: options.extraContext } : {}),
          });
        },
        regenerate: async (id) => {
          const thread = get().threads.find((t) => t.id === id);
          if (!thread) return;
          const msgs = [...thread.messages];
          while (msgs.length && msgs[msgs.length - 1]?.role === "assistant") msgs.pop();
          if (!msgs.length) return;
          patchThread(id, (t) => ({ ...t, messages: msgs }));
          await runAssistant(id, msgs, {});
        },
        stop: (id) => controllers.get(id)?.abort(),
      };
    },
    {
      name: "jarvis-store-v1",
      skipHydration: true,
      partialize: (s) => ({ threads: s.threads, model: s.model, orbSpeed: s.orbSpeed, orbSparkles: s.orbSparkles }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<JarvisState>;
        return {
          ...current,
          ...p,
          model: isJarvisModel(p.model) ? p.model : DEFAULT_MODEL,
          threads: Array.isArray(p.threads) ? p.threads : [],
        };
      },
      onRehydrateStorage: () => () => {
        useJarvis.setState({ hydrated: true });
      },
    },
  ),
);

