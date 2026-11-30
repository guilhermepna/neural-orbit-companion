import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpenText, Database, ExternalLink, Film, Image as ImageIcon, Newspaper, Play, PlayCircle, RefreshCw, SearchX, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getKnowledge } from "@/lib/media/knowledge.functions";
import type { MediaCommand, MediaItem, VideoItem } from "@/lib/media/command";

const ago = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "");

function YouTubeCard({ v }: { v: VideoItem }) {
  const [on, setOn] = useState(false);
  return <figure className="overflow-hidden rounded-lg border border-border bg-card">
    <div className="relative aspect-video bg-muted">
      {on ? <iframe className="absolute inset-0 size-full" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        : <button type="button" onClick={() => setOn(true)} aria-label={`Reproduzir ${v.title}`} className="group absolute inset-0"><img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" /><span className="absolute inset-0 flex items-center justify-center bg-overlay/30 transition-colors group-hover:bg-overlay/10"><PlayCircle className="size-12 text-primary-foreground drop-shadow-lg" /></span></button>}
    </div>
    <figcaption className="line-clamp-2 p-3 text-xs font-medium">{v.title}</figcaption>
  </figure>;
}

function Loading() {
  return <div className="grid gap-4 p-4 sm:grid-cols-[180px_1fr]"><Skeleton className="aspect-square w-full rounded-lg" /><div className="space-y-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-16 w-full" /><div className="grid grid-cols-2 gap-2"><Skeleton className="h-10" /><Skeleton className="h-10" /></div></div></div>;
}

export function MediaExplanation({ command }: { command: MediaCommand }) {
  const fetchKnowledge = useServerFn(getKnowledge);
  const q = useQuery({ queryKey: ["knowledge", command.topic], queryFn: () => fetchKnowledge({ data: { topic: command.topic } }), staleTime: 30 * 60_000 });
  const [open, setOpen] = useState<MediaItem | null>(null);
  const d = q.data;
  return <section className="my-4 w-full overflow-hidden rounded-xl border border-border bg-card/80 shadow-sm backdrop-blur" aria-label={`Demonstração visual: ${command.topic}`}>
    <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
      <div className="min-w-0"><p className="text-[10px] font-semibold tracking-wide text-primary">JARVIS · DEMONSTRAÇÃO</p><h3 className="truncate text-sm font-semibold">{d?.title ?? command.topic}</h3></div>
      <div className="flex shrink-0 gap-1">{d?.wikipediaUrl && <Button asChild variant="ghost" size="icon" title="Abrir na Wikipédia" aria-label="Abrir na Wikipédia"><a href={d.wikipediaUrl} target="_blank" rel="noreferrer"><BookOpenText /></a></Button>}{d?.wikidataId && <Button asChild variant="ghost" size="icon" title="Abrir no Wikidata" aria-label="Abrir no Wikidata"><a href={`https://www.wikidata.org/wiki/${d.wikidataId}`} target="_blank" rel="noreferrer"><Database /></a></Button>}</div>
    </header>
    {q.isPending ? <Loading /> : q.isError ? <div className="flex flex-col items-center gap-3 p-8 text-center"><p className="text-sm text-muted-foreground">Não consegui carregar as fontes agora.</p><Button variant="outline" size="sm" onClick={() => void q.refetch()}><RefreshCw />Tentar novamente</Button></div>
      : d && !d.found && !d.gallery.length && !d.videos.length && !d.news.length ? <div className="flex flex-col items-center gap-3 p-8 text-center"><SearchX className="size-7 text-primary" /><p className="text-sm text-muted-foreground">Nenhuma fonte pública encontrada para “{command.topic}”.</p></div>
      : d && <Tabs defaultValue="overview" className="gap-0">
        <TabsList className="mx-4 mt-3 h-auto flex-wrap justify-start">
          <TabsTrigger value="overview"><BookOpenText />Visão geral</TabsTrigger>
          <TabsTrigger value="gallery" disabled={!d.gallery.length}><ImageIcon />Mídia<Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">{d.gallery.length}</Badge></TabsTrigger>
          <TabsTrigger value="videos" disabled={!d.videos.length}><Youtube />Vídeos</TabsTrigger>
          <TabsTrigger value="news" disabled={!d.news.length}><Newspaper />Notícias</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="grid gap-5 p-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          {d.image ? <img src={d.image} alt={d.title ?? command.topic} className="aspect-square w-full rounded-lg border border-border object-cover object-top" /> : <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-muted"><ImageIcon className="size-8 text-muted-foreground" /></div>}
          <div className="min-w-0">
            {d.description && <p className="text-xs font-medium text-primary first-letter:uppercase">{d.description}</p>}
            {d.extract && <p className="mt-2 line-clamp-6 text-sm leading-relaxed text-muted-foreground">{d.extract}</p>}
            {d.facts.length > 0 && <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">{d.facts.map((f) => <div key={f.label} className="min-w-0 bg-card p-3"><dt className="text-[10px] text-muted-foreground">{f.label}</dt><dd className="mt-1 truncate text-xs font-medium" title={f.value}>{f.label === "Site oficial" ? <a href={f.value} target="_blank" rel="noreferrer" className="text-primary hover:underline">{f.value.replace(/^https?:\/\/(www\.)?/, "")}</a> : f.value}</dd></div>)}</dl>}
            {d.gallery.length > 0 && <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{d.gallery.slice(0, 6).map((m) => <button key={m.page} type="button" onClick={() => setOpen(m)} className="relative size-16 shrink-0 overflow-hidden rounded-md border border-border" aria-label={`Ver ${m.title}`}><img src={m.thumb} alt="" loading="lazy" className="size-full object-cover" />{m.kind === "video" && <Play className="absolute inset-0 m-auto size-5 fill-primary-foreground text-primary-foreground" />}</button>)}</div>}
          </div>
        </TabsContent>
        <TabsContent value="gallery" className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
          {d.gallery.map((m) => <button key={m.page} type="button" onClick={() => setOpen(m)} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted text-left"><img src={m.thumb} alt={m.title} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />{m.kind === "video" && <Badge className="absolute top-2 left-2 gap-1"><Film className="size-3" />Vídeo</Badge>}<span className="absolute inset-x-0 bottom-0 line-clamp-1 bg-linear-to-t from-overlay/80 to-transparent p-2 pt-6 text-[10px] text-primary-foreground">{m.title}</span></button>)}
        </TabsContent>
        <TabsContent value="videos" className="grid gap-3 p-4 sm:grid-cols-2">
          {d.videos.map((v) => <YouTubeCard key={v.id} v={v} />)}
          <Button asChild variant="outline" size="sm" className="sm:col-span-2"><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(command.topic)}`} target="_blank" rel="noreferrer"><ExternalLink />Mais vídeos no YouTube</a></Button>
        </TabsContent>
        <TabsContent value="news" className="divide-y divide-border px-4 pb-2">
          {d.news.map((n) => <a key={n.url} href={n.url} target="_blank" rel="noreferrer" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3 hover:bg-secondary/30"><Newspaper className="mt-0.5 size-4 text-primary" /><span className="min-w-0"><span className="line-clamp-2 text-sm font-medium">{n.title}</span><span className="mt-1 block text-[11px] text-muted-foreground">{[n.source, ago(n.date)].filter(Boolean).join(" · ")}</span></span><ExternalLink className="size-3.5 text-muted-foreground" /></a>)}
        </TabsContent>
        <p className="border-t border-border px-4 py-2 text-[10px] text-muted-foreground">Fontes: Wikipédia, Wikidata, Wikimedia Commons, YouTube e Google Notícias.</p>
      </Tabs>}
    <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}><DialogContent className="max-w-3xl gap-3 p-4">
      {open && <><DialogTitle className="pr-8 text-sm">{open.title}</DialogTitle>{open.kind === "video" ? <video src={open.url} poster={open.thumb} controls autoPlay className="max-h-[70dvh] w-full rounded-lg bg-overlay" /> : <img src={open.thumb.replace(/\/\d+px-/, "/1280px-")} alt={open.title} className="max-h-[70dvh] w-full rounded-lg object-contain" />}<DialogDescription className="flex items-center justify-between gap-3 text-xs"><span className="truncate">{open.credit ?? "Wikimedia Commons"}</span><a href={open.page} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-primary hover:underline">Ver fonte<ExternalLink className="size-3" /></a></DialogDescription></>}
    </DialogContent></Dialog>
  </section>;
}
