import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, AudioLines, MessageSquareText, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AmbientGlow, NeuralOrb } from "@/components/jarvis/NeuralOrb";
import { SaasBackground } from "@/components/jarvis/SaasBackground";
import { useVoiceSession } from "@/lib/voice/use-voice-session";
import { useJarvis } from "@/lib/jarvis-store";
export const Route = createFileRoute("/voice")({
  head: () => ({ meta: [{ title: "JARVIS — Conversa por voz" }, { name: "description", content: "Converse por voz com JARVIS e acompanhe a transcrição em tempo real." }, { property: "og:title", content: "JARVIS — Conversa por voz" }, { property: "og:description", content: "Experiência imersiva com o orb neural reativo à sua voz." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: VoicePage,
});
function VoicePage() {
  const voice = useVoiceSession();
  const navigate = useNavigate();
  const speed = useJarvis((s) => s.orbSpeed);
  const sparkles = useJarvis((s) => s.orbSparkles);
  const labels = { idle: "Pronto para ouvir", listening: "Ouvindo...", thinking: "Processando...", speaking: "JARVIS falando..." };
  return <main className="relative flex h-dvh flex-col overflow-hidden bg-background">
    <SaasBackground /><AmbientGlow /><NeuralOrb variant="voice" state={voice.state} levelRef={voice.levelRef} speed={speed} sparkles={sparkles} className="absolute inset-0" />
    <header className="relative z-10 flex items-center justify-between px-4 py-5 sm:px-7"><Button asChild variant="ghost" size="icon" title="Voltar" aria-label="Voltar"><Link to="/"><ArrowLeft /></Link></Button><span className="text-sm font-semibold">JARVIS <span className="font-normal text-muted-foreground">/ Voz</span></span><AudioLines className="size-5 text-primary" /></header>
    <div className="pointer-events-none relative z-10 mt-2 text-center"><p className="text-[10px] font-semibold text-primary">CONVERSA POR VOZ</p><h1 className="mt-3 text-2xl font-medium" aria-live="polite">{labels[voice.state]}</h1></div>
    <div className="relative z-10 mt-auto flex flex-col items-center px-5 pb-7"><div className="mb-6 max-h-36 w-full max-w-xl overflow-y-auto text-center" aria-live="polite">{voice.error && <p role="alert" className="glass rounded-lg p-3 text-sm text-destructive">{voice.error}</p>}{voice.transcript && <p className="mb-3 text-sm text-muted-foreground">“{voice.transcript}”</p>}{voice.reply && <p className="text-sm leading-relaxed text-foreground">{voice.reply}</p>}</div>
    <div className="flex items-center gap-5"><Button variant={voice.active ? "secondary" : "default"} size="icon" className="size-16 rounded-full shadow-[var(--shadow-glow)]" aria-label={voice.active ? "Pausar microfone" : "Iniciar conversa por voz"} title={voice.active ? "Pausar microfone" : "Iniciar conversa por voz"} onClick={() => { if (voice.active) voice.stop(); else void voice.start(); }}>{voice.active ? <MicOff className="size-6" /> : <Mic className="size-6" />}</Button><Button variant="outline" size="icon" className="size-12 rounded-full" aria-label="Continuar no chat" title="Continuar no chat" onClick={() => { const id = voice.threadId.current; voice.stop(); if (id) void navigate({ to: "/chat/$threadId", params: { threadId: id } }); else void navigate({ to: "/chat" }); }}><MessageSquareText /></Button></div><p className="mt-4 text-xs text-muted-foreground">{voice.active ? "Microfone ativo" : "Microfone pausado"}</p></div>
  </main>;
}