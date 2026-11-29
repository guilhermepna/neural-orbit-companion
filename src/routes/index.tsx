import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AudioLines, MessageSquareText } from "lucide-react";
import { AmbientGlow, NeuralOrb } from "@/components/jarvis/NeuralOrb";
import { SaasBackground } from "@/components/jarvis/SaasBackground";
import { OrbControls } from "@/components/jarvis/OrbControls";
import { useJarvis } from "@/lib/jarvis-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "JARVIS — Núcleo Neural" },
      { name: "description", content: "Página principal do JARVIS: orb neural 3D, status do núcleo e acesso ao modo voz e ao chat." },
      { property: "og:title", content: "JARVIS — Núcleo Neural" },
      { property: "og:description", content: "Orb neural 3D ciano-índigo com acesso ao modo voz e ao chat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function useSimulatedLatency() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(Math.round(18 + Math.random() * 22));
    tick();
    const id = window.setInterval(tick, 2400);
    return () => window.clearInterval(id);
  }, []);
  return ms;
}

function Home() {
  const speed = useJarvis((s) => s.orbSpeed);
  const sparkles = useJarvis((s) => s.orbSparkles);
  const [reset, setReset] = useState(0);
  const latency = useSimulatedLatency();

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background select-none">
      <SaasBackground />
      <AmbientGlow />
      <NeuralOrb variant="hero" speed={speed} sparkles={sparkles} resetSignal={reset} className="absolute inset-0" />

      <header className="pointer-events-none absolute top-6 left-6 z-10 max-w-xs">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="inline-block size-2 animate-pulse rounded-full bg-orb-cyan" />
          <span className="text-[11px] font-semibold tracking-wider text-primary/90 uppercase">JARVIS Core Engine</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground drop-shadow-md md:text-2xl">JARVIS Neural Orb</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Nova paleta ciano-índigo com núcleo brilhante, halo atmosférico e micro-brilhos bioluminescentes.
        </p>
      </header>

      <aside
        aria-label="Status do núcleo"
        className="glass absolute top-6 right-6 z-10 hidden rounded-2xl px-4 py-3 text-xs md:block"
      >
        <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1.5">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="flex items-center justify-end gap-1.5 font-semibold text-primary">
            <span className="size-1.5 rounded-full bg-orb-cyan" /> Online
          </dd>
          <dt className="text-muted-foreground">Latência</dt>
          <dd className="text-right font-semibold tabular-nums">{latency === null ? "—" : `${latency} ms`}</dd>
          <dt className="text-muted-foreground">Módulo neural</dt>
          <dd className="text-right font-semibold">Ativo</dd>
        </dl>
      </aside>

      <div className="absolute inset-x-0 bottom-6 z-10 flex flex-col items-center gap-4 px-4">
        <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <Link
            to="/voice"
            className="glass flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-foreground transition-all hover:border-primary/50 hover:shadow-[var(--shadow-glow)]"
          >
            <AudioLines className="size-4 text-primary" />
            Modo Voz
          </Link>
          <Link
            to="/chat"
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.02]"
          >
            <MessageSquareText className="size-4" />
            Abrir Chat
          </Link>
        </div>
        <OrbControls onReset={() => setReset((r) => r + 1)} />
      </div>
    </main>
  );
}
