import { useEffect, useRef, useState } from "react";
import type { FileUIPart } from "ai";
import { Boxes, FileText, Mic, MicOff, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import {
  PromptInput,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputProvider,
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  usePromptInputController,
} from "@/components/ai-elements/prompt-input";
import { JARVIS_MODELS, isJarvisModel } from "@/lib/jarvis-models";
import { useJarvis, type Attachment, type ThreadStatus } from "@/lib/jarvis-store";
import { createWebSpeechInput, isRecognitionSupported, type SpeechInput } from "@/lib/voice/speech";
import { cn } from "@/lib/utils";

export interface ComposerSubmit {
  text: string;
  images: string[];
  extraContext: string;
  attachments: Attachment[];
  preferVisual: boolean;
}

const TEXT_EXT = /\.(md|txt|csv|json|ts|tsx|js|jsx|py|html|css|xml|yml|yaml|sql|java|go|rs|rb|php|c|cpp|h)$/i;
const ACCEPT = "image/*,text/*,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.xml,.yml,.yaml,.sql";

function decodeDataUrl(url: string) {
  const comma = url.indexOf(",");
  const meta = url.slice(0, comma);
  const payload = url.slice(comma + 1);
  if (meta.includes(";base64")) {
    const bin = atob(payload);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return decodeURIComponent(payload);
}

export function prepareFiles(files: FileUIPart[]) {
  const images: string[] = [];
  const blocks: string[] = [];
  const attachments: Attachment[] = [];
  const rejected: string[] = [];
  for (const f of files) {
    const name = f.filename ?? "arquivo";
    if (!f.url.startsWith("data:")) {
      rejected.push(name);
      continue;
    }
    if (f.mediaType.startsWith("image/")) {
      images.push(f.url);
      attachments.push({ name, mediaType: f.mediaType });
    } else if (f.mediaType.startsWith("text/") || f.mediaType.includes("json") || TEXT_EXT.test(name)) {
      const text = decodeDataUrl(f.url).slice(0, 40000);
      blocks.push(`Arquivo anexado: ${name}\n\`\`\`\n${text}\n\`\`\``);
      attachments.push({ name, mediaType: f.mediaType || "text/plain" });
    } else {
      rejected.push(name);
    }
  }
  return { images: images.slice(0, 4), extraContext: blocks.join("\n\n"), attachments, rejected };
}

function AttachmentChips() {
  const att = usePromptInputAttachments();
  if (!att.files.length) return null;
  return (
    <PromptInputHeader className="flex-wrap gap-2 px-3 pt-3">
      {att.files.map((f) => (
        <span key={f.id} className="flex max-w-56 items-center gap-1.5 rounded-lg border border-border bg-secondary px-2 py-1 text-xs">
          {f.mediaType.startsWith("image/") ? (
            <img src={f.url} alt="" className="size-5 rounded object-cover" />
          ) : (
            <FileText className="size-3.5 shrink-0 text-primary" />
          )}
          <span className="truncate">{f.filename}</span>
          <button type="button" aria-label={`Remover ${f.filename ?? "anexo"}`} onClick={() => att.remove(f.id)} className="text-muted-foreground hover:text-foreground">
            <X className="size-3" />
          </button>
        </span>
      ))}
    </PromptInputHeader>
  );
}

function AttachButton() {
  const att = usePromptInputAttachments();
  return (
    <PromptInputButton tooltip="Anexar arquivo" aria-label="Anexar arquivo" onClick={() => att.openFileDialog()}>
      <Paperclip className="size-4" />
    </PromptInputButton>
  );
}

function DictationButton() {
  const ctl = usePromptInputController();
  const [on, setOn] = useState(false);
  const rec = useRef<SpeechInput | null>(null);
  const base = useRef("");
  const supported = useRef(false);
  useEffect(() => {
    supported.current = isRecognitionSupported();
    return () => rec.current?.abort();
  }, []);
  const toggle = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    if (!supported.current) {
      toast.error("Ditado por voz não é suportado neste navegador. Experimente o Chrome ou o Edge.");
      return;
    }
    base.current = ctl.textInput.value ? `${ctl.textInput.value.trim()} ` : "";
    rec.current = createWebSpeechInput(
      {
        onInterim: (t) => ctl.textInput.setInput(base.current + t),
        onFinal: (t) => {
          base.current += `${t} `;
          ctl.textInput.setInput(base.current);
        },
        onError: (code) => {
          if (code === "not-allowed") toast.error("Permita o acesso ao microfone para ditar.");
        },
        onEnd: () => setOn(false),
      },
      { continuous: true },
    );
    rec.current?.start();
    setOn(true);
  };
  return (
    <PromptInputButton
      tooltip={on ? "Parar ditado" : "Ditar por voz"}
      aria-label={on ? "Parar ditado" : "Ditar por voz"}
      onClick={toggle}
      className={cn(on && "bg-primary/20 text-primary")}
    >
      {on ? <MicOff className="size-4" /> : <Mic className="size-4" />}
    </PromptInputButton>
  );
}

interface ComposerProps {
  onSubmit: (m: ComposerSubmit) => void;
  status?: ThreadStatus;
  onStop?: () => void;
  placeholder?: string;
  className?: string;
  size?: "large" | "regular";
}

function ComposerInner({ onSubmit, status = "ready", onStop, placeholder, className, size = "regular" }: ComposerProps) {
  const model = useJarvis((s) => s.model);
  const setModel = useJarvis((s) => s.setModel);
  const [visual, setVisual] = useState(false);
  const busy = status === "submitted" || status === "streaming";
  const ctl = usePromptInputController();
  const empty = !ctl.textInput.value.trim() && !ctl.attachments.files.length;

  return (
    <PromptInput
      accept={ACCEPT}
      multiple
      maxFiles={6}
      maxFileSize={6 * 1024 * 1024}
      onError={(e) => toast.error(e.code === "max_file_size" ? "Arquivo maior que 6 MB." : e.code === "accept" ? "Formato não suportado: envie imagens ou arquivos de texto/código." : "Máximo de 6 anexos.")}
      onSubmit={(msg) => {
        if (busy) return;
        const prepared = prepareFiles(msg.files);
        if (prepared.rejected.length) toast.error(`Não consegui ler: ${prepared.rejected.join(", ")}`);
        if (!msg.text.trim() && !prepared.attachments.length) return;
        onSubmit({
          text: msg.text.trim(),
          images: prepared.images,
          extraContext: prepared.extraContext,
          attachments: prepared.attachments,
          preferVisual: visual,
        });
      }}
      className={cn(
        "[&_[data-slot=input-group]]:rounded-3xl [&_[data-slot=input-group]]:border-primary/25 [&_[data-slot=input-group]]:bg-card [&_[data-slot=input-group]]:backdrop-blur-xl [&_[data-slot=input-group]]:shadow-[var(--shadow-glow)]",
        className,
      )}
    >
      <AttachmentChips />
      <PromptInputTextarea
        autoFocus
        placeholder={placeholder ?? "Pergunte qualquer coisa ao JARVIS…"}
        className={cn("px-4 pt-4 text-[15px]", size === "large" ? "min-h-24" : "min-h-14")}
      />
      <PromptInputFooter className="px-2 pb-2">
        <PromptInputTools className="min-w-0 gap-1">
          <AttachButton />
          <PromptInputSelect value={model} onValueChange={(v) => isJarvisModel(v) && setModel(v)}>
            <PromptInputSelectTrigger aria-label="Modelo" className="h-8 max-w-36 text-xs sm:max-w-none">
              <PromptInputSelectValue />
            </PromptInputSelectTrigger>
            <PromptInputSelectContent>
              {JARVIS_MODELS.map((m) => (
                <PromptInputSelectItem key={m.id} value={m.id}>
                  <span className="font-medium">{m.label}</span>
                  <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{m.hint}</span>
                </PromptInputSelectItem>
              ))}
            </PromptInputSelectContent>
          </PromptInputSelect>
          <PromptInputButton
            tooltip="Explicação visual 3D"
            aria-pressed={visual}
            aria-label="Explicação visual"
            onClick={() => setVisual((v) => !v)}
            className={cn("gap-1.5 text-xs", visual && "bg-primary/20 text-primary")}
          >
            <Boxes className="size-4" />
            <span className="hidden sm:inline">Visual</span>
          </PromptInputButton>
        </PromptInputTools>
        <div className="flex shrink-0 items-center gap-1">
          <DictationButton />
          <PromptInputSubmit status={status} disabled={!busy && empty} {...(onStop ? { onStop } : {})} className="rounded-full" />
        </div>
      </PromptInputFooter>
    </PromptInput>
  );
}

export function Composer(props: ComposerProps) {
  return (
    <PromptInputProvider>
      <ComposerInner {...props} />
    </PromptInputProvider>
  );
}
