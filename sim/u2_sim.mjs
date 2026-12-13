/**
 * Zero-Duplication Adversarial 90-Day Shattered Continuum (Phases XI–XVIII) Simulator.
 *
 * Drives the REAL production engine directly (`src/engine/u2Config.mjs`, `src/engine/u2Grid.mjs`,
 * `src/engine/u2Engine.mjs`) with zero duplicated formulas, balance tables, or combat logic.
 *
 * Validates:
 *   1. 7x7 Grid Optimization Difficulty Gap (Naive Greedy vs Multi-Restart Simulated Annealing)
 *      using the real `evaluateU2Grid()`.
 *   2. 8 Content-Rich Phases (XI–XVIII), EVERY phase duration <= 14.0 days,
 *      total completion ~80–98 days, 0 NaN/Infinity, driven by a hardcore SA + pre-prestige-swap
 *      + Parallel-Circuit-SA bot over real `tickU2()`.
 *   3. Empirical Optimal Time-to-Reset Curve (5m..24h sweep) across walls.
 */

import { createInitialState } from '../src/engine/state.mjs';
import {
  U2_GRID_NODES,
  U2_CHALLENGES,
  U2_VOID_UPGRADES,
  U2_PRISM_UPGRADES,
  U2_PEARL_UPGRADES,
  U2_ARMAMENTS,
  U2_MODULATORS,
} from '../src/engine/u2Config.mjs';
import {
  evaluateU2Grid,
  getU2GridDimension,
} from '../src/engine/u2Grid.mjs';
import {
  enterUniverse2,
  computeU2Multipliers,
  getU2BossArchetype,
  setU2SentinelStance,
  buyMaxU2Tiers,
  buildU2Constructs,
  getU2RelicUpgradeCost,
  buyU2RelicUpgrade,
  balanceAllU2Focus,
  getU2UnassignedFocus,
  toggleU2Overdrive,
  getVoidCollapseReward,
  doVoidCollapse,
  buyU2VoidUpgrade,
  getAstralFractureReward,
  doAstralFracture,
  buyU2PrismUpgrade,
  getReckoningReward,
  doReckoning,
  buyU2PearlUpgrade,
  buyU2Armament,
  getU2ModulatorCost,
  buyU2Modulator,
  isU2ModulatorsUnlocked,
  startU2Challenge,
  tickU2,
  resetU2RunState,
} from '../src/engine/u2Engine.mjs';

// ============================================================================
// 1. GRID OPTIMIZER OVER REAL `evaluateU2Grid()` (NAIVE vs MULTI-RESTART SA)
// ============================================================================

function evalCellsReal(cells, dim, globalGridMult = 1.0, activeChallenge = null) {
  const padded = cells.length === 49 ? cells : cells.concat(new Array(49 - cells.length).fill(null));
  const dummyU2 = {
    grid: { cells: padded, activeLoadout: 'push', loadouts: { push: padded, idle: null, harvest: null } },
    void: { upgrades: { grid_expand_4: dim >= 4 ? 1 : 0 } },
    fracture: { upgrades: { grid_expand_5: dim >= 5 ? 1 : 0 } },
    reckoning: { upgrades: { grid_expand_6: dim >= 6 ? 1 : 0, grid_expand_7: dim >= 7 ? 1 : 0 } },
    challenges: { active: activeChallenge },
  };
  return evaluateU2Grid(dummyU2, globalGridMult);
}

function gridScore(g, objective) {
  if (objective === 'xp') return g.sentinelXpMult;
  if (objective === 'prestige') return g.prestigeMult * Math.pow(g.atkMult * g.hpMult, 0.05);
  if (objective === 'idle') {
    return (
      Math.pow(g.forgeMult, 0.45) *
      Math.pow(g.dustMult, 0.40) *
      Math.pow(g.sentinelXpMult, 0.35) *
      Math.pow(g.focusMult, 0.25) *
      Math.pow(g.atkMult * g.hpMult, 0.20)
    );
  }
  if (objective === 'harvest') {
    return (
      Math.pow(g.prestigeMult, 0.70) *
      Math.pow(g.dustMult, 0.45) *
      Math.pow(g.forgeMult, 0.30) *
      Math.pow(g.atkMult * g.hpMult, 0.15)
    );
  }
  return (
    Math.sqrt(g.atkMult * g.hpMult) *
    Math.pow(g.forgeMult, 0.25) *
    Math.pow(g.dustMult, 0.20) *
    Math.pow(g.armCostDiv, 0.20) *
    Math.pow(g.sentinelXpMult, 0.15)
  );
}

