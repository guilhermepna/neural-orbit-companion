import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { AudioLines, BookOpen, Boxes, ChevronRight, FileText, Home, MessageSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { OrbControls } from "./OrbControls";
import { JarvisMark } from "./JarvisMark";
import { SaasBackground } from "./SaasBackground";
import { useJarvis, type Thread } from "@/lib/jarvis-store";
import { cn } from "@/lib/utils";

function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg"><DialogTitle>Configurações</DialogTitle><DialogDescription>Personalização do núcleo JARVIS</DialogDescription><div className="py-4"><OrbControls onReset={() => { useJarvis.getState().setOrbSpeed(1); useJarvis.getState().setOrbSparkles(true); }} className="flex-wrap rounded-lg shadow-none [&_label]:flex [&_input]:w-24" /></div><p className="text-xs leading-relaxed text-muted-foreground">As conversas e preferências são salvas apenas neste navegador. O conteúdo enviado é processado pela IA. O modo voz usa o serviço de reconhecimento do navegador.</p></DialogContent></Dialog>;
}

function ThreadActions({ thread }: { thread: Thread }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"rename" | "delete" | null>(null);
  const [title, setTitle] = useState(thread.title);
  return <>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Opções de ${thread.title}`} className="shrink-0 text-muted-foreground"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => { setTitle(thread.title); setMode("rename"); }}>Renomear</DropdownMenuItem><DropdownMenuItem className="text-destructive" onSelect={() => setMode("delete")}>Excluir conversa</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    <Dialog open={mode !== null} onOpenChange={(open) => { if (!open) setMode(null); }}><DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg"><DialogTitle>{mode === "rename" ? "Renomear conversa" : "Excluir conversa?"}</DialogTitle><DialogDescription>{mode === "rename" ? "Escolha um título para esta conversa." : "Esta conversa será excluída deste navegador. Esta ação não pode ser desfeita."}</DialogDescription><form onSubmit={(e) => { e.preventDefault(); if (mode === "rename") useJarvis.getState().renameThread(thread.id, title); else { useJarvis.getState().deleteThread(thread.id); void navigate({ to: "/chat" }); } setMode(null); }}>
      {mode === "rename" && <Input aria-label="Título da conversa" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" type="button" onClick={() => setMode(null)}>Cancelar</Button><Button variant={mode === "delete" ? "destructive" : "default"} type="submit">{mode === "rename" ? "Salvar" : "Excluir"}</Button></div>
    </form></DialogContent></Dialog>
  </>;
}

export function ChatShell() {
  const threads = useJarvis((s) => s.threads);
  const hydrated = useJarvis((s) => s.hydrated);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [settings, setSettings] = useState(false);
  const [query, setQuery] = useState("");
  const matches = threads.filter((t) => `${t.title} ${t.messages.map((m) => m.content).join(" ")}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const links = [{ to: "/chat/tools", label: "Explorar Ferramentas", Icon: Boxes }, { to: "/chat/library", label: "Biblioteca", Icon: BookOpen }, { to: "/chat/files", label: "Arquivos", Icon: FileText }] as const;
  const sidebar = <div className="flex h-full flex-col bg-sidebar">
    <div className="flex h-20 items-center justify-between px-5"><Button asChild variant="ghost" className="gap-3 px-0 text-lg font-bold"><Link to="/"><JarvisMark />JARVIS</Link></Button><Button variant="ghost" size="icon" aria-label="Recolher barra lateral" title="Recolher barra lateral" className="hidden lg:inline-flex" onClick={() => setCollapsed(true)}><PanelLeftClose /></Button></div>
    <div className="px-4"><Button asChild variant="outline" className="h-11 w-full justify-start gap-3 border-primary/25 bg-primary/5 text-primary"><Link to="/chat" onClick={() => setDrawer(false)}><Plus />Nova conversa</Link></Button>
      <div className="relative mt-4"><Search className="absolute top-3 left-3 size-4 text-muted-foreground" /><Input aria-label="Buscar conversas" placeholder="Buscar conversas" value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 border-transparent bg-secondary/50 pl-9 text-xs" /></div>
    </div>
    <nav aria-label="Navegação do chat" className="space-y-1 px-3 py-5">{links.map(({ to, label, Icon }) => <Button key={to} asChild variant="ghost" className={cn("w-full justify-start gap-3 text-xs text-muted-foreground", pathname === to && "bg-sidebar-accent text-primary")}><Link to={to} onClick={() => setDrawer(false)}><Icon />{label}</Link></Button>)}</nav>
    <div className="min-h-0 flex-1 overflow-y-auto px-3"><p className="mb-3 px-3 text-[10px] font-semibold text-muted-foreground">{query ? "RESULTADOS" : "CONVERSAS RECENTES"}</p>
      {!hydrated ? <p className="px-3 text-xs text-muted-foreground">Carregando…</p> : matches.length === 0 ? <p className="px-3 text-xs leading-relaxed text-muted-foreground">{query ? "Nenhuma conversa encontrada." : "Suas conversas aparecerão aqui."}</p> : matches.map((t) => <div key={t.id} className={cn("mb-1 flex items-center rounded-lg", pathname === `/chat/${t.id}` && "bg-sidebar-accent")}>
        <Link to="/chat/$threadId" params={{ threadId: t.id }} onClick={() => setDrawer(false)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-3 text-xs hover:bg-accent"><MessageSquare className="size-3.5 shrink-0 text-muted-foreground" /><div className="min-w-0"><p className="truncate">{t.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{new Date(t.updatedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</p></div></Link><ThreadActions thread={t} />
      </div>)}
    </div>
    <div className="border-t border-sidebar-border p-3"><Button variant="ghost" className="w-full justify-start gap-3 text-xs text-muted-foreground" onClick={() => setSettings(true)}><Settings />Configurações</Button><div className="mt-2 flex items-center gap-3 px-3 py-2"><span className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">AG</span><div><p className="text-xs font-medium">Antony Gabriel</p><p className="mt-0.5 text-[10px] text-muted-foreground">Espaço pessoal</p></div><ChevronRight className="ml-auto size-3 text-muted-foreground" /></div></div>
  </div>;
  return <div className="relative flex h-dvh overflow-hidden bg-background">
    <SaasBackground />
    <aside aria-label="Barra lateral" className={cn("relative z-10 hidden shrink-0 border-r border-sidebar-border lg:block", collapsed ? "w-16" : "w-64")}>{collapsed ? <div className="flex h-full flex-col items-center gap-5 py-6"><Button variant="ghost" size="icon" title="Expandir barra lateral" aria-label="Expandir barra lateral" onClick={() => setCollapsed(false)}><PanelLeftOpen /></Button><Button asChild variant="ghost" size="icon" title="Nova conversa"><Link to="/chat"><Plus /></Link></Button><Button asChild variant="ghost" size="icon" title="Página principal"><Link to="/"><Home /></Link></Button><Button variant="ghost" size="icon" title="Configurações" aria-label="Configurações" onClick={() => setSettings(true)} className="mt-auto"><Settings /></Button></div> : sidebar}</aside>
    <Sheet open={drawer} onOpenChange={setDrawer}><SheetContent side="left" className="w-72 p-0 sm:max-w-72"><SheetTitle className="sr-only">Conversas do JARVIS</SheetTitle><SheetDescription className="sr-only">Histórico e ferramentas</SheetDescription>{sidebar}</SheetContent></Sheet>
    <div className="relative z-10 flex min-w-0 flex-1 flex-col"><header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 sm:px-7">
      <div className="flex min-w-0 items-center gap-3"><Button variant="ghost" size="icon" aria-label="Abrir barra lateral" title="Abrir barra lateral" className="lg:hidden" onClick={() => setDrawer(true)}><PanelLeftOpen /></Button><span className="text-sm font-semibold">JARVIS <span className="hidden font-normal text-muted-foreground sm:inline">/ Assistente Neural</span></span></div>
      <div className="flex items-center gap-3"><span className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:flex"><span className="size-1.5 rounded-full bg-primary" />Núcleo ativo</span><Button asChild variant="outline" size="sm" className="gap-2 rounded-full border-primary/20 text-xs"><Link to="/voice"><AudioLines />Modo Voz</Link></Button></div>
    </header><Outlet /></div>
    <SettingsDialog open={settings} onOpenChange={setSettings} />
  </div>;
}