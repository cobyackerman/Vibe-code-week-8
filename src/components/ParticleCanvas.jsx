import { useEffect, useMemo, useRef } from "react";
import { createRng } from "../lib/simulation.js";

const EVENT_COLORS = {
  move: "rgba(88, 234, 255, 0.46)",
  scatter: "rgba(255, 205, 92, 0.92)",
  multiply: "rgba(146, 255, 184, 0.9)",
  absorb: "rgba(255, 73, 76, 0.92)",
  escape: "rgba(240, 251, 255, 0.92)",
  continue: "rgba(88, 234, 255, 0.42)",
};

function chamberBounds(width, height) {
  const marginX = Math.max(44, width * 0.1);
  const marginY = Math.max(36, height * 0.12);
  return {
    x: marginX,
    y: marginY,
    width: width - marginX * 2,
    height: height - marginY * 2,
  };
}

function toCanvas(pointX, pointY, bounds) {
  return {
    x: bounds.x + ((pointX + 1) / 2) * bounds.width,
    y: bounds.y + ((pointY + 0.72) / 1.44) * bounds.height,
  };
}

function drawChamber(ctx, bounds, time, variant) {
  const { x, y, width, height } = bounds;
  const pulse = 0.5 + Math.sin(time * 0.0018) * 0.5;
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, "rgba(90, 240, 255, 0.09)");
  gradient.addColorStop(0.46, "rgba(255, 255, 255, 0.018)");
  gradient.addColorStop(1, "rgba(244, 177, 72, 0.07)");

  ctx.save();
  ctx.shadowBlur = 22 + pulse * 12;
  ctx.shadowColor =
    variant === "red"
      ? "rgba(255, 71, 71, 0.34)"
      : variant === "amber"
        ? "rgba(245, 186, 83, 0.3)"
        : "rgba(71, 232, 255, 0.34)";
  ctx.strokeStyle = "rgba(156, 236, 245, 0.42)";
  ctx.fillStyle = gradient;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 28);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 11; i += 1) {
    const sx = x + (i / 10) * width;
    ctx.beginPath();
    ctx.moveTo(sx, y + 8);
    ctx.lineTo(sx, y + height - 8);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i += 1) {
    const sy = y + (i / 6) * height;
    ctx.beginPath();
    ctx.moveTo(x + 8, sy);
    ctx.lineTo(x + width - 8, sy);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.12 + pulse * 0.08;
  const fog = ctx.createRadialGradient(
    x + width * 0.54,
    y + height * 0.52,
    width * 0.04,
    x + width * 0.54,
    y + height * 0.52,
    width * 0.62,
  );
  fog.addColorStop(0, "rgba(209, 255, 250, 0.28)");
  fog.addColorStop(0.54, "rgba(110, 219, 255, 0.08)");
  fog.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = fog;
  ctx.fillRect(x, y, width, height);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = "rgba(155, 246, 255, 0.42)";
  const scanY = y + ((time * 0.035) % height);
  ctx.beginPath();
  ctx.moveTo(x + 12, scanY);
  ctx.lineTo(x + width - 12, scanY);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawAmbient(ctx, bounds, time, seed) {
  const rng = createRng(seed);
  ctx.save();
  for (let i = 0; i < 95; i += 1) {
    const base = rng();
    const orbit = rng();
    const drift = (time * (0.00005 + rng() * 0.00012) + base) % 1;
    const px = -0.98 + drift * 1.96;
    const wave = Math.sin(time * 0.0012 + orbit * 9 + i) * 0.22;
    const py = (rng() - 0.5) * 1.0 + wave * 0.45;
    const point = toCanvas(px, py, bounds);
    const alpha = 0.08 + rng() * 0.18;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 7 === 0 ? "#f5c46b" : "#75efff";
    ctx.shadowBlur = 12;
    ctx.shadowColor = ctx.fillStyle;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.1 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSegments(ctx, bounds, segments, progress, time) {
  const limit = Math.floor(segments.length * progress);
  const start = Math.max(0, limit - 18000);
  ctx.save();
  ctx.lineCap = "round";

  for (let i = start; i < limit; i += 1) {
    const segment = segments[i];
    const from = toCanvas(segment.x1, segment.y1, bounds);
    const to = toCanvas(segment.x2, segment.y2, bounds);
    const color = EVENT_COLORS[segment.event] || EVENT_COLORS.move;
    const freshness = 0.38 + Math.sin(time * 0.002 + i * 0.01) * 0.04;
    const alpha = segment.event === "move" ? freshness : 0.78;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth =
      segment.event === "move"
        ? Math.max(0.6, 1.2 - segment.depth * 0.1)
        : 1.9;
    ctx.shadowBlur = segment.event === "move" ? 7 : 18;
    ctx.shadowColor = color;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    if (segment.event !== "move") {
      ctx.globalAlpha = segment.event === "absorb" ? 0.68 : 0.82;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(to.x, to.y, segment.event === "multiply" ? 5.6 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export default function ParticleCanvas({
  run,
  mode = "idle",
  variant = "cyan",
  className = "",
  seed = 9127,
}) {
  const canvasRef = useRef(null);
  const runKey = useMemo(
    () =>
      run
        ? `${run.params?.seed ?? seed}-${run.params?.particles ?? 1}-${run.visualSegments?.length ?? 0}-${mode}`
        : `idle-${mode}-${seed}`,
    [mode, run, seed],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let frame = 0;
    let mounted = true;
    let width = 0;
    let height = 0;
    const start = performance.now();
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      width = rect.width;
      height = rect.height;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (now) => {
      if (!mounted) return;
      const bounds = chamberBounds(width, height);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(3, 5, 6, 0.96)";
      ctx.fillRect(0, 0, width, height);

      drawChamber(ctx, bounds, now, variant);
      if (!run || !run.visualSegments || run.visualSegments.length === 0) {
        drawAmbient(ctx, bounds, now, seed);
      } else {
        const duration = mode === "run" ? 8800 : 2600;
        const elapsed = now - start;
        const progress =
          mode === "run"
            ? Math.min(1, elapsed / duration)
            : Math.min(1, 0.7 + elapsed / duration);
        drawSegments(ctx, bounds, run.visualSegments, progress, now);
        if (progress >= 1 && mode === "run") {
          drawAmbient(ctx, bounds, now, seed + 11);
        }
      }

      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i += 1) {
        const offset = (now * 0.012 + i * 80) % Math.max(1, height);
        ctx.beginPath();
        ctx.moveTo(0, offset);
        ctx.lineTo(width, offset);
        ctx.stroke();
      }
      ctx.restore();

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      mounted = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [runKey, run, mode, variant, seed]);

  return (
    <canvas
      ref={canvasRef}
      className={`h-full w-full rounded-[28px] border border-cyan-200/15 bg-black ${className}`}
      aria-label="Sealed particle chamber simulation"
    />
  );
}
