import type { KnowledgeResult, MediaFact, MediaItem, NewsItem, VideoItem } from "./command";

const UA = { "User-Agent": "JarvisAssistant/1.0 (educational demo)", "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8" };

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}
async function getText(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.text() : null;
  } catch { return null; }
}
const strip = (s: string) => s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

interface Summary { title: string; description?: string; extract?: string; wikibase_item?: string; originalimage?: { source: string }; thumbnail?: { source: string }; content_urls?: { desktop?: { page?: string } } }

async function wikipedia(topic: string) {
  for (const lang of ["pt", "en"]) {
    const s = await getJson<{ query?: { search?: { title: string }[] } }>(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=${encodeURIComponent(topic)}`);
    const title = s?.query?.search?.[0]?.title;
    if (!title) continue;
    const sum = await getJson<Summary>(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
    if (sum) return sum;
  }
  return null;
}

const PROPS: [string, string][] = [
  ["P569", "Nascimento"], ["P570", "Falecimento"], ["P19", "Local de nascimento"], ["P27", "Nacionalidade"],
  ["P106", "Ocupação"], ["P571", "Fundação"], ["P112", "Fundador"], ["P159", "Sede"], ["P17", "País"],
  ["P36", "Capital"], ["P1082", "População"], ["P2048", "Altura"], ["P2067", "Massa"], ["P61", "Descobridor"], ["P575", "Descoberta"], ["P856", "Site oficial"],
];
type Claim = { mainsnak?: { datavalue?: { type: string; value: unknown } } };

async function wikidata(id: string): Promise<MediaFact[]> {
  const e = await getJson<{ entities?: Record<string, { claims?: Record<string, Claim[]> }> }>(`https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids=${id}`);
  const claims = e?.entities?.[id]?.claims ?? {};
  const raw: { label: string; values: (string | { ref: string })[] }[] = [];
  for (const [p, label] of PROPS) {
    const values = (claims[p] ?? []).slice(0, 3).flatMap((c): (string | { ref: string })[] => {
      const dv = c.mainsnak?.datavalue;
      if (!dv) return [];
      const v = dv.value as Record<string, unknown> | string;
      if (dv.type === "wikibase-entityid" && typeof v === "object") return [{ ref: String(v["id"]) }];
      if (dv.type === "time" && typeof v === "object") { const m = /([+-]\d+)-(\d\d)-(\d\d)/.exec(String(v["time"])); if (!m) return []; const y = Number(m[1]); return [m[2] === "00" ? String(y) : m[3] === "00" ? `${m[2]}/${y}` : `${m[3]}/${m[2]}/${y}`]; }
      if (dv.type === "quantity" && typeof v === "object") return [Number(v["amount"]).toLocaleString("pt-BR")];
      if (dv.type === "string" && typeof v === "string") return [v];
      return [];
    });
    if (values.length) raw.push({ label, values });
  }
  const refs = [...new Set(raw.flatMap((r) => r.values.flatMap((v) => (typeof v === "string" ? [] : [v.ref]))))].slice(0, 45);
  const labels: Record<string, string> = {};
  if (refs.length) {
    const l = await getJson<{ entities?: Record<string, { labels?: Record<string, { value: string }> }> }>(`https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels&languages=pt|pt-br|en&format=json&ids=${refs.join("|")}`);
    for (const [k, ent] of Object.entries(l?.entities ?? {})) labels[k] = ent.labels?.["pt-br"]?.value ?? ent.labels?.["pt"]?.value ?? ent.labels?.["en"]?.value ?? k;
  }
  return raw.map((r) => ({ label: r.label, value: r.values.map((v) => (typeof v === "string" ? v : labels[v.ref] ?? "")).filter(Boolean).join(", ") })).filter((f) => f.value).slice(0, 8);
}

type ImgInfo = { url: string; thumburl?: string; mime: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> };
async function commons(topic: string, filetype: "bitmap" | "video", limit: number): Promise<MediaItem[]> {
  const r = await getJson<{ query?: { pages?: Record<string, { title: string; imageinfo?: ImgInfo[] }> } }>(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(`${topic} filetype:${filetype}`)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640`,
  );
  return Object.values(r?.query?.pages ?? {}).flatMap((p) => {
    const i = p.imageinfo?.[0];
    if (!i?.thumburl) return [];
    const artist = i.extmetadata?.["Artist"]?.value; const lic = i.extmetadata?.["LicenseShortName"]?.value;
    return [{ title: p.title.replace(/^File:|^Arquivo:/, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "), thumb: i.thumburl, url: i.url, page: i.descriptionurl, kind: filetype === "video" ? "video" as const : "image" as const, ...(artist || lic ? { credit: [artist && strip(artist), lic].filter(Boolean).join(" · ").slice(0, 90) } : {}) }];
  });
}

async function youtube(topic: string): Promise<VideoItem[]> {
  const html = await getText(`https://www.youtube.com/results?hl=pt&gl=BR&search_query=${encodeURIComponent(topic)}`);
  if (!html) return [];
  const out: VideoItem[] = []; const seen = new Set<string>();
  const re = /"videoRenderer":\{"videoId":"([\w-]{11})".*?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 4) {
    const id = m[1]!; if (seen.has(id)) continue; seen.add(id);
    let title = m[2]!; try { title = JSON.parse(`"${title}"`) as string; } catch { /* keep raw */ }
    out.push({ id, title });
  }
  return out;
}

async function news(topic: string): Promise<NewsItem[]> {
  const xml = await getText(`https://news.google.com/rss/search?q=${encodeURIComponent(topic)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`);
  if (!xml) return [];
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map((m) => {
    const b = m[1]!; const tag = (t: string) => strip((new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(b)?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, ""));
    const source = tag("source"); const title = tag("title").replace(source ? ` - ${source}` : /$^/, "");
    const d = new Date(tag("pubDate"));
    return { title, url: tag("link"), ...(source ? { source } : {}), ...(isNaN(d.getTime()) ? {} : { date: d.toISOString() }) };
  }).filter((n) => n.url.startsWith("https://"));
}

export async function loadKnowledge(topic: string): Promise<KnowledgeResult> {
  const [sum, images, clips, videos, items] = await Promise.all([wikipedia(topic), commons(topic, "bitmap", 10), commons(topic, "video", 3), youtube(topic), news(topic)]);
  const facts = sum?.wikibase_item ? await wikidata(sum.wikibase_item) : [];
  return {
    topic, found: !!sum,
    ...(sum ? { title: sum.title, ...(sum.description ? { description: sum.description } : {}), ...(sum.extract ? { extract: sum.extract } : {}), ...(sum.originalimage?.source ?? sum.thumbnail?.source ? { image: (sum.thumbnail?.source ?? sum.originalimage?.source ?? "").replace(/\/(\d+)px-/, "/640px-") } : {}), ...(sum.content_urls?.desktop?.page ? { wikipediaUrl: sum.content_urls.desktop.page } : {}), ...(sum.wikibase_item ? { wikidataId: sum.wikibase_item } : {}) } : {}),
    facts, gallery: [...clips, ...images].slice(0, 12), videos, news: items,
  };
}
