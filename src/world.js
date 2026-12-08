import { GAME_CONFIG } from './config.js';
import { createNode, createHazard } from './entities.js';
import { wave } from './effects.js';

const TAU = Math.PI * 2;

export function stepWorld(state, dt) {
  const calm = state.phase === 'playing' ? 1 : 0.35;
  const levelScale = 1 + state.level * GAME_CONFIG.difficulty.speedPerLevel;
  const speedScale = levelScale * calm;

  if (state.phase === 'playing') state.runTime += dt;

  state.launcher.angle = wrap(
    state.launcher.angle + GAME_CONFIG.launcher.orbitSpeed * speedScale * dt
  );
  state.launcher.cooldown = Math.max(0, state.launcher.cooldown - dt);

  if (state.phase === 'playing') {
    state.launcher.colorTimer -= dt;
    if (state.launcher.colorTimer <= 0) {
      state.launcher.color =
        (state.launcher.color + 1) % GAME_CONFIG.nodeColors.length;
      state.launcher.colorTimer += GAME_CONFIG.launcher.colorTime;
      const p = polar(state.launcher.angle, GAME_CONFIG.launcher.orbitRadius);
      wave(state, p.x, p.y, GAME_CONFIG.nodeColors[state.launcher.color].hex, 46, 0.4, 1.5);
      state.events.push({ type: 'color', color: state.launcher.color });
    }
  }

  for (const node of state.nodes) {
    const ring = GAME_CONFIG.rings[node.ringIndex];
    node.angle = wrap(node.angle + ring.speed * ring.dir * speedScale * dt);
    node.age += dt;
  }

  for (const hazard of state.hazards) {
    hazard.angle = wrap(
      hazard.angle + GAME_CONFIG.hazards.speed * hazard.dir * speedScale * dt
    );
    hazard.age += dt;
  }

  for (let i = state.spawns.length - 1; i >= 0; i--) {
    const spawn = state.spawns[i];
    spawn.timer -= dt;
    if (spawn.timer > 0) continue;
    const color = Math.floor(Math.random() * GAME_CONFIG.nodeColors.length);
    state.nodes.push(
      createNode(state.nextId++, spawn.ringIndex, freeAngle(state, spawn.ringIndex), color)
    );
    state.spawns.splice(i, 1);
    state.events.push({ type: 'spawn' });
  }

  if (state.phase === 'playing') updateDifficulty(state);
}

function updateDifficulty(state) {
  const cfg = GAME_CONFIG.difficulty;
  const level = Math.min(cfg.maxLevel, Math.floor(state.cleared / cfg.clearPerLevel));
  if (level > state.level) {
    state.level = level;
    state.events.push({ type: 'levelup', level });
  }
  const wanted = Math.min(
    GAME_CONFIG.hazards.maxCount,
    GAME_CONFIG.hazards.baseCount +
      Math.floor(level / GAME_CONFIG.hazards.spawnEveryLevel)
  );
  while (state.hazards.length < wanted) {
    const ringIndex = Math.floor(Math.random() * GAME_CONFIG.rings.length);
    const angle = freeAngle(state, ringIndex);
    state.hazards.push(
      createHazard(state.nextId++, ringIndex, angle, Math.random() < 0.5 ? 1 : -1)
    );
    state.events.push({ type: 'hazard-spawn' });
  }
}

function freeAngle(state, ringIndex) {
  for (let attempt = 0; attempt < 14; attempt++) {
    const angle = Math.random() * TAU;
    let clear = true;
    for (const node of state.nodes) {
      if (node.ringIndex === ringIndex && angleGap(node.angle, angle) < 0.52) {
        clear = false;
        break;
      }
    }
    if (clear) {
      for (const hazard of state.hazards) {
        if (hazard.ringIndex === ringIndex && angleGap(hazard.angle, angle) < 0.52) {
          clear = false;
          break;
        }
      }
    }
    if (clear) return angle;
  }
  return Math.random() * TAU;
}

function angleGap(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return Math.abs(d);
}

function wrap(angle) {
  return ((angle % TAU) + TAU) % TAU;
}

export function polar(angle, radius) {
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}
