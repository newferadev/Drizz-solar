import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Animated line illustration: sun -> panels -> inverter -> home.
 * Canvas 2D, brand colours, pauses when off screen, static for reduced motion.
 */
export function SolarLineFlow({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1000;
    const H = 360;
    let width = 1;
    let height = 1;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const teal = "rgba(41, 178, 157, 0.42)";
    const tealSoft = "rgba(41, 178, 157, 0.18)";
    const amber = "#fbb724";

    // Route: sun (120,110) -> panels (360,110) -> inverter (610,190) -> home (850,150)
    const route: Array<[number, number]> = [
      [150, 110],
      [300, 110],
      [300, 196],
      [500, 196],
      [500, 214],
      [640, 214],
      [640, 150],
      [790, 150],
    ];

    const drawSun = (cx: number, cy: number, r: number, time: number) => {
      ctx.save();
      ctx.strokeStyle = amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(251, 183, 36, 0.65)";
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2 + time * 0.12;
        const pulse = 1 + Math.sin(time * 1.4 + i) * 0.08;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * (r + 14), cy + Math.sin(angle) * (r + 14));
        ctx.lineTo(cx + Math.cos(angle) * (r + 14) * pulse + Math.cos(angle) * 18, cy + Math.sin(angle) * (r + 14) * pulse + Math.sin(angle) * 18);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawPanels = (x: number, y: number, w: number, h: number) => {
      ctx.save();
      ctx.strokeStyle = teal;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = tealSoft;
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + (w / 4) * i, y);
        ctx.lineTo(x + (w / 4) * i, y + h);
        ctx.stroke();
      }
      for (let j = 1; j < 3; j += 1) {
        ctx.beginPath();
        ctx.moveTo(x, y + (h / 3) * j);
        ctx.lineTo(x + w, y + (h / 3) * j);
        ctx.stroke();
      }
      ctx.strokeStyle = tealSoft;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 10, y + h + 8 + i * 5);
        ctx.lineTo(x + w - 10, y + h + i * 5);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawBox = (x: number, y: number, w: number, h: number, bars: number[]) => {
      ctx.save();
      ctx.strokeStyle = teal;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = "rgba(251, 183, 36, 0.7)";
      bars.forEach((level, index) => {
        const bx = x + 14 + index * 16;
        const bh = (h - 28) * level;
        ctx.beginPath();
        ctx.moveTo(bx, y + h - 14);
        ctx.lineTo(bx, y + h - 14 - bh);
        ctx.stroke();
      });
      ctx.restore();
    };

    const drawHome = (x: number, y: number, s: number) => {
      ctx.save();
      ctx.strokeStyle = teal;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + 14 * s);
      ctx.lineTo(x + 24 * s, y - 8 * s);
      ctx.lineTo(x + 48 * s, y + 14 * s);
      ctx.lineTo(x + 48 * s, y + 46 * s);
      ctx.lineTo(x + 28 * s, y + 46 * s);
      ctx.lineTo(x + 28 * s, y + 26 * s);
      ctx.lineTo(x + 18 * s, y + 26 * s);
      ctx.lineTo(x + 18 * s, y + 46 * s);
      ctx.lineTo(x, y + 46 * s);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };

    const pointAt = (t: number): [number, number] => {
      const lengths: number[] = [];
      let total = 0;
      for (let i = 1; i < route.length; i += 1) {
        const prev = route[i - 1] ?? [0, 0];
        const curr = route[i] ?? [0, 0];
        const len = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
        lengths.push(len);
        total += len;
      }
      let dist = ((t % 1) + 1) % 1 * total;
      for (let i = 0; i < lengths.length; i += 1) {
        const seg = lengths[i] ?? 0;
        if (dist <= seg) {
          const p1 = route[i] ?? [0, 0];
          const p2 = route[i + 1] ?? p1;
          const k = seg > 0 ? dist / seg : 0;
          return [p1[0] + (p2[0] - p1[0]) * k, p1[1] + (p2[1] - p1[1]) * k];
        }
        dist -= seg;
      }
      return route[route.length - 1] ?? [0, 0];
    };

    let raf = 0;
    let visible = true;
    let onScreen = true;

    const draw = (time: number) => {
      const scale = Math.min(width / W, height / H);
      const ox = (width - W * scale) / 2;
      const oy = (height - H * scale) / 2;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      // Faint dot grid
      ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
      for (let gx = 20; gx < W; gx += 32) {
        for (let gy = 20; gy < H; gy += 32) {
          ctx.fillRect(gx, gy, 1.4, 1.4);
        }
      }

      // Route line
      ctx.save();
      ctx.strokeStyle = tealSoft;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      route.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "rgba(251, 183, 36, 0.55)";
      route.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Travelling energy pulses
      for (let i = 0; i < 3; i += 1) {
        const [px, py] = pointAt(time * 0.055 + i / 3);
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 16);
        glow.addColorStop(0, "rgba(251, 183, 36, 0.95)");
        glow.addColorStop(1, "rgba(251, 183, 36, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff5d6";
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
        void i;
      }

      drawSun(92, 92, 26, time);
      drawPanels(178, 68, 108, 70);
      drawBox(420, 232, 104, 66, [0.42, 0.68, 0.9, 0.55]);
      drawHome(720, 100, 1.05);

      // Small labels as lines only (keeps the art language-free and decorative)
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(64, 300);
      ctx.lineTo(160, 300);
      ctx.moveTo(190, 300);
      ctx.lineTo(206, 300);
      ctx.moveTo(236, 300);
      ctx.lineTo(380, 300);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      draw(now / 1000);
      if (visible && onScreen && !reduced) raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduced) {
        draw(0.6);
      } else if (visible && onScreen) {
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    draw(0.6);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0.6);
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
      else cancelAnimationFrame(raf);
    });
    io.observe(wrap);

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else cancelAnimationFrame(raf);
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (!reduced) raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className={cn("pointer-events-none relative", className)} aria-hidden>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
