import { GAME_CONFIG } from './config.js';
import { createBall } from './entities.js';
import { polar, angleDelta, segDist2 } from './geometry.js';
import { burst, wave, popup, addShake } from './effects.js';
import {
  shatterNode,
  clangNode,
  burnHazard,
  catchBall,
  damage,
  bounceBall,
} from './resolve.js';

const C = GAME_CONFIG;

export function aimTarget(state) {
  if (state.phase !== 'playing') return null;
  let best = null;
  let bestGap = C.nodes.aimAngle;
  for (const node of state.nodes) {
    if (node.color !== state.launcher.color) continue;
    const gap = Math.abs(angleDelta(node.angle, state.launcher.angle));
    if (gap < bestGap) {
      best = node;
      bestGap = gap;
    }
  }
  return best;
}

export function handleAction(state) {
  if (state.ball) {
    if (state.ball.mode === 'return' && state.catchReady) catchBall(state);
    else state.events.push({ type: 'early' });
    return;
  }
  if (state.launcher.cooldown > 0) {
    state.events.push({ type: 'early' });
    return;
  }
  launchBall(state);
}

function launchBall(state) {
  const angle = state.launcher.angle;
  const from = polar(angle, C.launcher.orbitRadius - 10);
  const overdrive = state.overdriveReady;
  const target = overdrive ? null : aimTarget(state);
  const ball = createBall(from.x, from.y, state.launcher.color, overdrive);
  ball.startAngle = angle;
  ball.targetId = target ? target.id : null;

  let dx = Math.cos(angle + Math.PI);
  let dy = Math.sin(angle + Math.PI);
  if (target) {
    const tp = polar(target.angle, target.radius);
    dx = tp.x - from.x;
    dy = tp.y - from.y;
  }
  const speed = overdrive ? C.ball.overdriveSpeed : C.ball.speed;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;

  state.ball = ball;
  state.trail = [];
  state.shots += 1;
  state.overdriveReady = false;
  state.overdriveActive = overdrive;
  state.catchReady = false;
  state.perfectReady = false;
  state.ready = false;
  state.events.push({
    type: 'fire',
    color: ball.color,
    overdrive,
    locked: Boolean(target),
  });
  state.launcher.pulse = 1;
  const burstColor = C.nodeColors[ball.color].hex;
  burst(state, from.x, from.y, overdrive ? C.colors.gold : burstColor, overdrive ? 20 : 8, 180);
  wave(state, from.x, from.y, overdrive ? C.colors.gold : burstColor, overdrive ? 90 : 40, 0.35, 2);
}

export function stepBall(state, dt) {
  const ball = state.ball;
  if (!ball) {
    state.catchReady = false;
    state.perfectReady = false;
    state.ready =
      state.phase === 'playing' && state.launcher.cooldown <= 0;
    return;
  }

  if (ball.mode === 'out') {
    stepOut(state, ball, dt);
  } else {
    stepReturn(state, ball, dt);
  }
  if (state.ball !== ball) return;

  state.trail.push({
    x: ball.x,
    y: ball.y,
    life: 1,
    color: ball.color,
    size: ball.radius,
    overdrive: ball.overdrive,
  });
  const max = C.feedback.trailMax;
  if (state.trail.length > max) state.trail.splice(0, state.trail.length - max);
  state.ready = false;
}

