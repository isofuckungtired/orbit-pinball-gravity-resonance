import raw from '../data/config.json';

/**
 * All gameplay physics and feel constants live in data/config.json.
 * This module is the single read-only entry point used by the game.
 */
export const GAME_CONFIG = deepFreeze(raw);

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) deepFreeze(value[key]);
    Object.freeze(value);
  }
  return value;
}
