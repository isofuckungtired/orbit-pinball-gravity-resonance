import { GAME_CONFIG } from './config.js';
import { createNode, createHazard } from './entities.js';

const TAU = Math.PI * 2;

export function createState(meta = {}) {
  const state = {
    phase: 'menu',
    time: 0,
    runTime: 0,
    score: 0,
    best: Number(meta.best) || 0,
    combo: 0,
    maxCombo: 0,
    cleared: 0,
    perfects: 0,
    shots: 0,
    hits: 0,
    shields: 3,
    level: 0,
    muted: Boolean(meta.muted),
    launcher: {
      angle: -Math.PI / 2,
      color: 0,
      colorTimer: GAME_CONFIG.launcher.colorTime,
      cooldown: 0,
      pulse: 0,
    },
    ball: null,
    nodes: [],
    hazards: [],
    spawns: [],
    particles: [],
    waves: [],
    popups: [],
    trail: [],
    catchFx: null,
    shake: 0,
    flash: { alpha: 0, color: GAME_CONFIG.colors.white, kind: 'hit' },
    hitstop: 0,
    overdriveReady: false,
    overdriveActive: false,
    catchReady: false,
    perfectReady: false,
    ready: false,
    gameOverAt: -10,
    nextId: 1,
    events: [],
  };
  seedWorld(state);
  return state;
}

export function cloneState(state) {
  return {
    ...state,
    launcher: { ...state.launcher },
    flash: { ...state.flash },
    ball: state.ball ? { ...state.ball } : null,
    catchFx: state.catchFx ? { ...state.catchFx } : null,
    nodes: state.nodes.map((n) => ({ ...n })),
    hazards: state.hazards.map((h) => ({ ...h })),
    spawns: state.spawns.map((s) => ({ ...s })),
    particles: state.particles.map((p) => ({ ...p })),
    waves: state.waves.map((w) => ({ ...w })),
    popups: state.popups.map((p) => ({ ...p })),
    trail: state.trail.map((p) => ({ ...p })),
    events: [],
  };
}

export function beginRun(state) {
  seedWorld(state);
  state.phase = 'playing';
  state.runTime = 0;
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.cleared = 0;
  state.perfects = 0;
  state.shots = 0;
  state.hits = 0;
  state.shields = 3;
  state.level = 0;
  state.ball = null;
  state.particles = [];
  state.waves = [];
  state.popups = [];
  state.trail = [];
  state.catchFx = null;
  state.particles.length = 0;
  state.shake = 0;
  state.flash = { alpha: 0, color: GAME_CONFIG.colors.white, kind: 'hit' };
  state.hitstop = 0;
  state.overdriveReady = false;
  state.overdriveActive = false;
  state.catchReady = false;
  state.perfectReady = false;
  state.ready = false;
  state.gameOverAt = -10;
  state.launcher.angle = -Math.PI / 2;
  state.launcher.color = 0;
  state.launcher.colorTimer = GAME_CONFIG.launcher.colorTime;
  state.launcher.cooldown = 0.35;
  state.launcher.pulse = 0;
  state.events.push({ type: 'start' });
}

export function seedWorld(state) {
  state.nodes = [];
  state.hazards = [];
  state.spawns = [];
  const palette = GAME_CONFIG.nodeColors.length;

  for (let r = 0; r < GAME_CONFIG.rings.length; r++) {
    const ring = GAME_CONFIG.rings[r];
    const offset = (r * 0.9 + Math.random() * 0.5) % TAU;
    for (let i = 0; i < ring.count; i++) {
      const angle = offset + (i / ring.count) * TAU;
      const color = (i + r + Math.floor(Math.random() * palette)) % palette;
      state.nodes.push(createNode(state.nextId++, r, angle, color));
    }
  }

  const hazardRings = [1, 2, 0, 1];
  for (let i = 0; i < GAME_CONFIG.hazards.baseCount; i++) {
    const ringIndex = hazardRings[i % hazardRings.length];
    const angle = Math.random() * TAU;
    state.hazards.push(
      createHazard(state.nextId++, ringIndex, angle, i % 2 === 0 ? 1 : -1)
    );
  }
}
