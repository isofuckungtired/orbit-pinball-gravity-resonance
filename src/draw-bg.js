import { GAME_CONFIG } from './config.js';

const C = GAME_CONFIG;

export function drawBackdrop(ctx, w, h, time, stars, center) {
  const gradient = ctx.createRadialGradient(
    center.x,
    center.y,
    0,
    center.x,
    center.y,
    Math.max(w, h) * 0.82
  );
  gradient.addColorStop(0, '#101640');
  gradient.addColorStop(0.45, '#090d25');
  gradient.addColorStop(1, C.colors.void);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const star of stars) {
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const floor = ctx.createRadialGradient(
    0.5 * w,
    1.06 * h,
    0,
    0.5 * w,
    1.06 * h,
    h * 0.7
  );
  floor.addColorStop(0, 'rgba(94, 242, 255, 0.07)');
  floor.addColorStop(1, 'rgba(5, 6, 15, 0)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, w, h);
}

export function createStars(w, h, count = 110) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.4 + Math.random() * 1.4,
      alpha: 0.08 + Math.random() * 0.3,
      speed: 0.3 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.18 ? '#ff8fe4' : Math.random() < 0.3 ? '#ffe3a8' : '#9fc4ff',
    });
  }
  return stars;
}

export function drawOrbits(ctx, state, time) {
  const R = C.world.playRadius;
  const pulse = 1 + 0.012 * Math.sin(time * 1.4);

  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < C.rings.length; i++) {
    const ring = C.rings[i];
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(124, 136, 184, ${0.1 + i * 0.03})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.setLineDash([2, 16]);
    ctx.lineDashOffset = -time * ring.speed * ring.dir * 62;
    ctx.strokeStyle = `rgba(94, 242, 255, ${0.12 + i * 0.04})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  ctx.arc(0, 0, R * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(124, 136, 184, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, R + 15, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(42, 53, 102, 0.4)';
  ctx.stroke();

  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    const inner = R + 15;
    const outer = inner + (long ? 9 : 4);
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.strokeStyle = long ? 'rgba(124, 136, 184, 0.4)' : 'rgba(124, 136, 184, 0.18)';
    ctx.stroke();
  }

  const scan = time * 0.22;
  ctx.beginPath();
  ctx.arc(0, 0, R + 15, scan, scan + 0.36);
  ctx.strokeStyle = 'rgba(94, 242, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawCore(ctx, state, time) {
  const gameover = state.phase === 'gameover';
  const hot = state.overdriveActive || state.overdriveReady;
  const color = gameover
    ? C.colors.hazard
    : hot
      ? C.colors.gold
      : C.nodeColors[0].hex;
  const combo = Math.min(24, state.combo);
  const radius = C.world.coreRadius + Math.sin(time * (gameover ? 0.8 : 2.1)) * 2.6 + combo * 0.35;
  const glowR = radius + 68 + combo * 1.4;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, glowR);
  glow.addColorStop(0, hexA(color, 0.5));
  glow.addColorStop(0.4, hexA(color, 0.16));
  glow.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = hexA(C.colors.deep, 0.92);
  ctx.fill();
  ctx.strokeStyle = hexA(color, 0.85);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = hexA(color, 0.16);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = gameover ? hexA(C.colors.hazard, 0.9) : '#f4feff';
  ctx.fill();

  for (let i = 0; i < 3; i++) {
    const a = time * (0.5 + i * 0.24) * (i % 2 ? -1 : 1) + i * 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * (0.78 + i * 0.14), a, a + 1.1);
    ctx.strokeStyle = hexA(color, 0.5 - i * 0.1);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius + 13, -time * 0.4, -time * 0.4 + 2.2);
  ctx.strokeStyle = hexA(color, hot ? 0.7 : 0.24);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.stroke();
  ctx.restore();
}

export function hexA(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
