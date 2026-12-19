(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const TILE_SIZE = 56;
  const TILE_GROUND = 0;
  const TILE_TREE = 1;
  const TILE_BUSH = 2;
  const TILE_ROCK = 3;
  const TILE_PATH = 4;

  const BIOMES = [
    {
      id: 'meadow',
      name: '晨露草原',
      shortName: '草原',
      icon: '🌿',
      outerBg: '#6A9E62',
      groundA: '#A6D891',
      groundB: '#9CD087',
      pathFill: '#EBDAB6',
      pathDetail: '#DFC99D',
      minimapGround: 'rgba(158, 209, 136, 0.88)',
      minimapObs: 'rgba(65, 118, 66, 0.92)',
      decorColors: ['#FFF8B8', '#FFD2DE', '#FFFFFF', '#D8F5FF'],
      obstacleWeights: [TILE_TREE, TILE_TREE, TILE_BUSH, TILE_BUSH, TILE_ROCK]
    },
    {
      id: 'beach',
      name: '暖阳沙滩',
      shortName: '沙滩',
      icon: '🏖️',
      outerBg: '#46ACC0',
      groundA: '#F6E2B3',
      groundB: '#EFD8A5',
      pathFill: '#D7AE7A',
      pathDetail: '#BE925E',
      minimapGround: 'rgba(242, 220, 170, 0.92)',
      minimapObs: 'rgba(72, 168, 184, 0.92)',
      decorColors: ['#FFF4E0', '#FFB5A7', '#FDE2A6', '#FFE5EC'],
      obstacleWeights: [TILE_TREE, TILE_TREE, TILE_BUSH, TILE_BUSH, TILE_ROCK]
    },
    {
      id: 'forest',
      name: '秘境森林',
      shortName: '森林',
      icon: '🌲',
      outerBg: '#325E40',
      groundA: '#6FA96D',
      groundB: '#66A065',
      pathFill: '#CBB48C',
      pathDetail: '#B29970',
      minimapGround: 'rgba(108, 166, 106, 0.9)',
      minimapObs: 'rgba(38, 84, 52, 0.94)',
      decorColors: ['#E9F7A8', '#FFFFFF', '#F7D08A', '#B7E8A2'],
      obstacleWeights: [TILE_TREE, TILE_TREE, TILE_TREE, TILE_BUSH, TILE_ROCK]
    },
    {
      id: 'mountain',
      name: '云端山地',
      shortName: '山地',
      icon: '⛰️',
      outerBg: '#7A7162',
      groundA: '#CBBCA0',
      groundB: '#C1B295',
      pathFill: '#E2DCCE',
      pathDetail: '#C7BFB0',
      minimapGround: 'rgba(198, 184, 156, 0.9)',
      minimapObs: 'rgba(116, 106, 92, 0.94)',
      decorColors: ['#EFEAD8', '#D9C79E', '#B4C79B', '#F4DFB0'],
      obstacleWeights: [TILE_ROCK, TILE_ROCK, TILE_TREE, TILE_TREE, TILE_BUSH]
    },
    {
      id: 'snow',
      name: '极光雪原',
      shortName: '雪原',
      icon: '❄️',
      outerBg: '#8EB3CE',
      groundA: '#EAF4FB',
      groundB: '#E0EEF8',
      pathFill: '#C6DEF0',
      pathDetail: '#AACBE3',
      minimapGround: 'rgba(226, 240, 250, 0.94)',
      minimapObs: 'rgba(112, 160, 196, 0.92)',
      decorColors: ['#FFFFFF', '#CBE9FF', '#E3F2FD', '#B5DDFB'],
      obstacleWeights: [TILE_TREE, TILE_TREE, TILE_BUSH, TILE_ROCK, TILE_ROCK]
    },
    {
      id: 'sakura',
      name: '樱花丘陵',
      shortName: '樱丘',
      icon: '🌸',
      outerBg: '#7AA374',
      groundA: '#B4DC9E',
      groundB: '#AAD494',
      pathFill: '#F2E0D2',
      pathDetail: '#DFC4B2',
      minimapGround: 'rgba(176, 216, 154, 0.9)',
      minimapObs: 'rgba(224, 132, 162, 0.9)',
      decorColors: ['#FFC4D6', '#FFE3EC', '#FFFFFF', '#FFB3C9'],
      obstacleWeights: [TILE_TREE, TILE_TREE, TILE_BUSH, TILE_BUSH, TILE_ROCK]
    }
  ];

  const BIOME_MAP = {};
  BIOMES.forEach(function (b) { BIOME_MAP[b.id] = b; });

  let lastBiomeId = null;

  function getBiomeById(id) {
    return BIOME_MAP[id] || BIOMES[0];
  }

  function pickBiome(excludeId) {
    const avoid = excludeId || lastBiomeId;
    const candidates = BIOMES.filter(function (b) { return b.id !== avoid; });
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || BIOMES[0];
    lastBiomeId = chosen.id;
    return chosen;
  }

  const MOCHI_PALETTES = [
    { body: '#FFF5E4', shade: '#F2DEC0', cheek: '#FFA8A8', text: '#4A3728' }, // Cream
    { body: '#FFE8EF', shade: '#F5CAD7', cheek: '#FF8FA3', text: '#573342' }, // Sakura
    { body: '#E8F8EC', shade: '#C5E8CE', cheek: '#FFADAD', text: '#2C4A36' }, // Matcha
    { body: '#E8F3FF', shade: '#C5DDF8', cheek: '#FFA8B8', text: '#2C4259' }, // Sky
    { body: '#FFF2DC', shade: '#F5DBB0', cheek: '#FF9E8A', text: '#523A24' }, // Apricot
    { body: '#F1EAFF', shade: '#D9CBF5', cheek: '#FFA8C5', text: '#42325C' }  // Taro
  ];

  const MUSHROOM_STYLES = [
    { cap: '#E85D55', spots: '#FFF6E8' }, // Red toadstool
    { cap: '#F08C4B', spots: '#FFF8EB' }, // Apricot chanterelle
    { cap: '#D96B98', spots: '#FFF3F8' }, // Berry pink
    { cap: '#E6A832', spots: '#FFFCE8' }  // Golden cap
  ];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function tileToWorld(col, row) {
    return {
      x: (col + 0.5) * TILE_SIZE,
      y: (row + 0.5) * TILE_SIZE
    };
  }

  function isBlocking(tile) {
    return tile === TILE_TREE || tile === TILE_BUSH || tile === TILE_ROCK;
  }

  /**
   * Simulate optimal play on a candidate (starterEntry, wildEntries, mushroomCount) board
   * to guarantee the stage is 100% solvable before presenting it to the player.
   */
  function isBoardSolvable(dataset, starterEntry, wildEntries, stageLevel, mushroomCount) {
    const required = HM.GameState.getRequiredTeamSize(stageLevel);
    const simState = {
      dataset: dataset,
      stageLevel: stageLevel,
      requiredTeamSize: required,
      growth: HM.GameState.simulatePureMushroomGrowth(mushroomCount),
      recruitedCount: 0,
      mushroomsEaten: mushroomCount,
      team: [{
        char: starterEntry.char,
        pinyin: starterEntry.pinyin,
        displayPinyin: starterEntry.displayPinyin,
        initials: starterEntry.initials.slice(),
        finals: starterEntry.finals.slice(),
        origin: 'starter'
      }],
      triggeredCompositions: new Set(),
      triggeredWords: new Set(),
      stageLog: [],
      stats: { compositions: [], words: [], initialMatches: 0, finalMatches: 0 }
    };

    const remaining = wildEntries.map(function (entry, idx) {
      return { id: 'sim_' + idx, entry: entry, x: 0, y: 0, recruited: false };
    });

    while (simState.team.length < required && HM.GameState.canRecruit(simState)) {
      let bestIdx = -1;
      let bestScore = -1;

      for (let i = 0; i < remaining.length; i++) {
        if (remaining[i].recruited) continue;
        const cand = remaining[i].entry;
        let score = 0;
        let hasIni = false;
        let hasFin = false;
        const teamSet = new Set(simState.team.map(function (m) { return m.char; }));

        for (let j = 0; j < simState.team.length; j++) {
          const ex = simState.team[j];
          const comps = HM.Data.findCompositions(cand.char, ex.char);
          const pk = cand.char < ex.char ? cand.char + '|' + ex.char : ex.char + '|' + cand.char;
          for (let ci = 0; ci < comps.length; ci++) {
            const comp = comps[ci];
            if (!teamSet.has(comp) && !simState.triggeredCompositions.has(pk + '>' + comp)) {
              score += 100; // Free member!
            }
          }
          const words = HM.Data.findFormedWords(dataset, cand.char, ex.char);
          for (let k = 0; k < words.length; k++) {
            if (!simState.triggeredWords.has(words[k])) {
              score += 10; // +1 growth
            }
          }
          if (!hasIni && HM.Pinyin.findSharedInitial(cand, ex)) {
            hasIni = true;
            score += 5; // +0.5 growth
          }
          if (!hasFin && HM.Pinyin.findSharedFinal(cand, ex)) {
            hasFin = true;
            score += 5; // +0.5 growth
          }
        }

        // Lookahead: prefer characters that can compose or form words with other remaining wilds
        for (let r = 0; r < remaining.length; r++) {
          if (r === i || remaining[r].recruited) continue;
          const other = remaining[r].entry;
          if (HM.Data.findComposition(cand.char, other.char)) score += 6;
          if (HM.Data.findFormedWords(dataset, cand.char, other.char).length > 0) score += 2;
        }

        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) break;
      const res = HM.GameState.recruitWild(simState, remaining[bestIdx]);
      if (!res.ok) break;
    }

    return simState.team.length >= required;
  }

  /**
   * Sample wild characters respecting the single-body (独体字) cap per stage:
   * - Normal cap: at most ceil(stageLevel / 5) wild single-body characters on the map.
   * - Exception: if non-single-body characters in effectivePool are insufficient to fill
   *   the remaining slots, exhaust ALL available non-single-body characters first, and
   *   only then backfill with remaining single-body characters from effectivePool.
   * - Never spawns duplicate characters (stage max cap ensures pool.length >= requiredTeamSize).
   */
  function sampleWildCharacters(dataset, effectivePool, starterEntry, count, stageLevel) {
    const poolWithoutStarter = effectivePool.filter(function (e) {
      return e.char !== starterEntry.char;
    });
    const targetCount = Math.min(count, poolWithoutStarter.length);
    if (targetCount <= 0) return [];

    const nonSinglePool = shuffle(poolWithoutStarter.filter(function (e) { return !e.isSingleBody; }));
    const singlePool = shuffle(poolWithoutStarter.filter(function (e) { return e.isSingleBody; }));

    const singleCap = HM.GameState.getWildSingleBodyCap(stageLevel);
    const chosen = [];
    const chosenSet = new Set([starterEntry.char]);

    const addIfNew = function (entry) {
      if (!entry || chosenSet.has(entry.char)) return false;
      chosenSet.add(entry.char);
      chosen.push(entry);
      return true;
    };

    const pickSynergySubset = function (sourcePool, quota) {
      if (quota <= 0 || sourcePool.length === 0) return;
      const picked = [];
      const localSet = new Set();
      const tryPick = function (e) {
        if (!e || chosenSet.has(e.char) || localSet.has(e.char) || picked.length >= quota) return false;
        localSet.add(e.char);
        picked.push(e);
        return true;
      };

      // 1. Characters that compose with starter
      for (let i = 0; i < sourcePool.length && picked.length < Math.min(quota, 2); i++) {
        if (HM.Data.findCompositions(starterEntry.char, sourcePool[i].char).length > 0) {
          tryPick(sourcePool[i]);
        }
      }
      // 2. Characters that form words with starter
      let starterWords = 0;
      for (let i = 0; i < sourcePool.length && starterWords < 3 && picked.length < quota; i++) {
        if (HM.Data.findFormedWords(dataset, starterEntry.char, sourcePool[i].char).length > 0) {
          if (tryPick(sourcePool[i])) starterWords++;
        }
      }
      // 3. Characters sharing initial/final with starter
      let starterPinyin = 0;
      for (let i = 0; i < sourcePool.length && starterPinyin < 3 && picked.length < quota; i++) {
        if (HM.Pinyin.findSharedInitial(starterEntry, sourcePool[i]) ||
            HM.Pinyin.findSharedFinal(starterEntry, sourcePool[i])) {
          if (tryPick(sourcePool[i])) starterPinyin++;
        }
      }
      // 4. Pairwise word / composition / pinyin chains inside sourcePool
      let chainCount = 0;
      const anchors = picked.concat(chosen);
      for (let i = 0; i < sourcePool.length && chainCount < Math.ceil(quota * 0.5) && picked.length < quota; i++) {
        const cand = sourcePool[i];
        if (chosenSet.has(cand.char) || localSet.has(cand.char)) continue;
        for (let j = 0; j < anchors.length; j++) {
          const anc = anchors[j];
          if (HM.Data.findCompositions(anc.char, cand.char).length > 0 ||
              HM.Data.findFormedWords(dataset, anc.char, cand.char).length > 0 ||
              HM.Pinyin.findSharedInitial(anc, cand) ||
              HM.Pinyin.findSharedFinal(anc, cand)) {
            if (tryPick(cand)) chainCount++;
            break;
          }
        }
      }
      // 5. Fill remaining quota with diverse characters from sourcePool
      for (let i = 0; i < sourcePool.length && picked.length < quota; i++) {
        tryPick(sourcePool[i]);
      }

      picked.forEach(addIfNew);
    };

    const allowedSingles = Math.min(singleCap, singlePool.length);
    const neededNonSingles = targetCount - allowedSingles;

    if (nonSinglePool.length < neededNonSingles) {
      // Exception: exhaust ALL non-single-body characters first, then backfill with single-body characters
      nonSinglePool.forEach(addIfNew);
      const remainingNeed = targetCount - chosen.length;
      pickSynergySubset(singlePool, remainingNeed);
    } else {
      // Normal case: strictly cap single-body wild characters at ceil(stageLevel / 5)
      pickSynergySubset(singlePool, allowedSingles);
      const remainingNeed = targetCount - chosen.length;
      pickSynergySubset(nonSinglePool, remainingNeed);
    }

    return shuffle(chosen);
  }

  /**
   * Generate a guaranteed-connected 2D themed biome map with richer obstacles.
   */
  function generateMap(state, forcedBiomeId) {
    const stageLevel = state.stageLevel;
    const biome = forcedBiomeId ? getBiomeById(forcedBiomeId) : pickBiome();
    const cols = Math.min(32, 22 + Math.floor((stageLevel - 1) * 1.2));
    const rows = Math.min(24, 16 + Math.floor((stageLevel - 1) * 0.8));
    const width = cols * TILE_SIZE;
    const height = rows * TILE_SIZE;

    // Initialize grid with perimeter obstacles
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const rowArr = [];
      for (let c = 0; c < cols; c++) {
        if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
          rowArr.push((r + c) % 5 === 0 ? TILE_ROCK : TILE_TREE);
        } else {
          rowArr.push(TILE_GROUND);
        }
      }
      grid.push(rowArr);
    }

    const spawnTile = { col: 2, row: rows - 3 };
    const exitTile = { col: cols - 3, row: 2 };

    // Scatter richer, denser organic obstacle clusters across interior (~18-22% coverage)
    const clusterCount = Math.floor((cols * rows) * 0.135);
    const obstacleTypes = biome.obstacleWeights;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < clusterCount; i++) {
      const cx = 2 + Math.floor(Math.random() * (cols - 4));
      const cy = 2 + Math.floor(Math.random() * (rows - 4));
      const obsType = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
      grid[cy][cx] = obsType;

      // Grow organic 1-3 tile groves / ridges / ponds
      const extraTiles = Math.random() < 0.35 ? 2 : (Math.random() < 0.75 ? 1 : 0);
      let px = cx;
      let py = cy;
      for (let e = 0; e < extraTiles; e++) {
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        const nx = px + d[0];
        const ny = py + d[1];
        if (nx > 1 && nx < cols - 2 && ny > 1 && ny < rows - 2) {
          grid[ny][nx] = Math.random() < 0.78 ? obsType : obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
          px = nx;
          py = ny;
        }
      }
    }

    // Carve safe clearings around spawn and exit
    const clearArea = function (centerCol, centerRow, radius) {
      for (let r = centerRow - radius; r <= centerRow + radius; r++) {
        for (let c = centerCol - radius; c <= centerCol + radius; c++) {
          if (r > 0 && r < rows - 1 && c > 0 && c < cols - 1) {
            grid[r][c] = TILE_GROUND;
          }
        }
      }
    };
    clearArea(spawnTile.col, spawnTile.row, 2);
    clearArea(exitTile.col, exitTile.row, 2);

    // Carve 3 scenic winding paths so dense obstacles still form fun explorable loops
    const carvePath = function (start, end, midCol, midRow, paintPath) {
      let c = start.col;
      let r = start.row;
      const walkTo = function (tc, tr) {
        let guard = 0;
        while ((c !== tc || r !== tr) && guard < 240) {
          grid[r][c] = paintPath ? TILE_PATH : TILE_GROUND;
          if (paintPath && r + 1 < rows - 1 && isBlocking(grid[r + 1][c]) && Math.random() < 0.5) {
            grid[r + 1][c] = TILE_GROUND;
          }
          if (c !== tc && (r === tr || Math.random() < 0.55)) {
            c += c < tc ? 1 : -1;
          } else if (r !== tr) {
            r += r < tr ? 1 : -1;
          }
          guard++;
        }
        grid[tr][tc] = paintPath ? TILE_PATH : TILE_GROUND;
      };
      walkTo(midCol, midRow);
      walkTo(end.col, end.row);
    };

    carvePath(spawnTile, exitTile, Math.floor(cols * 0.32), Math.floor(rows * 0.30), true);
    carvePath(spawnTile, exitTile, Math.floor(cols * 0.70), Math.floor(rows * 0.72), true);
    carvePath(
      { col: Math.floor(cols * 0.25), row: Math.floor(rows * 0.25) },
      { col: Math.floor(cols * 0.75), row: Math.floor(rows * 0.75) },
      Math.floor(cols * 0.5),
      Math.floor(rows * 0.5),
      false
    );

    // BFS flood-fill from spawnTile to guarantee 100% reachability
    const visited = [];
    for (let r = 0; r < rows; r++) {
      visited.push(new Array(cols).fill(false));
    }
    const queue = [[spawnTile.col, spawnTile.row]];
    visited[spawnTile.row][spawnTile.col] = true;
    const reachableTiles = [];

    while (queue.length > 0) {
      const cur = queue.shift();
      const cc = cur[0];
      const cr = cur[1];
      reachableTiles.push({ col: cc, row: cr });

      const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < neighbors.length; i++) {
        const nc = cc + neighbors[i][0];
        const nr = cr + neighbors[i][1];
        if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && !visited[nr][nc] && !isBlocking(grid[nr][nc])) {
          visited[nr][nc] = true;
          queue.push([nc, nr]);
        }
      }
    }

    // Fill any isolated unreachable pocket tiles with bushes so they never look odd
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (!visited[r][c] && !isBlocking(grid[r][c])) {
          grid[r][c] = TILE_BUSH;
        }
      }
    }

    const spawnPos = tileToWorld(spawnTile.col, spawnTile.row);
    const exitPos = tileToWorld(exitTile.col, exitTile.row);

    // Build candidate spawn tiles excluding immediate spawn and exit zones
    const candidateTiles = shuffle(reachableTiles.filter(function (t) {
      const dSpawn = Math.hypot(t.col - spawnTile.col, t.row - spawnTile.row);
      const dExit = Math.hypot(t.col - exitTile.col, t.row - exitTile.row);
      return dSpawn >= 2.2 && dExit >= 2.0;
    }));

    // Strategic mushroom budget: strictly 1 slot short of brute-force clearing,
    // verified against solvability so players must think yet never face an impossible board.
    const neededCompanions = state.requiredTeamSize - 1;
    let mushroomTarget = HM.GameState.getStrategicMushroomCount(stageLevel);
    const maxUniqueWilds = Math.max(0, state.effectivePool.length - 1);
    const desiredWilds = Math.max(neededCompanions + 4, Math.min(28, Math.max(12, neededCompanions * 2 + 4)));
    const wildTarget = Math.min(
      maxUniqueWilds,
      Math.min(Math.floor(candidateTiles.length * 0.28), desiredWilds)
    );

    const starterEntry = state.dataset.charMap.get(state.team[0].char) || state.effectivePool[0];
    let wildEntries = sampleWildCharacters(state.dataset, state.effectivePool, starterEntry, wildTarget, stageLevel);

    // Retry sampling up to 14 times to guarantee solvability under strict strategic mushroom count
    let solvable = isBoardSolvable(state.dataset, starterEntry, wildEntries, stageLevel, mushroomTarget);
    for (let attempt = 0; attempt < 14 && !solvable; attempt++) {
      wildEntries = sampleWildCharacters(state.dataset, state.effectivePool, starterEntry, wildTarget, stageLevel);
      solvable = isBoardSolvable(state.dataset, starterEntry, wildEntries, stageLevel, mushroomTarget);
    }

    // Emergency floor for ultra-tiny pools (e.g. 10-char Grade 1 Lesson 1 at high stages):
    // top up mushrooms by +1 only if the pool itself physically cannot yield enough synergies
    const maxSafeMushrooms = Math.max(mushroomTarget, Math.floor(candidateTiles.length * 0.4));
    while (!solvable && mushroomTarget < maxSafeMushrooms) {
      mushroomTarget += 1;
      solvable = isBoardSolvable(state.dataset, starterEntry, wildEntries, stageLevel, mushroomTarget);
    }

    const occupiedWorld = [];
    const pickSpacedPosition = function (minDist) {
      for (let i = 0; i < candidateTiles.length; i++) {
        const t = candidateTiles[i];
        if (t._used) continue;
        const pos = tileToWorld(t.col, t.row);
        const jitterX = (Math.random() - 0.5) * 14;
        const jitterY = (Math.random() - 0.5) * 14;
        const px = pos.x + jitterX;
        const py = pos.y + jitterY;

        let tooClose = false;
        for (let j = 0; j < occupiedWorld.length; j++) {
          if (Math.hypot(px - occupiedWorld[j].x, py - occupiedWorld[j].y) < minDist) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          t._used = true;
          occupiedWorld.push({ x: px, y: py });
          return { x: px, y: py };
        }
      }
      // Relax spacing fallback if map is dense
      for (let i = 0; i < candidateTiles.length; i++) {
        const t = candidateTiles[i];
        if (!t._used) {
          t._used = true;
          const pos = tileToWorld(t.col, t.row);
          occupiedWorld.push(pos);
          return pos;
        }
      }
      return null;
    };

    // Spawn wild HanziMochi characters first with comfortable spacing
    const wildMochis = [];
    for (let i = 0; i < wildEntries.length; i++) {
      const pos = pickSpacedPosition(TILE_SIZE * 2.1);
      if (!pos) break;
      wildMochis.push({
        id: 'wild_' + i,
        entry: wildEntries[i],
        x: pos.x,
        y: pos.y,
        palette: MOCHI_PALETTES[i % MOCHI_PALETTES.length],
        bobOffset: Math.random() * Math.PI * 2,
        recruited: false
      });
    }

    // Spawn mushrooms across remaining reachable tiles
    const mushrooms = [];
    for (let i = 0; i < mushroomTarget; i++) {
      const pos = pickSpacedPosition(TILE_SIZE * 1.15);
      if (!pos) break;
      mushrooms.push({
        id: 'mush_' + i,
        x: pos.x,
        y: pos.y,
        style: MUSHROOM_STYLES[i % MUSHROOM_STYLES.length],
        swayOffset: Math.random() * Math.PI * 2,
        scale: 0.9 + Math.random() * 0.2,
        eaten: false
      });
    }

    // Generate subtle non-blocking biome ground details (flowers, shells, snowflakes, pebbles, petals)
    const decors = [];
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (grid[r][c] === TILE_GROUND && Math.random() < 0.36) {
          decors.push({
            x: (c + 0.18 + Math.random() * 0.64) * TILE_SIZE,
            y: (r + 0.18 + Math.random() * 0.64) * TILE_SIZE,
            kind: Math.random() < 0.5 ? 'accent' : 'tuft',
            color: biome.decorColors[Math.floor(Math.random() * biome.decorColors.length)],
            size: 3 + Math.random() * 2.8,
            rot: Math.random() * Math.PI
          });
        }
      }
    }

    state.player.x = spawnPos.x;
    state.player.y = spawnPos.y;

    return {
      biomeId: biome.id,
      cols: cols,
      rows: rows,
      tileSize: TILE_SIZE,
      width: width,
      height: height,
      grid: grid,
      spawn: spawnPos,
      exit: exitPos,
      wildMochis: wildMochis,
      mushrooms: mushrooms,
      decors: decors
    };
  }

  /**
   * Resolve circle collision against blocking tiles smoothly (sliding along walls).
   */
  function moveWithCollision(map, entity, dx, dy, radius) {
    const r = radius;
    const ts = map.tileSize;

    const collides = function (nx, ny) {
      const minC = Math.max(0, Math.floor((nx - r) / ts));
      const maxC = Math.min(map.cols - 1, Math.floor((nx + r) / ts));
      const minR = Math.max(0, Math.floor((ny - r) / ts));
      const maxR = Math.min(map.rows - 1, Math.floor((ny + r) / ts));

      for (let row = minR; row <= maxR; row++) {
        for (let col = minC; col <= maxC; col++) {
          if (!isBlocking(map.grid[row][col])) continue;
          // Slightly inset hitbox for forgiving, cozy movement feel
          const inset = 5;
          const left = col * ts + inset;
          const right = (col + 1) * ts - inset;
          const top = row * ts + inset;
          const bottom = (row + 1) * ts - inset;
          const closestX = Math.max(left, Math.min(nx, right));
          const closestY = Math.max(top, Math.min(ny, bottom));
          const distSq = (nx - closestX) * (nx - closestX) + (ny - closestY) * (ny - closestY);
          if (distSq < r * r) {
            return true;
          }
        }
      }
      return false;
    };

    const nextX = Math.max(r, Math.min(map.width - r, entity.x + dx));
    if (!collides(nextX, entity.y)) {
      entity.x = nextX;
    }

    const nextY = Math.max(r, Math.min(map.height - r, entity.y + dy));
    if (!collides(entity.x, nextY)) {
      entity.y = nextY;
    }
  }

  HM.MapGen = {
    TILE_SIZE: TILE_SIZE,
    TILE_GROUND: TILE_GROUND,
    TILE_TREE: TILE_TREE,
    TILE_BUSH: TILE_BUSH,
    TILE_ROCK: TILE_ROCK,
    TILE_PATH: TILE_PATH,
    BIOMES: BIOMES,
    getBiomeById: getBiomeById,
    pickBiome: pickBiome,
    generateMap: generateMap,
    moveWithCollision: moveWithCollision
  };
})(window);
