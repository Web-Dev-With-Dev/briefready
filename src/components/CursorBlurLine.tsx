"use client";

import { useEffect, useRef } from "react";

interface TrailPoint {
  x: number;
  y: number;
  time: number;
}

const TRAIL_DURATION_MS = 320;
const MAX_POINTS = 28;

export default function CursorBlurLine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    if (reducedMotion.matches || coarsePointer.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const points: TrailPoint[] = [];
    let rafId = 0;
    let running = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const now = performance.now();
      while (points.length > 0 && now - points[0].time > TRAIL_DURATION_MS) {
        points.shift();
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (points.length < 2) {
        running = false;
        rafId = 0;
        return;
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < points.length; i++) {
        const p0 = points[i - 1];
        const p1 = points[i];
        const age = (now - p1.time) / TRAIL_DURATION_MS;
        const life = Math.max(0, 1 - age);
        const progress = i / points.length;

        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
        } else {
          const prev = points[i - 2];
          const midX1 = (prev.x + p0.x) / 2;
          const midY1 = (prev.y + p0.y) / 2;
          const midX2 = (p0.x + p1.x) / 2;
          const midY2 = (p0.y + p1.y) / 2;
          ctx.moveTo(midX1, midY1);
          ctx.quadraticCurveTo(p0.x, p0.y, midX2, midY2);
        }

        const alpha = life * progress * 0.55;
        ctx.strokeStyle = `rgba(11, 87, 208, ${alpha.toFixed(3)})`;
        ctx.shadowColor = `rgba(56, 189, 248, ${(alpha * 0.8).toFixed(3)})`;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.5 + progress * 3 * life;
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      rafId = window.requestAnimationFrame(draw);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      const last = points[points.length - 1];
      if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 2) {
        return;
      }
      points.push({ x: e.clientX, y: e.clientY, time: now });
      if (points.length > MAX_POINTS) {
        points.shift();
      }
      startLoop();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 blur-[2px]"
    />
  );
}
