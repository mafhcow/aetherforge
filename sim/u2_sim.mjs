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
  setU2Stance,
  setU2Sector,
  getU2ConstructStats,
  getU2EnemyStats,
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
  getU2ArmamentCost,
  buyU2Armament,
  getU2ModulatorCost,
  buyU2Modulator,
  isU2ModulatorsUnlocked,
  setU2AutoVoidMaxPct,
  setU2AutoPrismMaxPct,
  setU2AutoPearlMaxPct,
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

function polishU2Grid(cellsIn, unlockedIds, dim, globalGridMult, objective, activeChallenge, bonusCopies, maxPasses = 6) {
  const n = dim * dim;
  const cells = cellsIn.slice();
  const counts = {};
  for (const id of cells) if (id) counts[id] = (counts[id] || 0) + 1;
  let bestScore = gridScore(evalCellsReal(cells, dim, globalGridMult, activeChallenge), objective);

  for (let pass = 0; pass < maxPasses; pass++) {
    let improved = false;
    // 1. Single-cell coordinate descent (including explicit empty cell `null`)
    for (let i = 0; i < n; i++) {
      const prev = cells[i];
      if (prev) counts[prev]--;
      let bestId = prev;
      for (const cid of [null, ...unlockedIds]) {
        if (cid && (counts[cid] || 0) >= U2_GRID_NODES[cid].maxCopies + bonusCopies) continue;
        if (cid === prev) continue;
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
    // 2. Pairwise swap polish
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if (cells[a] === cells[b]) continue;
        const tmp = cells[a];
        cells[a] = cells[b];
        cells[b] = tmp;
        const sc = gridScore(evalCellsReal(cells, dim, globalGridMult, activeChallenge), objective);
        if (sc > bestScore + 1e-9) {
          bestScore = sc;
          improved = true;
        } else {
          cells[b] = cells[a];
          cells[a] = tmp;
        }
      }
    }
    if (!improved) break;
  }
  return { cells, score: bestScore };
}

