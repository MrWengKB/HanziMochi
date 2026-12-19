(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const SAVE_KEY = 'hanzimochi_save_v1';
  const PREFS_KEY = 'hanzimochi_prefs_v1';
  const SAVE_VERSION = 1;

  function safeGetItem(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetItem(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemoveItem(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (_) {}
  }

  /**
   * Save user's last selected lesson range [startGrade/startLesson .. endGrade/endLesson].
   */
  function savePrefs(range) {
    if (!range) return;
    safeSetItem(PREFS_KEY, JSON.stringify({
      startGrade: range.startGrade,
      startLesson: range.startLesson,
      endGrade: range.endGrade,
      endLesson: range.endLesson
    }));
  }

  function loadPrefs() {
    const raw = safeGetItem(PREFS_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.startGrade === 'string' && typeof parsed.endGrade === 'string') {
        return parsed;
      }
      // Migrate legacy { grade, lesson } prefs gracefully
      if (parsed && typeof parsed.grade === 'string' && typeof parsed.lesson === 'string') {
        return {
          startGrade: '一年级',
          startLesson: '第一课',
          endGrade: parsed.grade,
          endLesson: parsed.lesson
        };
      }
    } catch (_) {}
    return null;
  }

  /**
   * Serialize current gameState + curriculum range into compact JSON-safe snapshot.
   */
  function serializeState(state, range) {
    if (!state || !state.map) return null;
    const map = state.map;

    return {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      curriculum: {
        startGrade: range.startGrade,
        startLesson: range.startLesson,
        endGrade: range.endGrade,
        endLesson: range.endLesson
      },
      stageLevel: state.stageLevel,
      maxStage: state.maxStage || HM.GameState.getMaxStage(state.effectivePool.length),
      requiredTeamSize: state.requiredTeamSize,
      growth: HM.GameState.round1(state.growth),
      recruitedCount: state.recruitedCount,
      mushroomsEaten: state.mushroomsEaten,
      stageCleared: !!state.stageCleared,
      team: state.team.map(function (m) {
        return {
          char: m.char,
          pinyin: m.pinyin || '',
          displayPinyin: m.displayPinyin || m.pinyin || '',
          initials: Array.isArray(m.initials) ? m.initials.slice() : [],
          finals: Array.isArray(m.finals) ? m.finals.slice() : [],
          origin: m.origin || 'recruit',
          formula: m.formula || undefined,
          joinedAt: m.joinedAt || 0
        };
      }),
      triggeredCompositions: Array.from(state.triggeredCompositions || []),
      triggeredWords: Array.from(state.triggeredWords || []),
      stats: {
        compositions: (state.stats && state.stats.compositions) ? state.stats.compositions.slice() : [],
        words: (state.stats && state.stats.words) ? state.stats.words.slice() : [],
        initialMatches: (state.stats && state.stats.initialMatches) || 0,
        finalMatches: (state.stats && state.stats.finalMatches) || 0
      },
      player: {
        x: Math.round(state.player.x * 10) / 10,
        y: Math.round(state.player.y * 10) / 10,
        facingX: state.player.facingX || 1,
        facingY: state.player.facingY || 0
      },
      map: {
        biomeId: map.biomeId || 'meadow',
        cols: map.cols,
        rows: map.rows,
        tileSize: map.tileSize,
        width: map.width,
        height: map.height,
        grid: map.grid,
        spawn: map.spawn,
        exit: map.exit,
        decors: map.decors,
        mushrooms: map.mushrooms.map(function (m) {
          return {
            id: m.id,
            x: Math.round(m.x * 10) / 10,
            y: Math.round(m.y * 10) / 10,
            style: m.style,
            swayOffset: m.swayOffset,
            scale: m.scale,
            eaten: !!m.eaten
          };
        }),
        wildMochis: map.wildMochis.map(function (w) {
          return {
            id: w.id,
            char: w.entry.char,
            entryFallback: {
              char: w.entry.char,
              pinyin: w.entry.pinyin || '',
              displayPinyin: w.entry.displayPinyin || w.entry.pinyin || '',
              initials: Array.isArray(w.entry.initials) ? w.entry.initials.slice() : [],
              finals: Array.isArray(w.entry.finals) ? w.entry.finals.slice() : [],
              structure: w.entry.structure || '',
              isSingleBody: !!w.entry.isSingleBody
            },
            x: Math.round(w.x * 10) / 10,
            y: Math.round(w.y * 10) / 10,
            palette: w.palette,
            bobOffset: w.bobOffset,
            recruited: !!w.recruited
          };
        })
      }
    };
  }

  /**
   * Persist current game state to localStorage.
   */
  function saveProgress(state, range) {
    const payload = serializeState(state, range);
    if (!payload) return false;
    return safeSetItem(SAVE_KEY, JSON.stringify(payload));
  }

  /**
   * Load and validate raw saved snapshot from localStorage.
   */
  function loadSavedSnapshot() {
    const raw = safeGetItem(SAVE_KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data || data.version !== SAVE_VERSION) return null;
      if (!data.map || !Array.isArray(data.map.grid) || !Array.isArray(data.team) || data.team.length === 0) {
        return null;
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  /**
   * Rehydrate a saved snapshot into a live gameState object bound to the current dataset.
   */
  function restoreGameState(snapshot, dataset) {
    if (!snapshot || !dataset) return null;

    const firstGrade = dataset.grades[0] || '一年级';
    const firstLesson = (dataset.lessonsByGrade[firstGrade] && dataset.lessonsByGrade[firstGrade][0]) || '第一课';
    const cur = snapshot.curriculum || {};

    let startGrade = cur.startGrade || firstGrade;
    if (dataset.grades.indexOf(startGrade) === -1) startGrade = firstGrade;
    const startLessons = dataset.lessonsByGrade[startGrade] || [];
    let startLesson = (cur.startLesson && startLessons.indexOf(cur.startLesson) !== -1)
      ? cur.startLesson
      : (startLessons[0] || firstLesson);

    let endGrade = cur.endGrade || cur.grade || startGrade;
    if (dataset.grades.indexOf(endGrade) === -1) endGrade = startGrade;
    const endLessons = dataset.lessonsByGrade[endGrade] || [];
    const rawEndLesson = cur.endLesson || cur.lesson;
    let endLesson = (rawEndLesson && endLessons.indexOf(rawEndLesson) !== -1)
      ? rawEndLesson
      : (endLessons[endLessons.length - 1] || startLesson);

    if (HM.Data.getLessonIndex(dataset, startGrade, startLesson) > HM.Data.getLessonIndex(dataset, endGrade, endLesson)) {
      endGrade = startGrade;
      endLesson = startLesson;
    }

    const effectivePool = HM.Data.getEffectivePoolRange(dataset, startGrade, startLesson, endGrade, endLesson);
    const effectiveCharSet = new Set();
    for (let i = 0; i < effectivePool.length; i++) {
      effectiveCharSet.add(effectivePool[i].char);
    }

    const team = snapshot.team.map(function (m) {
      const dsEntry = dataset.charMap.get(m.char);
      return {
        char: m.char,
        pinyin: (dsEntry && dsEntry.pinyin) || m.pinyin || '',
        displayPinyin: (dsEntry && dsEntry.displayPinyin) || m.displayPinyin || m.pinyin || '',
        initials: (dsEntry && dsEntry.initials) ? dsEntry.initials.slice() : (m.initials || []),
        finals: (dsEntry && dsEntry.finals) ? dsEntry.finals.slice() : (m.finals || []),
        origin: m.origin || 'recruit',
        formula: m.formula,
        joinedAt: m.joinedAt || Date.now()
      };
    });

    const wildMochis = (snapshot.map.wildMochis || []).map(function (w) {
      const entry = dataset.charMap.get(w.char) || w.entryFallback || {
        char: w.char,
        pinyin: '',
        displayPinyin: '',
        initials: [],
        finals: [],
        structure: '',
        isSingleBody: false
      };
      return {
        id: w.id,
        entry: entry,
        x: w.x,
        y: w.y,
        palette: w.palette,
        bobOffset: w.bobOffset || 0,
        recruited: !!w.recruited
      };
    });

    const mushrooms = (snapshot.map.mushrooms || []).map(function (m) {
      return {
        id: m.id,
        x: m.x,
        y: m.y,
        style: m.style,
        swayOffset: m.swayOffset || 0,
        scale: m.scale || 1,
        eaten: !!m.eaten
      };
    });

    const state = {
      dataset: dataset,
      effectivePool: effectivePool,
      effectiveCharSet: effectiveCharSet,
      stageLevel: snapshot.stageLevel || 1,
      maxStage: HM.GameState.getMaxStage(effectivePool.length),
      requiredTeamSize: snapshot.requiredTeamSize || HM.GameState.getRequiredTeamSize(snapshot.stageLevel || 1),
      growth: HM.GameState.round1(snapshot.growth || 0),
      recruitedCount: snapshot.recruitedCount || 0,
      mushroomsEaten: snapshot.mushroomsEaten || 0,
      team: team,
      triggeredCompositions: new Set(snapshot.triggeredCompositions || []),
      triggeredWords: new Set(snapshot.triggeredWords || []),
      stageLog: [],
      stats: {
        compositions: (snapshot.stats && snapshot.stats.compositions) ? snapshot.stats.compositions.slice() : [],
        words: (snapshot.stats && snapshot.stats.words) ? snapshot.stats.words.slice() : [],
        initialMatches: (snapshot.stats && snapshot.stats.initialMatches) || 0,
        finalMatches: (snapshot.stats && snapshot.stats.finalMatches) || 0
      },
      player: {
        x: (snapshot.player && snapshot.player.x) || snapshot.map.spawn.x,
        y: (snapshot.player && snapshot.player.y) || snapshot.map.spawn.y,
        vx: 0,
        vy: 0,
        facingX: (snapshot.player && snapshot.player.facingX) || 1,
        facingY: (snapshot.player && snapshot.player.facingY) || 0,
        bobPhase: 0,
        squash: 0
      },
      map: {
        biomeId: snapshot.map.biomeId || 'meadow',
        cols: snapshot.map.cols,
        rows: snapshot.map.rows,
        tileSize: snapshot.map.tileSize,
        width: snapshot.map.width,
        height: snapshot.map.height,
        grid: snapshot.map.grid,
        spawn: snapshot.map.spawn,
        exit: snapshot.map.exit,
        decors: snapshot.map.decors || [],
        mushrooms: mushrooms,
        wildMochis: wildMochis
      },
      nearbyWild: null,
      exitWarnCooldown: 0,
      stageCleared: !!snapshot.stageCleared,
      paused: false
    };

    return {
      state: state,
      range: {
        startGrade: startGrade,
        startLesson: startLesson,
        endGrade: endGrade,
        endLesson: endLesson
      },
      effectivePool: effectivePool
    };
  }

  function clearSavedProgress() {
    safeRemoveItem(SAVE_KEY);
  }

  function formatSavedTime(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return '刚刚';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + ' 分钟前';
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + ' 小时前';
    const d = new Date(ts);
    const pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  HM.Storage = {
    savePrefs: savePrefs,
    loadPrefs: loadPrefs,
    saveProgress: saveProgress,
    loadSavedSnapshot: loadSavedSnapshot,
    restoreGameState: restoreGameState,
    clearSavedProgress: clearSavedProgress,
    formatSavedTime: formatSavedTime
  };
})(window);