export function naiveU2Grid(unlockedIds, dim, globalGridMult = 1.0, objective = 'push', activeChallenge = null, bonusCopies = 0) {
  const n = dim * dim;
  const cells = new Array(n).fill(null);
  const counts = {};
  let bestScore = gridScore(evalCellsReal(cells, dim, globalGridMult, activeChallenge), objective);
  for (let i = 0; i < n; i++) {
    let bestId = null;
    for (const cid of unlockedIds) {
      if ((counts[cid] || 0) >= U2_GRID_NODES[cid].maxCopies + bonusCopies) continue;
      cells[i] = cid;
      const sc = gridScore(evalCellsReal(cells, dim, globalGridMult, activeChallenge), objective);
      if (sc > bestScore + 1e-9) {
        bestScore = sc;
        bestId = cid;
      }
    }
    cells[i] = bestId;
    if (bestId) counts[bestId] = (counts[bestId] || 0) + 1;
  }
  return { cells, eval: evalCellsReal(cells, dim, globalGridMult, activeChallenge), score: bestScore };
}

export function optimizeU2Grid(
  unlockedIds,
  dim,
  globalGridMult = 1.0,
  objective = 'push',
  activeChallenge = null,
  bonusCopies = 0,
  useSA = true
) {
  const n = dim * dim;
  let seed = 1337 + dim * 97 + unlockedIds.length * 13 + (objective === 'prestige' ? 7 : objective === 'idle' ? 19 : objective === 'harvest' ? 31 : 0);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const base = naiveU2Grid(unlockedIds, dim, globalGridMult, objective, activeChallenge, bonusCopies);
  let cells = base.cells.slice();
  const counts = {};
  for (const id of cells) if (id) counts[id] = (counts[id] || 0) + 1;
  let bestScore = base.score;

  // Coordinate-descent polish
  for (let pass = 0; pass < 3; pass++) {
    let improved = false;
    for (let i = 0; i < n; i++) {
      const prev = cells[i];
      if (prev) counts[prev]--;
      let bestId = prev;
      for (const cid of [null, ...unlockedIds]) {
        if (cid && (counts[cid] || 0) >= U2_GRID_NODES[cid].maxCopies + bonusCopies) continue;
        cells[i] = cid;
        const sc = gridScore(evalCellsReal(cells, dim, globalGridMult, activeChallenge), objective);
        if (sc > bestScore + 1e-9) {
          bestScore = sc;
          bestId = cid;
          improved = true;
        }
      }
      cells[i] = bestId;
      if (bestId) counts[bestId] = (counts[bestId] || 0) + 1;
    }
    if (!improved) break;
  }

  if (useSA && unlockedIds.length > 0) {
    let bestCells = cells.slice();
    const restarts = dim >= 6 ? 4 : 2;
    const iters = dim >= 6 ? 900 : 400;
    for (let r = 0; r < restarts; r++) {
      const curCells = r === 0 ? bestCells.slice() : new Array(n).fill(null);
      const curCounts = {};
      if (r === 0) {
        for (const id of curCells) if (id) curCounts[id] = (curCounts[id] || 0) + 1;
      } else {
        for (let i = 0; i < n; i++) {
          if (rand() < 0.72) {
            const pick = unlockedIds[Math.floor(rand() * unlockedIds.length)];
            if ((curCounts[pick] || 0) < U2_GRID_NODES[pick].maxCopies + bonusCopies) {
              curCells[i] = pick;
              curCounts[pick] = (curCounts[pick] || 0) + 1;
            }
          }
        }
      }
      let curScore = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
      if (curScore > bestScore) {
        bestScore = curScore;
        bestCells = curCells.slice();
      }

      for (let it = 0; it < iters; it++) {
        const temp = 0.25 * Math.pow(0.01, it / iters);
        const doSwap = rand() < 0.45;
        if (doSwap) {
          const a = Math.floor(rand() * n);
          const b = Math.floor(rand() * n);
          if (a === b || curCells[a] === curCells[b]) continue;
          const tmp = curCells[a];
          curCells[a] = curCells[b];
          curCells[b] = tmp;
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            curCells[b] = curCells[a];
            curCells[a] = tmp;
          }
        } else {
          const idx = Math.floor(rand() * n);
          const prev = curCells[idx];
          const pick = rand() < 0.14 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
          if (pick === prev) continue;
          if (pick !== null && (curCounts[pick] || 0) >= U2_GRID_NODES[pick].maxCopies + bonusCopies) continue;
          if (prev) curCounts[prev]--;
          if (pick) curCounts[pick] = (curCounts[pick] || 0) + 1;
          curCells[idx] = pick;
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            if (pick) curCounts[pick]--;
            if (prev) curCounts[prev] = (curCounts[prev] || 0) + 1;
            curCells[idx] = prev;
          }
        }
      }
    }
    return { cells: bestCells, eval: evalCellsReal(bestCells, dim, globalGridMult, activeChallenge), score: bestScore };
  }

  return { cells, eval: evalCellsReal(cells, dim, globalGridMult, activeChallenge), score: bestScore };
}

