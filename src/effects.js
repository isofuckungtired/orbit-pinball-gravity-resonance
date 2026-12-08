import { GAME_CONFIG } from './config.js';

const FB = GAME_CONFIG.feedback;
const reduced =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function burst(state, x, y, color, count, power) {
  const n = Math.max(3, Math.round(count * (reduced ? 0.45 : 1)));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = power * (0.25 + Math.random() * 0.9);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.28 + Math.random() * 0.45,
      max: 0.7,
      size: 1.2 + Math.random() * 2.4,
      color,
      drag: 2.1,
      gravity: 40,
    });
  }
  trim(state);
}

export function spark(state, x, y, color, dirX, dirY, count, power) {
  const n = Math.max(2, Math.round(count * (reduced ? 0.4 : 1)));
  for (let i = 0; i < n; i++) {
    const spread = (Math.random() - 0.5) * 1.1;
    const a = Math.atan2(dirY, dirX) + spread;
    const sp = power * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.2 + Math.random() * 0.3,
      max: 0.5,
      size: 1 + Math.random() * 1.8,
      color,
      drag: 1.4,
      gravity: 0,
    });
  }
  trim(state);
}

export function wave(state, x, y, color, maxR, life = 0.45, width = 2) {
  state.waves.push({ x, y, r: 4, maxR, life, max: life, color, width });
}

export function popup(state, x, y, text, color, size = 20) {
  state.popups.push({ x, y, text, color, size, life: 0.9, max: 0.9 });
}

export function addShake(state, amount) {
  state.shake = Math.min(FB.shakeMax, state.shake + amount);
}

export function flash(state, color, alpha, kind = 'hit') {
  state.flash = { color, alpha, kind };
}

export function hitstop(state) {
  state.hitstop = Math.max(state.hitstop, FB.hitstop);
}

export function stepEffects(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    const drag = 1 - Math.min(0.95, p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
  }

  for (let i = state.waves.length - 1; i >= 0; i--) {
    const w = state.waves[i];
    w.life -= dt;
    if (w.life <= 0) {
      state.waves.splice(i, 1);
      continue;
    }
    const t = 1 - w.life / w.max;
    w.r = 4 + (w.maxR - 4) * (1 - (1 - t) * (1 - t));
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt;
    if (p.life <= 0) state.popups.splice(i, 1);
    else p.y -= 34 * dt;
  }

  for (let i = state.trail.length - 1; i >= 0; i--) {
    const p = state.trail[i];
    p.life -= dt * 2.4;
    if (p.life <= 0) state.trail.splice(i, 1);
  }

  state.launcher.pulse = Math.max(0, state.launcher.pulse - dt * 3);
  if (state.catchFx) {
    state.catchFx.life -= dt;
    if (state.catchFx.life <= 0) state.catchFx = null;
  }
}

export function stepCamera(state, dt) {
  state.shake = Math.max(0, state.shake * Math.exp(-FB.shakeDecay * dt));
  state.flash.alpha = Math.max(0, state.flash.alpha - dt * 2.6);
}

function trim(state) {
  const over = state.particles.length - FB.particlesMax;
  if (over > 0) state.particles.splice(0, over);
}
