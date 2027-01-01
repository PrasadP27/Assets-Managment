"use client";

import { cn } from "cn";
import { useEffect, useRef } from "react";

export interface DotGridProps {
  className?: string;
  baseColor?: string;
  activeColor?: string;
  shape?: "circle" | "square";
  dotSize?: number;
  gap?: number;
  proximity?: number;
  strength?: number;
  bounce?: number;
  tension?: number;
  returnDuration?: number;
  shockRadius?: number;
  shockStrength?: number;
  swell?: number;
  stretch?: number;
  glow?: number;
  fade?: number;
  intro?: boolean;
}

type Rgb = [number, number, number];
interface Dot {
  hx: number;
  hy: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  distCenter: number;
}

/** Parses a CSS color string into an RGB triplet via an offscreen canvas probe. */
function parseColor(value: string, fallback: Rgb): Rgb {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return fallback;
  probe.fillStyle = "#000000";
  probe.fillStyle = value;
  const resolved = probe.fillStyle;
  if (resolved.startsWith("#") && resolved.length === 7) {
    return [
      parseInt(resolved.slice(1, 3), 16),
      parseInt(resolved.slice(3, 5), 16),
      parseInt(resolved.slice(5, 7), 16),
    ];
  }
  const match = resolved.match(/\d+(\.\d+)?/g);
  return match && match.length >= 3
    ? [Number(match[0]), Number(match[1]), Number(match[2])]
    : fallback;
}

