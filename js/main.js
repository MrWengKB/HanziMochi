(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  // DOM References
  const el = {
    startScreen: document.getElementById('start-screen'),
    gameScreen: document.getElementById('game-screen'),
    startGradeSelect: document.getElementById('start-grade-select'),
    startLessonSelect: document.getElementById('start-lesson-select'),
    endGradeSelect: document.getElementById('end-grade-select'),
    endLessonSelect: document.getElementById('end-lesson-select'),
    scopeSummary: document.getElementById('scope-summary'),
    saveResumePanel: document.getElementById('save-resume-panel'),
    saveTimeBadge: document.getElementById('save-time-badge'),
    saveMeta: document.getElementById('save-meta'),
    saveTeamPreview: document.getElementById('save-team-preview'),
    startActionsFresh: document.getElementById('start-actions-fresh'),
    startActionsResume: document.getElementById('start-actions-resume'),
    startBtn: document.getElementById('start-btn'),
    resumeBtn: document.getElementById('resume-btn'),
    resumeBtnText: document.getElementById('resume-btn-text'),
    restartNewBtn: document.getElementById('restart-new-btn'),
    dataSourceBadge: document.getElementById('data-source-badge'),
    pwaInstallBtn: document.getElementById('pwa-install-btn'),
    btnCsvFormat: document.getElementById('btn-csv-format'),
    btnRestoreDefaultCsv: document.getElementById('btn-restore-default-csv'),
    csvFileInput: document.getElementById('csv-file-input'),
    csvFormatModal: document.getElementById('csv-format-modal'),
    btnCloseCsvFormat: document.getElementById('btn-close-csv-format'),
    btnCsvFormatOk: document.getElementById('btn-csv-format-ok'),
    btnDownloadCsvTemplate: document.getElementById('btn-download-csv-template'),
    btnModalImportCsv: document.getElementById('btn-modal-import-csv'),
    globalToast: document.getElementById('global-toast'),

    hudStage: document.getElementById('hud-stage'),
    hudLevel: document.getElementById('hud-level'),
    hudGrowth: document.getElementById('hud-growth'),
    hudLevelBar: document.getElementById('hud-level-bar'),
    hudSlotPill: document.getElementById('hud-slot-pill'),
    hudSlots: document.getElementById('hud-slots'),
    hudGoalPill: document.getElementById('hud-goal-pill'),
    hudGoal: document.getElementById('hud-goal'),

    btnMute: document.getElementById('btn-mute'),
    btnHelp: document.getElementById('btn-help'),
    btnRestart: document.getElementById('btn-restart'),
    btnMenu: document.getElementById('btn-menu'),

    canvas: document.getElementById('game-canvas'),
    toastContainer: document.getElementById('toast-container'),
    controlHint: document.getElementById('control-hint'),

    recruitCard: document.getElementById('recruit-card'),
    previewChar: document.getElementById('preview-char'),
    previewPinyin: document.getElementById('preview-pinyin'),
    recruitStatus: document.getElementById('recruit-status'),
    confirmRecruitBtn: document.getElementById('confirm-recruit-btn'),

    softlockCard: document.getElementById('softlock-card'),
    softlockDesc: document.getElementById('softlock-desc'),
    btnSoftlockRetry: document.getElementById('btn-softlock-retry'),
    btnSoftlockClose: document.getElementById('btn-softlock-close'),

    memberCountBadge: document.getElementById('member-count-badge'),
    mushroomYieldBadge: document.getElementById('mushroom-yield-badge'),
    memberList: document.getElementById('member-list'),

    clearModal: document.getElementById('clear-modal'),
    clearCard: document.getElementById('clear-card'),
    clearRibbon: document.getElementById('clear-ribbon'),
    clearTitle: document.getElementById('clear-title'),
    clearSubtitle: document.getElementById('clear-subtitle'),
    clearTeamSize: document.getElementById('clear-team-size'),
    clearGrowth: document.getElementById('clear-growth'),
    clearLevel: document.getElementById('clear-level'),
    clearMushrooms: document.getElementById('clear-mushrooms'),
    clearTeamChips: document.getElementById('clear-team-chips'),
    clearSynergySection: document.getElementById('clear-synergy-section'),
    clearSynergyChips: document.getElementById('clear-synergy-chips'),
    btnNextStage: document.getElementById('btn-next-stage'),
    btnVictoryHome: document.getElementById('btn-victory-home'),
    clearSecondaryRow: document.getElementById('clear-secondary-row'),
    btnReplayStage: document.getElementById('btn-replay-stage'),
    btnClearMenu: document.getElementById('btn-clear-menu'),

    helpModal: document.getElementById('help-modal'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    btnHelpOk: document.getElementById('btn-help-ok')
  };

  let dataset = null;
  let selectedRange = {
    startGrade: '',
    startLesson: '',
    endGrade: '',
    endLesson: ''
  };
  let effectivePool = [];
  let gameState = null;
  let renderer = null;
  let inputCtrl = null;
  let rafId = null;
  let lastTimestamp = 0;
  let elapsedTime = 0;
  let hasMovedOnce = false;
  let lastPreviewWildId = null;
  let lastPreviewCanRecruit = null;
  let deferredInstallPrompt = null;
  let moveSaveAccumulator = 0;
  let dirtyPosition = false;
  let softlockDismissed = false;
  let globalToastTimer = null;

  function showGlobalToast(message, isError) {
    if (!el.globalToast) return;
    el.globalToast.textContent = message;
    el.globalToast.classList.toggle('is-error', !!isError);
    el.globalToast.classList.add('show');
    clearTimeout(globalToastTimer);
    globalToastTimer = setTimeout(function () {
      el.globalToast.classList.remove('show');
    }, isError ? 3200 : 2200);
  }

  function downloadCsvTemplate() {
    const content = '\uFEFF' + HM.Data.CSV_TEMPLATE_HEADER + '\r\n';
    if (global.AndroidApp && typeof global.AndroidApp.saveTextFile === 'function') {
      global.AndroidApp.saveTextFile('hanzilist-template.csv', content);
      return;
    }
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hanzilist-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showGlobalToast('⬇️ 已下载空白模板 hanzilist-template.csv', false);
  }

  /* ==================== Curriculum Range Selection UI ==================== */
  function fillSelectOptions(selectEl, items) {
    selectEl.innerHTML = '';
    items.forEach(function (val) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      selectEl.appendChild(opt);
    });
  }

  function formatRangeLabel(range) {
    if (!range || !range.startGrade) return '';
    if (range.startGrade === range.endGrade && range.startLesson === range.endLesson) {
      return range.startGrade + ' · ' + range.startLesson;
    }
    return range.startGrade + range.startLesson + ' ~ ' + range.endGrade + range.endLesson;
  }

  function syncRangeSelects(keepEndOnStartChange) {
    const startIdx = HM.Data.getLessonIndex(dataset, selectedRange.startGrade, selectedRange.startLesson);
    const endIdx = HM.Data.getLessonIndex(dataset, selectedRange.endGrade, selectedRange.endLesson);
    if (startIdx > endIdx) {
      if (keepEndOnStartChange) {
        // User moved end before start -> pull start back to end
        selectedRange.startGrade = selectedRange.endGrade;
        selectedRange.startLesson = selectedRange.endLesson;
        el.startGradeSelect.value = selectedRange.startGrade;
        fillSelectOptions(el.startLessonSelect, dataset.lessonsByGrade[selectedRange.startGrade] || []);
        el.startLessonSelect.value = selectedRange.startLesson;
      } else {
        // User moved start after end -> push end forward to start
        selectedRange.endGrade = selectedRange.startGrade;
        selectedRange.endLesson = selectedRange.startLesson;
        el.endGradeSelect.value = selectedRange.endGrade;
        fillSelectOptions(el.endLessonSelect, dataset.lessonsByGrade[selectedRange.endGrade] || []);
        el.endLessonSelect.value = selectedRange.endLesson;
      }
    }
    updateScopePreview();
  }

  function populateRangeSelectors() {
    fillSelectOptions(el.startGradeSelect, dataset.grades);
    fillSelectOptions(el.endGradeSelect, dataset.grades);

    const firstGrade = dataset.grades[0] || '一年级';
    const firstLesson = (dataset.lessonsByGrade[firstGrade] && dataset.lessonsByGrade[firstGrade][0]) || '第一课';

    const savedSnap = HM.Storage.loadSavedSnapshot();
    const prefs = HM.Storage.loadPrefs();
    const src = (savedSnap && savedSnap.curriculum && savedSnap.curriculum.startGrade)
      ? savedSnap.curriculum
      : (prefs && prefs.startGrade ? prefs : null);

    // Default strictly to: 一年级第一课 ~ 一年级第一课
    let sg = (src && dataset.grades.indexOf(src.startGrade) !== -1) ? src.startGrade : firstGrade;
    let sLessons = dataset.lessonsByGrade[sg] || [];
    let sl = (src && sLessons.indexOf(src.startLesson) !== -1) ? src.startLesson : (sLessons[0] || firstLesson);

    let eg = (src && dataset.grades.indexOf(src.endGrade) !== -1) ? src.endGrade : sg;
    let eLessons = dataset.lessonsByGrade[eg] || [];
    let elsn = (src && eLessons.indexOf(src.endLesson) !== -1) ? src.endLesson : (eLessons[0] || sl);

    if (HM.Data.getLessonIndex(dataset, sg, sl) > HM.Data.getLessonIndex(dataset, eg, elsn)) {
      eg = sg;
      elsn = sl;
    }

    selectedRange = { startGrade: sg, startLesson: sl, endGrade: eg, endLesson: elsn };

    el.startGradeSelect.value = sg;
    fillSelectOptions(el.startLessonSelect, dataset.lessonsByGrade[sg] || []);
    el.startLessonSelect.value = sl;

    el.endGradeSelect.value = eg;
    fillSelectOptions(el.endLessonSelect, dataset.lessonsByGrade[eg] || []);
    el.endLessonSelect.value = elsn;

    updateScopePreview();
  }

  function updateScopePreview() {
    effectivePool = HM.Data.getEffectivePoolRange(
      dataset,
      selectedRange.startGrade,
      selectedRange.startLesson,
      selectedRange.endGrade,
      selectedRange.endLesson
    );
    const stats = HM.Data.getPoolStats(dataset, effectivePool);
    const label = formatRangeLabel(selectedRange);

    if (stats.maxStage <= 0) {
      el.scopeSummary.innerHTML =
        '当前范围 <strong>' + label + '</strong> 仅 ' + stats.totalChars + ' 字（至少需 4 字才可开局），请扩大范围。';
      el.startBtn.disabled = true;
      return;
    }

    el.scopeSummary.innerHTML =
      '范围 <strong>' + label + '</strong>：共 <strong>' + stats.totalChars +
      '</strong> 字（独体 <strong>' + stats.singleBodyCount + '</strong> / 非独体 <strong>' + stats.nonSingleBodyCount +
      '</strong>）· 本次冒险共 <strong>' + stats.maxStage + '</strong> 关';
    el.startBtn.disabled = false;
  }

  function refreshSavePanel() {
    const snap = HM.Storage.loadSavedSnapshot();
    if (!snap) {
      el.saveResumePanel.classList.add('hidden');
      el.startActionsResume.classList.add('hidden');
      el.startActionsFresh.classList.remove('hidden');
      return;
    }

    const growth = HM.GameState.round1(snap.growth || 0);
    const level = HM.GameState.getLevel(growth);
    const teamLen = (snap.team && snap.team.length) || 1;
    const reqSize = snap.requiredTeamSize || HM.GameState.getRequiredTeamSize(snap.stageLevel || 1);
    const maxStage = snap.maxStage || HM.Data.CONFIG.MAX_STAGE_CAP;

    // If saved snapshot already cleared the final stage, clear save cleanly
    if (snap.stageCleared && snap.stageLevel >= maxStage) {
      HM.Storage.clearSavedProgress();
      el.saveResumePanel.classList.add('hidden');
      el.startActionsResume.classList.add('hidden');
      el.startActionsFresh.classList.remove('hidden');
      return;
    }

    el.saveTimeBadge.textContent = HM.Storage.formatSavedTime(snap.savedAt);
    if (snap.stageCleared) {
      el.saveMeta.textContent =
        '第 ' + snap.stageLevel + '/' + maxStage + ' 关已通关 · Lv.' + level + ' · 成长值 ' + growth.toFixed(1);
      el.resumeBtnText.textContent = '继续第 ' + (snap.stageLevel + 1) + ' 关';
    } else {
      el.saveMeta.textContent =
        '第 ' + snap.stageLevel + '/' + maxStage + ' 关 · Lv.' + level + ' · 成长值 ' + growth.toFixed(1) + ' · 队伍 ' + teamLen + '/' + reqSize + ' 人';
      el.resumeBtnText.textContent = '继续游戏';
    }

    el.saveTeamPreview.innerHTML = '';
    (snap.team || []).slice(0, 8).forEach(function (m) {
      const pill = document.createElement('span');
      pill.className = 'save-char-pill';
      pill.textContent = m.char;
      el.saveTeamPreview.appendChild(pill);
    });
    if (snap.team && snap.team.length > 8) {
      const more = document.createElement('span');
      more.className = 'save-char-pill';
      more.textContent = '+' + (snap.team.length - 8);
      el.saveTeamPreview.appendChild(more);
    }
    if (snap.curriculum) {
      const scopeTag = document.createElement('span');
      scopeTag.className = 'save-scope-tag';
      scopeTag.textContent = snap.curriculum.startGrade
        ? formatRangeLabel(snap.curriculum)
        : (snap.curriculum.grade + ' · ' + (snap.curriculum.lesson || ''));
      el.saveTeamPreview.appendChild(scopeTag);
    }

    el.saveResumePanel.classList.remove('hidden');
    el.startActionsFresh.classList.add('hidden');
    el.startActionsResume.classList.remove('hidden');
  }

  function persistCurrentGame() {
    if (!gameState || !gameState.map) return;
    HM.Storage.saveProgress(gameState, selectedRange);
    dirtyPosition = false;
    moveSaveAccumulator = 0;
  }

  function updateDataBadge() {
    if (dataset.source === 'fallback') {
      el.dataSourceBadge.textContent = '内置测试字库（' + dataset.entries.length + ' 字）';
    } else {
      el.dataSourceBadge.textContent = '已加载 ' + dataset.source + '（' + dataset.entries.length + ' 字）';
    }
  }

  /* ==================== Toast & HUD & Member Board ==================== */
  function showToast(text, type, durationMs) {
    const toast = document.createElement('div');
    toast.className = 'event-toast type-' + (type || 'recruit');
    toast.textContent = text;
    el.toastContainer.appendChild(toast);

    // Keep at most 6 toasts stacked neatly so big multi-combo chains remain visible
    while (el.toastContainer.children.length > 6) {
      el.toastContainer.removeChild(el.toastContainer.firstChild);
    }

    const ttl = durationMs || (type === 'compose' ? 3800 : 2800);
    setTimeout(function () {
      toast.classList.add('fade-out');
      setTimeout(function () {
        if (toast.parentElement) toast.parentElement.removeChild(toast);
      }, 360);
    }, ttl);
  }

  function updateHUD() {
    if (!gameState) return;
    const growth = HM.GameState.round1(gameState.growth);
    const level = HM.GameState.getLevel(growth);
    const progressPct = Math.round(HM.GameState.getLevelProgress(growth) * 100);
    const maxSlots = HM.GameState.getMaxRecruitSlots(growth);
    const usedSlots = gameState.recruitedCount;
    const teamSize = gameState.team.length;
    const reqSize = gameState.requiredTeamSize;
    const yieldVal = HM.GameState.getMushroomYield(growth);

    const biome = gameState.map ? HM.MapGen.getBiomeById(gameState.map.biomeId) : null;
    const stageStr = '第 ' + gameState.stageLevel + '/' + gameState.maxStage + ' 关';
    el.hudStage.textContent = biome
      ? (biome.icon + ' ' + stageStr + ' · ' + biome.shortName)
      : stageStr;
    el.hudLevel.textContent = 'Lv.' + level;
    el.hudGrowth.textContent = growth.toFixed(1);
    el.hudLevelBar.style.width = progressPct + '%';

    el.hudSlots.textContent = usedSlots + ' / ' + maxSlots;
    el.hudSlotPill.classList.toggle('has-slot', usedSlots < maxSlots);

    el.hudGoal.textContent = teamSize + ' / ' + reqSize;
    el.hudGoalPill.classList.toggle('goal-met', teamSize >= reqSize);

    el.memberCountBadge.textContent = teamSize + ' 人';
    let remainingMush = 0;
    if (gameState.map && gameState.map.mushrooms) {
      for (let i = 0; i < gameState.map.mushrooms.length; i++) {
        if (!gameState.map.mushrooms[i].eaten) remainingMush++;
      }
    }
    el.mushroomYieldBadge.textContent = '🍄 剩 ' + remainingMush + ' 个 · +' + yieldVal.toFixed(1) + '/个';
  }

  function updateSoftlockUI() {
    if (!gameState || softlockDismissed || !HM.GameState.isStageSoftLocked(gameState)) {
      el.softlockCard.classList.add('hidden');
      return;
    }
    const missing = Math.max(1, gameState.requiredTeamSize - gameState.team.length);
    el.softlockDesc.textContent =
      '本局还差 ' + missing + ' 名同伴，试试优先挑选能合体组字、组词或同声韵的字圆圆吧～';
    if (el.softlockCard.classList.contains('hidden')) {
      HM.Audio.playBlocked();
      el.softlockCard.classList.remove('hidden');
    }
  }

  function renderMemberBoard() {
    if (!gameState) return;
    el.memberList.innerHTML = '';
    gameState.team.forEach(function (member) {
      const chip = document.createElement('div');
      chip.className = 'member-chip origin-' + member.origin;
      if (member.formula) {
        chip.title = '合体诞生：' + member.formula;
      } else if (member.origin === 'starter') {
        chip.title = '初始独体字';
      }

      if (member.origin === 'compose') {
        const badge = document.createElement('span');
        badge.className = 'chip-badge';
        badge.textContent = '✨';
        chip.appendChild(badge);
      }

      const chSpan = document.createElement('span');
      chSpan.className = 'chip-char';
      chSpan.textContent = member.char;
      chip.appendChild(chSpan);

      const pySpan = document.createElement('span');
      pySpan.className = 'chip-pinyin';
      pySpan.textContent = member.displayPinyin || member.pinyin || '';
      chip.appendChild(pySpan);

      el.memberList.appendChild(chip);
    });

    // Smoothly scroll member board to newest member on right
    el.memberList.scrollLeft = el.memberList.scrollWidth;
  }

  /**
   * Update proximity preview card (strictly NO spoilers about potential synergies).
   */
  function updateRecruitPreviewUI() {
    if (!gameState || gameState.stageCleared || gameState.paused) {
      el.recruitCard.classList.add('hidden');
      lastPreviewWildId = null;
      return;
    }

    const wild = gameState.nearbyWild;
    if (!wild || wild.recruited) {
      el.recruitCard.classList.add('hidden');
      lastPreviewWildId = null;
      return;
    }

    const canRec = HM.GameState.canRecruit(gameState);
    if (lastPreviewWildId === wild.id && lastPreviewCanRecruit === canRec) {
      // Keep needed growth fresh if growth changed
      if (!canRec) {
        const need = HM.GameState.getGrowthToNextSlot(gameState.growth);
        el.recruitStatus.textContent = '需要更多成长值（还差 ' + need.toFixed(1) + ' 点）';
      }
      return;
    }

    lastPreviewWildId = wild.id;
    lastPreviewCanRecruit = canRec;

    el.previewChar.textContent = wild.entry.char;
    el.previewPinyin.textContent = wild.entry.displayPinyin || wild.entry.pinyin || '';

    if (canRec) {
      el.recruitStatus.textContent = '结合底部成员板，确认是否结伴？';
      el.recruitStatus.classList.remove('warn');
      el.confirmRecruitBtn.disabled = false;
    } else {
      const need = HM.GameState.getGrowthToNextSlot(gameState.growth);
      el.recruitStatus.textContent = '需要更多成长值（还差 ' + need.toFixed(1) + ' 点）';
      el.recruitStatus.classList.add('warn');
      el.confirmRecruitBtn.disabled = true;
    }

    el.recruitCard.classList.remove('hidden');
  }

  /* ==================== Core Gameplay Actions ==================== */
  function handleConfirmRecruit() {
    if (!gameState || gameState.stageCleared || gameState.paused) return;
    const wild = gameState.nearbyWild;
    if (!wild || wild.recruited) return;

    const result = HM.GameState.recruitWild(gameState, wild);
    if (!result.ok) {
      if (result.reason === 'insufficient_growth') {
        HM.Audio.playBlocked();
        showToast('需要更多成长值（还差 ' + result.needed.toFixed(1) + ' 点可解锁名额）', 'warn', 2000);
      }
      return;
    }

    inputCtrl.clearTarget();
    gameState.nearbyWild = null;
    lastPreviewWildId = null;
    updateRecruitPreviewUI();

    // Visual & Audio feedback per event
    let playedCompose = false;
    let playedWord = false;
    let playedPinyin = false;
    let floatOffset = 0;

    result.events.forEach(function (ev) {
      if (ev.type === 'recruit') {
        HM.Audio.playRecruit();
        renderer.spawnBurst(wild.x, wild.y, ['#FFE066', '#FFF8E7', '#7AE582', '#FFB5C2'], 18);
        renderer.spawnFloatText(wild.x, wild.y - 24, '+' + ev.char, '#FFFDF7', 1.15);
      } else if (ev.type === 'compose') {
        playedCompose = true;
        showToast(ev.text, 'compose', 4200);
        renderer.spawnBurst(gameState.player.x, gameState.player.y, ['#FFD166', '#FF9F1C', '#FFFFFF', '#FF6B6B'], 28);
        renderer.spawnFloatText(gameState.player.x, gameState.player.y - 34 - floatOffset, ev.formula, '#FFE066', 1.25);
        floatOffset += 24;
      } else if (ev.type === 'word') {
        playedWord = true;
        showToast(ev.text, 'word', 3600);
        renderer.spawnBurst(gameState.player.x, gameState.player.y, ['#62D478', '#B8F2C0', '#FFF9DB'], 16);
        renderer.spawnFloatText(gameState.player.x, gameState.player.y - 34 - floatOffset, ev.word + ' +' + ev.bonus, '#B7F7C4', 1.1);
        floatOffset += 22;
      } else if (ev.type === 'initial' || ev.type === 'final') {
        playedPinyin = true;
        showToast(ev.text, ev.type, 3400);
        renderer.spawnFloatText(gameState.player.x, gameState.player.y - 34 - floatOffset, '+' + ev.bonus.toFixed(1), '#CBE7FF', 1.0);
        floatOffset += 20;
      } else if (ev.type === 'levelup') {
        showToast(ev.text, 'levelup', 3200);
        setTimeout(function () { HM.Audio.playLevelUp(); }, 220);
      }
    });

    if (playedCompose) {
      setTimeout(function () { HM.Audio.playCompose(); }, 100);
    } else if (playedWord) {
      setTimeout(function () { HM.Audio.playWord(); }, 100);
    } else if (playedPinyin) {
      setTimeout(function () { HM.Audio.playPinyin(); }, 100);
    }

    // If no synergy triggered, show simple recruit toast
    if (result.events.length === 1) {
      showToast(result.events[0].text, 'recruit', 2000);
    }

    updateHUD();
    renderMemberBoard();
    updateSoftlockUI();
    persistCurrentGame();
  }

  function openStageClearModal() {
    gameState.stageCleared = true;
    const isAllCleared = gameState.stageLevel >= gameState.maxStage;
    if (isAllCleared) {
      HM.Storage.clearSavedProgress();
    } else {
      persistCurrentGame();
    }
    inputCtrl.clearTarget();
    updateRecruitPreviewUI();
    HM.Audio.playStageClear();

    const growth = HM.GameState.round1(gameState.growth);
    const level = HM.GameState.getLevel(growth);

    el.clearCard.classList.toggle('grand-victory', isAllCleared);
    el.clearRibbon.classList.toggle('grand-victory', isAllCleared);

    if (isAllCleared) {
      el.clearRibbon.textContent = '🏆 恭喜全部通关！';
      el.clearTitle.textContent = '大冒险圆满成功！';
      el.clearSubtitle.textContent =
        '你已成功征服「' + formatRangeLabel(selectedRange) + '」全部 ' + gameState.maxStage +
        ' 关！最终一关聚集了 ' + gameState.team.length + ' 位字圆圆同伴！';
      el.btnNextStage.classList.add('hidden');
      el.clearSecondaryRow.classList.add('hidden');
      el.btnVictoryHome.classList.remove('hidden');
    } else {
      el.clearRibbon.textContent = '🎉 闯关成功！';
      el.clearTitle.textContent = '第 ' + gameState.stageLevel + '/' + gameState.maxStage + ' 关通关！';
      el.clearSubtitle.textContent =
        '队伍共聚集了 ' + gameState.team.length + ' 位字圆圆同伴（目标 ' + gameState.requiredTeamSize + ' 人）';
      el.btnNextStage.textContent = '进入第 ' + (gameState.stageLevel + 1) + ' 关 →';
      el.btnNextStage.classList.remove('hidden');
      el.clearSecondaryRow.classList.remove('hidden');
      el.btnVictoryHome.classList.add('hidden');
    }

    el.clearTeamSize.textContent = gameState.team.length + ' 人';
    el.clearGrowth.textContent = growth.toFixed(1);
    el.clearLevel.textContent = 'Lv.' + level;
    el.clearMushrooms.textContent = gameState.mushroomsEaten + ' 个';

    el.clearTeamChips.innerHTML = '';
    gameState.team.forEach(function (m) {
      const chip = document.createElement('span');
      chip.className = 'summary-chip' + (m.origin === 'compose' ? ' compose' : '');
      chip.textContent = m.char + (m.pinyin ? ' (' + m.pinyin + ')' : '');
      el.clearTeamChips.appendChild(chip);
    });

    el.clearSynergyChips.innerHTML = '';
    const comps = gameState.stats.compositions;
    const words = gameState.stats.words;
    if (comps.length === 0 && words.length === 0) {
      const emptyNote = document.createElement('span');
      emptyNote.className = 'summary-chip';
      emptyNote.textContent = '声母匹配 ' + gameState.stats.initialMatches + ' 次 · 韵母匹配 ' + gameState.stats.finalMatches + ' 次';
      el.clearSynergyChips.appendChild(emptyNote);
    } else {
      comps.forEach(function (f) {
        const chip = document.createElement('span');
        chip.className = 'summary-chip compose';
        chip.textContent = '✨ ' + f;
        el.clearSynergyChips.appendChild(chip);
      });
      words.forEach(function (w) {
        const chip = document.createElement('span');
        chip.className = 'summary-chip word';
        chip.textContent = '📝 ' + w;
        el.clearSynergyChips.appendChild(chip);
      });
    }

    el.clearModal.classList.remove('hidden');
  }

  /* ==================== Stage Lifecycle & Main Loop ==================== */
  function enterGameView() {
    el.startScreen.classList.add('hidden');
    el.gameScreen.classList.remove('hidden');

    if (!renderer) {
      renderer = HM.Renderer.createRenderer(el.canvas);
    }
    if (!inputCtrl) {
      inputCtrl = HM.Input.createInputController(el.canvas, {
        getCamera: function () { return renderer.camera; },
        getState: function () { return gameState; },
        onConfirmRecruit: handleConfirmRecruit
      });
    }

    renderer.resize();
    renderer.clearEffects();
    renderer.snapCamera(gameState);
    inputCtrl.clearTarget();

    lastPreviewWildId = null;
    lastPreviewCanRecruit = null;
    softlockDismissed = false;
    el.softlockCard.classList.add('hidden');
    updateHUD();
    renderMemberBoard();
    updateRecruitPreviewUI();
    updateSoftlockUI();

    if (!rafId) {
      lastTimestamp = performance.now();
      rafId = requestAnimationFrame(gameLoop);
    }
    HM.Audio.startBgm();
  }

  function startStage(stageLevel) {
    el.clearModal.classList.add('hidden');
    el.helpModal.classList.add('hidden');
    el.toastContainer.innerHTML = '';

    HM.Storage.savePrefs(selectedRange);
    gameState = HM.GameState.createStageState(dataset, effectivePool, stageLevel);
    gameState.map = HM.MapGen.generateMap(gameState);

    enterGameView();
    persistCurrentGame();

    const biome = HM.MapGen.getBiomeById(gameState.map.biomeId);
    showToast(
      biome.icon + ' ' + biome.name + ' · 第 ' + stageLevel + '/' + gameState.maxStage + ' 关！初始字圆圆「' + gameState.team[0].char + '」，目标 ' + gameState.requiredTeamSize + ' 人！',
      'recruit',
      3200
    );
  }

  function resumeSavedGame() {
    const snap = HM.Storage.loadSavedSnapshot();
    if (!snap) {
      startStage(1);
      return;
    }

    const restored = HM.Storage.restoreGameState(snap, dataset);
    if (!restored) {
      HM.Storage.clearSavedProgress();
      refreshSavePanel();
      startStage(1);
      return;
    }

    selectedRange = restored.range;
    el.startGradeSelect.value = selectedRange.startGrade;
    fillSelectOptions(el.startLessonSelect, dataset.lessonsByGrade[selectedRange.startGrade] || []);
    el.startLessonSelect.value = selectedRange.startLesson;
    el.endGradeSelect.value = selectedRange.endGrade;
    fillSelectOptions(el.endLessonSelect, dataset.lessonsByGrade[selectedRange.endGrade] || []);
    el.endLessonSelect.value = selectedRange.endLesson;
    effectivePool = restored.effectivePool;
    updateScopePreview();

    if (restored.state.stageCleared) {
      if (restored.state.stageLevel >= restored.state.maxStage) {
        HM.Storage.clearSavedProgress();
        refreshSavePanel();
        return;
      }
      startStage(restored.state.stageLevel + 1);
      return;
    }

    el.clearModal.classList.add('hidden');
    el.helpModal.classList.add('hidden');
    el.toastContainer.innerHTML = '';

    gameState = restored.state;
    enterGameView();
    persistCurrentGame();

    showToast(
      '欢迎回来！已恢复第 ' + gameState.stageLevel + '/' + gameState.maxStage + ' 关进度（队伍 ' + gameState.team.length + '/' + gameState.requiredTeamSize + ' 人）',
      'recruit',
      2800
    );
  }

  function updateGameplay(dt) {
    if (!gameState || gameState.paused || gameState.stageCleared) return;

    if (gameState.exitWarnCooldown > 0) {
      gameState.exitWarnCooldown = Math.max(0, gameState.exitWarnCooldown - dt);
    }

    // 1. Movement
    const move = inputCtrl.getMoveVector(gameState, dt);
    if (move.vx !== 0 || move.vy !== 0) {
      if (!hasMovedOnce) {
        hasMovedOnce = true;
        setTimeout(function () { el.controlHint.classList.add('faded'); }, 3500);
      }
      const speed = HM.Data.CONFIG.PLAYER_SPEED;
      HM.MapGen.moveWithCollision(
        gameState.map,
        gameState.player,
        move.vx * speed * dt,
        move.vy * speed * dt,
        HM.Data.CONFIG.PLAYER_RADIUS - 3
      );
      gameState.player.facingX = move.vx;
      gameState.player.facingY = move.vy;
      dirtyPosition = true;
    }

    if (dirtyPosition) {
      moveSaveAccumulator += dt;
      if (moveSaveAccumulator >= 1.2) {
        persistCurrentGame();
      }
    }

    // 2. Eat nearby mushrooms
    const mushrooms = gameState.map.mushrooms;
    for (let i = 0; i < mushrooms.length; i++) {
      const m = mushrooms[i];
      if (m.eaten) continue;
      const dist = Math.hypot(gameState.player.x - m.x, gameState.player.y - m.y);
      if (dist <= HM.Data.CONFIG.EAT_DISTANCE) {
        const events = HM.GameState.eatMushroom(gameState, m);
        HM.Audio.playMushroom();
        renderer.spawnBurst(m.x, m.y, [m.style.cap, '#FFF6D6', '#7AD97E'], 10);
        events.forEach(function (ev) {
          if (ev.type === 'mushroom') {
            renderer.spawnFloatText(m.x, m.y - 16, '+' + ev.gain.toFixed(1), '#FFE57F', 1.0);
          } else if (ev.type === 'levelup') {
            HM.Audio.playLevelUp();
            showToast(ev.text, 'levelup', 3200);
            renderer.spawnBurst(gameState.player.x, gameState.player.y, ['#FFD166', '#62D478', '#FFFFFF'], 22);
          }
        });
        updateHUD();
        updateSoftlockUI();
        persistCurrentGame();
      }
    }

    // 3. Detect closest wild mochi within preview distance (anti-misclick!)
    let closestWild = null;
    let closestDist = HM.Data.CONFIG.PREVIEW_DISTANCE;
    const wilds = gameState.map.wildMochis;
    for (let i = 0; i < wilds.length; i++) {
      const w = wilds[i];
      if (w.recruited) continue;
      const dist = Math.hypot(gameState.player.x - w.x, gameState.player.y - w.y);
      if (dist < closestDist) {
        closestDist = dist;
        closestWild = w;
      }
    }
    gameState.nearbyWild = closestWild;
    updateRecruitPreviewUI();

    // 4. Exit portal check
    const distExit = Math.hypot(
      gameState.player.x - gameState.map.exit.x,
      gameState.player.y - gameState.map.exit.y
    );
    if (distExit <= HM.Data.CONFIG.EXIT_DISTANCE) {
      if (HM.GameState.canExitStage(gameState)) {
        openStageClearModal();
      } else if (gameState.exitWarnCooldown <= 0) {
        const missing = gameState.requiredTeamSize - gameState.team.length;
        HM.Audio.playBlocked();
        showToast('还差 ' + missing + ' 名同伴才能通关！先去吃蘑菇结伴吧～', 'warn', 2400);
        gameState.exitWarnCooldown = 2.6;
      }
    }
  }

  function gameLoop(timestamp) {
    const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;
    elapsedTime += dt;

    if (gameState && !el.gameScreen.classList.contains('hidden')) {
      updateGameplay(dt);
      renderer.updateCamera(gameState, dt);
      renderer.updateEffects(dt);
      renderer.render(gameState, elapsedTime, inputCtrl.getPointerVisual());
    }

    rafId = requestAnimationFrame(gameLoop);
  }

  /* ==================== Event Bindings & Init ==================== */
  function bindEvents() {
    el.startGradeSelect.addEventListener('change', function () {
      selectedRange.startGrade = el.startGradeSelect.value;
      const lessons = dataset.lessonsByGrade[selectedRange.startGrade] || [];
      fillSelectOptions(el.startLessonSelect, lessons);
      selectedRange.startLesson = lessons[0] || '';
      el.startLessonSelect.value = selectedRange.startLesson;
      syncRangeSelects(false);
      HM.Storage.savePrefs(selectedRange);
    });

    el.startLessonSelect.addEventListener('change', function () {
      selectedRange.startLesson = el.startLessonSelect.value;
      syncRangeSelects(false);
      HM.Storage.savePrefs(selectedRange);
    });

    el.endGradeSelect.addEventListener('change', function () {
      selectedRange.endGrade = el.endGradeSelect.value;
      const lessons = dataset.lessonsByGrade[selectedRange.endGrade] || [];
      fillSelectOptions(el.endLessonSelect, lessons);
      selectedRange.endLesson = lessons[lessons.length - 1] || '';
      el.endLessonSelect.value = selectedRange.endLesson;
      syncRangeSelects(true);
      HM.Storage.savePrefs(selectedRange);
    });

    el.endLessonSelect.addEventListener('change', function () {
      selectedRange.endLesson = el.endLessonSelect.value;
      syncRangeSelects(true);
      HM.Storage.savePrefs(selectedRange);
    });

    el.startBtn.addEventListener('click', function () {
      HM.Storage.clearSavedProgress();
      startStage(1);
    });

    el.resumeBtn.addEventListener('click', function () {
      resumeSavedGame();
    });

    el.restartNewBtn.addEventListener('click', function () {
      HM.Storage.clearSavedProgress();
      startStage(1);
    });

    const closeCsvFormat = function () {
      if (el.csvFormatModal) el.csvFormatModal.classList.add('hidden');
    };

    if (el.btnCsvFormat) {
      el.btnCsvFormat.addEventListener('click', function () {
        if (el.csvFormatModal) el.csvFormatModal.classList.remove('hidden');
      });
    }
    if (el.btnCloseCsvFormat) el.btnCloseCsvFormat.addEventListener('click', closeCsvFormat);
    if (el.btnCsvFormatOk) el.btnCsvFormatOk.addEventListener('click', closeCsvFormat);
    if (el.csvFormatModal) {
      el.csvFormatModal.addEventListener('click', function (e) {
        if (e.target === el.csvFormatModal) closeCsvFormat();
      });
    }
    if (el.btnDownloadCsvTemplate) {
      el.btnDownloadCsvTemplate.addEventListener('click', downloadCsvTemplate);
    }
    if (el.btnModalImportCsv) {
      el.btnModalImportCsv.addEventListener('click', function () {
        el.csvFileInput.click();
      });
    }
    if (el.btnRestoreDefaultCsv) {
      el.btnRestoreDefaultCsv.addEventListener('click', async function () {
        dataset = await HM.Data.loadDataset();
        el.btnRestoreDefaultCsv.classList.add('hidden');
        updateDataBadge();
        populateRangeSelectors();
        refreshSavePanel();
        showGlobalToast('✅ 已恢复内置默认字库（共 ' + dataset.entries.length + ' 字）', false);
      });
    }

    el.csvFileInput.addEventListener('change', async function (e) {
      const file = e.target.files && e.target.files[0];
      el.csvFileInput.value = '';
      if (!file) return;
      try {
        let text = '';
        if (typeof file.arrayBuffer === 'function') {
          const buf = await file.arrayBuffer();
          text = HM.Data.decodeCSVBuffer(buf);
        } else {
          text = await new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () { resolve(String(reader.result || '')); };
            reader.onerror = function () { reject(new Error('文件读取失败')); };
            reader.readAsText(file, 'utf-8');
          });
        }
        dataset = HM.Data.parseCSVText(text, file.name);
        if (el.btnRestoreDefaultCsv) el.btnRestoreDefaultCsv.classList.remove('hidden');
        closeCsvFormat();
        updateDataBadge();
        populateRangeSelectors();
        refreshSavePanel();
        showGlobalToast('✅ 已导入字库「' + file.name + '」，共 ' + dataset.entries.length + ' 字', false);
      } catch (err) {
        showGlobalToast('❌ 导入失败：' + (err && err.message ? err.message : '请检查 CSV 格式'), true);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (el.csvFormatModal && !el.csvFormatModal.classList.contains('hidden')) {
          closeCsvFormat();
        } else if (el.helpModal && !el.helpModal.classList.contains('hidden')) {
          el.helpModal.classList.add('hidden');
          if (gameState) gameState.paused = false;
        }
      }
    });

    el.confirmRecruitBtn.addEventListener('click', function () {
      handleConfirmRecruit();
    });

    el.btnSoftlockRetry.addEventListener('click', function () {
      if (gameState) startStage(gameState.stageLevel);
    });

    el.btnSoftlockClose.addEventListener('click', function () {
      softlockDismissed = true;
      el.softlockCard.classList.add('hidden');
    });

    el.btnMute.addEventListener('click', function () {
      const muted = HM.Audio.toggleMute();
      el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    el.btnHelp.addEventListener('click', function () {
      if (gameState) gameState.paused = true;
      el.helpModal.classList.remove('hidden');
    });

    const closeHelp = function () {
      el.helpModal.classList.add('hidden');
      if (gameState) gameState.paused = false;
    };
    el.btnCloseHelp.addEventListener('click', closeHelp);
    el.btnHelpOk.addEventListener('click', closeHelp);

    el.btnRestart.addEventListener('click', function () {
      if (gameState) startStage(gameState.stageLevel);
    });

    const returnToMenu = function () {
      HM.Audio.stopBgm();
      if (gameState) {
        if (!(gameState.stageCleared && gameState.stageLevel >= gameState.maxStage)) {
          persistCurrentGame();
        }
        gameState.paused = true;
      }
      el.clearModal.classList.add('hidden');
      el.helpModal.classList.add('hidden');
      el.gameScreen.classList.add('hidden');
      el.startScreen.classList.remove('hidden');
      if (inputCtrl) inputCtrl.clearTarget();
      refreshSavePanel();
    };

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && gameState && !(gameState.stageCleared && gameState.stageLevel >= gameState.maxStage)) {
        persistCurrentGame();
      }
    });

    global.addEventListener('pagehide', function () {
      if (gameState && !(gameState.stageCleared && gameState.stageLevel >= gameState.maxStage)) persistCurrentGame();
    });

    global.addEventListener('beforeunload', function () {
      if (gameState && !(gameState.stageCleared && gameState.stageLevel >= gameState.maxStage)) persistCurrentGame();
    });

    el.btnMenu.addEventListener('click', returnToMenu);
    el.btnClearMenu.addEventListener('click', returnToMenu);
    el.btnVictoryHome.addEventListener('click', returnToMenu);

    el.btnNextStage.addEventListener('click', function () {
      if (gameState && gameState.stageLevel < gameState.maxStage) {
        startStage(gameState.stageLevel + 1);
      }
    });

    el.btnReplayStage.addEventListener('click', function () {
      if (gameState) startStage(gameState.stageLevel);
    });

    global.addEventListener('resize', function () {
      if (renderer && !el.gameScreen.classList.contains('hidden')) {
        renderer.resize();
      }
    });

    // PWA install prompt support
    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (el.pwaInstallBtn) {
        el.pwaInstallBtn.classList.remove('hidden');
      }
    });

    if (el.pwaInstallBtn) {
      el.pwaInstallBtn.addEventListener('click', async function () {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice;
        } catch (_) {}
        deferredInstallPrompt = null;
        el.pwaInstallBtn.classList.add('hidden');
      });
    }

    global.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      if (el.pwaInstallBtn) {
        el.pwaInstallBtn.classList.add('hidden');
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (global.location.protocol !== 'http:' && global.location.protocol !== 'https:') return;
    if (global.location.hostname === 'appassets.androidplatform.net') return;
    global.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('[HanziMochi] Service Worker 注册失败:', err);
      });
    });
  }

  async function init() {
    registerServiceWorker();
    bindEvents();
    dataset = await HM.Data.loadDataset();
    updateDataBadge();
    populateRangeSelectors();
    refreshSavePanel();
  }

  init();
})(window);
