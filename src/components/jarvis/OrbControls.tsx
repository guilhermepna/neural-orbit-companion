import { RotateCcw, Star } from "lucide-react";
import { useJarvis } from "@/lib/jarvis-store";
import { cn } from "@/lib/utils";

export function OrbControls({ onReset, className }: { onReset: () => void; className?: string }) {
  const speed = useJarvis((s) => s.orbSpeed);
  const sparkles = useJarvis((s) => s.orbSparkles);
  const setSpeed = useJarvis((s) => s.setOrbSpeed);
  const setSparkles = useJarvis((s) => s.setOrbSparkles);
  return (
    <nav
      aria-label="Controles do Orb"
      className={cn("glass flex items-center gap-2.5 rounded-full px-3 py-2 shadow-[var(--shadow-glow)]", className)}
    >
      <button
        type="button"
        onClick={onReset}
        className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
      >
        <RotateCcw className="size-3.5" />
        <span>Resetar</span>
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        type="button"
        aria-pressed={sparkles}
        onClick={() => setSparkles(!sparkles)}
        className={cn(
          "flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/15 px-3 py-1.5 text-xs font-medium text-primary transition-all hover:bg-primary/25",
          !sparkles && "opacity-60",
        )}
      >
        <Star className="size-3.5 fill-current" />
        <span>
          Sparkles: <strong className="font-semibold">{sparkles ? "ON" : "OFF"}</strong>
        </span>
      </button>
      <span className="hidden h-4 w-px bg-border sm:block" />
      <label className="hidden items-center gap-2 pl-1 text-xs sm:flex">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Velocidade</span>
        <input
          type="range"
          min={0.2}
          max={2.2}
          step={0.1}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="h-1.5 w-20 cursor-pointer accent-[var(--orb-cyan)]"
          aria-label="Velocidade"
        />
      </label>
    </nav>
  );
}
