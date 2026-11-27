import { useEffect, useRef } from "react";
import * as THREE from "three";
import { orbFragmentShader, orbVertexShader } from "@/lib/orb-shaders";
import { cn } from "@/lib/utils";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";
export type OrbVariant = "hero" | "voice" | "compact";

interface NeuralOrbProps {
  variant?: OrbVariant;
  state?: OrbState;
  /** 0..1 audio level, read every frame */
  levelRef?: { current: number };
  speed?: number;
  sparkles?: boolean;
  /** increment to reset the orb's angle */
  resetSignal?: number;
  className?: string;
}

const STATE_TUNING: Record<OrbState, { disp: number; time: number; energy: number }> = {
  idle: { disp: 0.42, time: 1, energy: 0 },
  listening: { disp: 0.38, time: 1.1, energy: 0.35 },
  thinking: { disp: 0.55, time: 2.6, energy: 0.6 },
  speaking: { disp: 0.48, time: 1.6, energy: 0.5 },
};

export function NeuralOrb({
  variant = "hero",
  state = "idle",
  levelRef,
  speed = 1,
  sparkles = true,
  resetSignal = 0,
  className,
}: NeuralOrbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const live = useRef({ state, speed, sparkles, levelRef });
  live.current = { state, speed, sparkles, levelRef };
  const resetRef = useRef<() => void>(() => {});

  useEffect(() => {
    resetRef.current();
  }, [resetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const interactive = variant !== "compact";

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      container.dataset["orbFallback"] = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, variant === "compact" ? 5.6 : 8.4);

    const uniforms = {
      uTime: { value: 0 },
      uDisplacement: { value: 0.42 },
      uPulse: { value: 1.0 },
      uEnergy: { value: 0 },
      uSparklesEnabled: { value: 1.0 },
      uColorCore: { value: new THREE.Color("#E6FBFF") },
      uColorCyan: { value: new THREE.Color("#00E6FF") },
      uColorBlue: { value: new THREE.Color("#1590FF") },
      uColorIndigo: { value: new THREE.Color("#3A32D6") },
      uColorDeep: { value: new THREE.Color("#071225") },
    };
    const geometry = new THREE.IcosahedronGeometry(2.1, variant === "compact" ? 36 : 80);
    const material = new THREE.ShaderMaterial({ vertexShader: orbVertexShader, fragmentShader: orbFragmentShader, uniforms });
    const orb = new THREE.Mesh(geometry, material);
    orb.rotation.set(0.28, 0, -0.12);
    scene.add(orb);

    // Particle field
    let particles: THREE.Points | null = null;
    if (variant !== "compact") {
      const count = variant === "voice" ? 900 : 600;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const r = 2.9 + Math.random() * 3.2;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
        pos[i * 3 + 2] = r * Math.cos(ph);
      }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({
        color: new THREE.Color("#7FEFFF"),
        size: 0.035,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      particles = new THREE.Points(pg, pm);
      scene.add(particles);
    }

    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      // keep orb fully visible in tall/narrow containers
      const fit = variant === "compact" ? 5.6 : 8.4;
      camera.position.z = w < h ? fit * Math.min(1.6, h / w) * 0.85 : fit;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    // Drag with inertia
    let dragging = false;
    let px = 0;
    let py = 0;
    let vx = 0;
    let vy = 0.005;
    const down = (e: PointerEvent) => {
      dragging = true;
      px = e.clientX;
      py = e.clientY;
      container.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      vy = (e.clientX - px) * 0.004;
      vx = (e.clientY - py) * 0.004;
      px = e.clientX;
      py = e.clientY;
    };
    const up = () => {
      dragging = false;
    };
    if (interactive) {
      container.addEventListener("pointerdown", down);
      container.addEventListener("pointermove", move);
      container.addEventListener("pointerup", up);
      container.addEventListener("pointercancel", up);
    }
    resetRef.current = () => {
      orb.rotation.set(0.28, 0, -0.12);
      vx = 0;
      vy = 0.005;
    };

    const clock = new THREE.Clock();
    let t = 0;
    let level = 0;
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const { state: st, speed: sp, sparkles: spk, levelRef: lr } = live.current;
      const tune = STATE_TUNING[st];
      const target = lr ? Math.max(0, Math.min(1, lr.current)) : 0;
      level += (target - level) * Math.min(1, dt * 14);
      t += dt * sp * tune.time;
      uniforms.uTime.value = t;
      uniforms.uSparklesEnabled.value = spk ? 1 : 0;
      const k = Math.min(1, dt * 4);
      uniforms.uDisplacement.value += (tune.disp + level * 0.45 - uniforms.uDisplacement.value) * k;
      uniforms.uEnergy.value += (tune.energy + level * 0.8 - uniforms.uEnergy.value) * k;
      uniforms.uPulse.value = 1 + level * 4;
      const scale = 1 + level * 0.08;
      orb.scale.setScalar(scale);

      if (!dragging) {
        vy = THREE.MathUtils.lerp(vy, 0.0045 * sp * (st === "thinking" ? 2.2 : 1), 0.02);
        vx = THREE.MathUtils.lerp(vx, 0, 0.03);
      }
      orb.rotation.y += vy;
      orb.rotation.x += vx;
      if (particles) {
        particles.rotation.y -= 0.0008 * sp;
        particles.rotation.x += 0.0003 * sp;
        particles.scale.setScalar(1 + level * 0.15);
      }
      renderer.render(scene, camera);
    };
    animate();
    container.dataset["orbReady"] = "true";

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      container.removeEventListener("pointerdown", down);
      container.removeEventListener("pointermove", move);
      container.removeEventListener("pointerup", up);
      container.removeEventListener("pointercancel", up);
      geometry.dispose();
      material.dispose();
      if (particles) {
        particles.geometry.dispose();
        (particles.material as THREE.Material).dispose();
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [variant]);

  return (
    <div
      ref={containerRef}
      data-testid={`orb-${variant}`}
      className={cn(
        "relative touch-none",
        variant !== "compact" && "cursor-grab active:cursor-grabbing",
        className,
      )}
    />
  );
}

export function AmbientGlow({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 flex items-center justify-center opacity-40", className)}>
      <div className="ambient-glow aspect-square w-[min(460px,80vw)] rounded-full" />
    </div>
  );
}
