(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delay, slideToFreq) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const Audio = {
    isMuted: function () { return muted; },
    setMuted: function (val) { muted = !!val; },
    toggleMute: function () { muted = !muted; return muted; },

    playMushroom: function () {
      playTone(420, 0.11, 'sine', 0.13, 0, 660);
      playTone(680, 0.09, 'triangle', 0.08, 0.05, 820);
    },

    playRecruit: function () {
      playTone(523.25, 0.14, 'triangle', 0.13, 0);
      playTone(659.25, 0.18, 'triangle', 0.13, 0.08);
    },

    playPinyin: function () {
      playTone(783.99, 0.14, 'sine', 0.1, 0.04);
      playTone(1046.5, 0.18, 'sine', 0.09, 0.11);
    },

    playWord: function () {
      playTone(587.33, 0.14, 'triangle', 0.12, 0.02);
      playTone(739.99, 0.14, 'triangle', 0.12, 0.10);
      playTone(880.0, 0.22, 'triangle', 0.13, 0.18);
    },

    playCompose: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach(function (n, idx) {
        playTone(n, 0.22, 'triangle', 0.12, idx * 0.065);
      });
    },

    playLevelUp: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, idx) {
        playTone(n, 0.2, 'sine', 0.12, idx * 0.08);
      });
    },

    playStageClear: function () {
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
      const delays = [0, 0.1, 0.2, 0.3, 0.42];
      notes.forEach(function (n, idx) {
        playTone(n, idx === 4 ? 0.45 : 0.16, 'triangle', 0.14, delays[idx]);
      });
    },

    playBlocked: function () {
      playTone(210, 0.12, 'triangle', 0.1, 0, 160);
    }
  };

  HM.Audio = Audio;
})(window);
