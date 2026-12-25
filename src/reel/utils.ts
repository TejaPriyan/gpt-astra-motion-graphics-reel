export const W = 1080;
export const H = 1920;
export const BEAT = 0.5; // 120 BPM

export const COLORS = {
  bg: '#07070d',
  lime: '#C6FF3D',
  pink: '#FF2E88',
  violet: '#7C3AED',
  cyan: '#22D3EE',
  orange: '#FF8A1F',
  white: '#FFFFFF',
  card: '#12121c',
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const easeOutElastic = (x: number) =>
  x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;

export const rand = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export const pulse = (t: number) => Math.exp(-(((t % BEAT) + BEAT) % BEAT) * 8);

export const anton = (size: number) => `${size}px Anton, Impact, "Arial Narrow", sans-serif`;
export const grotesk = (size: number) => `700 ${size}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`;

export function fitSize(ctx: CanvasRenderingContext2D, str: string, maxW: number, max = 400, font = anton) {
  ctx.font = font(100);
  const w = ctx.measureText(str).width;
  return Math.min(max, (100 * maxW) / w);
}

/** Text revealed by rising out of a mask. */
export function maskedText(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  cy: number,
  size: number,
  p: number,
  opts: { color?: string; align?: CanvasTextAlign; stroke?: string; lineWidth?: number; font?: (n: number) => string } = {}
) {
  if (p <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, cy - size * 0.62, W, size * 1.24);
  ctx.clip();
  ctx.font = (opts.font ?? anton)(size);
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = 'middle';
  const y = cy + (1 - p) * size * 1.3;
  if (opts.stroke) {
    ctx.lineWidth = opts.lineWidth ?? 4;
    ctx.strokeStyle = opts.stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  if (opts.color) {
    ctx.fillStyle = opts.color;
    ctx.fillText(str, x, y);
  }
  ctx.restore();
}

/** Draw text with manual letter spacing. */
export function spaced(
  ctx: CanvasRenderingContext2D,
  str: string,
  cx: number,
  cy: number,
  size: number,
  spacing: number,
  color: string,
  alpha = 1,
  font = grotesk,
  align: 'center' | 'left' = 'center'
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font(size);
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const widths = [...str].map((c) => ctx.measureText(c).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  let x = align === 'center' ? cx - total / 2 : cx;
  [...str].forEach((c, i) => {
    ctx.fillText(c, x, cy);
    x += widths[i];
  });
  ctx.restore();
}

/** Letters that fly in from random directions. */
export function lettersFly(
  ctx: CanvasRenderingContext2D,
  str: string,
  cx: number,
  cy: number,
  size: number,
  t: number,
  start: number,
  seed: number,
  color: string,
  stroke?: string
) {
  ctx.font = anton(size);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const chars = [...str];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  chars.forEach((c, i) => {
    const s = start + i * 0.06;
    const p = easeOutBack(prog(t, s, s + 0.45));
    const raw = prog(t, s, s + 0.45);
    const a = rand(seed + i) * Math.PI * 2;
    const dist = 900 * (1 - p);
    ctx.save();
    ctx.translate(x + widths[i] / 2 + Math.cos(a) * dist, cy + Math.sin(a) * dist);
    ctx.rotate((1 - p) * (rand(seed + i + 9) - 0.5) * 6);
    ctx.scale(Math.max(0, p), Math.max(0, p));
    ctx.globalAlpha = clamp(raw * 3);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(c, 0, 0);
    }
    ctx.fillStyle = color;
    if (color !== 'transparent') ctx.fillText(c, 0, 0);
    ctx.restore();
    x += widths[i];
  });
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Four-point sparkle (the Astra mark). */
export function sparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0, pinch = 0.18) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * pinch, -r * pinch, r, 0);
  ctx.quadraticCurveTo(r * pinch, r * pinch, 0, r);
  ctx.quadraticCurveTo(-r * pinch, r * pinch, -r, 0);
  ctx.quadraticCurveTo(-r * pinch, -r * pinch, 0, -r);
  ctx.closePath();
  ctx.restore();
  // path is in transformed space already, caller fills
}
