import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Pause, Play, RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getScene, type VisualCommand } from "@/lib/visual/registry";
import { mountScene, type SceneHandle } from "@/lib/visual/scene-manager";

function SceneViewer({ command, full = false }: { command: VisualCommand; full?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const handle = useRef<SceneHandle | null>(null);
  const [selected, setSelected] = useState<string | null>(command.focus ?? null);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const scene = getScene(command.scene);
  useEffect(() => {
    if (!root.current) return;
    const instance = mountScene(command.scene, root.current, setSelected);
    handle.current = instance;
    instance?.select(command.focus ?? null);
    setFailed(!instance);
    return () => { instance?.dispose(); handle.current = null; };
  }, [command.scene, command.focus]);
  if (!scene) return null;
  const info = scene.elements.find((e) => e.id === selected);
  const actions = [
    { name: playing ? "Pausar animação" : "Reproduzir animação", Icon: playing ? Pause : Play, action: () => { handle.current?.setPlaying(!playing); setPlaying(!playing); } },
    { name: "Aproximar", Icon: ZoomIn, action: () => handle.current?.zoom(0.8) },
    { name: "Afastar", Icon: ZoomOut, action: () => handle.current?.zoom(1.25) },
    { name: "Girar câmera", Icon: RotateCw, action: () => handle.current?.rotate(Math.PI / 8) },
    { name: "Restaurar câmera", Icon: RotateCcw, action: () => handle.current?.reset() },
  ];
  return <>
    <div className={full ? "relative min-h-0 flex-1" : "relative h-72 sm:h-96"}>
      <div ref={root} className="absolute inset-0 touch-none" aria-label={`Cena 3D: ${scene.title}`} />
      {failed && <p role="alert" className="absolute inset-0 flex items-center justify-center p-6 text-center text-muted-foreground">A visualização 3D não está disponível neste navegador.</p>}
      <div className="glass absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-lg p-1">
        {actions.map(({ name, Icon, action }) => <Button key={name} variant="ghost" size="icon" title={name} aria-label={name} onClick={action}><Icon /></Button>)}
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-3">
      {scene.elements.map((e) => <Button key={e.id} variant={selected === e.id ? "secondary" : "ghost"} size="sm" aria-pressed={selected === e.id} onClick={() => { setSelected(e.id); handle.current?.select(e.id); }}>{e.name}</Button>)}
    </div>
    {info && <div className="border-t border-border bg-secondary/40 p-4" aria-live="polite">
      <h4 className="font-semibold text-primary">{info.name}</h4><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{info.summary}</p>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">{info.stats.map((s) => <div key={s.label}><dt className="text-muted-foreground">{s.label}</dt><dd className="mt-1 font-medium">{s.value}</dd></div>)}</dl>
    </div>}
  </>;
}

export function VisualExplanationEngine({ command }: { command: VisualCommand }) {
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const scene = getScene(command.scene);
  if (!scene) return null;
  return <section className="my-4 w-full overflow-hidden rounded-lg border border-primary/25 bg-space/50" aria-label="Explicação visual">
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
      <div className="min-w-0"><p className="text-[10px] font-semibold text-primary">JARVIS · VISUAL</p><h3 className="truncate text-sm font-semibold">{command.title ?? scene.title}</h3></div>
      <div className="flex"><Button variant="ghost" size="icon" title="Expandir visualização" aria-label="Expandir visualização" onClick={() => setExpanded(true)}><Maximize2 /></Button><Button variant="ghost" size="icon" title={collapsed ? "Mostrar visualização" : "Recolher visualização"} aria-label={collapsed ? "Mostrar visualização" : "Recolher visualização"} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronDown /> : <ChevronUp />}</Button></div>
    </div>
    {!collapsed && !expanded && <SceneViewer command={command} />}
    <Dialog open={expanded} onOpenChange={setExpanded}><DialogContent className="flex h-[92dvh] max-w-[95vw] flex-col gap-0 overflow-auto p-0 sm:max-w-[95vw]">
      <div className="flex items-center justify-between px-5 py-3 pr-12"><DialogTitle>{command.title ?? scene.title}</DialogTitle><Button variant="ghost" size="icon" aria-label="Sair da tela cheia" title="Sair da tela cheia" onClick={() => setExpanded(false)}><Minimize2 /></Button></div>
      {expanded && <SceneViewer command={command} full />}
    </DialogContent></Dialog>
  </section>;
}