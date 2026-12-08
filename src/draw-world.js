import { GAME_CONFIG } from './config.js';
import { hexA } from './draw-bg.js';

const C = GAME_CONFIG;

export function drawTrail(ctx, state) {
  if (state.trail.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < state.trail.length; i++) {
    const p = state.trail[i];
    const t = (i + 1) / state.trail.length;
    const color = p.overdrive ? C.colors.gold : C.nodeColors[p.color].hex;
    ctx.globalAlpha = Math.max(0, p.life) * t * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.25 + 0.75 * t) * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawNodes(ctx, state, time, target) {
  const launcherColor = state.launcher.color;
  for (const node of state.nodes) {
    const pos = { x: Math.cos(node.angle) * node.radius, y: Math.sin(node.angle) * node.radius };
    const color = C.nodeColors[node.color].hex;
    const match = state.phase === 'playing' && node.color === launcherColor;
    const locked = target && target.id === node.id;
    const grow = Math.min(1, node.age / 0.26);
    const pulse = 1 + 0.07 * Math.sin(time * C.nodes.pulseSpeed + node.id * 0.6);
    const scale = grow * pulse * (locked ? 1.14 : 1);

    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (match) {
      ctx.beginPath();
      ctx.arc(0, 0, 20 + Math.sin(time * 3 + node.id) * 2, 0, Math.PI * 2);
      ctx.setLineDash([2, 5]);
      ctx.lineDashOffset = -time * 14;
      ctx.strokeStyle = hexA(color, locked ? 0.75 : 0.3);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.shadowColor = color;
    ctx.shadowBlur = locked ? 26 : 15;
    ctx.fillStyle = hexA(color, 0.16);
    shapePath(ctx, C.nodeColors[node.color].shape, (C.nodes.radius + 5) * scale);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = hexA(C.colors.deep, 0.94);
    shapePath(ctx, C.nodeColors[node.color].shape, C.nodes.radius * scale);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    shapePath(ctx, C.nodeColors[node.color].shape, C.nodes.radius * 0.62 * scale);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.1 * scale, 0, Math.PI * 2);
    ctx.fill();

    if (locked) {
      ctx.strokeStyle = hexA(color, 0.9);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const a = time * 1.7 + (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, a, a + 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function drawHazards(ctx, state, time) {
  for (const hazard of state.hazards) {
    const pos = {
      x: Math.cos(hazard.angle) * hazard.radius,
      y: Math.sin(hazard.angle) * hazard.radius,
    };
    const spin = time * 1.3 * hazard.dir;
    const pulse = 1 + 0.08 * Math.sin(time * 3.4 + hazard.id);

    ctx.save();
    ctx.translate(pos.x, pos.y);

    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(time * 2.6 + hazard.id) * 2, 0, Math.PI * 2);
    ctx.setLineDash([2, 7]);
    ctx.lineDashOffset = spin * 9;
    ctx.strokeStyle = hexA(C.colors.hazard, 0.34);
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(spin);
    ctx.shadowColor = C.colors.hazard;
    ctx.shadowBlur = 18;
    ctx.fillStyle = hexA(C.colors.hazard, 0.22);
    starPath(ctx, C.hazards.radius + 6, C.hazards.radius * 0.5, 8);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = hexA(C.colors.hazardDark, 0.95);
    starPath(ctx, C.hazards.radius * pulse, C.hazards.radius * 0.46, 8);
    ctx.fill();
    ctx.strokeStyle = C.colors.hazard;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = C.colors.hazard;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawLauncher(ctx, state, time, target) {
  const angle = state.launcher.angle;
  const R = C.launcher.orbitRadius;
  const pos = { x: Math.cos(angle) * R, y: Math.sin(angle) * R };
  const color = C.nodeColors[state.launcher.color].hex;
  const playing = state.phase === 'playing';
  const ready = playing && !state.ball && state.launcher.cooldown <= 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, angle - 0.42, angle - 0.04);
  ctx.strokeStyle = hexA(color, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (ready) {
    const guide = ctx.createLinearGradient(pos.x, pos.y, 0, 0);
    guide.addColorStop(0, hexA(color, 0.3));
    guide.addColorStop(1, hexA(color, 0));
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = guide;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 10]);
    ctx.lineDashOffset = -time * 30;
    ctx.stroke();
    ctx.setLineDash([]);

    if (target) {
      const tp = {
        x: Math.cos(target.angle) * target.radius,
        y: Math.sin(target.angle) * target.radius,
      };
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(tp.x, tp.y);
      ctx.strokeStyle = hexA(color, 0.34);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 9]);
      ctx.lineDashOffset = -time * 46;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  ctx.translate(pos.x, pos.y);
  ctx.rotate(angle);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  glow.addColorStop(0, hexA(color, 0.55));
  glow.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(8, -11);
  ctx.lineTo(3, 0);
  ctx.lineTo(8, 11);
  ctx.closePath();
  ctx.fillStyle = hexA(color, 0.9);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(0, 0, 7.2 + state.launcher.pulse * 2.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (ready) {
    ctx.beginPath();
    ctx.arc(0, 0, 17 + 2 * Math.sin(time * 4), 0, Math.PI * 2);
    ctx.strokeStyle = hexA(color, 0.55);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (!state.ball && state.launcher.cooldown > 0) {
    const t = 1 - Math.min(1, state.launcher.cooldown / 0.75);
    ctx.beginPath();
    ctx.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
    ctx.strokeStyle = hexA(C.colors.muted, 0.7);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  if (state.overdriveReady) {
    ctx.beginPath();
    ctx.arc(0, 0, 23 + 3 * Math.sin(time * 5), 0, Math.PI * 2);
    ctx.strokeStyle = hexA(C.colors.gold, 0.8);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBall(ctx, state, time) {
  const ball = state.ball;
  if (!ball) return;
  const color = ball.overdrive ? C.colors.gold : C.nodeColors[ball.color].hex;
  const r = ball.radius;

  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 4.4);
  glow.addColorStop(0, hexA(color, ball.overdrive ? 0.7 : 0.55));
  glow.addColorStop(0.45, hexA(color, 0.16));
  glow.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  if (ball.overdrive) {
    ctx.save();
    ctx.rotate(time * 2.4);
    ctx.strokeStyle = hexA(C.colors.gold, 0.75);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7 + i * 4, (i / 3) * Math.PI * 2, (i / 3) * Math.PI * 2 + 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawAimDot(ctx, state, time) {
  if (state.phase !== 'playing' || state.ball || state.launcher.cooldown > 0) return;
  const a = state.launcher.angle;
  const r = C.world.playRadius - 55;
  const x = Math.cos(a) * r;
  const y = Math.sin(a) * r;
  ctx.save();
  ctx.globalAlpha = 0.4 + 0.2 * Math.sin(time * 6);
  ctx.fillStyle = C.colors.text;
  ctx.beginPath();
  ctx.arc(x, y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shapePath(ctx, shape, size) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(0, 0, size, 0, Math.PI * 2);
  } else if (shape === 'diamond') {
    ctx.moveTo(0, -size);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size, 0);
    ctx.closePath();
  } else {
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.92, size * 0.72);
    ctx.lineTo(-size * 0.92, size * 0.72);
    ctx.closePath();
  }
}

function starPath(ctx, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