function stepOut(state, ball, dt) {
  const prevR = Math.hypot(ball.x, ball.y);
  ball.px = ball.x;
  ball.py = ball.y;

  const target = ball.targetId ? findNode(state, ball.targetId) : null;
  let desired = ball.startAngle + Math.PI;
  if (target) {
    const tp = polar(target.angle, target.radius);
    desired = Math.atan2(tp.y - ball.y, tp.x - ball.x);
  }
  const current = Math.atan2(ball.vy, ball.vx);
  const turn = 1 - Math.exp(-C.ball.turnRate * dt);
  const next = current + angleDelta(desired, current) * turn;
  const speed = ball.overdrive ? C.ball.overdriveSpeed : C.ball.speed;
  ball.vx = Math.cos(next) * speed;
  ball.vy = Math.sin(next) * speed;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (collideHazards(state, ball)) return;
  if (collideNodes(state, ball)) return;

  const r = Math.hypot(ball.x, ball.y);
  if (!ball.overdrive) {
    if (r <= C.world.coreBounce) coreBounce(state, ball, r);
    return;
  }

  if (r > prevR && prevR < C.world.coreBounce * 1.7) {
    ball.mode = 'return';
    ball.returnBaseR = Math.max(24, r);
    ball.returnAngle = Math.atan2(ball.y, ball.x);
    ball.returnT = 0;
    ball.returnDur = C.ball.overdriveReturnDuration;
    ball.vx = 0;
    ball.vy = 0;
    state.events.push({ type: 'overdrive-pass' });
    wave(state, 0, 0, C.colors.gold, 130, 0.5, 2);
  }
}

function stepReturn(state, ball, dt) {
  ball.px = ball.x;
  ball.py = ball.y;
  ball.returnT += dt / ball.returnDur;
  const p = Math.min(1, ball.returnT);
  const eased = 1 - (1 - p) * (1 - p);
  const endR = C.world.playRadius + C.catch.grace;
  const r = ball.returnBaseR + (endR - ball.returnBaseR) * eased;
  ball.x = Math.cos(ball.returnAngle) * r;
  ball.y = Math.sin(ball.returnAngle) * r;

  if (ball.overdrive) {
    collideHazards(state, ball);
    collideNodes(state, ball);
  }

  state.catchReady = ball.returnT >= C.catch.start && ball.returnT < 1;
  state.perfectReady = ball.returnT >= C.catch.perfect && ball.returnT < 1;

  if (ball.returnT >= 1) {
    const x = ball.x;
    const y = ball.y;
    damage(state, 'miss', x, y);
  }
}

function collideHazards(state, ball) {
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    const pos = polar(h.angle, h.radius);
    const rr = C.hazards.radius + C.hazards.hitPad + ball.radius;
    if (segDist2(pos.x, pos.y, ball.px, ball.py, ball.x, ball.y) > rr * rr) continue;

    if (ball.overdrive) {
      state.hazards.splice(i, 1);
      burnHazard(state, h);
      addShake(state, 0.08);
    } else {
      damage(state, 'hazard', ball.x, ball.y);
      return true;
    }
  }
  return false;
}

function collideNodes(state, ball) {
  for (let i = state.nodes.length - 1; i >= 0; i--) {
    const node = state.nodes[i];
    const pos = polar(node.angle, node.radius);
    const rr = C.nodes.radius + C.nodes.hitPad + ball.radius;
    if (segDist2(pos.x, pos.y, ball.px, ball.py, ball.x, ball.y) > rr * rr) continue;

    state.nodes.splice(i, 1);
    if (ball.overdrive) {
      shatterNode(state, node, ball);
      continue;
    }
    if (node.color === ball.color) {
      shatterNode(state, node, ball);
      if (state.ball === ball) bounceBall(state, ball);
    } else {
      clangNode(state, node, ball);
    }
    return true;
  }
  return false;
}

function coreBounce(state, ball, r) {
  const scale = r > 0.01 ? C.world.coreBounce / r : 1;
  ball.x *= scale;
  ball.y *= scale;
  burst(state, ball.x, ball.y, C.colors.white, 10, 200);
  wave(state, 0, 0, C.colors.white, 70, 0.4, 1.5);
  popup(state, 0, -46, '回彈', C.colors.muted, 14);
  addShake(state, 0.1);
  state.events.push({ type: 'core' });
  bounceBall(state, ball);
}

function findNode(state, id) {
  for (const node of state.nodes) if (node.id === id) return node;
  return null;
}
