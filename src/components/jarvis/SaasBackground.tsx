import { cn } from "@/lib/utils";

interface SaasBackgroundProps {
  className?: string;
  /** Faint blueprint grid, strongest at the top of the screen. */
  grid?: boolean;
  /** Cyan / blue / indigo aurora blobs. */
  blobs?: boolean;
  /** Film grain over everything. */
  noise?: boolean;
}

/**
 * Layered blue SaaS backdrop: soft wash, aurora glows, blueprint grid, a
 * hairline beam on the top edge, grain and a vignette. Reads airy blue in the
 * light theme and deep navy in the dark theme — every layer is token-driven.
 * Purely decorative: always aria-hidden and pointer-events-none.
 */
export function SaasBackground({ className, grid = true, blobs = true, noise = true }: SaasBackgroundProps) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden bg-saas-base", className)}>
      <div className="absolute inset-0 saas-wash" />
      {blobs && (
        <>
          <div className="saas-blend absolute -top-40 left-1/2 aspect-square w-[min(58rem,135vw)] -translate-x-1/2 rounded-full bg-orb-cyan/30 blur-[130px]" />
          <div className="saas-blend absolute top-1/3 -left-32 aspect-square w-[min(34rem,90vw)] rounded-full bg-orb-blue/25 blur-[140px]" />
          <div className="saas-blend absolute -right-32 bottom-[-10%] aspect-square w-[min(38rem,95vw)] rounded-full bg-orb-indigo/25 blur-[150px]" />
        </>
      )}
      {blobs && <div className="absolute inset-0 saas-corner-glow" />}
      {grid && <div className="absolute inset-0 saas-grid" />}
      <div className="absolute inset-0 saas-top-glow" />
      <div className="absolute inset-x-0 top-0 h-px saas-beam" />
      {noise && <div className="absolute inset-0 saas-noise" />}
      <div className="absolute inset-0 saas-vignette" />
    </div>
  );
}
