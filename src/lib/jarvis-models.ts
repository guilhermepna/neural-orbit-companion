export const JARVIS_MODELS = [
  { id: "openai/gpt-6-astra", label: "GPT-6 Astra", hint: "Equilibrado (padrão)" },
  { id: "openai/gpt-6-sol", label: "GPT-6 Sol", hint: "Raciocínio mais profundo" },
  { id: "openai/gpt-6-luna", label: "GPT-6 Luna", hint: "Respostas rápidas" },
] as const;

export type JarvisModelId = (typeof JARVIS_MODELS)[number]["id"];
export const DEFAULT_MODEL: JarvisModelId = "openai/gpt-6-astra";

export function isJarvisModel(v: unknown): v is JarvisModelId {
  return JARVIS_MODELS.some((m) => m.id === v);
}
