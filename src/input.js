const GAME_KEYS = new Set(['Space', 'Enter']);

export function createInput() {
  let queue = [];

  function isUi(target) {
    return Boolean(
      target && target.closest && target.closest('button, a, input, select, [data-ui]')
    );
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    if (isUi(event.target)) return;
    queue.push({ type: 'action' });
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.code === 'Escape') {
      queue.push({ type: 'toggle-pause' });
      return;
    }
    if (!GAME_KEYS.has(event.code)) return;
    if (isUi(event.target) || isUi(document.activeElement)) return;
    if (event.code === 'Space') event.preventDefault();
    queue.push({ type: 'action' });
  }

  function clear() {
    queue = [];
  }

  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', clear);

  return {
    push(action) {
      queue.push(action);
    },
    consume() {
      if (queue.length === 0) return [];
      const actions = queue;
      queue = [];
      return actions;
    },
    destroy() {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', clear);
    },
  };
}