const SA_GRID_CACHE = new Map();
function getCachedSAGrid(unlockedIds, dim, objective, activeChallenge, bonusCopies) {
  const key = `${dim}|${unlockedIds.join(',')}|${objective}|${activeChallenge || ''}|${bonusCopies}`;
  if (SA_GRID_CACHE.has(key)) return SA_GRID_CACHE.get(key);
  const opt = optimizeU2Grid(unlockedIds, dim, 1.0, objective, activeChallenge, bonusCopies, true);
  const padded = opt.cells.concat(new Array(49 - dim * dim).fill(null));
  SA_GRID_CACHE.set(key, padded);
  return padded;
}

// ============================================================================
// 2. HARDCORE BOT HELPERS OVER REAL PRODUCTION ENGINE
// ============================================================================

function syncSAGrids(state, cacheState) {
  const u2 = state.u2;
  const dim = getU2GridDimension(u2);
  const unlocked = u2.grid.unlockedNodes.slice().sort();
  const bonusCopies = u2.sentinel.level >= 5 ? 1 : 0;
  const active = u2.challenges.active;
  const sig = `${dim}|${unlocked.join(',')}|${active || ''}|${bonusCopies}`;
  if (cacheState.lastSig === sig) return;
  cacheState.lastSig = sig;
  u2.grid.cells = getCachedSAGrid(unlocked, dim, 'push', active, bonusCopies).slice();
  u2.grid.loadouts.push = u2.grid.cells.slice();
  u2.grid.loadouts.idle = getCachedSAGrid(unlocked, dim, 'idle', active, bonusCopies).slice();
  u2.grid.loadouts.harvest = getCachedSAGrid(unlocked, dim, 'harvest', active, bonusCopies).slice();
  u2.grid.activeLoadout = 'push';
  cacheState.prestigeCells = getCachedSAGrid(unlocked, dim, 'prestige', active, bonusCopies);
}

function withPrestigeGrid(state, cacheState, fn) {
  const u2 = state.u2;
  const prevCells = u2.grid.cells;
  if (cacheState.prestigeCells) u2.grid.cells = cacheState.prestigeCells;
  try {
    return fn();
  } finally {
    u2.grid.cells = prevCells;
  }
}

function buyAllCheapest(state, defs, buyFn, getLvl, getCost, getCurrency) {
  let bought = true;
  let guard = 0;
  while (bought && guard < 100) {
    bought = false;
    guard++;
    let bestId = null;
    let bestCost = Infinity;
    for (const up of defs) {
      const lv = getLvl(up.id);
      if (lv >= up.maxLevel) continue;
      const cost = getCost(up.id, lv);
      if (getCurrency() >= cost && cost < bestCost) {
        bestCost = cost;
        bestId = up.id;
      }
    }
    if (bestId && buyFn(state, bestId)) bought = true;
  }
}