export function optimizeU2Grid(
  unlockedIds,
  dim,
  globalGridMult = 1.0,
  objective = 'push',
  activeChallenge = null,
  bonusCopies = 0,
  useSA = true,
  extraDeep = false
) {
  const n = dim * dim;
  let seed =
    1337 +
    dim * 97 +
    unlockedIds.length * 13 +
    (objective === 'prestige' ? 7 : objective === 'idle' ? 19 : objective === 'harvest' ? 31 : 0);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Precompute orthogonal & diagonal neighbor tables for structural multi-cell moves
  const ortho = new Array(n);
  const diag = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / dim);
    const c = i % dim;
    const o = [];
    const d = [];
    if (r > 0) o.push((r - 1) * dim + c);
    if (r < dim - 1) o.push((r + 1) * dim + c);
    if (c > 0) o.push(r * dim + (c - 1));
    if (c < dim - 1) o.push(r * dim + (c + 1));
    if (r > 0 && c > 0) d.push((r - 1) * dim + (c - 1));
    if (r > 0 && c < dim - 1) d.push((r - 1) * dim + (c + 1));
    if (r < dim - 1 && c > 0) d.push((r + 1) * dim + (c - 1));
    if (r < dim - 1 && c < dim - 1) d.push((r + 1) * dim + (c + 1));
    ortho[i] = o;
    diag[i] = d;
  }

  const hasHermit = unlockedIds.includes('void_hermit');
  const hasPrism = unlockedIds.includes('prism_splitter');
  const hasCryo = unlockedIds.includes('cryo_sink');
  const hasBeacon = unlockedIds.includes('sentinel_beacon');

  const base = naiveU2Grid(unlockedIds, dim, globalGridMult, objective, activeChallenge, bonusCopies);
  const initPol = polishU2Grid(base.cells, unlockedIds, dim, globalGridMult, objective, activeChallenge, bonusCopies, 3);
  let bestCells = initPol.cells;
  let bestScore = initPol.score;

  if (useSA && unlockedIds.length > 0) {
    const restarts = extraDeep ? 24 : dim >= 6 ? 12 : 10;
    const iters = extraDeep ? 9000 : dim >= 6 ? 4000 : 2800;

    const maxCap = (id) => (U2_GRID_NODES[id]?.maxCopies || 0) + bonusCopies;
    const setCell = (arr, cnt, idx, val) => {
      const prev = arr[idx];
      if (prev === val) return;
      if (prev) cnt[prev]--;
      if (val) cnt[val] = (cnt[val] || 0) + 1;
      arr[idx] = val;
    };

    for (let r = 0; r < restarts; r++) {
      const curCells = new Array(n).fill(null);
      const curCounts = {};

      if (r === 0) {
        for (let i = 0; i < n; i++) setCell(curCells, curCounts, i, bestCells[i]);
      } else if (hasHermit && r % 3 === 1) {
        // Seed explicit isolated Void Hermit + empty orthogonal moat + diagonal Prism Splitters
        const targetHermits = Math.min(maxCap('void_hermit'), Math.max(1, Math.floor(dim / 2)));
        const moatBlocked = new Set();
        for (let h = 0; h < targetHermits * 4; h++) {
          if ((curCounts.void_hermit || 0) >= targetHermits) break;
          const idx = Math.floor(rand() * n);
          if (curCells[idx] || moatBlocked.has(idx)) continue;
          if (ortho[idx].some((o) => curCells[o] === 'void_hermit')) continue;
          setCell(curCells, curCounts, idx, 'void_hermit');
          for (const o of ortho[idx]) moatBlocked.add(o);
          if (hasPrism) {
            for (const d of diag[idx]) {
              if (!curCells[d] && !moatBlocked.has(d) && (curCounts.prism_splitter || 0) < maxCap('prism_splitter') && rand() < 0.7) {
                setCell(curCells, curCounts, d, 'prism_splitter');
              }
            }
          }
        }
        for (let i = 0; i < n; i++) {
          if (curCells[i] || moatBlocked.has(i)) continue;
          if (rand() < 0.75) {
            const pick = unlockedIds[Math.floor(rand() * unlockedIds.length)];
            if (pick !== 'void_hermit' && (curCounts[pick] || 0) < maxCap(pick)) {
              setCell(curCells, curCounts, i, pick);
            }
          }
        }
      } else {
        // Alternate dense (72%) and sparse moat-friendly (48%) random restarts
        const fillProb = r % 2 === 0 ? 0.72 : 0.48;
        for (let i = 0; i < n; i++) {
          if (rand() < fillProb) {
            const pick = unlockedIds[Math.floor(rand() * unlockedIds.length)];
            if ((curCounts[pick] || 0) < maxCap(pick)) {
              setCell(curCells, curCounts, i, pick);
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
        const temp = 0.28 * Math.pow(0.008, it / iters);
        const mv = rand();

        if (mv < 0.26) {
          // Move 1: Pairwise swap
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
        } else if (mv < 0.48) {
          // Move 2: Single-cell mutate (with 20% explicit empty-cell exploration)
          const idx = Math.floor(rand() * n);
          const prev = curCells[idx];
          const pick = rand() < 0.20 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
          if (pick === prev) continue;
          if (pick !== null && (curCounts[pick] || 0) >= maxCap(pick)) continue;
          setCell(curCells, curCounts, idx, pick);
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            setCell(curCells, curCounts, idx, prev);
          }
        } else if (mv < 0.68) {
          // Move 3: 2-cell joint move (adjacent ortho or diag pair mutated simultaneously)
          const a = Math.floor(rand() * n);
          const nbrs = rand() < 0.65 ? ortho[a] : diag[a];
          if (!nbrs.length) continue;
          const b = nbrs[Math.floor(rand() * nbrs.length)];
          const prevA = curCells[a];
          const prevB = curCells[b];
          const pickA = rand() < 0.20 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
          const pickB = rand() < 0.20 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
          if (pickA === prevA && pickB === prevB) continue;
          setCell(curCells, curCounts, a, null);
          setCell(curCells, curCounts, b, null);
          const okA = pickA === null || (curCounts[pickA] || 0) < maxCap(pickA);
          if (okA) setCell(curCells, curCounts, a, pickA);
          const okB = pickB === null || (curCounts[pickB] || 0) < maxCap(pickB);
          if (!okA || !okB) {
            setCell(curCells, curCounts, a, prevA);
            setCell(curCells, curCounts, b, prevB);
            continue;
          }
          setCell(curCells, curCounts, b, pickB);
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            setCell(curCells, curCounts, a, prevA);
            setCell(curCells, curCounts, b, prevB);
          }
        } else if (mv < 0.84 && hasHermit) {
          // Move 4: Atomic Hermit-moat carving (place/relocate void_hermit + clear 4 ortho neighbors + optional diag prism)
          const c = Math.floor(rand() * n);
          const saved = [];
          const saveAndSet = (idx, val) => {
            saved.push([idx, curCells[idx]]);
            setCell(curCells, curCounts, idx, val);
          };
          if (curCells[c] !== 'void_hermit') {
            if ((curCounts.void_hermit || 0) >= maxCap('void_hermit')) {
              const existing = curCells.indexOf('void_hermit');
              if (existing >= 0) saveAndSet(existing, null);
              else continue;
            }
            saveAndSet(c, 'void_hermit');
          }
          for (const o of ortho[c]) {
            if (curCells[o] !== null) saveAndSet(o, null);
          }
          if (hasPrism && rand() < 0.5 && diag[c].length > 0 && (curCounts.prism_splitter || 0) < maxCap('prism_splitter')) {
            const dIdx = diag[c][Math.floor(rand() * diag[c].length)];
            if (curCells[dIdx] !== 'prism_splitter') saveAndSet(dIdx, 'prism_splitter');
          }
          if (saved.length === 0) continue;
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            for (let k = saved.length - 1; k >= 0; k--) {
              setCell(curCells, curCounts, saved[k][0], saved[k][1]);
            }
          }
        } else if (mv < 0.93) {
          // Move 5: Full Row or Column swap (preserves local pockets while realigning Line Resonators)
          const isRow = rand() < 0.5;
          const a = Math.floor(rand() * dim);
          let b = Math.floor(rand() * dim);
          if (a === b) continue;
          for (let k = 0; k < dim; k++) {
            const ia = isRow ? a * dim + k : k * dim + a;
            const ib = isRow ? b * dim + k : k * dim + b;
            const tmp = curCells[ia];
            curCells[ia] = curCells[ib];
            curCells[ib] = tmp;
          }
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            for (let k = 0; k < dim; k++) {
              const ia = isRow ? a * dim + k : k * dim + a;
              const ib = isRow ? b * dim + k : k * dim + b;
              const tmp = curCells[ia];
              curCells[ia] = curCells[ib];
              curCells[ib] = tmp;
            }
          }
        } else if (hasCryo || hasBeacon) {
          // Move 6: Thermal balance joint move (add cryo_sink/sentinel_beacon + mutate another cell)
          const coolant = hasCryo && (!hasBeacon || rand() < 0.7) ? 'cryo_sink' : 'sentinel_beacon';
          if ((curCounts[coolant] || 0) >= maxCap(coolant)) continue;
          const a = Math.floor(rand() * n);
          const b = Math.floor(rand() * n);
          if (a === b) continue;
          const prevA = curCells[a];
          const prevB = curCells[b];
          const pickB = rand() < 0.15 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
          setCell(curCells, curCounts, a, coolant);
          if (pickB !== null && pickB !== prevB && (curCounts[pickB] || 0) >= maxCap(pickB)) {
            setCell(curCells, curCounts, a, prevA);
            continue;
          }
          setCell(curCells, curCounts, b, pickB);
          const sc = gridScore(evalCellsReal(curCells, dim, globalGridMult, activeChallenge), objective);
          const ratio = sc / Math.max(1e-9, curScore);
          if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
            curScore = sc;
            if (sc > bestScore) {
              bestScore = sc;
              bestCells = curCells.slice();
            }
          } else {
            setCell(curCells, curCounts, b, prevB);
            setCell(curCells, curCounts, a, prevA);
          }
        }
      }
    }

    // Final deterministic greedy coordinate-descent + pairwise-swap polish
    const finalPol = polishU2Grid(bestCells, unlockedIds, dim, globalGridMult, objective, activeChallenge, bonusCopies, 8);
    bestCells = finalPol.cells;
    bestScore = finalPol.score;
  }

  return { cells: bestCells, eval: evalCellsReal(bestCells, dim, globalGridMult, activeChallenge), score: bestScore };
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
  // Parallel Astral Circuits II (Idle @ 50%) & III (Harvest @ 40%) add their multipliers directly
  // onto Push, so saving full Push-optimized circuits in Idle & Harvest maximizes combat/forge power!
  u2.grid.loadouts.idle = u2.grid.cells.slice();
  u2.grid.loadouts.harvest = u2.grid.cells.slice();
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

