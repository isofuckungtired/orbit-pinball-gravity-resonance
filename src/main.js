import { GAME_CONFIG } from './config.js';
import { createState } from './state.js';
import { update } from './update.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { createUI } from './ui.js';
import { createBall } from './entities.js';

const BEST_KEY = 'orbit-pinball.best';
const input = createInput();
const audio = createAudio();
const renderer = createRenderer(document.getElementById('game-canvas'));
const ui = createUI();

let state = createState({
  best: readNumber(BEST_KEY),
  muted: audio.isMuted(),
});
let savedBest = state.best;
let lastTime = 0;

ui.setMuted(audio.isMuted());
ui.sync(state);

bindUi();
bindKeys();
bindVisibility();
exposeTestApi();

requestAnimationFrame(frame);

function frame(timestamp) {
  requestAnimationFrame(frame);
  const dt = lastTime ? Math.min(0.05, (timestamp - lastTime) / 1000) : 1 / 60;
  lastTime = timestamp;

  state = update(state, input.consume(), dt);
  for (const event of state.events) audio.play(event);
  ui.sync(state);
  renderer.render(state, timestamp);

  if (state.best > savedBest) {
    savedBest = state.best;
    writeNumber(BEST_KEY, savedBest);
  }
}

function bindUi() {
  const start = document.getElementById('start-btn');
  const restart = document.getElementById('restart-btn');
  const resume = document.getElementById('resume-btn');
  const mute = document.getElementById('mute-btn');

  start.addEventListener('click', () => {
    audio.init();
    audio.play({ type: 'ui' });
    input.push({ type: 'start' });
  });
  restart.addEventListener('click', () => {
    audio.init();
    audio.play({ type: 'ui' });
    input.push({ type: 'restart' });
  });
  resume.addEventListener('click', () => {
    audio.init();
    input.push({ type: 'resume' });
  });
  mute.addEventListener('click', toggleMute);

  window.addEventListener(
    'pointerdown',
    () => {
      audio.init();
    },
    { once: true }
  );
  window.addEventListener(
    'keydown',
    () => {
      audio.init();
    },
    { once: true }
  );
}

function bindKeys() {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) {
      event.preventDefault();
      toggleMute();
    }
  });
}

function bindVisibility() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') {
      input.push({ type: 'pause' });
    }
  });
}

function toggleMute() {
  audio.init();
  const muted = audio.toggle();
  state = { ...state, muted };
  ui.setMuted(muted);
  if (!muted) audio.play({ type: 'ui' });
}

function exposeTestApi() {
  window.__orbitGame = {
    version: 1,
    snapshot: () => ({
      phase: state.phase,
      score: state.score,
      best: state.best,
      combo: state.combo,
      maxCombo: state.maxCombo,
      shields: state.shields,
      cleared: state.cleared,
      perfects: state.perfects,
      shots: state.shots,
      hits: state.hits,
      level: state.level,
      hasBall: Boolean(state.ball),
      ballMode: state.ball ? state.ball.mode : null,
      ballOverdrive: state.ball ? state.ball.overdrive : false,
      catchReady: state.catchReady,
      perfectReady: state.perfectReady,
      overdriveReady: state.overdriveReady,
      overdriveActive: state.overdriveActive,
      ready: state.ready,
      launcherColor: state.launcher.color,
      nodes: state.nodes.length,
      hazards: state.hazards.length,
      time: Number(state.time.toFixed(3)),
    }),
    action: () => input.push({ type: 'action' }),
    start: () => input.push({ type: 'start' }),
    restart: () => input.push({ type: 'restart' }),
    pause: () => input.push({ type: 'pause' }),
    resume: () => input.push({ type: 'resume' }),
    damage: (n = 1) => input.push({ type: 'debug-damage', n }),
    debug: {
      alignShot,
      placeReturn,
      setShields(value) {
        state = { ...state, shields: Math.max(0, Math.min(3, value)) };
        return state.shields;
      },
    },
  };
}

function alignShot() {
  if (state.phase !== 'playing') return null;
  const target = state.nodes.find((node) => node.ringIndex === 1) || state.nodes[0];
  if (!target) return null;
  target.angle = state.launcher.angle;
  target.color = state.launcher.color;
  target.age = 1;
  for (const node of state.nodes) {
    if (node !== target) {
      node.angle = wrap(state.launcher.angle + Math.PI + (node.id % 7) * 0.04);
    }
  }
  for (const hazard of state.hazards) {
    hazard.angle = wrap(state.launcher.angle + Math.PI / 2 + (hazard.id % 5) * 0.08);
  }
  state.ball = null;
  state.catchReady = false;
  state.perfectReady = false;
  state.overdriveReady = false;
  state.overdriveActive = false;
  state.launcher.cooldown = 0;
  state.launcher.colorTimer = 60;
  return { target: target.id, color: target.color };
}

function placeReturn(perfect = true) {
  if (state.phase !== 'playing') return null;
  const angle = state.launcher.angle + Math.PI * 0.35;
  const base = GAME_CONFIG.world.playRadius * 0.52;
  const t = perfect ? 0.8 : 0.55;
  const ball = createBall(0, 0, state.launcher.color, false);
  ball.mode = 'return';
  ball.returnAngle = angle;
  ball.returnBaseR = base;
  ball.returnT = t;
  ball.returnDur = GAME_CONFIG.ball.returnDuration;
  const eased = 1 - (1 - t) * (1 - t);
  const r = base + (GAME_CONFIG.world.playRadius - base) * eased;
  ball.x = Math.cos(angle) * r;
  ball.y = Math.sin(angle) * r;
  state.ball = ball;
  state.catchReady = t >= GAME_CONFIG.catch.start;
  state.perfectReady = t >= GAME_CONFIG.catch.perfect;
  state.overdriveActive = false;
  return { perfect: state.perfectReady, t };
}

function readNumber(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch (error) {
    return 0;
  }
}

function writeNumber(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch (error) {
    /* storage is optional */
  }
}

function wrap(angle) {
  const full = Math.PI * 2;
  return ((angle % full) + full) % full;
}
