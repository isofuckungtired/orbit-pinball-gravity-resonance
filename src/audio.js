const STORE_KEY = 'orbit-pinball.muted';
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36, 38, 40];

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = readMuted();

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0.22;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 0.35),
        ctx.sampleRate
      );
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (error) {
      ctx = null;
    }
  }

  function tone(freq, dur, options = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (options.delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (options.slide) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.slide),
        t0 + dur
      );
    }
    const peak = options.gain === undefined ? 0.16 : options.gain;
    const attack = options.attack === undefined ? 0.006 : options.attack;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, options = {}) {
    if (!ctx || muted || !noiseBuffer) return;
    const t0 = ctx.currentTime + (options.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = options.filter || 'highpass';
    filter.frequency.setValueAtTime(options.freq || 1400, t0);
    if (options.slide) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, options.slide),
        t0 + dur
      );
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(options.gain === undefined ? 0.07 : options.gain, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  function play(event) {
    if (!ctx || muted || !event) return;
    switch (event.type) {
      case 'start':
        tone(196, 0.5, { type: 'sawtooth', gain: 0.05, slide: 784 });
        tone(523.25, 0.22, { delay: 0.06, type: 'triangle', gain: 0.09 });
        tone(783.99, 0.28, { delay: 0.12, type: 'sine', gain: 0.08 });
        break;
      case 'fire': {
        const base = event.overdrive ? 146.83 : 440;
        tone(base, 0.12, {
          type: 'sawtooth',
          gain: event.overdrive ? 0.08 : 0.05,
          slide: event.overdrive ? 880 : 880,
        });
        noise(0.07, { filter: 'bandpass', freq: 2400, gain: 0.04 });
        if (event.overdrive) {
          tone(293.66, 0.4, { type: 'sawtooth', gain: 0.05, slide: 1174.66 });
        }
        break;
      }
      case 'shatter': {
        const step = SCALE[Math.min(SCALE.length - 1, Math.max(0, event.combo - 1))];
        const freq = 523.25 * Math.pow(2, step / 12);
        tone(freq, 0.16, { type: 'triangle', gain: 0.15 });
        tone(freq * 2, 0.07, { type: 'sine', gain: 0.05 });
        noise(0.04, { filter: 'highpass', freq: 3200, gain: 0.035 });
        break;
      }
      case 'perfect':
        tone(1046.5, 0.3, { type: 'sine', gain: 0.12 });
        tone(1318.51, 0.3, { delay: 0.05, type: 'sine', gain: 0.1 });
        tone(1567.98, 0.4, { delay: 0.1, type: 'triangle', gain: 0.11 });
        noise(0.2, { filter: 'highpass', freq: 4200, gain: 0.05 });
        break;
      case 'catch':
        tone(392, 0.14, { type: 'sine', gain: 0.1, slide: 587.33 });
        break;
      case 'clang':
        tone(174.61, 0.12, { type: 'square', gain: 0.06, slide: 116.54 });
        noise(0.09, { filter: 'lowpass', freq: 740, gain: 0.05 });
        break;
      case 'damage':
        tone(116.54, 0.34, { type: 'sawtooth', gain: 0.1, slide: 43.65 });
        noise(0.32, { filter: 'lowpass', freq: 900, slide: 180, gain: 0.1 });
        break;
      case 'miss':
        tone(329.63, 0.4, { type: 'triangle', gain: 0.1, slide: 98 });
        break;
      case 'levelup':
        tone(659.25, 0.18, { type: 'triangle', gain: 0.08 });
        tone(987.77, 0.26, { delay: 0.08, type: 'sine', gain: 0.08 });
        break;
      case 'milestone':
        tone(523.25, 0.3, { type: 'sine', gain: 0.08 });
        tone(1046.5, 0.35, { delay: 0.05, type: 'triangle', gain: 0.07 });
        break;
      case 'overdrive':
        tone(261.63, 0.6, { type: 'sawtooth', gain: 0.07, slide: 1046.5 });
        noise(0.4, { filter: 'bandpass', freq: 1200, slide: 6000, gain: 0.06 });
        break;
      case 'gameover':
        tone(196, 0.8, { type: 'sawtooth', gain: 0.07, slide: 49 });
        tone(146.83, 0.9, { delay: 0.1, type: 'triangle', gain: 0.08, slide: 36.71 });
        noise(0.8, { filter: 'lowpass', freq: 600, slide: 80, gain: 0.08 });
        break;
      case 'early':
        tone(174.61, 0.05, { type: 'square', gain: 0.015 });
        break;
      case 'ui':
        tone(587.33, 0.07, { type: 'sine', gain: 0.05 });
        break;
      default:
        break;
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    try {
      localStorage.setItem(STORE_KEY, muted ? '1' : '0');
    } catch (error) {
      /* storage can be unavailable; sound still works */
    }
  }

  return {
    init,
    play,
    toggle() {
      setMuted(!muted);
      return muted;
    },
    setMuted,
    isMuted: () => muted,
  };
}

function readMuted() {
  try {
    return localStorage.getItem(STORE_KEY) === '1';
  } catch (error) {
    return false;
  }
}
