import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, Boxes, FileText, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { extractMediaCommand, type MediaCommand } from "@/lib/media/command";
import { MediaExplanation } from "./MediaExplanation";
import { Button } from "@/components/ui/button";
import { useJarvis } from "@/lib/jarvis-store";
import { extractVisualCommand } from "@/lib/visual/registry";
import { VisualExplanationEngine } from "./VisualExplanationEngine";
import { ShortcutGrid } from "./ChatWorkspace";

export function ChatTools() {
  const navigate = useNavigate();
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / FERRAMENTAS</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Explorar Ferramentas</h1><ShortcutGrid onSelect={(text, visual) => { const id = useJarvis.getState().createThread(); useJarvis.getState().queueMessage(id, text, { preferVisual: visual }); void navigate({ to: "/chat/$threadId", params: { threadId: id } }); }} /><MediaExplorer /><h2 className="mt-10 mb-5 text-lg font-semibold">Cenas 3D interativas</h2><VisualExplanationEngine command={{ scene: "solar-system" }} /><VisualExplanationEngine command={{ scene: "atom" }} /></div></main>;
}
const SUGGESTIONS = ["Elon Musk", "Buraco negro", "Torre Eiffel", "Inteligência artificial", "Albert Einstein", "SpaceX Starship"];
function MediaExplorer() {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<MediaCommand | null>(null);
  const go = (t: string) => { const v = t.trim(); if (v.length >= 2) { setText(v); setTopic({ topic: v }); } };
  return <section className="mt-10"><h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-4 text-primary" />Demonstração com mídia</h2><p className="mt-1 mb-4 text-sm text-muted-foreground">Pesquise qualquer pessoa, lugar ou assunto e veja imagens, vídeos, fatos e notícias reais.</p>
    <form onSubmit={(e) => { e.preventDefault(); go(text); }} className="flex gap-2"><div className="relative flex-1"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: Elon Musk, Marte, Revolução Francesa" aria-label="Tema da demonstração" className="pl-9" maxLength={100} /></div><Button type="submit" disabled={text.trim().length < 2}>Gerar</Button></form>
    <div className="mt-3 flex flex-wrap gap-1.5">{SUGGESTIONS.map((s) => <Button key={s} type="button" variant="outline" size="sm" className="h-7 rounded-full text-xs" onClick={() => go(s)}>{s}</Button>)}</div>
    {topic && <MediaExplanation key={topic.topic} command={topic} />}
  </section>;
}
export function ChatLibrary() {
  const threads = useJarvis((s) => s.threads);
  const visuals = threads.flatMap((t) => t.messages.flatMap((m) => { const { markdown, command } = extractVisualCommand(m.content); const { media } = extractMediaCommand(markdown); return command || media ? [{ thread: t, message: m, command, media }] : []; }));
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / CONHECIMENTO</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Biblioteca</h1>{visuals.length ? visuals.map((v) => <div key={v.message.id} className="mb-8"><Button asChild variant="link" className="px-0 text-xs"><Link to="/chat/$threadId" params={{ threadId: v.thread.id }}>{v.thread.title}</Link></Button>{v.media && <MediaExplanation command={v.media} />}{v.command && <VisualExplanationEngine command={v.command} />}</div>) : <div className="flex flex-col items-center gap-4 border-y border-border py-16 text-center"><BookOpen className="size-8 text-primary" /><h2 className="font-medium">Sua biblioteca está vazia</h2><p className="max-w-sm text-sm text-muted-foreground">As explicações visuais das suas conversas aparecerão aqui.</p><Button asChild variant="outline"><Link to="/chat/tools"><Boxes />Explorar demonstrações</Link></Button></div>}</div></main>;
}
export function ChatFiles() {
  const threads = useJarvis((s) => s.threads);
  const files = threads.flatMap((t) => t.messages.flatMap((m) => (m.attachments ?? []).map((a, index) => ({ thread: t, message: m, attachment: a, index }))));
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / ANEXOS</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Arquivos</h1>{files.length ? <><p className="mb-5 text-xs text-muted-foreground">Registro dos anexos enviados. Os arquivos originais não ficam armazenados.</p><div className="divide-y divide-border">{files.map((f) => <Link key={`${f.message.id}-${f.index}`} to="/chat/$threadId" params={{ threadId: f.thread.id }} className="flex min-w-0 items-center gap-4 py-4 hover:bg-secondary/30"><FileText className="size-5 shrink-0 text-primary" /><div className="min-w-0"><p className="truncate text-sm font-medium">{f.attachment.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{f.thread.title}</p></div><span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{new Date(f.message.createdAt).toLocaleDateString("pt-BR")}</span></Link>)}</div></> : <div className="flex flex-col items-center gap-4 border-y border-border py-16 text-center"><FileText className="size-8 text-primary" /><h2 className="font-medium">Nenhum arquivo enviado</h2><p className="max-w-sm text-sm text-muted-foreground">Envie uma imagem ou arquivo de texto em uma conversa para começar uma análise.</p><Button asChild variant="outline"><Link to="/chat">Abrir conversa</Link></Button></div>}</div></main>;
}