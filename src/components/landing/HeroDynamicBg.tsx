"use client";

import { useEffect, useRef } from "react";

interface OrbitCard {
  /** Base horizontal position (0..1) on outer left/right flanks */
  baseX: number;
  /** Base vertical position (0..1) */
  baseY: number;
  w: number;
  h: number;
  baseAngle: number;
  bobAmp: number;
  bobSpeed: number;
  bobPhase: number;
  depth: number;
  state: "CONFIRMED" | "UNCLEAR" | "MISSING";
  pulseSpeed: number;
  pulseOffset: number;
}

const STATE_STYLE = {
  CONFIRMED: {
    pill: "#BFE5C4",
    accent: "#0B5D3B",
    line: "rgba(11, 93, 59, 0.24)",
  },
  UNCLEAR: {
    pill: "#FFD76A",
    accent: "#8A5200",
    line: "rgba(138, 82, 0, 0.22)",
  },
  MISSING: {
    pill: "#FFB4A0",
    accent: "#A33726",
    line: "rgba(163, 55, 38, 0.20)",
  },
} as const;

const CARDS: OrbitCard[] = [
  // Left flank — well clear of center headline
  { baseX: 0.085, baseY: 0.22, w: 96, h: 56, baseAngle: -0.14, bobAmp: 9, bobSpeed: 0.72, bobPhase: 0.2, depth: 0.9, state: "CONFIRMED", pulseSpeed: 0.22, pulseOffset: 0.1 },
  { baseX: 0.055, baseY: 0.48, w: 84, h: 50, baseAngle: 0.11, bobAmp: 11, bobSpeed: 0.58, bobPhase: 1.7, depth: 0.65, state: "UNCLEAR", pulseSpeed: 0.18, pulseOffset: 0.55 },
  { baseX: 0.13, baseY: 0.74, w: 92, h: 54, baseAngle: -0.09, bobAmp: 8, bobSpeed: 0.66, bobPhase: 3.1, depth: 1.0, state: "MISSING", pulseSpeed: 0.2, pulseOffset: 0.8 },
  { baseX: 0.205, baseY: 0.13, w: 68, h: 42, baseAngle: 0.16, bobAmp: 7, bobSpeed: 0.8, bobPhase: 2.2, depth: 0.5, state: "UNCLEAR", pulseSpeed: 0.16, pulseOffset: 0.35 },

  // Right flank — well clear of center headline
  { baseX: 0.915, baseY: 0.21, w: 94, h: 54, baseAngle: 0.13, bobAmp: 10, bobSpeed: 0.64, bobPhase: 0.9, depth: 0.95, state: "UNCLEAR", pulseSpeed: 0.21, pulseOffset: 0.2 },
  { baseX: 0.945, baseY: 0.49, w: 86, h: 52, baseAngle: -0.12, bobAmp: 9, bobSpeed: 0.75, bobPhase: 2.5, depth: 0.7, state: "CONFIRMED", pulseSpeed: 0.19, pulseOffset: 0.65 },
  { baseX: 0.87, baseY: 0.76, w: 98, h: 56, baseAngle: 0.08, bobAmp: 11, bobSpeed: 0.6, bobPhase: 4.0, depth: 1.0, state: "CONFIRMED", pulseSpeed: 0.23, pulseOffset: 0.4 },
  { baseX: 0.79, baseY: 0.14, w: 70, h: 42, baseAngle: -0.15, bobAmp: 7, bobSpeed: 0.78, bobPhase: 1.3, depth: 0.55, state: "MISSING", pulseSpeed: 0.17, pulseOffset: 0.9 },
];

