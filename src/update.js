import { cloneState, beginRun } from './state.js';
import { stepWorld } from './world.js';
import { stepBall, handleAction } from './ball.js';
import { stepEffects, stepCamera } from './effects.js';
import { damage } from './resolve.js';

export function update(state, actions, dt) {
  const s = cloneState(state);
  s.events = [];

  for (const action of actions) handle(s, action);

  const living =
    s.phase === 'playing' || s.phase === 'menu' || s.phase === 'gameover';

  if (!living) return s;

  s.time += dt;

  if (s.hitstop > 0) {
    s.hitstop = Math.max(0, s.hitstop - dt);
    stepCamera(s, dt);
    return s;
  }

  stepWorld(s, dt);
  if (s.phase === 'playing') stepBall(s, dt);
  stepEffects(s, dt);
  stepCamera(s, dt);
  return s;
}

function handle(state, action) {
  switch (action.type) {
    case 'action':
      if (state.phase === 'menu') beginRun(state);
      else if (state.phase === 'gameover') {
        if (state.time - state.gameOverAt > 0.4) beginRun(state);
      } else if (state.phase === 'playing') handleAction(state);
      break;
    case 'start':
    case 'restart':
      if (state.phase === 'menu' || state.phase === 'gameover') beginRun(state);
      break;
    case 'pause':
      if (state.phase === 'playing') state.phase = 'paused';
      break;
    case 'resume':
      if (state.phase === 'paused') state.phase = 'playing';
      break;
    case 'toggle-pause':
      if (state.phase === 'playing') state.phase = 'paused';
      else if (state.phase === 'paused') state.phase = 'playing';
      break;
    case 'debug-damage': {
      const times = Math.max(1, Math.min(9, action.n || 1));
      for (let i = 0; i < times; i++) {
        if (state.phase !== 'playing') break;
        const x = state.ball ? state.ball.x : 0;
        const y = state.ball ? state.ball.y : 0;
        damage(state, 'debug', x, y);
      }
      break;
    }
    default:
      break;
  }
}