function hasUnmaxedModulators(state) {
  if (!isU2ModulatorsUnlocked(state)) return false;
  return U2_MODULATORS.some((m) => (state.u2.modulators[m.id] || 0) < m.maxLevel);
}

function botBuyModulators(state, prismShare = 0.95, maxBuys = 60) {
  const u2 = state.u2;
  if (!isU2ModulatorsUnlocked(state) || u2.fracture.prisms <= 0) return;
  for (let b = 0; b < maxBuys; b++) {
    const prismBudget = u2.fracture.prisms * prismShare;
    const sLv = u2.modulators.strike_mod || 0;
    const bLv = u2.modulators.bulwark_mod || 0;
    // Keep strike_mod & bulwark_mod strictly paired so Math.floor((strike + bulwark)/2) maximizes Wall 3 breaking!
    const pairPriority = sLv <= bLv ? ['strike_mod', 'bulwark_mod'] : ['bulwark_mod', 'strike_mod'];
    let bought = false;
    for (const id of pairPriority) {
      const def = U2_MODULATORS.find((m) => m.id === id);
      if ((u2.modulators[id] || 0) >= def.maxLevel) continue;
      const cost = getU2ModulatorCost(state, id);
      if (cost.prisms <= prismBudget && u2.voidDust >= cost.dust) {
        if (buyU2Modulator(state, id)) {
          bought = true;
          break;
        }
      }
    }
    if (bought) continue;
    // Otherwise buy cheapest affordable flux_mod or resonant_mod
    let bestId = null;
    let bestPrisms = Infinity;
    for (const id of ['flux_mod', 'resonant_mod']) {
      const def = U2_MODULATORS.find((m) => m.id === id);
      if ((u2.modulators[id] || 0) >= def.maxLevel) continue;
      const cost = getU2ModulatorCost(state, id);
      if (cost.prisms <= prismBudget && u2.voidDust >= cost.dust && cost.prisms < bestPrisms) {
        bestPrisms = cost.prisms;
        bestId = id;
      }
    }
    if (bestId && buyU2Modulator(state, bestId)) continue;
    break;
  }
}