/** Interactive spring-physics canvas dot grid reacting to pointer motion and clicks. */
export function DotGrid({
  className,
  baseColor,
  activeColor,
  shape = "circle",
  dotSize = 5,
  gap = 18,
  proximity = 140,
  strength = 1,
  bounce = 0.6,
  tension = 0.4,
  returnDuration = 0.8,
  shockRadius = 320,
  shockStrength = 5,
  swell = 0.8,
  stretch = 0.5,
  glow = 0.5,
  fade = 0,
  intro = true,
}: DotGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const pointer = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, active: false };
    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let maxDist = 1;
    let rafId = 0;
    let introStart = intro && !reduced ? performance.now() : -1;
    let baseRgb: Rgb = [231, 233, 237];
    let activeRgb: Rgb = [9, 11, 12];

    /** Resolves theme-aware or explicit base/active colors into RGB triplets. */
    function readColors() {
      const styles = getComputedStyle(document.documentElement);
      baseRgb = parseColor(baseColor ?? styles.getPropertyValue("--border").trim(), baseRgb);
      activeRgb = parseColor(
        activeColor ?? styles.getPropertyValue("--foreground").trim(),
        activeRgb,
      );
    }

    /** Rebuilds the dot array and resizes the backing buffer for crisp HiDPI output. */
    function resize() {
      if (!canvas || !host || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = Math.max(6, dotSize + gap);
      const cols = Math.max(1, Math.floor(width / step));
      const rows = Math.max(1, Math.floor(height / step));
      const startX = (width - (cols - 1) * step) / 2;
      const startY = (height - (rows - 1) * step) / 2;
      const cx = width / 2;
      const cy = height / 2;
      maxDist = Math.max(1, Math.hypot(cx, cy));

      dots = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = startX + c * step;
          const hy = startY + r * step;
          dots.push({ hx, hy, ox: 0, oy: 0, vx: 0, vy: 0, distCenter: Math.hypot(hx - cx, hy - cy) });
        }
      }
      schedule();
    }

    /** Steps spring physics and renders one frame; stops automatically when settled. */
    function frame(now: number) {
      rafId = 0;
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const stiffness = (0.04 + clamp01(tension) * 0.14) / Math.max(0.35, returnDuration);
      const damping = 0.82 - clamp01(1 - bounce) * 0.18;
      const introElapsed = introStart >= 0 ? (now - introStart) / 700 : 2;
      let moving = introStart >= 0 && introElapsed < 1.6;
      if (!moving && introStart >= 0) introStart = -1;

      const baseR = dotSize / 2;
      const [br, bg, bb] = baseRgb;
      const [ar, ag, ab] = activeRgb;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let heat = 0;

        if (!reduced) {
          if (pointer.active) {
            const dx = d.hx - pointer.x;
            const dy = d.hy - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < proximity && dist > 0.001) {
              const t = 1 - dist / proximity;
              heat = t * t * (3 - 2 * t);
              const push = heat * strength * 0.55;
              d.vx += (dx / dist) * push + pointer.vx * heat * strength * 0.035;
              d.vy += (dy / dist) * push + pointer.vy * heat * strength * 0.035;
            }
          }
          d.vx += -d.ox * stiffness;
          d.vy += -d.oy * stiffness;
          d.vx *= damping;
          d.vy *= damping;
          d.ox += d.vx;
          d.oy += d.vy;
          if (Math.abs(d.ox) + Math.abs(d.oy) + Math.abs(d.vx) + Math.abs(d.vy) > 0.08) {
            moving = true;
          } else {
            d.ox = d.oy = d.vx = d.vy = 0;
          }
        }

        const edgeAlpha = fade > 0 ? clamp01(1 - (d.distCenter / maxDist) * fade) : 1;
        let introScale = 1;
        if (introStart >= 0) {
          const p = clamp01(introElapsed - (d.distCenter / maxDist) * 0.55);
          introScale = 1 - (1 - p) ** 3;
        }
        const scale = (1 + heat * swell * 0.75) * introScale;
        if (scale <= 0.02 || edgeAlpha <= 0.01) continue;

        const x = d.hx + d.ox;
        const y = d.hy + d.oy;
        const disp = Math.hypot(d.vx, d.vy);
        const mix = clamp01(heat + Math.min(0.6, disp * 0.06));
        const r = Math.round(br + (ar - br) * mix);
        const g = Math.round(bg + (ag - bg) * mix);
        const b = Math.round(bb + (ab - bb) * mix);

        if (glow > 0 && mix > 0.08) {
          ctx.fillStyle = `rgba(${r},${g},${b},${(mix * glow * 0.22 * edgeAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, baseR * scale * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${r},${g},${b},${edgeAlpha.toFixed(3)})`;
        ctx.save();
        ctx.translate(x, y);
        if (stretch > 0 && disp > 0.15) {
          ctx.rotate(Math.atan2(d.vy, d.vx));
          const sx = 1 + Math.min(1.6, disp * stretch * 0.12);
          ctx.scale(sx, 1 / Math.sqrt(sx));
        }
        const drawR = baseR * scale;
        ctx.beginPath();
        if (shape === "square") {
          ctx.fillRect(-drawR, -drawR, drawR * 2, drawR * 2);
        } else {
          ctx.arc(0, 0, drawR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      pointer.vx *= 0.65;
      pointer.vy *= 0.65;
      if (moving || (pointer.active && !reduced)) schedule();
    }

    /** Queues one animation frame when no draw frame is already pending. */
    function schedule() {
      if (!rafId) rafId = window.requestAnimationFrame(frame);
    }

    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = host.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      pointer.vx = pointer.active ? nx - pointer.px : 0;
      pointer.vy = pointer.active ? ny - pointer.py : 0;
      pointer.px = pointer.x = nx;
      pointer.py = pointer.y = ny;
      pointer.active = true;
      schedule();
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.vx = pointer.vy = 0;
      schedule();
    };
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      const rect = host.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const dx = d.hx - cx;
        const dy = d.hy - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < shockRadius && dist > 0.001) {
          const force = (1 - dist / shockRadius) * shockStrength * 0.9;
          d.vx += (dx / dist) * force;
          d.vy += (dy / dist) * force;
        }
      }
      schedule();
    };

    const ro = new ResizeObserver(resize);
    const mo = new MutationObserver(() => {
      readColors();
      schedule();
    });
    readColors();
    ro.observe(host);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown, { passive: true });
    resize();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      mo.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, [
    baseColor,
    activeColor,
    shape,
    dotSize,
    gap,
    proximity,
    strength,
    bounce,
    tension,
    returnDuration,
    shockRadius,
    shockStrength,
    swell,
    stretch,
    glow,
    fade,
    intro,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
