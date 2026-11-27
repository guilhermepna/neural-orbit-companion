import { cn } from "@/lib/utils";

/** Small brand mark: a miniature of the neural orb. */
export function JarvisMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-block size-7 shrink-0 rounded-full shadow-[var(--shadow-glow)]",
        "bg-[radial-gradient(circle_at_35%_30%,var(--orb-core)_0%,var(--orb-cyan)_28%,var(--orb-blue)_58%,var(--orb-indigo)_85%,var(--space)_100%)]",
        className,
      )}
    />
  );
}
