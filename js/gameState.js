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
   * Maximum stage cap: at most 20, and capped at N - 1 if poolSize < requiredTeamSize(N) (i.e. poolSize - 3).
   */
  function getMaxStage(poolSize) {
    return Math.min(HM.Data.CONFIG.MAX_STAGE_CAP, Math.max(1, poolSize - 3));
  }

  /**
   * Max number of wild single-body (独体字) characters on the map for stageLevel:
   * ceil(stageLevel / 5) -> stages 1-5: 1, 6-10: 2, 11-15: 3, 16-20: 4.
   */
  function getWildSingleBodyCap(stageLevel) {
    return Math.ceil(stageLevel / 5);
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
   * Pick a random starting character from ANY character in the effective pool.
   */
  function pickStarterCharacter(pool) {
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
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

    const effectiveCharSet = new Set();
    for (let i = 0; i < effectivePool.length; i++) {
      effectiveCharSet.add(effectivePool[i].char);
    }

    return {
      dataset: dataset,
      effectivePool: effectivePool,
      effectiveCharSet: effectiveCharSet,
      stageLevel: stageLevel,
      maxStage: getMaxStage(effectivePool.length),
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
   * Recruit a wild HanziMochi companion and resolve all synergy bonuses with
   * full multi-member multipliers:
   * 1. Composition (组字): ONLY the actively recruited character checks composition against
   *    EVERY existing member (e.g. 口 + 耳 with 门 -> spawns both 问 and 闻).
   *    Newly composed companions do NOT trigger further cascading compositions during this
   *    recruitment (no chain composition like 一+人->大->天/夫), though they DO join the team
   *    and can compose with future newly recruited members.
   * 2. Word formation (组词): EVERY unique newly formed 2-char word awards +1 (N matches = 1×N).
   * 3. Pinyin matching: EVERY existing member sharing an initial awards +0.5 (N matches = 0.5×N),
   *    and EVERY existing member sharing a final awards +0.5 (M matches = 0.5×M).
   *    Matching both initial & final with the same member (e.g. 闻 & 问) awards 0.5×2 = +1.0!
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
    const oldLevel = getLevel(state.growth);

    const firstMember = {
      char: entry.char,
      pinyin: entry.pinyin,
      displayPinyin: entry.displayPinyin,
      initials: entry.initials.slice(),
      finals: entry.finals.slice(),
      origin: 'recruit',
      joinedAt: Date.now()
    };

    const events = [
      {
        type: 'recruit',
        char: firstMember.char,
        pinyin: firstMember.displayPinyin,
        x: wild.x,
        y: wild.y,
        text: '结伴成功：「' + firstMember.char + '」加入队伍！'
      }
    ];

    const teamCharSet = new Set(state.team.map(function (m) { return m.char; }));
    teamCharSet.add(firstMember.char);

    const joinQueue = [firstMember];
    let safetyLimit = 0;

    while (joinQueue.length > 0 && safetyLimit < 24) {
      safetyLimit++;
      const incoming = joinQueue.shift();
      const existingMembers = state.team.slice();
      state.team.push(incoming);

      // 1. Composition (组字 / 合体): only the actively recruited character triggers composition
      // against existing members (no cascading composition from newly generated characters;
      // generated characters still participate when future characters are recruited).
      if (incoming.origin === 'recruit') {
        for (let i = 0; i < existingMembers.length; i++) {
          const existing = existingMembers[i];
          const composedList = HM.Data.findCompositions(incoming.char, existing.char);
          if (!composedList || composedList.length === 0) continue;

          const pairKey = incoming.char < existing.char
            ? incoming.char + '|' + existing.char
            : existing.char + '|' + incoming.char;

          for (let cIdx = 0; cIdx < composedList.length; cIdx++) {
            const composedChar = composedList[cIdx];
            const ruleKey = pairKey + '>' + composedChar;
            if (state.triggeredCompositions.has(ruleKey)) continue;
            if (teamCharSet.has(composedChar)) continue;

            // Target composed character may be beyond the selected grade/lesson scope,
            // as long as it exists in the full hanzilist.csv dataset.
            const composedEntry = state.dataset.charMap.get(composedChar);
            if (!composedEntry) continue;

            state.triggeredCompositions.add(ruleKey);
            teamCharSet.add(composedChar);

            const isBeyondScope = state.effectiveCharSet
              ? !state.effectiveCharSet.has(composedChar)
              : false;
            const formulaText = existing.char + ' + ' + incoming.char + ' = ' + composedChar;
            const bornMember = {
              char: composedEntry.char,
              pinyin: composedEntry.pinyin,
              displayPinyin: composedEntry.displayPinyin,
              initials: composedEntry.initials.slice(),
              finals: composedEntry.finals.slice(),
              origin: 'compose',
              formula: formulaText + (isBeyondScope ? ('（超纲解锁·' + composedEntry.grade + '）') : ''),
              joinedAt: Date.now()
            };
            joinQueue.push(bornMember);

            state.stats.compositions.push(formulaText);
            const ev = {
              type: 'compose',
              formula: formulaText,
              bornChar: composedChar,
              beyondScope: isBeyondScope,
              text: isBeyondScope
                ? ('✨ 合体组字：' + formulaText + '（解锁' + composedEntry.grade + '新字）！新同伴加入！')
                : ('✨ 合体组字：' + formulaText + '！新同伴加入！')
            };
            events.push(ev);
            state.stageLog.unshift(ev);
          }
        }
      }

      // 2. Word formation (组词): EVERY unique word formed with any existing member (+1 each)
      const formedThisStep = [];
      for (let i = 0; i < existingMembers.length; i++) {
        const existing = existingMembers[i];
        const words = HM.Data.findFormedWords(state.dataset, incoming.char, existing.char);
        for (let wIdx = 0; wIdx < words.length; wIdx++) {
          const word = words[wIdx];
          if (state.triggeredWords.has(word)) continue;
          state.triggeredWords.add(word);
          formedThisStep.push(word);
          state.stats.words.push(word);
        }
      }
      if (formedThisStep.length > 0) {
        const unitBonus = HM.Data.CONFIG.WORD_BONUS;
        const wordBonus = round1(formedThisStep.length * unitBonus);
        state.growth = round1(state.growth + wordBonus);
        const wordListStr = formedThisStep.map(function (w) { return '「' + w + '」'; }).join('');
        const wordEv = {
          type: 'word',
          words: formedThisStep,
          word: formedThisStep.join('、'),
          count: formedThisStep.length,
          bonus: wordBonus,
          text: formedThisStep.length === 1
            ? ('📝 组成词语：' + wordListStr + '！成长值 +' + wordBonus)
            : ('📝 组成 ' + formedThisStep.length + ' 个词语：' + wordListStr + '！成长值 +' + wordBonus + '（' + unitBonus + '×' + formedThisStep.length + '）')
        };
        events.push(wordEv);
        state.stageLog.unshift(wordEv);
      }

      // 3. Pinyin matching: same initial (+0.5 per matching member) & same final (+0.5 per matching member)
      const iniMatches = [];
      const finMatches = [];
      for (let i = 0; i < existingMembers.length; i++) {
        const existing = existingMembers[i];
        const sharedIni = HM.Pinyin.findSharedInitial(incoming, existing);
        if (sharedIni) {
          iniMatches.push({ partner: existing.char, val: sharedIni });
        }
        const sharedFin = HM.Pinyin.findSharedFinal(incoming, existing);
        if (sharedFin) {
          finMatches.push({ partner: existing.char, val: sharedFin });
        }
      }

      // Check if same-initial and same-final match the exact same single partner (e.g. 闻 & 问 -> 0.5×2)
      if (
        iniMatches.length === 1 &&
        finMatches.length === 1 &&
        iniMatches[0].partner === finMatches[0].partner
      ) {
        const bothBonus = round1(HM.Data.CONFIG.INITIAL_BONUS + HM.Data.CONFIG.FINAL_BONUS);
        state.growth = round1(state.growth + bothBonus);
        state.stats.initialMatches += 1;
        state.stats.finalMatches += 1;
        const bothEv = {
          type: 'initial',
          bonus: bothBonus,
          text: '🎵 同声又同韵（' + iniMatches[0].val + ' / ' + finMatches[0].val + '）：' +
            incoming.char + ' & ' + iniMatches[0].partner + '！成长值 +' + bothBonus.toFixed(1) + '（0.5×2）'
        };
        events.push(bothEv);
        state.stageLog.unshift(bothEv);
      } else {
        if (iniMatches.length > 0) {
          const iniBonus = round1(iniMatches.length * HM.Data.CONFIG.INITIAL_BONUS);
          state.growth = round1(state.growth + iniBonus);
          state.stats.initialMatches += iniMatches.length;
          const partners = iniMatches.map(function (m) { return m.partner; }).join('、');
          const uniqInis = Array.from(new Set(iniMatches.map(function (m) { return m.val; }))).join('/');
          const iniEv = {
            type: 'initial',
            initial: uniqInis,
            count: iniMatches.length,
            bonus: iniBonus,
            text: iniMatches.length === 1
              ? ('🎵 声母相同（' + uniqInis + '）：' + incoming.char + ' & ' + partners + '！成长值 +0.5')
              : ('🎵 声母相同（' + uniqInis + '）×' + iniMatches.length + '：' + incoming.char + ' & ' + partners + '！成长值 +' + iniBonus.toFixed(1) + '（0.5×' + iniMatches.length + '）')
          };
          events.push(iniEv);
          state.stageLog.unshift(iniEv);
        }

        if (finMatches.length > 0) {
          const finBonus = round1(finMatches.length * HM.Data.CONFIG.FINAL_BONUS);
          state.growth = round1(state.growth + finBonus);
          state.stats.finalMatches += finMatches.length;
          const partners = finMatches.map(function (m) { return m.partner; }).join('、');
          const uniqFins = Array.from(new Set(finMatches.map(function (m) { return m.val; }))).join('/');
          const finEv = {
            type: 'final',
            final: uniqFins,
            count: finMatches.length,
            bonus: finBonus,
            text: finMatches.length === 1
              ? ('🎶 韵母相同（' + uniqFins + '）：' + incoming.char + ' & ' + partners + '！成长值 +0.5')
              : ('🎶 韵母相同（' + uniqFins + '）×' + finMatches.length + '：' + incoming.char + ' & ' + partners + '！成长值 +' + finBonus.toFixed(1) + '（0.5×' + finMatches.length + '）')
          };
          events.push(finEv);
          state.stageLog.unshift(finEv);
        }
      }
    }

    // Check level up from total synergy growth gains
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
    getMaxStage: getMaxStage,
    getWildSingleBodyCap: getWildSingleBodyCap,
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
