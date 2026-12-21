import { useEffect, useRef } from "react";

const colors = ["#7856ff", "#22d3ee", "#ff4fa3", "#ffd84d", "#35d39a"];
const perBurst = 90;
const burstEveryMs = 900;
const bursts = 7;

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  color: string;
};

/** One shot from a bottom corner, aimed at the middle. Speeds scale with the screen. */
function shoot(width: number, height: number, fromLeft: boolean): Piece[] {
  return Array.from({ length: perBurst }, () => ({
    x: fromLeft ? 0 : width,
    y: height,
    vx: (fromLeft ? 1 : -1) * width * (0.1 + Math.random() * 0.6),
    vy: -height * (0.8 + Math.random() * 0.8),
    size: height * (0.008 + Math.random() * 0.01),
    spin: Math.random() * 10,
    color: colors[Math.floor(Math.random() * colors.length)]!,
  }));
}

/** Confetti cannons from both corners. Skipped for people who prefer less motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const draw = canvas?.getContext("2d");
    if (!canvas || !draw) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);
    const started = performance.now();
    let last = started;
    let fired = 0;
    let pieces: Piece[] = [];
    let frame = requestAnimationFrame(function step(now) {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (fired < bursts && now - started >= fired * burstEveryMs) {
        pieces.push(
          ...shoot(width, height, true),
          ...shoot(width, height, false),
        );
        fired += 1;
      }
      draw.clearRect(0, 0, width, height);
      for (const piece of pieces) {
        piece.vy += height * 0.9 * seconds;
        piece.vx *= 1 - 0.6 * seconds;
        piece.vy *= 1 - 0.6 * seconds;
        piece.x += piece.vx * seconds;
        piece.y += piece.vy * seconds;
        piece.spin += 6 * seconds;
        draw.save();
        draw.translate(piece.x, piece.y);
        draw.rotate(piece.spin);
        draw.scale(1, Math.cos(piece.spin * 1.7));
        draw.fillStyle = piece.color;
        draw.fillRect(
          -piece.size / 2,
          -piece.size / 4,
          piece.size,
          piece.size / 2,
        );
        draw.restore();
      }
      pieces = pieces.filter((piece) => piece.y < height + piece.size);
      if (pieces.length || fired < bursts) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 size-full"
    />
  );
}