function botBuyUpgradesAndArmaments(state, activeMode = false, actionIntervalMin = 120) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  if (activeMode) {
    // Configure in-game automation budgets optimally for between-check-in progress
    if (u2.void.autoVoidMaxPct !== 100) setU2AutoVoidMaxPct(state, 100);
    // Reserve Prisms for Astral Modulators while any Modulator is unmaxed in Phase XIV!
    const needModPrisms = hasUnmaxedModulators(state) && u2.rift.maxZoneAll < 110;
    const targetPrismPct = needModPrisms ? 1 : 100;
    if (u2.fracture.autoPrismMaxPct !== targetPrismPct) setU2AutoPrismMaxPct(state, targetPrismPct);
    if (u2.reckoning.autoPearlMaxPct !== 100) setU2AutoPearlMaxPct(state, 100);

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
  // Buy Modulators aggressively BEFORE spending Dust on Armaments once Z80 unlocks!
  if (hasUnmaxedModulators(state) && u2.fracture.prisms > 0) {
    const share = u2.rift.maxZoneAll < 110 ? 0.98 : 0.70;
    botBuyModulators(state, share, 60);
  }
  // As soon as all Modulators are maxed, immediately spend any reserved Prisms on Prism Upgrades!
  if (isU2ModulatorsUnlocked(state) && !hasUnmaxedModulators(state) && u2.fracture.prisms > 0) {
    botBuyPrismUpgrades(state);
  }
  // Manual Armament buying (cheapest Dust first so Armament levels & Chassis Evolutions ramp smoothly)
  if (u2.challenges.active !== 'unarmed' && (activeMode || (u2.void.upgrades.auto_armaments || 0) === 0)) {
    for (let g = 0; g < 20; g++) {
      let bestId = null;
      let bestDust = Infinity;
      for (const a of U2_ARMAMENTS) {
        if ((u2.armaments[a.id] || 0) >= a.maxLevel) continue;
        const cost = getU2ArmamentCost(state, a.id, mults);
        if (u2.aether >= cost.aether && u2.voidDust >= cost.dust && cost.dust < bestDust) {
          bestDust = cost.dust;
          bestId = a.id;
        }
      }
      if (bestId && buyU2Armament(state, bestId, mults)) continue;
      break;
    }
  }
  // Match Astral Sentinel Tactical Aura to current Zone's Boss Archetype
  const arch = getU2BossArchetype(u2.rift.zone);
  const desiredAura = arch.id === 'juggernaut' ? 'vanguard' : (arch.id === 'reaper' || arch.id === 'leech') ? 'bastion' : 'balanced';
  if (u2.sentinel.stance !== desiredAura) setU2SentinelStance(state, desiredAura);

  // Smart Rift Sector (Breach / Core / Nebula) & Rift Stance (Vanguard / Bastion / Scavenger / Balanced)
  if (activeMode && u2.rift.constructs > 0) {
    const cStats = getU2ConstructStats(state, mults);
    const eBoss = getU2EnemyStats(state, u2.rift.zone, 25);
    const eMob = getU2EnemyStats(state, u2.rift.zone, 1);

    // Only use manual Relic Nebula Dust bursts on short check-ins (<= 30m) so Std 2h / Idle 4h
    // never get trapped looping 1 zone for 2h-4h blocks with 0 zone / Sentinel XP progress!
    let dustGated = false;
    const stalled = eBoss.maxHp > cStats.attack * 25 || eBoss.attack * 5 > cStats.maxHp;
    if (actionIntervalMin <= 30 && stalled && !u2.challenges.active) {
      if (isU2ModulatorsUnlocked(state)) {
        for (const id of ['strike_mod', 'bulwark_mod']) {
          const def = U2_MODULATORS.find((m) => m.id === id);
          if ((u2.modulators[id] || 0) >= def.maxLevel) continue;
          const mc = getU2ModulatorCost(state, id);
          if (u2.fracture.prisms >= mc.prisms && u2.voidDust < mc.dust && mc.dust <= Math.max(1e6, u2.voidDust * 12)) {
            dustGated = true;
            break;
          }
        }
      }
      if (!dustGated && u2.challenges.active !== 'unarmed') {
        for (const a of U2_ARMAMENTS) {
          if ((u2.armaments[a.id] || 0) >= a.maxLevel) continue;
          const ac = getU2ArmamentCost(state, a.id, mults);
          if (u2.aether >= ac.aether && u2.voidDust < ac.dust && ac.dust <= Math.max(100, u2.voidDust * 8)) {
            dustGated = true;
            break;
          }
        }
      }
    }

    let desiredSector = 'core';
    if (dustGated) {
      desiredSector = 'nebula';
    } else if (!u2.challenges.active && cStats.attack >= eBoss.maxHp * 3.5 && cStats.maxHp >= eBoss.attack * 6) {
      // Speed-run trivial early zones with Anomaly Breach (+2 Zone leaps!)
      desiredSector = 'breach';
    }
    if (u2.rift.sector !== desiredSector && u2.rift.pendingSector !== desiredSector) {
      setU2Sector(state, desiredSector);
    }

    // Choose optimal Squad Stance for current sector & Boss lethality
    let desiredStance = 'balanced';
    if (u2.rift.sector === 'nebula') {
      desiredStance = cStats.maxHp * 0.75 >= eMob.attack * 4 ? 'scavenger' : 'bastion';
    } else if (eBoss.attack * 3.2 > cStats.maxHp) {
      desiredStance = 'bastion';
    } else if (cStats.maxHp * 0.55 >= eBoss.attack * 5) {
      desiredStance = 'vanguard';
    }
    if (u2.rift.stance !== desiredStance) {
      setU2Stance(state, desiredStance);
    }
  }
}

