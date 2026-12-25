import {
  W,
  H,
  COLORS as C,
  clamp,
  prog,
  lerp,
  easeOutCubic,
  easeInOutCubic,
  easeOutExpo,
  easeOutBack,
  easeOutElastic,
  rand,
  pulse,
  anton,
  grotesk,
  fitSize,
  maskedText,
  spaced,
  lettersFly,
  roundRect,
  sparkle,
} from './utils';

type Ctx = CanvasRenderingContext2D;

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */
export const SCENE_DURATIONS = [2, 2, 4, 4, 4, 4, 4, 4];
export const SCENE_NAMES = ['Hook', 'Logo', 'Models', 'Prompt', 'Reacts', 'Powers', 'Stats', 'Follow'];
export const SCENE_STARTS = SCENE_DURATIONS.reduce<number[]>((acc, _d, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SCENE_DURATIONS[i - 1]);
  return acc;
}, []);
export const TOTAL = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

const SCENE_GLOW = [C.pink, C.violet, C.lime, C.cyan, C.pink, C.violet, C.lime, C.violet];

/* ------------------------------------------------------------------ */
/* Background (persistent, always moving)                              */
/* ------------------------------------------------------------------ */
function drawBG(ctx: Ctx, t: number, scene: number) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  const glow = SCENE_GLOW[scene];
  const gx = W / 2 + Math.sin(t * 0.9) * 320;
  const gy = H * 0.38 + Math.cos(t * 0.7) * 260;
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 900);
  g.addColorStop(0, glow + '66');
  g.addColorStop(1, glow + '00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W - gx, H - gy * 0.6, 0, W - gx, H - gy * 0.6, 800);
  g2.addColorStop(0, C.cyan + '2e');
  g2.addColorStop(1, C.cyan + '00');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = `rgba(255,255,255,${0.05 + pulse(t) * 0.05})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 120) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  const off = (t * 160) % 120;
  for (let y = -120; y <= H + 120; y += 120) {
    ctx.moveTo(0, y + off);
    ctx.lineTo(W, y + off);
  }
  ctx.stroke();

  // stars
  for (let i = 0; i < 70; i++) {
    const speed = 40 + rand(i) * 260;
    const x = rand(i + 100) * W;
    const y = H - ((rand(i + 200) * H + t * speed) % H);
    const s = 2 + rand(i + 300) * 5;
    ctx.globalAlpha = 0.25 + rand(i + 400) * 0.5;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, s, s + speed * 0.04);
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* 0 — HOOK                                                            */
/* ------------------------------------------------------------------ */
function sceneHook(ctx: Ctx, t: number) {
  // spinning ring
  ctx.save();
  ctx.translate(W - 120, 330);
  ctx.rotate(t * 1.5);
  ctx.strokeStyle = C.lime;
  ctx.lineWidth = 6;
  ctx.setLineDash([30, 22]);
  ctx.beginPath();
  ctx.arc(0, 0, 90 + pulse(t) * 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const lab = prog(t, 0.1, 0.5);
  spaced(ctx, 'TEJAX  PRESENTS', 80, 330, 38, 10, C.white, lab, grotesk, 'left');
  ctx.fillStyle = C.lime;
  ctx.fillRect(80, 372, 520 * easeOutExpo(prog(t, 0.15, 0.7)), 6);

  const lines = ['WHAT IF', 'AI COULD', 'DO IT ALL?'];
  const ys = [720, 980, 1240];
  lines.forEach((l, i) => {
    const s = 0.25 + i * 0.3;
    const p = easeOutExpo(prog(t, s, s + 0.4));
    const size = fitSize(ctx, l, 900, 340);
    if (i === 1) {
      // lime bar
      ctx.fillStyle = C.lime;
      const bw = 960 * easeOutExpo(prog(t, s - 0.05, s + 0.35));
      ctx.fillRect(60, ys[i] - size * 0.62, bw, size * 1.24);
      maskedText(ctx, l, W / 2, ys[i], size, p, { color: C.bg });
    } else if (i === 2) {
      const fill = prog(t, 1.2, 1.5);
      maskedText(ctx, l, W / 2, ys[i], size, p, { stroke: C.pink, lineWidth: 6 });
      if (fill > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, ys[i] - size, W * fill, size * 2);
        ctx.clip();
        maskedText(ctx, l, W / 2, ys[i], size, 1, { color: C.pink });
        ctx.restore();
      }
    } else {
      maskedText(ctx, l, W / 2, ys[i], size, p, { color: C.white });
    }
  });

  // bottom ticker
  const tk = prog(t, 0.9, 1.4);
  spaced(ctx, 'MEET  GPT  ASTRA  ↓', W / 2, 1620, 44, 8, C.lime, tk);
}

/* ------------------------------------------------------------------ */
/* 1 — LOGO                                                            */
/* ------------------------------------------------------------------ */
function sceneLogo(ctx: Ctx, t: number) {
  const cx = W / 2;
  // radial speed lines
  const sl = 1 - prog(t, 0.2, 1.1);
  if (sl > 0) {
    ctx.save();
    ctx.translate(cx, 900);
    ctx.strokeStyle = `rgba(198,255,61,${0.8 * sl})`;
    ctx.lineWidth = 6;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + rand(i) * 0.2;
      const r0 = 200 + ((t * 2400 + rand(i + 5) * 500) % 900);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * (r0 + 160), Math.sin(a) * (r0 + 160));
      ctx.stroke();
    }
    ctx.restore();
  }

  // beat rings
  for (let k = 0; k < 4; k++) {
    const bt = t - k * 0.5;
    if (bt < 0) continue;
    const p = prog(bt, 0, 1.1);
    ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - p)})`;
    ctx.lineWidth = 8 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(cx, 600, 40 + easeOutCubic(p) * 700, 0, Math.PI * 2);
    ctx.stroke();
  }

  // sparkle
  const sp = easeOutBack(prog(t, 0.05, 0.65));
  const grad = ctx.createLinearGradient(cx - 200, 400, cx + 200, 800);
  grad.addColorStop(0, C.lime);
  grad.addColorStop(1, C.cyan);
  ctx.fillStyle = grad;
  sparkle(ctx, cx, 600, 230 * sp * (1 + pulse(t) * 0.08), t * 0.9 + (1 - sp) * 3, 0.16);
  ctx.fill();
  ctx.fillStyle = C.bg;
  sparkle(ctx, cx, 600, 70 * sp, -t * 1.2, 0.3);
  ctx.fill();

  // wordmark
  lettersFly(ctx, 'GPT', cx, 1000, 330, t, 0.35, 11, C.white);
  const size = fitSize(ctx, 'ASTRA', 940, 360);
  lettersFly(ctx, 'ASTRA', cx, 1290, size, t, 0.6, 31, C.lime);

  // tagline
  const tp = easeOutExpo(prog(t, 1.15, 1.6));
  maskedText(ctx, 'THE AI THAT MOVES AT YOUR SPEED', cx, 1520, 44, tp, { color: C.white, font: grotesk });
  const bp = easeOutBack(prog(t, 1.3, 1.75));
  if (bp > 0) {
    ctx.save();
    ctx.translate(cx, 1640);
    ctx.scale(bp, bp);
    ctx.fillStyle = C.pink;
    roundRect(ctx, -170, -40, 340, 80, 40);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = grotesk(36);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('× TEJAX', 0, 2);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Model icons                                                         */
/* ------------------------------------------------------------------ */
function modelIcon(ctx: Ctx, kind: number, cx: number, cy: number, t: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 0) {
    const s = 1 + pulse(t) * 0.12;
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(14, -70);
    ctx.lineTo(-40, 8);
    ctx.lineTo(-2, 8);
    ctx.lineTo(-14, 70);
    ctx.lineTo(42, -12);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 1) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 24 + i * 22 + pulse(t - i * 0.08) * 6, t * (i % 2 ? -1 : 1) * 2, t * (i % 2 ? -1 : 1) * 2 + Math.PI * 1.5);
      ctx.stroke();
    }
  } else if (kind === 2) {
    ctx.beginPath();
    ctx.moveTo(-70, 0);
    ctx.quadraticCurveTo(0, -75, 70, 0);
    ctx.quadraticCurveTo(0, 75, -70, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.sin(t * 3) * 14, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.font = anton(90);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('</>', 0, 4);
    ctx.fillRect(-60, 56, 120 * (0.5 + 0.5 * Math.sin(t * 6)), 8);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 2 — MODELS                                                          */
/* ------------------------------------------------------------------ */
const MODELS = [
  { name: 'ASTRA FLASH', desc: 'Lightning-fast replies', stat: 'SPEED', v: 0.96, color: C.lime },
  { name: 'ASTRA PRO', desc: 'Deep reasoning & logic', stat: 'BRAINS', v: 0.9, color: C.pink },
  { name: 'ASTRA VISION', desc: 'Sees images & video', stat: 'SIGHT', v: 0.84, color: C.cyan },
  { name: 'ASTRA CODE', desc: 'Ships clean code, fast', stat: 'BUILD', v: 0.93, color: C.orange },
];

function sceneModels(ctx: Ctx, t: number) {
  maskedText(ctx, 'MODELS', W / 2, 230, fitSize(ctx, 'MODELS', 900, 300), easeOutExpo(prog(t, 0.05, 0.5)), {
    color: C.white,
  });
  spaced(ctx, 'ONE FAMILY.  EVERY MIND.', W / 2, 385, 36, 8, C.lime, prog(t, 0.3, 0.7));

  MODELS.forEach((m, i) => {
    const s = 0.45 + i * 0.45;
    const p = easeOutExpo(prog(t, s, s + 0.55));
    if (p <= 0) return;
    const dir = i % 2 === 0 ? -1 : 1;
    const x = 60 + dir * (1 - p) * 1300;
    const y = 460 + i * 340;
    const w = 960;
    const h = 300;

    ctx.save();
    ctx.translate(x, y);
    // shadow offset block
    ctx.fillStyle = m.color;
    roundRect(ctx, 14, 14, w, h, 36);
    ctx.fill();
    ctx.fillStyle = C.card;
    roundRect(ctx, 0, 0, w, h, 36);
    ctx.fill();
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    // index
    ctx.font = anton(64);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2;
    ctx.strokeText('0' + (i + 1), 44, 66);

    // name
    ctx.fillStyle = '#fff';
    ctx.font = anton(92);
    ctx.fillText(m.name, 44, 148);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = grotesk(32);
    ctx.fillText(m.desc, 44, 220);

    // bar
    const bp = easeOutCubic(prog(t, s + 0.3, s + 1.2));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, 44, 256, 560, 14, 7);
    ctx.fill();
    ctx.fillStyle = m.color;
    roundRect(ctx, 44, 256, Math.max(14, 560 * m.v * bp), 14, 7);
    ctx.fill();
    ctx.fillStyle = m.color;
    ctx.font = grotesk(24);
    ctx.fillText(m.stat + ' ' + Math.round(m.v * 100 * bp), 630, 263);

    // icon
    modelIcon(ctx, i, w - 150, 120, t, m.color);
    ctx.restore();
  });
}

/* ------------------------------------------------------------------ */
/* 3 — PROMPT / CHAT                                                   */
/* ------------------------------------------------------------------ */
function typed(str: string, p: number) {
  return str.slice(0, Math.floor(str.length * clamp(p)));
}

function sceneChat(ctx: Ctx, t: number) {
  maskedText(ctx, 'JUST ASK.', W / 2, 230, fitSize(ctx, 'JUST ASK.', 900, 300), easeOutExpo(prog(t, 0.05, 0.5)), {
    stroke: C.cyan,
    lineWidth: 6,
  });
  const fillP = prog(t, 0.5, 0.9);
  if (fillP > 0) maskedText(ctx, 'JUST ASK.', W / 2, 230, fitSize(ctx, 'JUST ASK.', 900, 300), 1, { color: C.cyan });

  // user bubble
  const up = easeOutBack(prog(t, 0.35, 0.8));
  if (up > 0) {
    ctx.save();
    ctx.translate(W - 60, 590);
    ctx.scale(up, up);
    ctx.fillStyle = C.lime;
    roundRect(ctx, -780, -110, 780, 220, 44);
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.font = grotesk(46);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const full = ['Write me a viral reel', 'script in 10 seconds ⚡'];
    const all = typed(full.join('\n'), prog(t, 0.7, 1.5));
    const [l1, l2 = ''] = all.split('\n');
    ctx.fillText(l1, -730, -30);
    ctx.fillText(l2, -730, 40);
    ctx.restore();
  }

  // typing dots
  if (t > 1.55 && t < 2.1) {
    const dp = easeOutBack(prog(t, 1.55, 1.8));
    ctx.save();
    ctx.translate(60, 850);
    ctx.scale(dp, dp);
    ctx.fillStyle = C.card;
    roundRect(ctx, 0, -50, 200, 100, 50);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(55 + i * 45, Math.sin(t * 14 - i * 0.9) * 10, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // astra bubble
  const ap = easeOutBack(prog(t, 2.05, 2.5));
  if (ap > 0) {
    ctx.save();
    ctx.translate(60, 760);
    ctx.scale(ap, ap);
    const grad = ctx.createLinearGradient(0, 0, 960, 700);
    grad.addColorStop(0, C.violet);
    grad.addColorStop(1, C.pink);
    ctx.fillStyle = grad;
    roundRect(ctx, 0, 0, 960, 700, 48);
    ctx.fill();
    ctx.fillStyle = 'rgba(7,7,13,0.55)';
    roundRect(ctx, 6, 6, 948, 688, 44);
    ctx.fill();

    // avatar
    ctx.fillStyle = C.lime;
    sparkle(ctx, 80, 80, 40, t * 2, 0.2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = grotesk(34);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GPT ASTRA', 140, 80);

    const items = ['HOOK in the first second', 'BEAT-synced cuts', 'BIG reveal moment', 'CTA → follow @tejax'];
    items.forEach((it, i) => {
      const s = 2.45 + i * 0.28;
      const p = easeOutExpo(prog(t, s, s + 0.4));
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate((1 - p) * 120, 0);
      ctx.fillStyle = C.lime;
      ctx.font = anton(64);
      ctx.fillText('0' + (i + 1), 50, 210 + i * 110);
      ctx.fillStyle = '#fff';
      ctx.font = grotesk(46);
      ctx.fillText(it, 150, 212 + i * 110);
      ctx.restore();
    });

    // done chip
    const dp = easeOutElastic(prog(t, 3.55, 4));
    if (dp > 0) {
      ctx.save();
      ctx.translate(50, 645);
      ctx.scale(dp, dp);
      ctx.fillStyle = C.lime;
      roundRect(ctx, 0, -30, 330, 60, 30);
      ctx.fill();
      ctx.fillStyle = C.bg;
      ctx.font = grotesk(28);
      ctx.fillText('✓ Done in 0.8s', 24, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // floating labels
  const lp = easeOutExpo(prog(t, 2.4, 3));
  if (lp > 0) {
    ctx.save();
    ctx.globalAlpha = lp;
    spaced(ctx, 'NO  EDITING  SKILLS  NEEDED', W / 2, 1620, 38, 6, C.cyan);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* 4 — REACTS                                                          */
/* ------------------------------------------------------------------ */
const EMOJIS = ['❤️', '🔥', '🤯', '👏', '😍', '⚡', '✨', '🚀'];
const COMMENTS = [
  ['@aria', 'wait… WHAT 🤯'],
  ['@dev.kai', 'ok this is insane'],
  ['@mira_x', 'need this now 🔥'],
  ['@leo', 'following for more'],
];

function sceneReacts(ctx: Ctx, t: number) {
  // letters bounce in
  const word = 'REACTS';
  const size = fitSize(ctx, word, 920, 330);
  ctx.font = anton(size);
  const widths = [...word].map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = W / 2 - total / 2;
  [...word].forEach((c, i) => {
    const s = 0.05 + i * 0.07;
    const p = easeOutBack(prog(t, s, s + 0.5));
    ctx.save();
    ctx.translate(x + widths[i] / 2, 330 - (1 - p) * 700 + Math.sin(t * 5 + i) * 6);
    ctx.rotate((1 - p) * 0.8 * (i % 2 ? 1 : -1));
    ctx.font = anton(size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i % 2 ? C.pink : C.white;
    ctx.fillText(c, 0, 0);
    ctx.restore();
    x += widths[i];
  });
  spaced(ctx, 'THE  INTERNET  LOVES  IT', W / 2, 500, 36, 8, C.lime, prog(t, 0.6, 1));

  // reaction chips
  ['🔥', '😮', '❤️', '👏'].forEach((e, i) => {
    const s = 0.5 + i * 0.15;
    const p = easeOutElastic(prog(t, s, s + 0.8));
    if (p <= 0) return;
    const cx = 195 + i * 230;
    const cy = 700 + Math.sin(t * 4 + i * 1.3) * 10;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p, p);
    ctx.fillStyle = C.card;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = [C.orange, C.cyan, C.pink, C.lime][i];
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, 0, 8);
    ctx.restore();
  });

  // like counter
  const cp = easeOutBack(prog(t, 0.9, 1.4));
  if (cp > 0) {
    const n = Math.round(12408 * easeOutCubic(prog(t, 1, 3.2)));
    ctx.save();
    ctx.translate(W / 2, 1020);
    ctx.scale(cp, cp);
    const g = ctx.createLinearGradient(-460, 0, 460, 0);
    g.addColorStop(0, C.pink);
    g.addColorStop(1, C.orange);
    ctx.fillStyle = g;
    roundRect(ctx, -460, -150, 920, 300, 50);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = anton(190);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hs = 1 + pulse(t) * 0.12;
    ctx.save();
    ctx.translate(-300, -10);
    ctx.scale(hs, hs);
    ctx.font = '130px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.fillText('❤️', 0, 6);
    ctx.restore();
    ctx.font = anton(190);
    ctx.textAlign = 'left';
    ctx.fillText(n.toLocaleString('en-US'), -200, -20);
    ctx.font = grotesk(36);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('LIKES  AND  COUNTING', -200, 98);
    ctx.restore();
  }

  // comments
  COMMENTS.forEach(([u, c], i) => {
    const s = 1.4 + i * 0.45;
    const p = easeOutExpo(prog(t, s, s + 0.45));
    if (p <= 0) return;
    const y = 1290 + i * 120;
    ctx.save();
    ctx.translate(60 + (1 - p) * 1100, y);
    ctx.fillStyle = C.card;
    roundRect(ctx, 0, -48, 860, 96, 48);
    ctx.fill();
    ctx.fillStyle = [C.lime, C.pink, C.cyan, C.orange][i];
    ctx.beginPath();
    ctx.arc(52, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = grotesk(30);
    ctx.fillText(u, 100, 0);
    ctx.fillStyle = '#fff';
    ctx.font = grotesk(34);
    ctx.fillText(c, 100 + ctx.measureText(u).width + 70 - 40, 0);
    ctx.restore();
  });

  // rising emoji
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 34; i++) {
    const spawn = 0.35 + i * 0.1;
    const age = t - spawn;
    if (age < 0 || age > 1.9) continue;
    const p = age / 1.9;
    const sz = 60 + rand(i + 7) * 80;
    const x0 = 120 + rand(i + 3) * 840;
    const x = x0 + Math.sin(age * 5 + i) * 50;
    const y = H + 100 - easeOutCubic(p) * (1200 + rand(i + 9) * 500);
    ctx.save();
    ctx.globalAlpha = clamp(1 - (p - 0.7) / 0.3) * clamp(p * 8);
    ctx.translate(x, y);
    ctx.rotate(Math.sin(age * 4 + i) * 0.4);
    ctx.font = `${sz}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.fillText(EMOJIS[i % EMOJIS.length], 0, 0);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* 5 — POWERS (kinetic typography)                                     */
/* ------------------------------------------------------------------ */
const POWERS = [
  { word: 'THINK', cap: 'Reasoning that goes deep.', bg: C.lime, fg: C.bg, origin: [200, 500] },
  { word: 'CREATE', cap: 'Ideas turned into content.', bg: C.pink, fg: '#fff', origin: [900, 1500] },
  { word: 'CODE', cap: 'From prompt to product.', bg: C.cyan, fg: C.bg, origin: [160, 1500] },
  { word: 'SEE', cap: 'Understands every frame.', bg: C.violet, fg: '#fff', origin: [920, 400] },
];

function powerGraphic(ctx: Ctx, j: number, s: number, t: number, fg: string) {
  ctx.save();
  ctx.translate(W / 2, 1420);
  ctx.strokeStyle = fg;
  ctx.fillStyle = fg;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ap = easeOutBack(prog(s, 0.3, 0.8));
  ctx.scale(ap, ap);
  if (j === 0) {
    for (let i = 0; i < 4; i++) {
      const r = ((s * 260 + i * 70) % 280) + 20;
      ctx.globalAlpha = 1 - r / 300;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 36 + pulse(t) * 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (j === 1) {
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(s * (i % 2 ? -1.6 : 1.6) + i * 0.4);
      const sz = 70 + i * 55;
      ctx.globalAlpha = 1 - i * 0.18;
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  } else if (j === 2) {
    for (let i = 0; i < 6; i++) {
      const w = 140 + rand(i + 40) * 360;
      const p = easeOutExpo(prog(s, 0.3 + i * 0.08, 0.7 + i * 0.08));
      const ind = (i % 3) * 50;
      ctx.globalAlpha = 0.6 + 0.4 * (i % 2);
      roundRect(ctx, -260 + ind, -170 + i * 62, w * p, 26, 13);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillRect(-260 + 120, -170 + 6 * 62, 24, 40 * (Math.sin(s * 10) > 0 ? 1 : 0));
  } else {
    ctx.beginPath();
    ctx.moveTo(-260, 0);
    ctx.quadraticCurveTo(0, -240, 260, 0);
    ctx.quadraticCurveTo(0, 240, -260, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.sin(s * 4) * 70, Math.cos(s * 3) * 20, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = j === 3 ? C.violet : C.bg;
    ctx.beginPath();
    ctx.arc(Math.sin(s * 4) * 70 + 22, Math.cos(s * 3) * 20 - 22, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function scenePowers(ctx: Ctx, t: number) {
  // floods
  POWERS.forEach((p, j) => {
    if (t < j) return;
    const s = t - j;
    const r = easeInOutCubic(prog(s, 0, 0.4)) * 2600;
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.arc(p.origin[0], p.origin[1], r, 0, Math.PI * 2);
    ctx.fill();
  });

  const j = Math.min(3, Math.floor(t));
  const p = POWERS[j];
  const s = t - j;

  // index + progress
  ctx.font = grotesk(40);
  ctx.fillStyle = p.fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`0${j + 1} / 04`, 70, 150);
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = i <= j ? 1 : 0.25;
    ctx.fillRect(70 + i * 240, 210, 220, 10);
  }
  ctx.globalAlpha = 1;
  spaced(ctx, 'ASTRA CAN', W - 70, 150, 34, 8, p.fg, 1, grotesk, 'left');

  // big word
  const size = fitSize(ctx, p.word, 960, 520);
  ctx.font = anton(size);
  const chars = [...p.word];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = W / 2 - total / 2;
  chars.forEach((c, i) => {
    const st = 0.12 + i * 0.05;
    const k = easeOutExpo(prog(s, st, st + 0.3));
    if (k > 0) {
      ctx.save();
      ctx.translate(x + widths[i] / 2, 760);
      const sc = lerp(3, 1, k);
      ctx.scale(sc, sc);
      ctx.globalAlpha = clamp(k * 2);
      ctx.rotate((1 - k) * (i % 2 ? 0.3 : -0.3));
      ctx.font = anton(size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.fg;
      ctx.fillText(c, 0, 0);
      ctx.restore();
    }
    x += widths[i];
  });

  // outline echo
  const eo = easeOutExpo(prog(s, 0.2, 0.7));
  if (eo > 0) {
    ctx.save();
    ctx.globalAlpha = 0.4 * eo;
    ctx.translate(0, 1 * 0);
    maskedText(ctx, p.word, W / 2, 760 + size * 0.95, size, 1, { stroke: p.fg, lineWidth: 4 });
    ctx.restore();
  }

  maskedText(ctx, p.cap, W / 2, 1110, 54, easeOutExpo(prog(s, 0.35, 0.75)), { color: p.fg, font: grotesk });

  powerGraphic(ctx, j, s, t, p.fg);

  // beat flash
  const f = 1 - prog(s, 0, 0.12);
  if (f > 0) {
    ctx.fillStyle = `rgba(255,255,255,${f * 0.7})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ------------------------------------------------------------------ */
/* 6 — STATS                                                           */
/* ------------------------------------------------------------------ */
const STATS = [
  { n: 10, suf: '×', label: 'FASTER REPLIES', color: C.lime },
  { n: 128, suf: 'K', label: 'TOKENS OF CONTEXT', color: C.pink },
  { n: 100, suf: '+', label: 'LANGUAGES', color: C.cyan },
];

function sceneStats(ctx: Ctx, t: number) {
  spaced(ctx, 'BY  THE  NUMBERS', W / 2, 220, 44, 12, C.white, prog(t, 0.05, 0.4));
  ctx.fillStyle = C.white;
  ctx.fillRect(W / 2 - 300 * easeOutExpo(prog(t, 0.1, 0.7)), 275, 600 * easeOutExpo(prog(t, 0.1, 0.7)), 5);

  STATS.forEach((s, i) => {
    const st = 0.3 + i * 0.8;
    const p = easeOutExpo(prog(t, st, st + 0.5));
    if (p <= 0) return;
    const cy = 640 + i * 470;
    const v = Math.round(s.n * easeOutCubic(prog(t, st + 0.1, st + 1.2)));

    // divider
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(70, cy + 175, 940 * p, 4);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, cy - 220, W, 420);
    ctx.clip();
    ctx.translate(0, (1 - p) * 300);
    ctx.font = anton(380);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = s.color;
    const txt = String(v);
    ctx.fillText(txt, 60, cy);
    const w = ctx.measureText(txt).width;
    ctx.fillStyle = '#fff';
    ctx.fillText(s.suf, 60 + w + 10, cy);
    ctx.restore();

    maskedText(ctx, s.label, 70, cy + 130, 46, easeOutExpo(prog(t, st + 0.3, st + 0.7)), {
      color: '#fff',
      align: 'left',
      font: grotesk,
    });
  });

  ctx.globalAlpha = 0.5 * prog(t, 2.8, 3.2);
  ctx.font = grotesk(24);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText('* concept reel by Tejax — numbers are illustrative', W / 2, 1860);
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* 7 — FOLLOW                                                          */
/* ------------------------------------------------------------------ */
function sceneFollow(ctx: Ctx, t: number) {
  // confetti
  for (let i = 0; i < 46; i++) {
    const sp = 120 + rand(i) * 420;
    const x = rand(i + 50) * W;
    const y = H + 60 - ((rand(i + 80) * H + t * sp) % (H + 120));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (rand(i + 5) - 0.5) * 8);
    ctx.fillStyle = [C.lime, C.pink, C.cyan, C.violet, C.orange][i % 5];
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-9, -9, 18, 18 + rand(i + 9) * 14);
    ctx.restore();
  }

  // sparkle
  const sp = easeOutBack(prog(t, 0.1, 0.7));
  const g = ctx.createLinearGradient(W / 2 - 150, 300, W / 2 + 150, 600);
  g.addColorStop(0, C.lime);
  g.addColorStop(1, C.cyan);
  ctx.fillStyle = g;
  sparkle(ctx, W / 2, 440, 190 * sp * (1 + pulse(t) * 0.1), t * 1.1, 0.17);
  ctx.fill();

  maskedText(ctx, 'FOLLOW', W / 2, 820, fitSize(ctx, 'FOLLOW', 900, 330), easeOutExpo(prog(t, 0.4, 0.85)), {
    color: C.white,
  });

  const hs = fitSize(ctx, '@TEJAX', 960, 360);
  lettersFly(ctx, '@TEJAX', W / 2, 1100, hs, t, 0.7, 77, C.lime);

  spaced(ctx, 'FOR  MORE  AI  MAGIC', W / 2, 1300, 40, 10, C.white, prog(t, 1.3, 1.7));

  // button
  const bp = easeOutElastic(prog(t, 1.5, 2.3));
  if (bp > 0) {
    const bs = bp * (1 + pulse(t) * 0.06);
    ctx.save();
    ctx.translate(W / 2, 1490);
    ctx.scale(bs, bs);
    ctx.fillStyle = C.pink;
    roundRect(ctx, -300, -80, 600, 160, 80);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = anton(92);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOLLOW  ➜', 0, 6);
    ctx.restore();
  }

  maskedText(ctx, 'GPT ASTRA  ×  TEJAX', W / 2, 1700, 40, easeOutExpo(prog(t, 2.2, 2.7)), {
    color: 'rgba(255,255,255,0.7)',
    font: grotesk,
  });
}

/* ------------------------------------------------------------------ */
/* Transitions                                                         */
/* ------------------------------------------------------------------ */
const T_COLORS = [C.pink, C.violet, C.lime];
const TRANS_HALF = 0.35;

function drawTransition(ctx: Ctx, x: number, type: number) {
  for (let l = 0; l < 3; l++) {
    const rawC = clamp((x - l * 0.07) / 0.36);
    const rawU = clamp((x - 0.5 - (2 - l) * 0.07) / 0.36);
    if (rawC <= 0 || rawU >= 1) continue;
    ctx.fillStyle = T_COLORS[l];
    if (type === 2) {
      const R = 1300;
      const pc = easeInOutCubic(rawC);
      const pu = easeInOutCubic(rawU);
      ctx.beginPath();
      ctx.moveTo(W / 2 + pc * R, H / 2);
      ctx.arc(W / 2, H / 2, pc * R, 0, Math.PI * 2);
      ctx.moveTo(W / 2 + pu * R, H / 2);
      ctx.arc(W / 2, H / 2, pu * R, 0, Math.PI * 2);
      ctx.fill('evenodd');
    } else {
      const angle = type === 0 ? 0 : type === 1 ? Math.PI / 2 : Math.PI / 6;
      const n = type === 3 ? 9 : 7;
      const L = 2500;
      const bw = L / n;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(angle);
      for (let i = 0; i < n; i++) {
        const d = (i / (n - 1)) * 0.35;
        const bc = easeInOutCubic(clamp((rawC - d) / 0.65));
        const bu = easeInOutCubic(clamp((rawU - d) / 0.65));
        const y0 = -L / 2 + bu * L;
        const y1 = -L / 2 + bc * L;
        if (y1 > y0) ctx.fillRect(-L / 2 + i * bw - 1, y0, bw + 2, y1 - y0);
      }
      ctx.restore();
    }
  }
}

const BOUNDARIES = [...SCENE_STARTS, TOTAL];
export const BOUNDARY_TIMES = BOUNDARIES;

/* ------------------------------------------------------------------ */
/* Master render                                                       */
/* ------------------------------------------------------------------ */
const SCENES = [sceneHook, sceneLogo, sceneModels, sceneChat, sceneReacts, scenePowers, sceneStats, sceneFollow];

export function sceneIndexAt(t: number) {
  let idx = 0;
  for (let i = 0; i < SCENE_STARTS.length; i++) if (t >= SCENE_STARTS[i]) idx = i;
  return idx;
}

export function renderFrame(ctx: Ctx, tIn: number) {
  const t = clamp(tIn, 0, TOTAL - 0.0001);
  const idx = sceneIndexAt(t);
  const local = t - SCENE_STARTS[idx];

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  drawBG(ctx, t, idx);

  // beat-synced camera punch
  const z = 1 + pulse(t) * 0.012;
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);

  ctx.save();
  SCENES[idx](ctx, local);
  ctx.restore();
  ctx.restore();

  // transitions
  BOUNDARIES.forEach((b, i) => {
    if (Math.abs(t - b) < TRANS_HALF) {
      const x = (t - b + TRANS_HALF) / (TRANS_HALF * 2);
      drawTransition(ctx, x, i % 4);
    }
  });

  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