export default function HeroDynamicBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let time = 0;
    let isVisible = true;
    let lastFrameTime = 0;
    const FRAME_INTERVAL = 1000 / 30; // Smooth ambient motion at 30fps without pegging GPU/CPU

    let targetPx = 0;
    let targetPy = 0;
    let px = 0;
    let py = 0;

    // Offscreen static backdrop cache (rebuilt only on resize)
    const staticCanvas = document.createElement("canvas");
    const staticCtx = staticCanvas.getContext("2d");

    // Cached wave gradients (rebuilt only on resize)
    let topWaveGrad: CanvasGradient | null = null;
    let topWaveGrad2: CanvasGradient | null = null;
    let botWaveGrad: CanvasGradient | null = null;

    function buildStaticLayer(dpr: number) {
      if (!staticCtx || width === 0 || height === 0) return;

      staticCanvas.width = Math.max(1, Math.floor(width * dpr));
      staticCanvas.height = Math.max(1, Math.floor(height * dpr));
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Rich sunlit mint-emerald editorial base
      const base = staticCtx.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, "#CEE7DE");
      base.addColorStop(0.5, "#E6F2EE");
      base.addColorStop(1, "#D6ECE4");
      staticCtx.fillStyle = base;
      staticCtx.fillRect(0, 0, width, height);

      // 2. Sculptural sunlit corner blooms (subtle gold + emerald + leaf)
      const topLeftGlow = staticCtx.createRadialGradient(
        width * 0.1,
        height * 0.08,
        0,
        width * 0.1,
        height * 0.08,
        Math.max(width, height) * 0.48
      );
      topLeftGlow.addColorStop(0, "rgba(255, 215, 106, 0.24)");
      topLeftGlow.addColorStop(0.45, "rgba(191, 229, 196, 0.34)");
      topLeftGlow.addColorStop(1, "rgba(225, 239, 235, 0)");
      staticCtx.fillStyle = topLeftGlow;
      staticCtx.fillRect(0, 0, width, height);

      const topRightGlow = staticCtx.createRadialGradient(
        width * 0.9,
        height * 0.12,
        0,
        width * 0.9,
        height * 0.12,
        Math.max(width, height) * 0.46
      );
      topRightGlow.addColorStop(0, "rgba(11, 93, 59, 0.16)");
      topRightGlow.addColorStop(0.5, "rgba(191, 229, 196, 0.28)");
      topRightGlow.addColorStop(1, "rgba(225, 239, 235, 0)");
      staticCtx.fillStyle = topRightGlow;
      staticCtx.fillRect(0, 0, width, height);

      // 3. Crisp architectural drafting arcs framing the center stage
      staticCtx.save();
      const centerX = width * 0.5;
      const centerY = height * 0.46;
      const radii = [
        Math.min(width, height) * 0.42,
        Math.min(width, height) * 0.58,
        Math.min(width, height) * 0.76,
      ];
      radii.forEach((r, idx) => {
        staticCtx.beginPath();
        staticCtx.arc(centerX, centerY, r, 0, Math.PI * 2);
        staticCtx.strokeStyle =
          idx === 1 ? "rgba(11, 93, 59, 0.11)" : "rgba(6, 66, 42, 0.065)";
        staticCtx.lineWidth = idx === 1 ? 1.25 : 1;
        if (idx === 2) staticCtx.setLineDash([5, 9]);
        else staticCtx.setLineDash([]);
        staticCtx.stroke();
      });
      staticCtx.setLineDash([]);
      staticCtx.restore();

      // 4. Fine architectural dot matrix across the flanks (single batched path)
      const gridStep = 40;
      staticCtx.fillStyle = "rgba(6, 66, 42, 0.09)";
      staticCtx.beginPath();
      for (let gx = 20; gx < width; gx += gridStep) {
        const edge = Math.abs(gx / width - 0.5) * 2;
        if (edge < 0.28) continue;
        for (let gy = 20; gy < height; gy += gridStep) {
          staticCtx.moveTo(gx + 1.2, gy);
          staticCtx.arc(gx, gy, 1.2, 0, Math.PI * 2);
        }
      }
      staticCtx.fill();
    }

    function resize() {
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      // Cap DPR at 1.25 for ambient background — sharp visually, ~2.5x fewer pixels
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      topWaveGrad = ctx.createLinearGradient(0, 0, width, height * 0.32);
      topWaveGrad.addColorStop(0, "rgba(11, 93, 59, 0.11)");
      topWaveGrad.addColorStop(0.5, "rgba(191, 229, 196, 0.26)");
      topWaveGrad.addColorStop(1, "rgba(11, 93, 59, 0.09)");

      topWaveGrad2 = ctx.createLinearGradient(0, 0, width, height * 0.24);
      topWaveGrad2.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      topWaveGrad2.addColorStop(0.6, "rgba(191, 229, 196, 0.2)");
      topWaveGrad2.addColorStop(1, "rgba(255, 215, 106, 0.14)");

      botWaveGrad = ctx.createLinearGradient(0, height * 0.7, width, height);
      botWaveGrad.addColorStop(0, "rgba(191, 229, 196, 0.34)");
      botWaveGrad.addColorStop(0.5, "rgba(11, 93, 59, 0.1)");
      botWaveGrad.addColorStop(1, "rgba(255, 180, 160, 0.16)");

      buildStaticLayer(dpr);
      drawFrame(true);
    }

    function roundedRect(
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function drawFilledWave(
      yStart: number,
      amp: number,
      freq: number,
      phase: number,
      fill: string | CanvasGradient,
      toBottom: boolean
    ) {
      if (!ctx) return;
      const steps = 28;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * width;
        const wave =
          Math.sin(t * Math.PI * freq + phase + time * 0.42) * amp +
          Math.cos(t * Math.PI * (freq * 0.55) - time * 0.28 + phase) * (amp * 0.45);
        const y = yStart + wave;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (toBottom) {
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
      } else {
        ctx.lineTo(width, 0);
        ctx.lineTo(0, 0);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function quadPoint(
      t: number,
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x1: number,
      y1: number
    ) {
      const inv = 1 - t;
      return {
        x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
        y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
      };
    }

    function drawFrame(force = false) {
      if (!ctx || width === 0 || height === 0) return;

      if (!force) {
        px += (targetPx - px) * 0.08;
        py += (targetPy - py) * 0.08;
      }

      // Blit pre-rendered static backdrop (base, radial glows, drafting arcs, dot grid)
      ctx.drawImage(staticCanvas, 0, 0, width, height);

      // Soft layered silk wave ribbons (top & bottom) using cached gradients
      if (topWaveGrad) {
        drawFilledWave(height * 0.11 + py * 10, 26, 2.0, 0.3, topWaveGrad, false);
      }
      if (topWaveGrad2) {
        drawFilledWave(height * 0.075 - py * 8, 22, 1.5, 2.1, topWaveGrad2, false);
      }
      if (botWaveGrad) {
        drawFilledWave(height * 0.8 + py * 12, 30, 1.8, 1.4, botWaveGrad, true);
      }

      // Show orbiting cards & sorting threads on tablet/desktop
      if (width >= 768) {
        const targetX = width * 0.5;
        const targetY = height * 0.58;

        for (const card of CARDS) {
          const style = STATE_STYLE[card.state];
          const bob = prefersReduced
            ? 0
            : Math.sin(time * card.bobSpeed + card.bobPhase) * card.bobAmp;
          const cx = card.baseX * width + px * 22 * card.depth;
          const cy = card.baseY * height + bob + py * 14 * card.depth;

          // Curved connector thread routing softly toward the composer
          const ctrlX = (cx + targetX) * 0.5;
          const ctrlY = Math.min(cy, targetY) - 42;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, targetX, targetY);
          ctx.strokeStyle = style.line;
          ctx.lineWidth = 1.15;
          ctx.setLineDash([3, 7]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Gliding light pulse dot traveling along the thread toward the brief
          if (!prefersReduced) {
            const t = (time * card.pulseSpeed + card.pulseOffset) % 1;
            const pt = quadPoint(t, cx, cy, ctrlX, ctrlY, targetX, targetY);
            const fade = Math.sin(t * Math.PI);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = style.accent;
            ctx.globalAlpha = fade * 0.72;
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          // Crisp floating paper slip card
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(
            card.baseAngle +
              (prefersReduced ? 0 : Math.sin(time * 0.45 + card.bobPhase) * 0.03)
          );

          // Layered soft emerald shadow
          ctx.fillStyle = "rgba(6, 66, 42, 0.12)";
          roundedRect(ctx, -card.w / 2 + 2, -card.h / 2 + 7, card.w, card.h, 10);
          ctx.fill();

          // White paper card with crisp inner edge
          ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
          roundedRect(ctx, -card.w / 2, -card.h / 2, card.w, card.h, 10);
          ctx.fill();
          ctx.strokeStyle = "rgba(213, 224, 218, 0.95)";
          ctx.lineWidth = 1;
          ctx.stroke();

          // Top semantic status pill bar (Confirmed / Unclear / Missing)
          ctx.fillStyle = style.pill;
          roundedRect(
            ctx,
            -card.w / 2 + 10,
            -card.h / 2 + 10,
            card.w * 0.46,
            9,
            4.5
          );
          ctx.fill();

          // Tiny accent dot inside status bar
          ctx.fillStyle = style.accent;
          ctx.beginPath();
          ctx.arc(-card.w / 2 + 15.5, -card.h / 2 + 14.5, 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Mock serif quote lines
          ctx.fillStyle = "rgba(20, 35, 28, 0.18)";
          roundedRect(
            ctx,
            -card.w / 2 + 10,
            -card.h / 2 + 26,
            card.w - 22,
            4.5,
            2.25
          );
          ctx.fill();
          ctx.fillStyle = "rgba(20, 35, 28, 0.11)";
          roundedRect(
            ctx,
            -card.w / 2 + 10,
            -card.h / 2 + 35,
            (card.w - 22) * 0.68,
            4.5,
            2.25
          );
          ctx.fill();

          ctx.restore();
        }
      }

    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tick(now: number) {
      rafId = 0;
      if (prefersReduced || document.hidden || !isVisible) return;

      if (now - lastFrameTime >= FRAME_INTERVAL) {
        const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.1) : 1 / 30;
        lastFrameTime = now;
        time += dt * 0.9;
        drawFrame();
      }
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!prefersReduced && !document.hidden && isVisible && !rafId) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    const onMouseMove = (event: MouseEvent) => {
      targetPx = (event.clientX / window.innerWidth) * 2 - 1;
      targetPy = (event.clientY / window.innerHeight) * 2 - 1;
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0 }
      );
      io.observe(canvas);
    }

    resize();
    startLoop();

    window.addEventListener("resize", resize, { passive: true });
    if (isFinePointer) {
      window.addEventListener("mousemove", onMouseMove, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      io?.disconnect();
      window.removeEventListener("resize", resize);
      if (isFinePointer) {
        window.removeEventListener("mousemove", onMouseMove);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
