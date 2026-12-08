import { formatScore } from './hud.js';

const motionOK =
  typeof matchMedia === 'function' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createUI() {
  const el = (id) => document.getElementById(id);
  const dom = {
    hud: el('hud'),
    score: el('score'),
    best: el('best-score'),
    combo: el('combo'),
    comboValue: el('combo-value'),
    shields: el('shields'),
    shieldPips: Array.from(document.querySelectorAll('#shields .shield')),
    resonance: Array.from(document.querySelectorAll('#resonance .resonance__item')),
    overdrive: el('overdrive'),
    menu: el('menu-screen'),
    over: el('gameover-screen'),
    pause: el('pause-screen'),
    menuBest: el('menu-best'),
    finalScore: el('final-score'),
    finalCombo: el('final-combo'),
    finalCleared: el('final-cleared'),
    finalPerfects: el('final-perfects'),
    startBtn: el('start-btn'),
    restartBtn: el('restart-btn'),
    resumeBtn: el('resume-btn'),
    muteBtn: el('mute-btn'),
  };

  let phase = null;
  let score = -1;
  let combo = -1;
  let shields = -1;
  let color = -1;
  let overdrive = null;

  function sync(state) {
    if (state.phase !== phase) {
      const prev = phase;
      phase = state.phase;
      show(dom.menu, phase === 'menu');
      show(dom.over, phase === 'gameover');
      show(dom.pause, phase === 'paused');
      dom.hud.dataset.active = String(phase === 'playing' || phase === 'paused');
      if (phase === 'gameover') fillSummary(state);
      if (phase === 'menu') dom.menuBest.textContent = formatScore(state.best);
      if (prev !== null) handleFocus(phase);
    }

    if (state.score !== score) {
      score = state.score;
      dom.score.textContent = formatScore(score);
      dom.best.textContent = formatScore(state.best);
      if (motionOK && score > 0) {
        dom.score.animate(
          [{ transform: 'scale(1.035)' }, { transform: 'scale(1)' }],
          { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
      }
    }

    if (state.combo !== combo) {
      combo = state.combo;
      dom.comboValue.textContent = `×${combo}`;
      dom.combo.dataset.visible = String(combo >= 2);
      if (motionOK && combo >= 2) {
        dom.combo.animate(
          [{ transform: 'scale(1.22)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
      }
    }

    if (state.shields !== shields) {
      shields = state.shields;
      dom.shields.setAttribute('aria-label', `護盾 ${shields} / 3`);
      dom.shieldPips.forEach((pip, index) => {
        pip.classList.toggle('is-lost', index >= shields);
      });
    }

    if (state.launcher.color !== color) {
      color = state.launcher.color;
      dom.resonance.forEach((item, index) => {
        item.dataset.active = String(index === color);
      });
    }

    const od = state.overdriveReady ? 'ready' : state.overdriveActive ? 'active' : 'off';
    if (od !== overdrive) {
      overdrive = od;
      dom.overdrive.dataset.visible = String(od !== 'off');
      dom.overdrive.dataset.state = od;
      dom.overdrive.textContent = od === 'ready' ? '超載就緒' : '超載 ×2';
    }
  }

  function fillSummary(state) {
    dom.finalScore.textContent = formatScore(state.score);
    dom.finalCombo.textContent = formatScore(state.maxCombo);
    dom.finalCleared.textContent = formatScore(state.cleared);
    dom.finalPerfects.textContent = formatScore(state.perfects);
    dom.menuBest.textContent = formatScore(state.best);
    dom.best.textContent = formatScore(state.best);
  }

  function handleFocus(next) {
    if (next === 'menu') dom.startBtn.focus({ preventScroll: true });
    else if (next === 'gameover') dom.restartBtn.focus({ preventScroll: true });
    else if (next === 'paused') dom.resumeBtn.focus({ preventScroll: true });
    else {
      const active = document.activeElement;
      if (active && active.blur) active.blur();
    }
  }

  function setMuted(muted) {
    dom.muteBtn.dataset.muted = String(muted);
    dom.muteBtn.setAttribute('aria-pressed', String(muted));
    dom.muteBtn.setAttribute('aria-label', muted ? '開啟音效' : '關閉音效');
  }

  return { sync, setMuted };
}

function show(element, visible) {
  element.dataset.visible = String(visible);
  element.setAttribute('aria-hidden', String(!visible));
}
