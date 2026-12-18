(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  /**
   * Round to 1 decimal place to avoid JS floating-point precision drift.
   */
  function round1(val) {
    return Math.round((val + Number.EPSILON) * 10) / 10;
  }

  /**
   * Level = floor(growth / 10) + 1 (starts at Lv.1).
   */
  function getLevel(growth) {
    return Math.floor(round1(growth) / HM.Data.CONFIG.GROWTH_PER_LEVEL) + 1;
  }

  /**
   * Mushroom growth yield = 1 + (level - 1) / 10 (Lv.1: 1.0, Lv.2: 1.1, Lv.3: 1.2 ...).
   */
  function getMushroomYield(growth) {
    const level = getLevel(growth);
    return round1(1 + (level - 1) / 10);
  }

  /**
   * Max active recruitment slots = floor(growth / 3).
   */
  function getMaxRecruitSlots(growth) {
    return Math.floor(round1(growth) / HM.Data.CONFIG.GROWTH_PER_SLOT);
  }

  /**
   * Required total team size to pass stageLevel:
   * teamSize - 3 >= stageLevel  =>  teamSize >= stageLevel + 3
   */
  function getRequiredTeamSize(stageLevel) {
    return stageLevel + 3;
  }

  /**
   * Growth needed to unlock the next recruitment slot.
   */
  function getGrowthToNextSlot(growth) {
    const currentSlots = getMaxRecruitSlots(growth);
    const nextThreshold = (currentSlots + 1) * HM.Data.CONFIG.GROWTH_PER_SLOT;
    return round1(Math.max(0, nextThreshold - round1(growth)));
  }

  /**
   * Progress ratio [0, 1] inside current level (every 10 growth).
   */
  function getLevelProgress(growth) {
    const level = getLevel(growth);
    const base = (level - 1) * HM.Data.CONFIG.GROWTH_PER_LEVEL;
    return Math.min(1, Math.max(0, round1(growth - base) / HM.Data.CONFIG.GROWTH_PER_LEVEL));
  }

  /**
   * Pick a random single-body (独体字) character from the effective pool.
   */
  function pickStarterCharacter(pool) {
    const singleBody = pool.filter(function (e) { return e.isSingleBody; });
    const candidates = singleBody.length > 0 ? singleBody : pool;
    const idx = Math.floor(Math.random() * candidates.length);
    return candidates[idx];
  }

  /**
   * Create a fresh stage state.
   */
  function createStageState(dataset, effectivePool, stageLevel) {
    const starterEntry = pickStarterCharacter(effectivePool);
    const starterMember = {
      char: starterEntry.char,
      pinyin: starterEntry.pinyin,
      displayPinyin: starterEntry.displayPinyin,
      initials: starterEntry.initials.slice(),
      finals: starterEntry.finals.slice(),
      origin: 'starter',
      joinedAt: Date.now()
    };

    return {
      dataset: dataset,
      effectivePool: effectivePool,
      stageLevel: stageLevel,
      requiredTeamSize: getRequiredTeamSize(stageLevel),
      growth: 0.0,
      recruitedCount: 0,
      mushroomsEaten: 0,
      team: [starterMember],
      triggeredCompositions: new Set(),
      triggeredWords: new Set(),
      stageLog: [],
      stats: {
        compositions: [],
        words: [],
        initialMatches: 0,
        finalMatches: 0
      },
      player: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        facingX: 1,
        facingY: 0,
        bobPhase: 0,
        squash: 0
      },
      map: null,
      nearbyWild: null,
      exitWarnCooldown: 0,
      stageCleared: false,
      paused: false
    };
  }

  /**
   * Consume a mushroom and return result event(s).
   */
  function eatMushroom(state, mushroom) {
    if (!mushroom || mushroom.eaten) return [];
    mushroom.eaten = true;
    state.mushroomsEaten += 1;

    const oldLevel = getLevel(state.growth);
    const gain = getMushroomYield(state.growth);
    state.growth = round1(state.growth + gain);
    const newLevel = getLevel(state.growth);

    const events = [
      {
        type: 'mushroom',
        gain: gain,
        x: mushroom.x,
        y: mushroom.y,
        text: '🍄 +' + gain.toFixed(1)
      }
    ];

    if (newLevel > oldLevel) {
      events.push({
        type: 'levelup',
        level: newLevel,
        text: '升级啦！达到 Lv.' + newLevel + '（蘑菇收益 +' + getMushroomYield(state.growth).toFixed(1) + '）'
      });
    }

    return events;
  }

  /**
   * Check whether player currently has an available recruitment slot.
   */
  function canRecruit(state) {
    return state.recruitedCount < getMaxRecruitSlots(state.growth);
  }

  /**
   * Recruit a wild HanziMochi companion and resolve all synergy bonuses:
   * 1. Composition (组字): spawns new bonus companion without consuming slot/growth
   * 2. Word formation (组词): +2 growth per unique newly formed word
   * 3. Pinyin matching (同声母 +0.5 max once, 同韵母 +0.5 max once)
   */
  function recruitWild(state, wild) {
    if (!wild || wild.recruited) {
      return { ok: false, reason: 'already_recruited', events: [] };
    }
    if (!canRecruit(state)) {
      return {
        ok: false,
        reason: 'insufficient_growth',
        needed: getGrowthToNextSlot(state.growth),
        events: []
      };
    }

    wild.recruited = true;
    state.recruitedCount += 1;

    const entry = wild.entry;
    const existingMembers = state.team.slice();
    const oldLevel = getLevel(state.growth);

    const newMember = {
      char: entry.char,
      pinyin: entry.pinyin,
      displayPinyin: entry.displayPinyin,
      initials: entry.initials.slice(),
      finals: entry.finals.slice(),
      origin: 'recruit',
      joinedAt: Date.now()
    };
    state.team.push(newMember);

    const events = [
      {
        type: 'recruit',
        char: newMember.char,
        pinyin: newMember.displayPinyin,
        x: wild.x,
        y: wild.y,
        text: '结伴成功：「' + newMember.char + '」加入队伍！'
      }
    ];

    const teamCharSet = new Set(state.team.map(function (m) { return m.char; }));

    // 1. Composition (组字 / 合体) check against every existing member
    for (let i = 0; i < existingMembers.length; i++) {
      const existing = existingMembers[i];
      const composedChar = HM.Data.findComposition(newMember.char, existing.char);
      if (!composedChar) continue;

      const pairKey = newMember.char < existing.char
        ? newMember.char + '|' + existing.char
        : existing.char + '|' + newMember.char;

      if (state.triggeredCompositions.has(pairKey)) continue;
      if (teamCharSet.has(composedChar)) continue;

      state.triggeredCompositions.add(pairKey);
      teamCharSet.add(composedChar);

      const composedEntry = state.dataset.charMap.get(composedChar) || {
        char: composedChar,
        pinyin: '',
        displayPinyin: '',
        initials: [],
        finals: []
      };

      const bornMember = {
        char: composedEntry.char,
        pinyin: composedEntry.pinyin,
        displayPinyin: composedEntry.displayPinyin,
        initials: composedEntry.initials.slice(),
        finals: composedEntry.finals.slice(),
        origin: 'compose',
        formula: existing.char + ' + ' + newMember.char + ' = ' + composedChar,
        joinedAt: Date.now()
      };
      state.team.push(bornMember);

      const formulaText = existing.char + ' + ' + newMember.char + ' = ' + composedChar;
      state.stats.compositions.push(formulaText);
      const ev = {
        type: 'compose',
        formula: formulaText,
        bornChar: composedChar,
        text: '✨ 合体组字：' + formulaText + '！新同伴加入！'
      };
      events.push(ev);
      state.stageLog.unshift(ev);
    }

    // 2. Word formation (组词) check against every existing member
    for (let i = 0; i < existingMembers.length; i++) {
      const existing = existingMembers[i];
      const words = HM.Data.findFormedWords(state.dataset, newMember.char, existing.char);
      for (let wIdx = 0; wIdx < words.length; wIdx++) {
        const word = words[wIdx];
        if (state.triggeredWords.has(word)) continue;
        state.triggeredWords.add(word);

        state.growth = round1(state.growth + HM.Data.CONFIG.WORD_BONUS);
        state.stats.words.push(word);
        const ev = {
          type: 'word',
          word: word,
          bonus: HM.Data.CONFIG.WORD_BONUS,
          text: '📝 组成词语：「' + word + '」！成长值 +' + HM.Data.CONFIG.WORD_BONUS
        };
        events.push(ev);
        state.stageLog.unshift(ev);
      }
    }

    // 3. Pinyin matching: same initial (+0.5, max once per recruit)
    for (let i = 0; i < existingMembers.length; i++) {
      const existing = existingMembers[i];
      const sharedIni = HM.Pinyin.findSharedInitial(newMember, existing);
      if (sharedIni) {
        state.growth = round1(state.growth + HM.Data.CONFIG.INITIAL_BONUS);
        state.stats.initialMatches += 1;
        const ev = {
          type: 'initial',
          initial: sharedIni,
          partner: existing.char,
          bonus: HM.Data.CONFIG.INITIAL_BONUS,
          text: '🎵 声母相同（' + sharedIni + '）：' + newMember.char + ' & ' + existing.char + '！成长值 +0.5'
        };
        events.push(ev);
        state.stageLog.unshift(ev);
        break;
      }
    }

    // 4. Pinyin matching: same final (+0.5, max once per recruit)
    for (let i = 0; i < existingMembers.length; i++) {
      const existing = existingMembers[i];
      const sharedFin = HM.Pinyin.findSharedFinal(newMember, existing);
      if (sharedFin) {
        state.growth = round1(state.growth + HM.Data.CONFIG.FINAL_BONUS);
        state.stats.finalMatches += 1;
        const ev = {
          type: 'final',
          final: sharedFin,
          partner: existing.char,
          bonus: HM.Data.CONFIG.FINAL_BONUS,
          text: '🎶 韵母相同（' + sharedFin + '）：' + newMember.char + ' & ' + existing.char + '！成长值 +0.5'
        };
        events.push(ev);
        state.stageLog.unshift(ev);
        break;
      }
    }

    // Check level up from synergy growth gains
    const newLevel = getLevel(state.growth);
    if (newLevel > oldLevel) {
      const lvEv = {
        type: 'levelup',
        level: newLevel,
        text: '🌟 升级啦！达到 Lv.' + newLevel + '（蘑菇收益 +' + getMushroomYield(state.growth).toFixed(1) + '）'
      };
      events.push(lvEv);
      state.stageLog.unshift(lvEv);
    }

    return { ok: true, events: events };
  }

  /**
   * Simulate total growth earned by eating `count` mushrooms alone (0 synergies).
   */
  function simulatePureMushroomGrowth(count) {
    let g = 0.0;
    for (let i = 0; i < count; i++) {
      g = round1(g + getMushroomYield(g));
    }
    return g;
  }

  /**
   * Compute strategic mushroom count for stageLevel:
   * Strictly insufficient to brute-force clear (pure mushrooms yield 1 slot short,
   * leaving ~1.5–2.5 growth gap), so players must use composition, words, or pinyin matching.
   */
  function getStrategicMushroomCount(stageLevel) {
    const bruteRecruitsNeeded = stageLevel + 2; // goal (L+3) minus 1 starter
    const bruteGrowthNeeded = bruteRecruitsNeeded * HM.Data.CONFIG.GROWTH_PER_SLOT;
    let maxBruteFail = 0;
    while (simulatePureMushroomGrowth(maxBruteFail + 1) < bruteGrowthNeeded) {
      maxBruteFail++;
    }
    return Math.max(4, maxBruteFail - 1);
  }

  /**
   * Detect whether the player is genuinely soft-locked (cannot reach exit anymore).
   */
  function isStageSoftLocked(state) {
    if (!state || !state.map || state.stageCleared) return false;
    if (canExitStage(state)) return false;

    let remainingMushrooms = 0;
    for (let i = 0; i < state.map.mushrooms.length; i++) {
      if (!state.map.mushrooms[i].eaten) remainingMushrooms++;
    }
    if (remainingMushrooms > 0) return false;

    let remainingWilds = 0;
    for (let i = 0; i < state.map.wildMochis.length; i++) {
      if (!state.map.wildMochis[i].recruited) remainingWilds++;
    }

    return !canRecruit(state) || remainingWilds === 0;
  }

  /**
   * Check whether current team satisfies exit condition:
   * team.length - 3 >= stageLevel
   */
  function canExitStage(state) {
    return state.team.length - 3 >= state.stageLevel;
  }

  HM.GameState = {
    round1: round1,
    getLevel: getLevel,
    getMushroomYield: getMushroomYield,
    getMaxRecruitSlots: getMaxRecruitSlots,
    getRequiredTeamSize: getRequiredTeamSize,
    getGrowthToNextSlot: getGrowthToNextSlot,
    getLevelProgress: getLevelProgress,
    simulatePureMushroomGrowth: simulatePureMushroomGrowth,
    getStrategicMushroomCount: getStrategicMushroomCount,
    isStageSoftLocked: isStageSoftLocked,
    createStageState: createStageState,
    eatMushroom: eatMushroom,
    canRecruit: canRecruit,
    recruitWild: recruitWild,
    canExitStage: canExitStage
  };
})(window);
