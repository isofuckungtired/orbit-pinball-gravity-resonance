import { GAME_CONFIG } from './config.js';
import {
  burst,
  wave,
  popup,
  addShake,
  flash,
  hitstop,
} from './effects.js';
import { polar } from './geometry.js';

const C = GAME_CONFIG;

export function shatterNode(state, node, ball) {
  const color = C.nodeColors[node.color].hex;
  const pos = polar(node.angle, node.radius);
  const ring = C.rings[node.ringIndex];

  state.combo += 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.cleared += 1;
  state.hits += 1;

  const comboMult = 1 + Math.min(state.combo - 1, 24) * C.scoring.comboStep;
  const mult = ring.score * comboMult * (ball.overdrive ? C.scoring.overdrive : 1);
  const points = Math.round((C.scoring.base * mult) / 10) * 10;
  state.score += points;

  burst(state, pos.x, pos.y, color, C.feedback.particlesHit + Math.min(16, state.combo), 420);
  wave(state, pos.x, pos.y, color, 58, 0.5, 2);
  popup(state, pos.x, pos.y - 16, `+${points}`, color, ball.overdrive ? 26 : 21);
  addShake(
    state,
    C.feedback.shakeHit + Math.min(20, state.combo) * C.feedback.shakeCombo
  );
  flash(state, C.colors.white, C.feedback.flashHit, 'hit');
  hitstop(state);

  state.spawns.push({
    ringIndex: node.ringIndex,
    timer: C.nodes.respawn,
  });
  state.events.push({
    type: 'shatter',
    combo: state.combo,
    ring: node.ringIndex,
    color: node.color,
    points,
    overdrive: ball.overdrive,
  });

  if (state.combo > 0 && state.combo % 10 === 0) {
    popup(state, 0, -78, `共振 ×${state.combo}`, C.colors.gold, 30);
    wave(state, 0, 0, C.colors.gold, 120, 0.6, 2);
    state.events.push({ type: 'milestone', combo: state.combo });
  }
}

export function clangNode(state, node, ball) {
  const pos = polar(node.angle, node.radius);
  state.combo = 0;
  burst(state, pos.x, pos.y, C.colors.muted, 10, 180);
  wave(state, pos.x, pos.y, C.colors.muted, 34, 0.32, 1.5);
  popup(state, pos.x, pos.y - 12, '失諧', C.colors.muted, 15);
  addShake(state, 0.12);
  state.events.push({ type: 'clang', color: ball.color });
  bounceBall(state, ball);
}

export function burnHazard(state, hazard) {
  const pos = polar(hazard.angle, hazard.radius);
  const points = C.scoring.hazardBonus * C.scoring.overdrive;
  state.score += points;
  burst(state, pos.x, pos.y, C.colors.hazard, 22, 380);
  wave(state, pos.x, pos.y, C.colors.gold, 70, 0.5, 2);
  popup(state, pos.x, pos.y - 14, `+${points}`, C.colors.gold, 18);
  state.events.push({ type: 'hazard-burn', points });
}

export function catchBall(state) {
  const ball = state.ball;
  if (!ball) return;
  const perfect = state.perfectReady && !ball.overdrive;
  const pos = { x: ball.x, y: ball.y };
  const launcher = polar(state.launcher.angle, C.launcher.orbitRadius);

  state.catchFx = {
    x: pos.x,
    y: pos.y,
    tx: launcher.x,
    ty: launcher.y,
    life: 0.35,
    max: 0.35,
    color: perfect ? C.colors.gold : C.nodeColors[ball.color].hex,
  };
  burst(state, pos.x, pos.y, perfect ? C.colors.gold : C.nodeColors[ball.color].hex, perfect ? 26 : 14, 300);
  wave(state, pos.x, pos.y, perfect ? C.colors.gold : C.colors.white, perfect ? 110 : 62, 0.45, 2);
  state.launcher.pulse = 1;

  if (perfect) {
    state.perfects += 1;
    state.overdriveReady = true;
    state.score += C.scoring.perfectBonus;
    popup(state, 0, 108, `完美 +${C.scoring.perfectBonus}`, C.colors.gold, 24);
    addShake(state, 0.26);
    flash(state, C.colors.gold, 0.32, 'gold');
    hitstop(state);
    state.events.push({ type: 'perfect' });
  } else {
    state.events.push({ type: 'catch', perfect: false });
  }

  state.ball = null;
  state.overdriveActive = false;
  state.catchReady = false;
  state.perfectReady = false;
  state.launcher.cooldown = Math.max(
    C.launcher.minCooldown,
    C.launcher.dockCooldown - state.combo * C.launcher.comboCooldown
  );
}

export function damage(state, source, x = 0, y = 0) {
  if (state.phase !== 'playing') return;
  state.shields = Math.max(0, state.shields - 1);
  state.combo = 0;
  state.overdriveActive = false;
  state.overdriveReady = false;
  state.ball = null;
  state.catchReady = false;
  state.perfectReady = false;
  state.launcher.cooldown = 0.75;
  state.launcher.pulse = 0;

  burst(state, x, y, C.colors.hazard, 26, 460);
  wave(state, x, y, C.colors.hazard, 100, 0.55, 2.5);
  addShake(state, 0.78);
  flash(state, C.colors.hazard, C.feedback.flashDamage, 'damage');
  hitstop(state);
  state.events.push({ type: 'damage', source, shields: state.shields });

  if (state.shields <= 0) endRun(state);
}

export function endRun(state) {
  state.phase = 'gameover';
  state.gameOverAt = state.time;
  state.ball = null;
  state.catchReady = false;
  state.perfectReady = false;
  state.overdriveReady = false;
  state.overdriveActive = false;
  state.best = Math.max(state.best, state.score);
  state.events.push({ type: 'gameover' });
}

export function bounceBall(state, ball) {
  const r = Math.max(30, Math.hypot(ball.x, ball.y));
  ball.mode = 'return';
  ball.returnBaseR = r;
  ball.returnAngle = Math.atan2(ball.y, ball.x);
  ball.returnT = 0;
  ball.returnDur = ball.overdrive
    ? C.ball.overdriveReturnDuration
    : C.ball.returnDuration;
  ball.vx = 0;
  ball.vy = 0;
  state.catchReady = false;
  state.perfectReady = false;
}
