// Browser speech adapters. The voice screen talks to these interfaces only, so a
// LiveKit / Fish Audio implementation can replace them without touching the UI.

export interface RecognitionHandlers {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (code: string) => void;
  onEnd: () => void;
}

export interface SpeechInput {
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export interface SpeechOutput {
  speak: (text: string, handlers: { onStart?: () => void; onBoundary?: () => void; onEnd?: () => void }) => void;
  cancel: () => void;
}

interface MinimalRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => MinimalRecognition;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return ((w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as RecognitionCtor | undefined) ?? null;
}

export function isRecognitionSupported() {
  return getCtor() !== null;
}

export function isSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function createWebSpeechInput(handlers: RecognitionHandlers, opts: { continuous?: boolean; lang?: string } = {}): SpeechInput | null {
  const Ctor = getCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = opts.lang ?? "pt-BR";
  rec.continuous = opts.continuous ?? false;
  rec.interimResults = true;
  rec.onresult = (e) => {
    let interim = "";
    let final = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (!r) continue;
      if (r.isFinal) final += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (interim) handlers.onInterim(interim);
    if (final) handlers.onFinal(final.trim());
  };
  rec.onerror = (e) => handlers.onError(e.error);
  rec.onend = () => handlers.onEnd();
  return {
    start: () => {
      try {
        rec.start();
      } catch {
        /* already started */
      }
    },
    stop: () => rec.stop(),
    abort: () => rec.abort(),
  };
}

function pickVoice(lang: string) {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2))) ?? null;
}

export function createWebSpeechOutput(lang = "pt-BR"): SpeechOutput | null {
  if (!isSynthesisSupported()) return null;
  return {
    speak: (text, h) => {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.rate = 1.03;
      u.onstart = () => h.onStart?.();
      u.onboundary = () => h.onBoundary?.();
      u.onend = () => h.onEnd?.();
      u.onerror = () => h.onEnd?.();
      window.speechSynthesis.speak(u);
    },
    cancel: () => window.speechSynthesis.cancel(),
  };
}

/** Removes Markdown and visual blocks so text reads naturally aloud. */
export function toSpeakable(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[*_~>|#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Microphone level meter (0..1) for the orb. */
export async function createMicMeter(): Promise<{ read: () => number; close: () => void } | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  src.connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  return {
    read: () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = ((data[i] ?? 128) - 128) / 128;
        sum += v * v;
      }
      return Math.min(1, Math.sqrt(sum / data.length) * 4);
    },
    close: () => {
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    },
  };
}
