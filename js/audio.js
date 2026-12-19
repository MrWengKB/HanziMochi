(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const BGM_SRC = './audio/bgm-happy-lullaby.mp3'; // Happy Lullaby (song17) by cynicmusic, CC0
  const BGM_VOLUME = 0.16;
  const BGM_INTERVAL_MS = 5000;

  let ctx = null;
  let muted = false;

  // Background music state
  let bgmEl = null;
  let bgmGain = null;
  let bgmGraphConnected = false;
  let bgmWanted = false;
  let bgmIntervalTimer = null;
  let bgmWaitingUnlock = false;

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

  function clearBgmTimer() {
    if (bgmIntervalTimer !== null) {
      clearTimeout(bgmIntervalTimer);
      bgmIntervalTimer = null;
    }
  }

  function ensureBgmElement() {
    if (bgmEl) return bgmEl;
    if (typeof global.Audio === 'undefined') return null;

    const el = new global.Audio(BGM_SRC);
    el.preload = 'auto';
    el.loop = false; // Manual 5-second interval loop on 'ended'
    el.volume = BGM_VOLUME;

    el.addEventListener('ended', function () {
      clearBgmTimer();
      if (!bgmWanted || muted || (typeof document !== 'undefined' && document.hidden)) {
        return;
      }
      bgmIntervalTimer = setTimeout(function () {
        bgmIntervalTimer = null;
        if (!bgmWanted || muted || (typeof document !== 'undefined' && document.hidden)) {
          return;
        }
        el.currentTime = 0;
        attemptBgmPlay();
      }, BGM_INTERVAL_MS);
    });

    bgmEl = el;
    return bgmEl;
  }

  /**
   * Route BGM through a Web Audio GainNode on http/https so low volume (0.16)
   * is honored reliably even on iOS Safari where HTMLAudioElement.volume is read-only.
   */
  function attachBgmGainIfSupported() {
    if (bgmGraphConnected || !bgmEl) return;
    const proto = global.location && global.location.protocol;
    if (proto !== 'http:' && proto !== 'https:') return;

    const c = ensureContext();
    if (!c || typeof c.createMediaElementSource !== 'function') return;
    try {
      const src = c.createMediaElementSource(bgmEl);
      bgmGain = c.createGain();
      bgmGain.gain.value = BGM_VOLUME;
      src.connect(bgmGain);
      bgmGain.connect(c.destination);
      bgmEl.volume = 1;
      bgmGraphConnected = true;
    } catch (_) {
      bgmEl.volume = BGM_VOLUME;
    }
  }

  function bindUnlockOnce() {
    if (bgmWaitingUnlock || typeof document === 'undefined') return;
    bgmWaitingUnlock = true;
    const unlock = function () {
      bgmWaitingUnlock = false;
      document.removeEventListener('pointerdown', unlock, true);
      document.removeEventListener('keydown', unlock, true);
      if (bgmWanted && !muted && !document.hidden) {
        attemptBgmPlay();
      }
    };
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
  }

  function attemptBgmPlay() {
    if (!bgmWanted || muted) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const el = ensureBgmElement();
    if (!el) return;

    attachBgmGainIfSupported();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (bgmGain) {
      bgmGain.gain.value = BGM_VOLUME;
    } else {
      el.volume = BGM_VOLUME;
    }

    if (!el.paused && !el.ended) return;
    if (el.ended) el.currentTime = 0;

    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        bindUnlockOnce();
      });
    }
  }

  function pauseBgmInternal() {
    clearBgmTimer();
    if (bgmEl && !bgmEl.paused) {
      try { bgmEl.pause(); } catch (_) {}
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        pauseBgmInternal();
      } else if (bgmWanted && !muted) {
        attemptBgmPlay();
      }
    });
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
    BGM_VOLUME: BGM_VOLUME,
    BGM_INTERVAL_MS: BGM_INTERVAL_MS,

    isMuted: function () { return muted; },

    setMuted: function (val) {
      muted = !!val;
      if (muted) {
        pauseBgmInternal();
      } else if (bgmWanted) {
        attemptBgmPlay();
      }
    },

    toggleMute: function () {
      Audio.setMuted(!muted);
      return muted;
    },

    startBgm: function () {
      bgmWanted = true;
      if (muted) return;
      // If already playing or resting inside the 5-second interval between plays, keep current flow
      if (bgmIntervalTimer !== null) return;
      if (bgmEl && !bgmEl.paused && !bgmEl.ended) return;
      attemptBgmPlay();
    },

    stopBgm: function () {
      bgmWanted = false;
      pauseBgmInternal();
    },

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
