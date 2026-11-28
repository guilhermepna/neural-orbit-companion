import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, Boxes, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useJarvis } from "@/lib/jarvis-store";
import { extractVisualCommand } from "@/lib/visual/registry";
import { VisualExplanationEngine } from "./VisualExplanationEngine";
import { ShortcutGrid } from "./ChatWorkspace";

export function ChatTools() {
  const navigate = useNavigate();
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / FERRAMENTAS</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Explorar Ferramentas</h1><ShortcutGrid onSelect={(text, visual) => { const id = useJarvis.getState().createThread(); useJarvis.getState().queueMessage(id, text, { preferVisual: visual }); void navigate({ to: "/chat/$threadId", params: { threadId: id } }); }} /><h2 className="mt-10 mb-5 text-lg font-semibold">Demonstrações visuais</h2><VisualExplanationEngine command={{ scene: "solar-system" }} /><VisualExplanationEngine command={{ scene: "atom" }} /></div></main>;
}
export function ChatLibrary() {
  const threads = useJarvis((s) => s.threads);
  const visuals = threads.flatMap((t) => t.messages.flatMap((m) => { const { command } = extractVisualCommand(m.content); return command ? [{ thread: t, message: m, command }] : []; }));
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / CONHECIMENTO</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Biblioteca</h1>{visuals.length ? visuals.map((v) => <div key={v.message.id} className="mb-8"><Button asChild variant="link" className="px-0 text-xs"><Link to="/chat/$threadId" params={{ threadId: v.thread.id }}>{v.thread.title}</Link></Button><VisualExplanationEngine command={v.command} /></div>) : <div className="flex flex-col items-center gap-4 border-y border-border py-16 text-center"><BookOpen className="size-8 text-primary" /><h2 className="font-medium">Sua biblioteca está vazia</h2><p className="max-w-sm text-sm text-muted-foreground">As explicações visuais das suas conversas aparecerão aqui.</p><Button asChild variant="outline"><Link to="/chat/tools"><Boxes />Explorar demonstrações</Link></Button></div>}</div></main>;
}
export function ChatFiles() {
  const threads = useJarvis((s) => s.threads);
  const files = threads.flatMap((t) => t.messages.flatMap((m) => (m.attachments ?? []).map((a, index) => ({ thread: t, message: m, attachment: a, index }))));
  return <main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl px-5 py-8 sm:px-10"><p className="text-xs text-primary">JARVIS / ANEXOS</p><h1 className="mt-3 mb-7 text-2xl font-semibold">Arquivos</h1>{files.length ? <><p className="mb-5 text-xs text-muted-foreground">Registro dos anexos enviados. Os arquivos originais não ficam armazenados.</p><div className="divide-y divide-border">{files.map((f) => <Link key={`${f.message.id}-${f.index}`} to="/chat/$threadId" params={{ threadId: f.thread.id }} className="flex min-w-0 items-center gap-4 py-4 hover:bg-secondary/30"><FileText className="size-5 shrink-0 text-primary" /><div className="min-w-0"><p className="truncate text-sm font-medium">{f.attachment.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{f.thread.title}</p></div><span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{new Date(f.message.createdAt).toLocaleDateString("pt-BR")}</span></Link>)}</div></> : <div className="flex flex-col items-center gap-4 border-y border-border py-16 text-center"><FileText className="size-8 text-primary" /><h2 className="font-medium">Nenhum arquivo enviado</h2><p className="max-w-sm text-sm text-muted-foreground">Envie uma imagem ou arquivo de texto em uma conversa para começar uma análise.</p><Button asChild variant="outline"><Link to="/chat">Abrir conversa</Link></Button></div>}</div></main>;
}