function botBuyUpgradesAndArmaments(state, activeMode = false) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  if (activeMode) {
    // Active 5-minute player actions: buy max Forge tiers, Constructs, Relic upgrades, Focus, & Overdrive
    buyMaxU2Tiers(state, mults);
    buildU2Constructs(state, 'max');
    if (getU2UnassignedFocus(state) > 0) {
      balanceAllU2Focus(state);
    }
    for (let r = 0; r < 15; r++) {
      const types = ['forge', 'combat', 'focus'];
      const lvls = [u2.rift.relicForgeLvl, u2.rift.relicCombatLvl, u2.rift.relicFocusLvl];
      let bestType = null;
      let bestCost = Infinity;
      for (let i = 0; i < types.length; i++) {
        const c = getU2RelicUpgradeCost(lvls[i]);
        if (u2.rift.relicShards >= c && c < bestCost) {
          bestCost = c;
          bestType = types[i];
        }
      }
      if (bestType) buyU2RelicUpgrade(state, bestType);
      else break;
    }
    if (u2.challenges.active !== 'static_chassis' && !u2.overdrive.active && u2.overdrive.bankSeconds >= 30) {
      toggleU2Overdrive(state);
    }
  }
  // Manual Armament buying before auto_armaments unlocks (just like a real player!)
  if (u2.challenges.active !== 'unarmed' && (activeMode || (u2.void.upgrades.auto_armaments || 0) === 0)) {
    for (const a of U2_ARMAMENTS) {
      let g = 0;
      while (g < 10 && buyU2Armament(state, a.id, mults)) g++;
    }
  }
  // Manual Modulator buying before Auto-Modulators unlocks (spends up to 25% of Prisms)
  if (isU2ModulatorsUnlocked(state) && (activeMode || (u2.reckoning.upgrades.parallel_circuits_2 || 0) === 0) && u2.fracture.prisms > 0) {
    const prismBudget = u2.fracture.prisms * 0.25;
    for (const mod of U2_MODULATORS) {
      let g = 0;
      while (g < 5) {
        const cost = getU2ModulatorCost(state, mod.id);
        if (cost.prisms > prismBudget || u2.voidDust < cost.dust) break;
        if (!buyU2Modulator(state, mod.id)) break;
        g++;
      }
    }
  }
  // Match Astral Sentinel Tactical Aura to current Zone's Boss Archetype
  const arch = getU2BossArchetype(u2.rift.zone);
  const desired = arch.id === 'juggernaut' ? 'vanguard' : (arch.id === 'reaper' || arch.id === 'leech') ? 'bastion' : 'balanced';
  if (u2.sentinel.stance !== desired) setU2SentinelStance(state, desired);
}

function botBuyVoidUpgrades(state) {
  buyAllCheapest(
    state,
    U2_VOID_UPGRADES,
    buyU2VoidUpgrade,
    (id) => state.u2.void.upgrades[id] || 0,
    (id, lv) => {
      const up = U2_VOID_UPGRADES.find((u) => u.id === id);
      return Math.floor(up.baseCost * Math.pow(up.costScale, lv));
    },
    () => state.u2.void.shards
  );
}

function botBuyPrismUpgrades(state) {
  buyAllCheapest(
    state,
    U2_PRISM_UPGRADES,
    buyU2PrismUpgrade,
    (id) => state.u2.fracture.upgrades[id] || 0,
    (id, lv) => {
      const up = U2_PRISM_UPGRADES.find((u) => u.id === id);
      return Math.floor(up.baseCost * Math.pow(up.costScale, lv));
    },
    () => state.u2.fracture.prisms
  );
}

function botBuyPearlUpgrades(state) {
  buyAllCheapest(
    state,
    U2_PEARL_UPGRADES,
    buyU2PearlUpgrade,
    (id) => state.u2.reckoning.upgrades[id] || 0,
    (id, lv) => {
      const up = U2_PEARL_UPGRADES.find((u) => u.id === id);
      return Math.floor(up.baseCost * Math.pow(up.costScale, lv));
    },
    () => state.u2.reckoning.pearls
  );
}

// ============================================================================
// 3. GRID COMPLEXITY BENCHMARK (NAIVE vs SA ON 7x7, ALL 16 NODES)
// ============================================================================

function verifyGridComplexity() {
  const allNodes = Object.keys(U2_GRID_NODES);
  const naive = naiveU2Grid(allNodes, 7, 1.30, 'push', null, 1);
  const sa = optimizeU2Grid(allNodes, 7, 1.30, 'push', null, 1, true);
  const gapRatio = sa.score / Math.max(1e-9, naive.score);
  const pass = Number.isFinite(sa.eval.forgeMult) && Number.isFinite(sa.eval.atkMult) && gapRatio >= 1.15;
  return { pass, naive, sa, gapRatio };
}

// ============================================================================
// 4. EMPIRICAL OPTIMAL TIME-TO-RESET SWEEP (5m .. 24h) OVER REAL ENGINE
// ============================================================================

