// Media demonstrations: validated `jarvis-media` command parsed from assistant output.
export interface MediaCommand { topic: string }

export interface MediaFact { label: string; value: string }
export interface MediaItem { title: string; thumb: string; url: string; page: string; credit?: string; kind: "image" | "video" }
export interface VideoItem { id: string; title: string }
export interface NewsItem { title: string; url: string; source?: string; date?: string }
export interface KnowledgeResult {
  topic: string;
  found: boolean;
  title?: string;
  description?: string;
  extract?: string;
  image?: string;
  wikipediaUrl?: string;
  wikidataId?: string;
  facts: MediaFact[];
  gallery: MediaItem[];
  videos: VideoItem[];
  news: NewsItem[];
}

export function validateMediaCommand(value: unknown): MediaCommand | null {
  if (typeof value !== "object" || value === null) return null;
  const topic = (value as Record<string, unknown>)["topic"];
  if (typeof topic !== "string") return null;
  const t = topic.replace(/\s+/g, " ").trim().slice(0, 100);
  return t.length >= 2 ? { topic: t } : null;
}

const BLOCK = /```jarvis-media\s*([\s\S]*?)```/;

export function extractMediaCommand(content: string): { markdown: string; media: MediaCommand | null } {
  const match = BLOCK.exec(content);
  if (match) {
    let media: MediaCommand | null = null;
    try { media = validateMediaCommand(JSON.parse(match[1] ?? "")); } catch { media = null; }
    return { markdown: content.replace(BLOCK, "").trim(), media };
  }
  const open = content.indexOf("```jarvis-media");
  if (open >= 0) return { markdown: content.slice(0, open).trim(), media: null };
  return { markdown: content, media: null };
}
