import { GAME_CONFIG } from './config.js';
import { aimTarget } from './ball.js';
import {
  drawBackdrop,
  createStars,
  drawOrbits,
  drawCore,
} from './draw-bg.js';
import {
  drawTrail,
  drawNodes,
  drawHazards,
  drawLauncher,
  drawBall,
  drawAimDot,
} from './draw-world.js';
import { drawFx, drawFlash } from './draw-fx.js';

const C = GAME_CONFIG;
const reduced =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let stars = [];
  let last = 0;
  const layout = { x: 0, y: 0, scale: 1, ready: false };

  function resize() {
    w = Math.max(320, window.innerWidth);
    h = Math.max(320, window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    stars = createStars(w, h);
  }

  function targetLayout(state) {
    const wide =
      (w >= 860 && w / h > 0.95) ||
      (h <= 620 && w >= 600 && w / h > 1.25);
    if (state.phase === 'menu') {
      if (wide) {
        return {
          x: w * 0.7,
          y: h * 0.52,
          scale: Math.min(w * 0.5, h * 0.84) / 1000,
        };
      }
      const tight = h < w * 2.12;
      return {
        x: w / 2,
        y: h * (tight ? 0.55 : 0.44),
        scale: Math.min(w * 0.9, h * (tight ? 0.42 : 0.46)) / 1000,
      };
    }
    if (h < 520 && w > h) {
      return {
        x: w / 2,
        y: h * 0.46,
        scale: Math.min(w * 0.94, h * 0.82) / 1000,
      };
    }
    return {
      x: w / 2,
      y: h / 2,
      scale: Math.min(w * 0.94, h * 0.92) / 1000,
    };
  }

  function render(state, timestamp) {
    const time = timestamp / 1000;
    const dt = last ? Math.min(0.05, time - last) : 0.016;
    last = time;
    const target = targetLayout(state);
    if (!layout.ready) {
      layout.x = target.x;
      layout.y = target.y;
      layout.scale = target.scale;
      layout.ready = true;
    } else {
      const k = 1 - Math.exp(-6.5 * dt);
      layout.x += (target.x - layout.x) * k;
      layout.y += (target.y - layout.y) * k;
      layout.scale += (target.scale - layout.scale) * k;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawBackdrop(ctx, w, h, time, stars, { x: layout.x, y: layout.y });

    const amp = Math.pow(state.shake, 1.5) * 24 * (reduced ? 0.22 : 1);
    const shakeX = amp * (Math.sin(time * 97.1) + 0.5 * Math.sin(time * 53.7 + 1.3));
    const shakeY = amp * (Math.sin(time * 83.9 + 2.1) + 0.5 * Math.sin(time * 61.3 + 0.4));

    const active = state.phase === 'playing' || state.phase === 'paused';
    const lock =
      active && !state.ball && state.launcher.cooldown <= 0
        ? aimTarget(state)
        : null;

    ctx.save();
    ctx.translate(layout.x + shakeX, layout.y + shakeY);
    ctx.scale(layout.scale, layout.scale);
    ctx.lineJoin = 'round';
    drawOrbits(ctx, state, time);
    drawCore(ctx, state, time);
    drawAimDot(ctx, state, time);
    drawTrail(ctx, state);
    drawNodes(ctx, state, time, lock);
    drawHazards(ctx, state, time);
    drawLauncher(ctx, state, time, lock);
    drawBall(ctx, state, time);
    drawFx(ctx, state, time);
    ctx.restore();

    drawFlash(ctx, w, h, state);

    const edge = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.34,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.76
    );
    edge.addColorStop(0, 'rgba(5, 6, 15, 0)');
    edge.addColorStop(1, 'rgba(5, 6, 15, 0.5)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);

    if (state.phase === 'menu' || state.phase === 'gameover') {
      ctx.fillStyle = `rgba(5, 6, 15, ${state.phase === 'gameover' ? 0.46 : 0.18})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    render,
    resize,
    destroy() {
      window.removeEventListener('resize', resize);
    },
  };
}
