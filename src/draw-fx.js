import { GAME_CONFIG } from './config.js';
import { hexA } from './draw-bg.js';

const C = GAME_CONFIG;
const TAU = Math.PI * 2;

export function drawFx(ctx, state, time) {
  drawWaves(ctx, state);
  drawParticles(ctx, state);
  drawCatch(ctx, state, time);
  drawPopups(ctx, state, time);
  drawCatchLine(ctx, state);
}

function drawWaves(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const w of state.waves) {
    const a = Math.max(0, w.life / w.max);
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, TAU);
    ctx.strokeStyle = hexA(w.color, a * 0.55);
    ctx.lineWidth = w.width * (0.4 + a * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const p of state.particles) {
    const a = Math.max(0, Math.min(1, p.life / p.max));
    ctx.strokeStyle = hexA(p.color, a * 0.9);
    ctx.lineWidth = p.size * (0.5 + a * 0.7);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCatch(ctx, state, time) {
  const ball = state.ball;
  if (!ball || ball.mode !== 'return') return;
  const p = Math.min(1, ball.returnT);
  const a = ball.returnAngle;
  const R = C.world.playRadius;
  const hot = state.perfectReady;
  const live = state.catchReady;
  const color = hot ? C.colors.gold : live ? '#ffd27a' : C.colors.muted;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, R + 3, a - 0.24, a + 0.24);
  ctx.strokeStyle = hexA(color, live ? 0.9 : 0.28);
  ctx.lineWidth = hot ? 6 : live ? 4 : 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (live) {
    ctx.beginPath();
    ctx.arc(0, 0, R + 3, a - 0.24, a + 0.24);
    ctx.strokeStyle = hexA(color, 0.28);
    ctx.lineWidth = 16;
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius + 12, -Math.PI / 2, -Math.PI / 2 + TAU * p);
  ctx.strokeStyle = hexA(color, live ? 0.85 : 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  if (live) {
    const nx = ball.x / (Math.hypot(ball.x, ball.y) || 1);
    const ny = ball.y / (Math.hypot(ball.x, ball.y) || 1);
    const tx = ball.x + nx * 42;
    const ty = ball.y + ny * 42;
    ctx.save();
    ctx.font = '600 17px "Microsoft JhengHei", "Bahnschrift", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(5, 6, 15, 0.75)';
    ctx.strokeText(hot ? '完美' : '接球', tx, ty);
    ctx.fillStyle = hot ? C.colors.gold : '#ffe0a1';
    ctx.shadowColor = color;
    ctx.shadowBlur = hot ? 18 : 8;
    ctx.fillText(hot ? '完美' : '接球', tx, ty);
    ctx.restore();
  }
}

function drawPopups(ctx, state, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of state.popups) {
    const t = p.life / p.max;
    const scale = 0.85 + 0.25 * Math.sin((1 - t) * Math.PI);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    ctx.font = `600 ${p.size}px "Bahnschrift", "Microsoft JhengHei", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(5, 6, 15, ${Math.min(0.8, t * 1.4)})`;
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = hexA(p.color, Math.min(1, t * 1.6));
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawCatchLine(ctx, state) {
  const fx = state.catchFx;
  if (!fx) return;
  const t = fx.life / fx.max;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(fx.x, fx.y, fx.tx, fx.ty);
  g.addColorStop(0, hexA(fx.color, t * 0.8));
  g.addColorStop(1, hexA(fx.color, 0));
  ctx.beginPath();
  ctx.moveTo(fx.x, fx.y);
  ctx.lineTo(fx.tx, fx.ty);
  ctx.strokeStyle = g;
  ctx.lineWidth = 2 + t * 2;
  ctx.stroke();
  ctx.restore();
}

export function drawFlash(ctx, w, h, state) {
  const { alpha, color, kind } = state.flash;
  if (alpha <= 0.002) return;
  ctx.save();
  if (kind === 'damage') {
    const g = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.18,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    g.addColorStop(0, hexA(color, 0));
    g.addColorStop(1, hexA(color, alpha));
    ctx.fillStyle = g;
  } else {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hexA(color, alpha);
  }
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
