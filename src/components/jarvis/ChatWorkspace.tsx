import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Boxes, Code2, Copy, FileText, Lightbulb, RotateCcw, Search, Sparkles, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Composer, type ComposerSubmit } from "./Composer";
import { AmbientGlow, NeuralOrb } from "./NeuralOrb";
import { VisualExplanationEngine } from "./VisualExplanationEngine";
import { JarvisMark } from "./JarvisMark";
import { SHORTCUTS } from "@/lib/jarvis-shortcuts";
import { useJarvis, type ChatMessage, type SendOptions } from "@/lib/jarvis-store";
import { extractVisualCommand } from "@/lib/visual/registry";
import { extractMediaCommand } from "@/lib/media/command";
import { MediaExplanation } from "./MediaExplanation";
import { useTts } from "@/lib/voice/use-tts";

const ICONS = { search: Search, idea: Lightbulb, code: Code2, book: BookOpen, file: FileText, visual: Boxes };

export function ShortcutGrid({ onSelect }: { onSelect: (text: string, visual: boolean) => void }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">{SHORTCUTS.map((s) => { const Icon = ICONS[s.icon]; return <Button key={s.title} variant="outline" onClick={() => onSelect(s.prompt, "visual" in s && s.visual)} className="group relative h-auto min-h-24 flex-col items-start justify-start gap-2 whitespace-normal border-border bg-card/40 p-3 text-left hover:border-primary/40 sm:p-4"><Icon className="text-primary/80" /><span className="text-xs font-medium">{s.title}</span><span className="hidden text-[10px] font-normal leading-relaxed text-muted-foreground sm:block">{s.detail}</span><ArrowUpRight className="absolute top-3 right-3 size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" /></Button>; })}</div>;
}

function Reply({ message, busy, last, onRegenerate }: { message: ChatMessage; busy: boolean; last: boolean; onRegenerate: () => void }) {
  const visual = extractVisualCommand(message.content);
  const { markdown, media } = extractMediaCommand(visual.markdown);
  const command = visual.command;
  const tts = useTts();
  const copy = async () => { try { await navigator.clipboard.writeText(markdown); toast.success("Resposta copiada."); } catch { toast.error("Não foi possível copiar a resposta."); } };
  return <Message from="assistant" className="max-w-full"><div className="mb-1 flex items-center gap-2"><JarvisMark className="size-5" /><span className="text-xs font-semibold">JARVIS</span></div><MessageContent className="w-full overflow-visible leading-7"><MessageResponse isAnimating={busy}>{markdown}</MessageResponse>{!message.content && !message.error && <Shimmer>JARVIS está processando...</Shimmer>}{media && <MediaExplanation command={media} />}{command && <VisualExplanationEngine command={command} />}{message.error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{message.error}</p>}</MessageContent>
    {(!busy || markdown) && <MessageActions><MessageAction tooltip="Copiar resposta" onClick={copy} disabled={!markdown}><Copy /></MessageAction><MessageAction tooltip={tts.speakingId === message.id ? "Parar áudio" : "Ouvir resposta"} onClick={() => { if (!tts.toggle(message.id, markdown)) toast.error("Áudio não está disponível neste navegador."); }} disabled={!markdown}>{tts.speakingId === message.id ? <VolumeX /> : <Volume2 />}</MessageAction>{last && <MessageAction tooltip="Gerar novamente" onClick={onRegenerate} disabled={busy}><RotateCcw /></MessageAction>}</MessageActions>}
  </Message>;
}