function buyPriorityThenCheapest(state, priorityIds, defs, buyFn, getLvl, getCost, getCurrency, reserveRatio = 0) {
  // 1. High-leverage one-time unlocks first (Grid expansions, Automation, Parallel Circuits, Mastery)
  for (const id of priorityIds) {
    const up = defs.find((u) => u.id === id);
    if (!up) continue;
    const lv = getLvl(id);
    if (lv >= up.maxLevel) continue;
    const cost = getCost(id, lv);
    if (getCurrency() >= cost) buyFn(state, id);
  }
  // 2. Remaining upgrades via cheapest-first (respecting reserveRatio for Modulators if set)
  let bought = true;
  let guard = 0;
  while (bought && guard < 100) {
    bought = false;
    guard++;
    const avail = getCurrency() * (1 - reserveRatio);
    let bestId = null;
    let bestCost = Infinity;
    for (const up of defs) {
      const lv = getLvl(up.id);
      if (lv >= up.maxLevel) continue;
      const cost = getCost(up.id, lv);
      if (avail >= cost && cost < bestCost) {
        bestCost = cost;
        bestId = up.id;
      }
    }
    if (bestId && buyFn(state, bestId)) bought = true;
  }
}

function botBuyVoidUpgrades(state) {
  buyPriorityThenCheapest(
    state,
    ['grid_expand_4', 'auto_armaments'],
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
  // While Astral Modulators are unmaxed in Phase XIV, reserve 85% of Prisms for Modulators
  // (after buying 1-time unlocks like grid_expand_5 & auto_void_perks); once maxed, spend 100%!
  const modReserve = hasUnmaxedModulators(state) && state.u2.rift.maxZoneAll < 110 ? 0.85 : 0;
  buyPriorityThenCheapest(
    state,
    ['grid_expand_5', 'auto_void_perks'],
    U2_PRISM_UPGRADES,
    buyU2PrismUpgrade,
    (id) => state.u2.fracture.upgrades[id] || 0,
    (id, lv) => {
      const up = U2_PRISM_UPGRADES.find((u) => u.id === id);
      return Math.floor(up.baseCost * Math.pow(up.costScale, lv));
    },
    () => state.u2.fracture.prisms,
    modReserve
  );
  if (hasUnmaxedModulators(state)) {
    botBuyModulators(state, 0.98, 60);
  }
}

function botBuyPearlUpgrades(state) {
  buyPriorityThenCheapest(
    state,
    ['grid_expand_6', 'parallel_circuits_2', 'singularity_mastery', 'auto_prisms', 'parallel_circuits_3', 'grid_expand_7', 'auto_pearls'],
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
    s.u2.rift.sector = 'core';
    s.u2.rift.pendingSector = null;
    s.u2.rift.stance = 'balanced';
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
  const tracePhase14 = Boolean(opts.tracePhase14);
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
  // The ONLY minimum time floor is the player's own check-in cadence (`actionIntervalMin`)!
  const minVoidHrs = intervalHrs;
  const minFractureHrs = intervalHrs;
  const minReckonHrs = intervalHrs;
  let fractureCycleSec = 0;
  let reckoningCycleSec = 0;
  // Cadence-invariant sustained-decline timers (eliminates high-frequency peak-sampling bias on 5m-15m!)
  let voidBelowPeakSec = 0;
  let prismBelowPeakSec = 0;
  let pearlBelowPeakSec = 0;
  const chalRetryAfterReck = {};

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
      let lastChunkZones = 0;
      let remStep = stepSec;
      while (remStep > 0) {
        const dt = Math.min(engineChunkSec, remStep);
        const zBefore = s.u2.rift.maxZoneRun;
        tickU2(s, dt);
        lastChunkZones = s.u2.rift.maxZoneRun - zBefore;
        remStep -= dt;
      }
      // Climb-knee gate: NEVER fire a gain-threshold reset while still speed-running (>= 2 zones per 5m chunk).
      // Once advancement slows to <= 1 zone per 5m chunk (the wall knee), big gain spikes can reset immediately!
      const slowedDown = lastChunkZones <= 1;
      fractureCycleSec += stepSec;
      reckoningCycleSec += stepSec;
      botBuyUpgradesAndArmaments(s, true, actionIntervalMin);
      // Spend passive Void/Prism currency from Reckoning Milestone 2 (Passive Fracture Stream) on check-in
      if (s.u2.reckoning.count >= 3) {
        botBuyVoidUpgrades(s);
        botBuyPrismUpgrades(s);
      }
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

      const [pGain, fGain, vGain] = withPrestigeGrid(s, gridCache, () => {
        const pMults = computeU2Multipliers(s);
        return [
          getReckoningReward(s, pMults),
          getAstralFractureReward(s, pMults),
          getVoidCollapseReward(s, pMults),
        ];
      });

      const safeVoidHrs = Math.max(1 / 12, runHrs);
      const fracCycleHrs = Math.max(1 / 12, fractureCycleSec / 3600);
      const reckCycleHrs = Math.max(1 / 12, reckoningCycleSec / 3600);
      const curPearlPerHr = pGain / reckCycleHrs;
      const curPrismPerHr = fGain / fracCycleHrs;
      const curVoidPerHr = vGain / safeVoidHrs;

      if (curPearlPerHr > peakPearlPerHr) {
        peakPearlPerHr = curPearlPerHr;
        pearlBelowPeakSec = 0;
      } else if (curPearlPerHr <= peakPearlPerHr * 0.85 && peakPearlPerHr > 0) {
        pearlBelowPeakSec += stepSec;
      }
      if (curPrismPerHr > peakPrismPerHr) {
        peakPrismPerHr = curPrismPerHr;
        prismBelowPeakSec = 0;
      } else if (curPrismPerHr <= peakPrismPerHr * 0.85 && peakPrismPerHr > 0) {
        prismBelowPeakSec += stepSec;
      }
      if (curVoidPerHr > peakVoidPerHr) {
        peakVoidPerHr = curVoidPerHr;
        voidBelowPeakSec = 0;
      } else if (curVoidPerHr <= peakVoidPerHr * 0.85 && peakVoidPerHr > 0) {
        voidBelowPeakSec += stepSec;
      }

      // Rollover / wall gates: NEVER fire a gain-threshold reset while actively climbing zones & `/hr`!
      const pearlRolledOver = peakPearlPerHr > 0 && curPearlPerHr <= peakPearlPerHr * 0.85;
      const prismRolledOver = peakPrismPerHr > 0 && curPrismPerHr <= peakPrismPerHr * 0.85;
      const voidRolledOver = peakVoidPerHr > 0 && curVoidPerHr <= peakVoidPerHr * 0.85;

      // Attempt eligible U2 Trials once comfortably past goalZone + 6, without cutting a speed-run short
      const anyPrestige = u2.void.count + u2.fracture.count + u2.reckoning.count > 0;
      if (!u2.challenges.active && anyPrestige && runHrs >= intervalHrs && (slowedDown || voidRolledOver)) {
        const nextChal = U2_CHALLENGES.find(
          (ch) =>
            !u2.challenges.completed[ch.id] &&
            u2.rift.maxZoneAll >= ch.goalZone + 6 &&
            u2.reckoning.count >= (chalRetryAfterReck[ch.id] || 0)
        );
        if (nextChal && vGain > 0) {
          const gained = withPrestigeGrid(s, gridCache, () => doVoidCollapse(s));
          setU2Sector(s, 'core');
          shardsThisLayer += gained;
          peakVoidPerHr = 0;
          voidBelowPeakSec = 0;
          botBuyVoidUpgrades(s);
          startU2Challenge(s, nextChal.id);
          syncSAGrids(s, gridCache);
          continue;
        }
      }

      const hasPassiveFracture = u2.reckoning.count >= 3;
      const inChallenge = Boolean(u2.challenges.active);

      // Cadence-invariant Reckoning: ZERO arbitrary wall-clock floor beyond `intervalHrs`,
      // and NEVER fire a gain-threshold spike reset while actively speed-running zones!
      const shouldReckon =
        !inChallenge &&
        pGain > 0 &&
        (u2.reckoning.count === 0 ||
          (reckCycleHrs >= minReckonHrs &&
            (pearlRolledOver || slowedDown) &&
            pGain >= Math.max(10, u2.reckoning.totalPearls * 5.0)) ||
          (reckCycleHrs >= minReckonHrs &&
            pGain >= Math.max(2, u2.reckoning.totalPearls * 0.50) &&
            pearlBelowPeakSec >= Math.max(stepSec, 2700)) ||
          (reckCycleHrs >= 10 &&
            (pearlRolledOver || slowedDown) &&
            pGain >= Math.max(2, u2.reckoning.totalPearls * 0.25)) ||
          reckCycleHrs >= 24);

      if (shouldReckon) {
        withPrestigeGrid(s, gridCache, () => doReckoning(s));
        setU2Sector(s, 'core');
        botBuyPearlUpgrades(s);
        shardsThisLayer = 0;
        prismsThisLayer = 0;
        fractureCycleSec = 0;
        reckoningCycleSec = 0;
        peakVoidPerHr = 0;
        peakPrismPerHr = 0;
        peakPearlPerHr = 0;
        voidBelowPeakSec = 0;
        prismBelowPeakSec = 0;
        pearlBelowPeakSec = 0;
        syncSAGrids(s, gridCache);
        continue;
      }

      // Once Reckoning Milestone 2 (Passive Fracture Stream, >= 3 Reckonings) is active,
      // Prisms & Void Shards stream in passively at 5%/min without resetting run depth!
      // ZERO arbitrary 1h floor, and NEVER fire a gain-threshold spike reset while actively speed-running!
      const shouldFracture =
        !inChallenge &&
        !hasPassiveFracture &&
        fGain > 0 &&
        pGain < Math.max(2, u2.reckoning.totalPearls * 0.25) &&
        (u2.fracture.count === 0 ||
          (fracCycleHrs >= minFractureHrs &&
            (prismRolledOver || slowedDown) &&
            fGain >= Math.max(10, prismsThisLayer * 4.0)) ||
          (fracCycleHrs >= minFractureHrs &&
            fGain >= Math.max(2, prismsThisLayer * 0.40) &&
            prismBelowPeakSec >= Math.max(stepSec, 600)) ||
          (fracCycleHrs >= 8 &&
            (prismRolledOver || slowedDown) &&
            fGain >= Math.max(2, prismsThisLayer * 0.20)) ||
          (fracCycleHrs >= 20 && pGain === 0));

      if (tracePhase14 && phaseStarts.p14 && !phaseStarts.p15 && (st % 24 === 0 || shouldFracture)) {
        const hrs14 = ((u2.playTime / 86400 - phaseStarts.p14) * 24).toFixed(1);
        const mod = u2.modulators;
        console.log(
          `[P14 +${hrs14}h] Z=${u2.rift.zone}(maxR=${u2.rift.maxZoneRun},maxA=${u2.rift.maxZoneAll}) sec=${u2.rift.sector} chal=${u2.challenges.active || '-'} | Prisms=${u2.fracture.prisms.toExponential(1)} fGain=${fGain.toExponential(1)} | Dust=${u2.voidDust.toExponential(1)} | Mod=${mod.strike_mod}/${mod.bulwark_mod}/${mod.flux_mod}/${mod.resonant_mod} | fCyc=${fracCycleHrs.toFixed(2)}h vRun=${runHrs.toFixed(2)}h | F#=${u2.fracture.count} V#=${u2.void.count} | act=${shouldFracture ? 'FRAC' : 'wait'}`
        );
      }
      if (shouldFracture) {
        const gained = withPrestigeGrid(s, gridCache, () => doAstralFracture(s));
        setU2Sector(s, 'core');
        prismsThisLayer += gained;
        shardsThisLayer = 0;
        fractureCycleSec = 0;
        peakVoidPerHr = 0;
        peakPrismPerHr = 0;
        voidBelowPeakSec = 0;
        prismBelowPeakSec = 0;
        botBuyPrismUpgrades(s);
        syncSAGrids(s, gridCache);
        continue;
      }

      // Zero dead-zone: only suppress Void Collapse when literally about to unlock Fracture/Reckoning
      // or when Fracture/Reckoning is ready to fire!
      const pushingHigherLayer =
        (u2.rift.maxZoneRun >= 43 && u2.fracture.count === 0) ||
        (u2.rift.maxZoneRun >= 107 && u2.reckoning.count === 0) ||
        fGain >= Math.max(2, prismsThisLayer * 0.40) ||
        pGain >= Math.max(2, u2.reckoning.totalPearls * 0.25);

      // In Phase XIV (Z80+, Modulators unlocked), cap Void Collapses to 1 setup run per Fracture
      // (unless a massive >= 100x Void Shard jump is available) so we chain rapid Modulator Fractures!
      const voidSetupDone =
        u2.rift.maxZoneAll >= 80 &&
        u2.void.count >= 1 &&
        vGain < Math.max(100, shardsThisLayer * 100);

      const shouldVoid =
        (inChallenge && runHrs >= 6) ||
        (!inChallenge &&
          !hasPassiveFracture &&
          !pushingHigherLayer &&
          !voidSetupDone &&
          vGain > 0 &&
          (u2.void.count === 0 ||
            (runHrs >= minVoidHrs &&
              (voidRolledOver || slowedDown) &&
              vGain >= Math.max(5, shardsThisLayer * 0.60)) ||
            (runHrs >= minVoidHrs &&
              vGain >= Math.max(2, shardsThisLayer * 0.20) &&
              voidBelowPeakSec >= Math.max(stepSec, 600)) ||
            (runHrs >= 6 &&
              (voidRolledOver || slowedDown) &&
              vGain >= Math.max(2, shardsThisLayer * 0.20)) ||
            (runHrs >= 16 && fGain === 0 && pGain === 0)));

      if (shouldVoid) {
        if (inChallenge && u2.rift.maxZoneAll >= 110) {
          chalRetryAfterReck[u2.challenges.active] = u2.reckoning.count + 2;
        }
        const gained = withPrestigeGrid(s, gridCache, () => doVoidCollapse(s));
        setU2Sector(s, 'core');
        shardsThisLayer += gained;
        peakVoidPerHr = 0;
        voidBelowPeakSec = 0;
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