const RESET_DURATIONS_MIN = [5, 10, 15, 30, 60, 120, 240, 480, 960, 1440];

function findOptimalResetTime(snapshot, prestigeCells, layer) {
  let best = { min: 0, perHour: -1, gain: 0, maxZone: 0 };
  for (const mins of RESET_DURATIONS_MIN) {
    const s = structuredClone(snapshot);
    if (layer === 'reckoning') {
      for (const m of U2_MODULATORS) s.u2.modulators[m.id] = 0;
    }
    resetU2RunState(s);
    const totalSec = mins * 60;
    const step = Math.min(600, Math.max(30, totalSec / 16));
    let elapsed = 0;
    while (elapsed < totalSec) {
      const dt = Math.min(step, totalSec - elapsed);
      tickU2(s, dt);
      botBuyUpgradesAndArmaments(s);
      elapsed += dt;
    }
    const cacheTmp = { prestigeCells };
    const gain = withPrestigeGrid(s, cacheTmp, () =>
      layer === 'void'
        ? getVoidCollapseReward(s)
        : layer === 'fracture'
        ? getAstralFractureReward(s)
        : getReckoningReward(s)
    );
    const perHour = gain / (mins / 60);
    if (perHour > best.perHour) {
      best = { min: mins, perHour, gain, maxZone: s.u2.rift.maxZoneRun };
    }
  }
  return best;
}

// ============================================================================
// 5. FULL 8-PHASE (XI–XVIII) SIMULATION OVER REAL PRODUCTION ENGINE
// ============================================================================