export function ChatWorkspace({ threadId }: { threadId?: string }) {
  const navigate = useNavigate();
  const threads = useJarvis((s) => s.threads);
  const hydrated = useJarvis((s) => s.hydrated);
  const status = useJarvis((s) => threadId ? s.status[threadId] ?? "ready" : "ready");
  const speed = useJarvis((s) => s.orbSpeed);
  const sparkles = useJarvis((s) => s.orbSparkles);
  const thread = threads.find((t) => t.id === threadId);
  const [reset, setReset] = useState(0);
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    if (!threadId || !hydrated) return;
    const pending = useJarvis.getState().takePending(threadId);
    if (pending) void useJarvis.getState().sendMessage(threadId, pending.text, pending.options);
  }, [threadId, hydrated]);
  const send = (text: string, options: SendOptions = {}) => {
    if (threadId && thread) { void useJarvis.getState().sendMessage(threadId, text, options); return; }
    const id = useJarvis.getState().createThread();
    useJarvis.getState().queueMessage(id, text, options);
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  };
  const submit = (m: ComposerSubmit) => send(m.text, { images: m.images, extraContext: m.extraContext, attachments: m.attachments, preferVisual: m.preferVisual });
  if (!hydrated) return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Carregando conversas…</div>;
  if (threadId && !thread) return <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center"><MessageSquareMissing /><h1 className="text-xl font-semibold">Conversa não encontrada</h1><p className="text-sm text-muted-foreground">Ela pode ter sido excluída ou estar salva em outro navegador.</p><Button asChild><Link to="/chat">Nova conversa</Link></Button></div>;
  const messages = thread?.messages ?? [];
  if (!messages.length) return <main className="relative min-h-0 flex-1 overflow-y-auto"><div className="relative mx-auto w-full max-w-3xl px-5 pb-8 sm:px-10">
    <div className="relative mx-auto h-48 w-full max-w-md sm:h-60"><AmbientGlow /><NeuralOrb variant="hero" speed={speed} sparkles={sparkles} resetSignal={reset} className="absolute inset-0" /></div>
    <div className="relative -mt-3 mb-7 text-center"><p className="mb-3 flex items-center justify-center gap-2 text-[10px] font-semibold text-primary"><Sparkles className="size-3" />SEU ASSISTENTE NEURAL</p><h1 className="text-2xl font-semibold leading-snug sm:text-3xl">Olá, Antony.<br /><span className="text-muted-foreground">Como posso ajudar hoje?</span></h1></div>
    <Composer onSubmit={submit} size="large" /><div className="mt-7"><ShortcutGrid onSelect={(text, visual) => send(text, { preferVisual: visual })} /></div>
    <div className="mt-7 flex justify-center"><Button variant="ghost" size="sm" className="text-[10px] text-muted-foreground" onClick={() => setReset((s) => s + 1)}><RotateCcw className="size-3" />Resetar Orb</Button></div>
  </div></main>;
  return <main className="flex min-h-0 flex-1 flex-col">
    <div className="mx-auto flex w-full max-w-3xl shrink-0 items-center gap-2 px-5 py-2"><NeuralOrb variant="compact" state={busy ? "thinking" : "idle"} className="size-12 shrink-0" /><div className="min-w-0"><h1 className="truncate text-sm font-medium">{thread?.title}</h1><p className="mt-1 text-[10px] text-muted-foreground">{busy ? "Processando…" : "Pronto para continuar"}</p></div></div>
    <Conversation><ConversationContent className="mx-auto w-full max-w-3xl gap-7 px-5 py-6 sm:px-8">{messages.map((m, index) => m.role === "user" ? <Message key={m.id} from="user"><MessageContent><p className="whitespace-pre-wrap break-words">{m.content}</p>{m.attachments?.map((a, i) => <span key={`${a.name}-${i}`} className="mt-2 flex items-center gap-2 text-xs text-primary"><FileText className="size-3" />{a.name}</span>)}</MessageContent></Message> : <Reply key={m.id} message={m} busy={busy && index === messages.length - 1} last={index === messages.length - 1} onRegenerate={() => { if (threadId) void useJarvis.getState().regenerate(threadId); }} />)}</ConversationContent><ConversationScrollButton /></Conversation>
    <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-2 pb-4 sm:px-8"><Composer onSubmit={submit} status={status} onStop={() => { if (threadId) useJarvis.getState().stop(threadId); }} /><p className="mt-2 text-center text-[9px] text-muted-foreground">JARVIS pode cometer erros. Verifique informações importantes.</p></div>
  </main>;
}
function MessageSquareMissing() { return <Boxes className="size-8 text-primary" />; }