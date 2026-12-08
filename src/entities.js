import { GAME_CONFIG } from './config.js';

export function createNode(id, ringIndex, angle, colorIndex) {
  return {
    id,
    ringIndex,
    angle,
    color: colorIndex,
    radius: GAME_CONFIG.rings[ringIndex].radius,
    age: 0,
  };
}

export function createHazard(id, ringIndex, angle, dir) {
  return {
    id,
    ringIndex,
    angle,
    radius: GAME_CONFIG.rings[ringIndex].radius,
    dir: dir || 1,
    age: 0,
  };
}

export function createBall(x, y, color, overdrive) {
  return {
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    color,
    overdrive,
    radius: overdrive
      ? GAME_CONFIG.ball.overdriveRadius
      : GAME_CONFIG.ball.radius,
    mode: 'out',
    targetId: null,
    startAngle: 0,
    returnT: 0,
    returnBaseR: 0,
    returnAngle: 0,
    returnDur: GAME_CONFIG.ball.returnDuration,
    age: 0,
  };
}