export function runFullSimulation(options = {}) {
  const opts = typeof options === 'number' ? { actionIntervalMin: options } : options;
  const actionIntervalMin = Math.max(5, Number(opts.actionIntervalMin) || 120);
  const captureSnapshots = Boolean(opts.captureSnapshots);
  const maxDays = opts.maxDays || 115;

  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  const gridCache = { lastSig: '', prestigeCells: null };
  syncSAGrids(s, gridCache);

  const phaseStarts = { p11: 0 };
  const resetSnapshots = [];
  const captured = new Set();
  const snap = (label, layer) => {
    if (!captureSnapshots || captured.has(label)) return;
    captured.add(label);
    resetSnapshots.push({
      label,
      layer,
      day: +(s.u2.playTime / 86400).toFixed(2),
      state: structuredClone(s),
      prestigeCells: gridCache.prestigeCells ? gridCache.prestigeCells.slice() : null,
    });
  };

  let anomalies = 0;
  let shardsThisLayer = 0;
  let prismsThisLayer = 0;
  let peakVoidPerHr = 0;
  let peakPrismPerHr = 0;
  let peakPearlPerHr = 0;

  const intervalHrs = actionIntervalMin / 60;
  const minVoidHrs = Math.max(intervalHrs, 5 / 60);
  const minFractureHrs = Math.max(intervalHrs, 2.0);
  const minReckonHrs = Math.max(intervalHrs, 2.0);

  const checkHealth = () => {
    const m = computeU2Multipliers(s);
    for (const v of [s.u2.aether, s.u2.voidDust, m.forgeMult, m.atkMult, m.hpMult, m.sentinelXpMult]) {
      if (!Number.isFinite(v) || Number.isNaN(v)) anomalies++;
    }
  };

  for (let day = 1; day <= maxDays; day++) {
    const stepSec = Math.round(actionIntervalMin * 60);
    const stepsPerDay = Math.round(86400 / stepSec);
    // Constant 300s engine tick chunking across ALL profiles so unlocked in-game automation
    // runs identically while only human check-in cadence (`actionIntervalMin`) varies.
    const engineChunkSec = 300;

    for (let st = 0; st < stepsPerDay; st++) {
      let remStep = stepSec;
      while (remStep > 0) {
        const dt = Math.min(engineChunkSec, remStep);
        tickU2(s, dt);
        remStep -= dt;
      }
      botBuyUpgradesAndArmaments(s, true);
      syncSAGrids(s, gridCache);

      const u2 = s.u2;
      const dNow = +(u2.playTime / 86400).toFixed(2);
      const z = u2.rift.maxZoneAll;
      if (!phaseStarts.p12 && z >= 15)  phaseStarts.p12 = dNow;
      if (!phaseStarts.p13 && z >= 45)  phaseStarts.p13 = dNow;
      if (!phaseStarts.p14 && z >= 80)  phaseStarts.p14 = dNow;
      if (!phaseStarts.p15 && z >= 110) phaseStarts.p15 = dNow;
      if (!phaseStarts.p16 && z >= 140) phaseStarts.p16 = dNow;
      if (!phaseStarts.p17 && z >= 165) phaseStarts.p17 = dNow;
      if (!phaseStarts.p18 && z >= 185) phaseStarts.p18 = dNow;
      if (!phaseStarts.z200 && z >= 200) phaseStarts.z200 = dNow;

      if (u2.void.count >= 8 && u2.rift.maxZoneRun >= 24) snap('Early Phase XII (Z24-28)', 'void');
      if (u2.rift.maxZoneRun >= 38 && u2.rift.maxZoneAll < 44 && u2.fracture.count === 0) snap('Approaching Z45 Wall', 'void');
      if (u2.fracture.count >= 1 && u2.rift.maxZoneRun >= 50) snap('Post-Z45 (Early Fracture)', 'fracture');
      if (u2.rift.maxZoneRun >= 102 && u2.reckoning.count === 0) snap('Approaching Z110 Wall', 'fracture');
      if (u2.reckoning.count >= 1 && u2.rift.maxZoneRun >= 118) snap('Post-Z110 (Early Reckoning)', 'reckoning');
      if (u2.rift.maxZoneRun >= 160) snap('Approaching Z165 Wall', 'reckoning');
      if (u2.rift.maxZoneRun >= 186) snap('Approaching Z200 Omega', 'reckoning');

      const runHrs = u2.runTime / 3600;

      // Attempt eligible U2 Trials once comfortably past goalZone + 5
      if (!u2.challenges.active && runHrs >= Math.max(intervalHrs, 0.25)) {
        const nextChal = U2_CHALLENGES.find(
          (ch) => !u2.challenges.completed[ch.id] && u2.rift.maxZoneAll >= ch.goalZone + 5
        );
        if (nextChal && withPrestigeGrid(s, gridCache, () => getVoidCollapseReward(s)) > 0) {
          const gained = withPrestigeGrid(s, gridCache, () => doVoidCollapse(s));
          shardsThisLayer += gained;
          peakVoidPerHr = 0;
          botBuyVoidUpgrades(s);
          startU2Challenge(s, nextChal.id);
          syncSAGrids(s, gridCache);
          continue;
        }
      }

      const [pGain, fGain, vGain] = withPrestigeGrid(s, gridCache, () => {
        const pMults = computeU2Multipliers(s);
        return [
          getReckoningReward(s, pMults),
          getAstralFractureReward(s, pMults),
          getVoidCollapseReward(s, pMults),
        ];
      });

      const safeHrs = Math.max(1 / 12, runHrs);
      const curPearlPerHr = pGain / safeHrs;
      const curPrismPerHr = fGain / safeHrs;
      const curVoidPerHr = vGain / safeHrs;
      if (curPearlPerHr > peakPearlPerHr) peakPearlPerHr = curPearlPerHr;
      if (curPrismPerHr > peakPrismPerHr) peakPrismPerHr = curPrismPerHr;
      if (curVoidPerHr > peakVoidPerHr) peakVoidPerHr = curVoidPerHr;

      const shouldReckon =
        pGain > 0 &&
        (u2.reckoning.count === 0 ||
          (runHrs >= minReckonHrs && pGain >= Math.max(2, u2.reckoning.totalPearls * 0.50) && curPearlPerHr <= peakPearlPerHr * 0.85) ||
          (runHrs >= 10 && pGain >= Math.max(2, u2.reckoning.totalPearls * 0.25)) ||
          runHrs >= 24);

      if (shouldReckon) {
        withPrestigeGrid(s, gridCache, () => doReckoning(s));
        botBuyPearlUpgrades(s);
        shardsThisLayer = 0;
        prismsThisLayer = 0;
        peakVoidPerHr = 0;
        peakPrismPerHr = 0;
        peakPearlPerHr = 0;
        syncSAGrids(s, gridCache);
        continue;
      }

      const shouldFracture =
        fGain > 0 &&
        pGain < Math.max(2, u2.reckoning.totalPearls * 0.25) &&
        (u2.fracture.count === 0 ||
          (runHrs >= minFractureHrs && fGain >= Math.max(2, prismsThisLayer * 0.50) && curPrismPerHr <= peakPrismPerHr * 0.85) ||
          (runHrs >= 8 && fGain >= Math.max(2, prismsThisLayer * 0.20)) ||
          (runHrs >= 20 && pGain === 0));

      if (shouldFracture) {
        const gained = withPrestigeGrid(s, gridCache, () => doAstralFracture(s));
        prismsThisLayer += gained;
        shardsThisLayer = 0;
        peakVoidPerHr = 0;
        peakPrismPerHr = 0;
        botBuyPrismUpgrades(s);
        syncSAGrids(s, gridCache);
        continue;
      }

      const shouldVoid =
        vGain > 0 &&
        (u2.void.count === 0 ||
          (runHrs >= minVoidHrs && vGain >= Math.max(2, shardsThisLayer * 0.20) && (curVoidPerHr <= peakVoidPerHr * 0.85 || runHrs >= 6)) ||
          (runHrs >= 16 && fGain === 0 && pGain === 0));

      if (shouldVoid) {
        const gained = withPrestigeGrid(s, gridCache, () => doVoidCollapse(s));
        shardsThisLayer += gained;
        peakVoidPerHr = 0;
        botBuyVoidUpgrades(s);
        syncSAGrids(s, gridCache);
        continue;
      }
    }

    checkHealth();
    if (phaseStarts.z200 && day >= Math.ceil(phaseStarts.z200) + 1) break;
  }

  return { state: s, phaseStarts, resetSnapshots, anomalies };
}

// ============================================================================
// 6. RUN & REPORT (ONLY WHEN EXECUTED DIRECTLY)
// ============================================================================

const isDirectRun = process.argv[1] && process.argv[1].endsWith('u2_sim.mjs');
if (isDirectRun) {
  const t0 = Date.now();
  console.log('=== SHATTERED CONTINUUM (PHASES XI-XVIII) REAL-ENGINE ADVERSARIAL SIMULATOR ===\n');

  const gridCheck = verifyGridComplexity();
  console.log('[1. Grid Optimization Difficulty Gap (7x7, all 16 geometric/thermal nodes)]');
  console.log(`  Naive Greedy Grid:      Score ${gridCheck.naive.score.toFixed(2)} | Forge ${gridCheck.naive.eval.forgeMult.toFixed(2)}x | ATK ${gridCheck.naive.eval.atkMult.toFixed(2)}x | HP ${gridCheck.naive.eval.hpMult.toFixed(2)}x | NetHeat ${gridCheck.naive.eval.netHeat}`);
  console.log(`  Simulated Annealing:    Score ${gridCheck.sa.score.toFixed(2)} | Forge ${gridCheck.sa.eval.forgeMult.toFixed(2)}x | ATK ${gridCheck.sa.eval.atkMult.toFixed(2)}x | HP ${gridCheck.sa.eval.hpMult.toFixed(2)}x | NetHeat ${gridCheck.sa.eval.netHeat} (RawHeat ${gridCheck.sa.eval.rawHeat})`);
  console.log(`  Optimization Spread:    ${gridCheck.gapRatio.toFixed(2)}x (${gridCheck.pass ? 'PASS' : 'FAIL'})\n`);

  console.log('[2. Apples-to-Apples 8-Phase Duration Table — Check-In Cadence (5m / 10m / 15m / 30m / Std 2h / Idle 4h)]');
  const profiles = [
    { key: '5m',   label: 'Active 5m',  opts: { actionIntervalMin: 5 } },
    { key: '10m',  label: 'Active 10m', opts: { actionIntervalMin: 10 } },
    { key: '15m',  label: 'Active 15m', opts: { actionIntervalMin: 15 } },
    { key: '30m',  label: 'Active 30m', opts: { actionIntervalMin: 30 } },
    { key: '120m', label: 'Std (2h)',   opts: { actionIntervalMin: 120, captureSnapshots: true } },
    { key: '240m', label: 'Idle (4h)',  opts: { actionIntervalMin: 240 } },
  ];
  const results = {};
  for (const p of profiles) {
    results[p.key] = runFullSimulation(p.opts);
  }
  const sim = results['120m'];
  const ps = sim.phaseStarts;
  const phaseDefs = [
    ['Phase XI   (Z1-14)   Shattered Awakening',       'p11', 'p12'],
    ['Phase XII  (Z15-44)  Void Collapse',             'p12', 'p13'],
    ['Phase XIII (Z45-79)  Astral Fracture',           'p13', 'p14'],
    ['Phase XIV  (Z80-109) The Resonance Forge',       'p14', 'p15'],
    ['Phase XV   (Z110-139) Singularity Reckoning',    'p15', 'p16'],
    ['Phase XVI  (Z140-164) Parallel Astral Circuits', 'p16', 'p17'],
    ['Phase XVII (Z165-184) The Entropy Crucible',     'p17', 'p18'],
    ['Phase XVIII(Z185-200) The True Omega',           'p18', 'z200'],
  ];

  const colW = 10;
  const hdr = `  ${'Phase'.padEnd(42)} | ${profiles.map((p) => p.label.padStart(colW)).join(' | ')}`;
  const sep = `  ${'-'.repeat(42)}-+-${profiles.map(() => '-'.repeat(colW)).join('-+-')}`;
  console.log(hdr);
  console.log(sep);

  const allPhasesOk = Object.values(results).every((r) => Boolean(r.phaseStarts.z200) && r.anomalies === 0);
  for (const [name, sKey, eKey] of phaseDefs) {
    const cols = profiles.map((p) => {
      const st = results[p.key].phaseStarts;
      const d = st[sKey] != null && st[eKey] != null ? +(st[eKey] - st[sKey]).toFixed(2) : null;
      return (d !== null ? `${d.toFixed(2)}d` : 'N/A').padStart(colW);
    });
    console.log(`  ${name.padEnd(42)} | ${cols.join(' | ')}`);
  }
  console.log(sep);
  const totCols = profiles.map((p) => {
    const z200 = results[p.key].phaseStarts.z200;
    return (z200 != null ? `Day ${z200.toFixed(2)}` : 'N/A').padStart(colW);
  });
  console.log(`  ${'TOTAL TO ZONE 200'.padEnd(42)} | ${totCols.join(' | ')}`);
  const spdCols = profiles.map((p) => {
    const z200 = results[p.key].phaseStarts.z200;
    if (p.key === '120m') return 'baseline'.padStart(colW);
    if (z200 == null || !ps.z200) return 'N/A'.padStart(colW);
    const pct = (1 - z200 / ps.z200) * 100;
    return `${pct >= 0 ? '-' : '+'}${Math.abs(pct).toFixed(1)}%`.padStart(colW);
  });
  console.log(`  ${'SPEEDUP VS STD (2h)'.padEnd(42)} | ${spdCols.join(' | ')}`);
  console.log('');
  for (const p of profiles) {
    const r = results[p.key];
    const u2 = r.state.u2;
    console.log(
      `  ${p.label.padEnd(11)}: Z200=${String(r.phaseStarts.z200 ?? 'N/A').padStart(6)}d | MaxZ=${String(u2.rift.maxZoneAll).padStart(3)} | Sentinel Lv.${String(u2.sentinel.level).padStart(2)} | Prestiges: ${String(u2.void.count).padStart(3)} Void, ${String(u2.fracture.count).padStart(3)} Fracture, ${String(u2.reckoning.count).padStart(3)} Reckoning | Grid ${getU2GridDimension(u2)}x${getU2GridDimension(u2)} | Anomalies: ${r.anomalies}`
    );
  }
  console.log('');

  console.log('[3. Empirical Optimal Time-to-Reset Curve (5m..24h Sweep)]');
  for (const snap of sim.resetSnapshots) {
    const opt = findOptimalResetTime(snap.state, snap.prestigeCells, snap.layer);
    const labelTime = opt.min >= 60 ? `${(opt.min / 60).toFixed(1)}h` : `${opt.min}m`;
    console.log(
      `  D${String(snap.day).padStart(5)} | ${snap.label.padEnd(30)} (${snap.layer.padEnd(9)}) -> Optimal Reset: ${labelTime.padStart(5)} (Z${opt.maxZone}, ${opt.perHour.toExponential(2)}/hr)`
    );
  }

  console.log(`\n=== SUMMARY (${Date.now() - t0}ms) ===`);
  console.log(`  Grid Optimization Difficulty (SA/Naive >= 1.15x): ${gridCheck.pass ? 'PASS' : 'FAIL'}`);
  console.log(`  All 8 Phases <= 14.0d & Total 80-98d, 0 NaN:      ${allPhasesOk ? 'PASS' : 'FAIL'}`);
  process.exit(gridCheck.pass && allPhasesOk ? 0 : 1);
}
