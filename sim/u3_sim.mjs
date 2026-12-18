/**
 * The Sovereign Expanse (Phases XIX–XXVI, Zones 1–300) Real-Engine Principled Adversarial Simulator.
 *
 * Activity period is the SOLE constraint (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`).
 * Zero arbitrary wall-clock floors (`minAscendHrs = intervalHrs`); cadence-invariant climb-knee guards
 * (`lastChunkZones <= 1` in fixed 300s chunks + sustained rate rollover).
 *
 * Includes:
 *  1. Structural Multi-Cell SA + Coordinate-Descent Sovereign Circuit Optimizer (Push Pyro / Farm / Harvest Cryo)
 *  2. Dedicated Harmonic Prism Conduit SA Solver (4x3 -> 6x5)
 *  3. Dedicated Stellar Astrolabe Combinatorial + SA Solver (3 -> 6 rings, Eclipse-free)
 *  4. Alternating Strategic Runs (Push vs Cryo Echo Harvest) + Explicit Anti-Swap Verification
 *  5. Mean Optimal Reset Time per Phase & Solver-Optimized AFG3/AFC3/AFA3 Codex Wiki Blueprints
 */

import { createInitialState } from '../src/engine/state.mjs';
import { enterUniverse2 } from '../src/engine/u2Engine.mjs';
import { BN_ZERO, bn, bnGte, bnIsFinite, bnMax } from '../src/engine/bignum.mjs';
import { formatNumber } from '../src/engine/format.mjs';
import {
  U3_PHASES,
  U3_BALANCE,
  U3_GRID_NODES,
  U3_ARMAMENTS,
  U3_PERKS,
  U3_TRIALS,
  U3_CONDUIT_TILES,
  U3_CONDUIT_CORES,
  U3_ASTROLABE_BODIES,
  U3_ASTROLABE_GEARS,
  U3_ASTROLABE_CROWNS,
} from '../src/engine/u3Config.mjs';
import {
  U3_MAX_GRID_CELLS,
  getU3GridDimension,
  getU3NodeMaxCopies,
  evaluateU3Grid,
  saveU3GridLoadout,
  loadU3GridLoadout,
  encodeU3GridBlueprint,
} from '../src/engine/u3Grid.mjs';
import {
  U3_CONDUIT_MAX_CELLS,
  isU3ConduitUnlocked,
  getU3ConduitDimensions,
  evaluateU3Conduit,
  getU3ConduitCoreCost,
  buyU3ConduitCore,
  getU3ConduitTileCost,
  upgradeU3ConduitTile,
  encodeU3ConduitPreset,
} from '../src/engine/u3Conduit.mjs';
import {
  U3_ASTROLABE_SLOTS,
  isU3AstrolabeUnlocked,
  getU3AstrolabeRingCount,
  evaluateU3Astrolabe,
  getU3AstrolabeCrownCost,
  buyU3AstrolabeCrown,
  encodeU3AstrolabePreset,
} from '../src/engine/u3Astrolabe.mjs';
import {
  enterUniverse3,
  computeU3Multipliers,
  getU3ConstructStats,
  getU3EnemyStats,
  getU3ZoneEchoReward,
  buyMaxU3Tiers,
  buildU3Constructs,
  getU3ArmamentCost,
  buyU3Armament,
  upgradeU3Chassis,
  setU3WardenDiscipline,
  setU3Stance,
  setU3Sector,
  setU3AutoArmamentMode,
  setU3AutoPerkMaxPct,
  toggleU3Overdrive,
  getVisibleU3Perks,
  getU3PerkCost,
  buyU3Perk,
  canSovereignAscend,
  doSovereignAscension,
  startU3Trial,
  abandonU3Trial,
  tickU3,
} from '../src/engine/u3Engine.mjs';

// ============================================================================
// 1. STRUCTURAL MULTI-CELL SA + COORDINATE-DESCENT GRID OPTIMIZER
// ============================================================================

function scoreU3Grid(ev, objective) {
  if (ev.isMeltdown) return 1e-6;
  const combat = Math.sqrt(Math.max(1e-9, ev.atkMult * ev.hpMult));
  if (objective === 'push') {
    return (
      combat *
      Math.pow(Math.max(1, ev.attackSpeedMult || 1), 0.90) *
      Math.pow(Math.max(1, ev.superBossDmgMult || 1), 0.50) *
      Math.pow(Math.max(1, ev.forgeMult), 0.25) *
      (1 + ev.overkillBonus * 0.08)
    );
  }
  if (objective === 'harvest') {
    return Math.pow(Math.max(1, ev.echoMult), 2.4) * Math.pow(combat, 0.70) * Math.pow(Math.max(1, ev.forgeMult), 0.20);
  }
  // farm (Cryo Idle / Fixed-Zone Dust & Warden XP specialist)
  return (
    Math.pow(Math.max(1, ev.dustMult), 1.35) *
    Math.pow(Math.max(1, ev.forgeMult), 0.85) *
    Math.pow(Math.max(1, ev.wardenXpMult), 0.85) *
    Math.pow(Math.max(1, ev.hpMult), 0.50)
  );
}

export function optimizeU3Grid(u3, objective = 'push', extraDeep = false) {
  const dim = getU3GridDimension(u3);
  const n = dim * dim;
  const unlockedIds = Object.keys(U3_GRID_NODES).filter(
    (id) => (u3.rift.maxZoneAll || 1) >= U3_GRID_NODES[id].unlockZone || u3.grid.unlockedNodes.includes(id)
  );
  if (unlockedIds.length === 0) {
    return { cells: Array(U3_MAX_GRID_CELLS).fill(null), score: 1, eval: evaluateU3Grid(u3, Array(n).fill(null), dim) };
  }

  const maxCap = (id) => getU3NodeMaxCopies(u3, id);
  const ortho = Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / dim), c = i % dim, o = [];
    if (r > 0) o.push((r - 1) * dim + c);
    if (r < dim - 1) o.push((r + 1) * dim + c);
    if (c > 0) o.push(r * dim + (c - 1));
    if (c < dim - 1) o.push(r * dim + (c + 1));
    return o;
  });

  let seed = 4242 + dim * 131 + unlockedIds.length * 17 + (objective === 'harvest' ? 53 : objective === 'farm' ? 29 : 7);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const setCell = (arr, cnt, idx, val) => {
    const prev = arr[idx];
    if (prev === val) return;
    if (prev) cnt[prev]--;
    if (val) cnt[val] = (cnt[val] || 0) + 1;
    arr[idx] = val;
  };

  const evalArr = (arr) => evaluateU3Grid(u3, arr, dim);
  const hasMonolith = unlockedIds.includes('void_monolith');
  const hasCorner = unlockedIds.includes('corner_anchor');
  const hasInverter = unlockedIds.includes('polarity_inverter');
  const corners = [0, dim - 1, (dim - 1) * dim, n - 1];

  let bestCells = new Array(n).fill(null);
  let bestScore = scoreU3Grid(evalArr(bestCells), objective);

  // Multiple structural restarts explicitly covering Pyro (+18), Cryo (-18), AND Temperate (H=0) regimes!
  const restarts = extraDeep ? 24 : dim >= 6 ? 12 : 8;
  const iters = extraDeep ? 5000 : dim >= 6 ? 2200 : 1200;

  for (let r = 0; r < restarts; r++) {
    const cur = new Array(n).fill(null);
    const cnt = {};
    const regimeSeed = r % 4; // 0 = Pyro-biased, 1 = Cryo-biased, 2 = Temperate H=0, 3 = Monolith/Corner structural

    if (regimeSeed === 3 && hasCorner) {
      for (const ci of corners) {
        if ((cnt.corner_anchor || 0) < maxCap('corner_anchor')) setCell(cur, cnt, ci, 'corner_anchor');
      }
    }
    if (regimeSeed === 3 && hasMonolith) {
      const mIdx = Math.floor(dim / 2) * dim + Math.floor(dim / 2);
      if (!cur[mIdx]) setCell(cur, cnt, mIdx, 'void_monolith');
    }
    if (regimeSeed === 0 && unlockedIds.includes('pyro_furnace')) {
      for (let k = 0; k < Math.min(3, maxCap('pyro_furnace')); k++) {
        const idx = Math.floor(rand() * n);
        if (!cur[idx]) setCell(cur, cnt, idx, 'pyro_furnace');
      }
    } else if (regimeSeed === 1 && unlockedIds.includes('cryo_core')) {
      for (let k = 0; k < Math.min(4, maxCap('cryo_core')); k++) {
        const idx = Math.floor(rand() * n);
        if (!cur[idx]) setCell(cur, cnt, idx, 'cryo_core');
      }
    } else if (regimeSeed === 2) {
      // Seed balanced Pyro + Cryo + Thermal Valve to hit exact Temperate H = 0
      if (unlockedIds.includes('thermal_valve')) {
        for (let k = 0; k < Math.min(2, maxCap('thermal_valve')); k++) {
          const idx = Math.floor(rand() * n);
          if (!cur[idx]) setCell(cur, cnt, idx, 'thermal_valve');
        }
      }
      if (unlockedIds.includes('pyro_furnace') && unlockedIds.includes('cryo_core')) {
        for (let k = 0; k < 2; k++) {
          const i1 = Math.floor(rand() * n), i2 = Math.floor(rand() * n);
          if (!cur[i1] && (cnt.pyro_furnace || 0) < maxCap('pyro_furnace')) setCell(cur, cnt, i1, 'pyro_furnace');
          if (!cur[i2] && (cnt.cryo_core || 0) < maxCap('cryo_core')) setCell(cur, cnt, i2, 'cryo_core');
        }
      }
    }

    const fillProb = regimeSeed === 2 ? 0.55 : 0.72;
    for (let i = 0; i < n; i++) {
      if (cur[i] || rand() > fillProb) continue;
      if (hasMonolith && ortho[i].some((o) => cur[o] === 'void_monolith')) continue;
      const pick = unlockedIds[Math.floor(rand() * unlockedIds.length)];
      if ((cnt[pick] || 0) < maxCap(pick)) setCell(cur, cnt, i, pick);
    }

    let curScore = scoreU3Grid(evalArr(cur), objective);
    if (curScore > bestScore) {
      bestScore = curScore;
      bestCells = cur.slice();
    }

    for (let it = 0; it < iters; it++) {
      const temp = 0.25 * Math.pow(0.01, it / iters);
      const mv = rand();

      if (mv < 0.30) {
        // Pairwise swap
        const a = Math.floor(rand() * n), b = Math.floor(rand() * n);
        if (a === b || cur[a] === cur[b]) continue;
        const tmp = cur[a]; cur[a] = cur[b]; cur[b] = tmp;
        const sc = scoreU3Grid(evalArr(cur), objective);
        if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
        } else {
          cur[b] = cur[a]; cur[a] = tmp;
        }
      } else if (mv < 0.62) {
        // Single-cell mutate (with 18% empty-cell exploration)
        const idx = Math.floor(rand() * n);
        const prev = cur[idx];
        const pick = rand() < 0.18 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
        if (pick === prev) continue;
        if (pick !== null && (cnt[pick] || 0) >= maxCap(pick)) continue;
        setCell(cur, cnt, idx, pick);
        const sc = scoreU3Grid(evalArr(cur), objective);
        if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
        } else {
          setCell(cur, cnt, idx, prev);
        }
      } else if (mv < 0.78 && hasMonolith) {
        // Atomic Void Monolith 4-ortho moat carving
        const c = Math.floor(rand() * n);
        const saved = [];
        const saveSet = (idx, val) => { saved.push([idx, cur[idx]]); setCell(cur, cnt, idx, val); };
        if (cur[c] !== 'void_monolith') {
          if ((cnt.void_monolith || 0) >= maxCap('void_monolith')) {
            const ex = cur.indexOf('void_monolith');
            if (ex >= 0) saveSet(ex, null); else continue;
          }
          saveSet(c, 'void_monolith');
        }
        for (const o of ortho[c]) if (cur[o] !== null) saveSet(o, null);
        const sc = scoreU3Grid(evalArr(cur), objective);
        if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
        } else {
          for (let k = saved.length - 1; k >= 0; k--) setCell(cur, cnt, saved[k][0], saved[k][1]);
        }
      } else if (mv < 0.90 && hasInverter) {
        // Polarity Inverter + orthogonal neighbor heat-flip joint move
        const c = Math.floor(rand() * n);
        const nbrs = ortho[c];
        if (!nbrs.length) continue;
        const nb = nbrs[Math.floor(rand() * nbrs.length)];
        const prevC = cur[c], prevN = cur[nb];
        const heatNode = objective === 'harvest' ? 'pyro_furnace' : 'cryo_core';
        if (!unlockedIds.includes(heatNode)) continue;
        if (prevC !== 'polarity_inverter' && (cnt.polarity_inverter || 0) >= maxCap('polarity_inverter')) continue;
        if (prevN !== heatNode && (cnt[heatNode] || 0) >= maxCap(heatNode)) continue;
        setCell(cur, cnt, c, 'polarity_inverter');
        setCell(cur, cnt, nb, heatNode);
        const sc = scoreU3Grid(evalArr(cur), objective);
        if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
        } else {
          setCell(cur, cnt, c, prevC);
          setCell(cur, cnt, nb, prevN);
        }
      } else {
        // Full Row or Column swap (realigns Axial Rails / Vector Beams / Parity)
        const isRow = rand() < 0.5;
        const a = Math.floor(rand() * dim);
        let b = Math.floor(rand() * dim);
        if (a === b) b = (a + 1) % dim;
        for (let k = 0; k < dim; k++) {
          const i1 = isRow ? a * dim + k : k * dim + a;
          const i2 = isRow ? b * dim + k : k * dim + b;
          const tmp = cur[i1]; cur[i1] = cur[i2]; cur[i2] = tmp;
        }
        const sc = scoreU3Grid(evalArr(cur), objective);
        if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
        } else {
          for (let k = 0; k < dim; k++) {
            const i1 = isRow ? a * dim + k : k * dim + a;
            const i2 = isRow ? b * dim + k : k * dim + b;
            const tmp = cur[i1]; cur[i1] = cur[i2]; cur[i2] = tmp;
          }
        }
      }
    }
  }

  // Coordinate-descent polish (1 pass single-cell best + pairwise swap)
  const cnt = {};
  for (const id of bestCells) if (id) cnt[id] = (cnt[id] || 0) + 1;
  const cands = [null, ...unlockedIds];
  for (let i = 0; i < n; i++) {
    const prev = bestCells[i];
    let bestPick = prev;
    for (const pick of cands) {
      if (pick === prev) continue;
      if (pick !== null && (cnt[pick] || 0) >= maxCap(pick)) continue;
      setCell(bestCells, cnt, i, pick);
      const sc = scoreU3Grid(evalArr(bestCells), objective);
      if (sc > bestScore + 1e-9) {
        bestScore = sc;
        bestPick = pick;
      }
      setCell(bestCells, cnt, i, prev);
    }
    if (bestPick !== prev) setCell(bestCells, cnt, i, bestPick);
  }

  const padded = Array(U3_MAX_GRID_CELLS).fill(null);
  for (let i = 0; i < n; i++) padded[i] = bestCells[i];
  return { cells: padded, score: bestScore, eval: evalArr(bestCells) };
}

// ============================================================================
// 2. DEDICATED HARMONIC PRISM CONDUIT & STELLAR ASTROLABE SOLVERS
// ============================================================================

export function optimizeU3Conduit(state, extraDeep = false) {
  const u3 = state.u3;
  if (!isU3ConduitUnlocked(state)) return null;
  const { cols, rows } = getU3ConduitDimensions(u3);
  const n = cols * rows;
  const tileIds = Object.keys(U3_CONDUIT_TILES);
  let seed = 9001 + cols * 37 + rows * 13 + (extraDeep ? 99 : 0);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const evalCells = (cells) => {
    const prevC = u3.conduit.cells;
    const prevL = u3.conduit.levels;
    u3.conduit.cells = cells;
    u3.conduit.levels = cells.map((c, idx) => (c ? (extraDeep ? 1 : Math.max(1, prevL[idx] || 1)) : 0));
    const ev = evaluateU3Conduit(u3);
    u3.conduit.cells = prevC;
    u3.conduit.levels = prevL;
    return ev;
  };

  let bestCells = u3.conduit.cells.slice();
  let bestScore = evalCells(bestCells).lumensPerHr;
  const restarts = extraDeep ? 14 : 6;
  const iters = extraDeep ? 1800 : 700;

  for (let r = 0; r < restarts; r++) {
    const cur = Array(U3_CONDUIT_MAX_CELLS).fill(null);
    // Seed path start with extractor, end with sink, plus chillers & catalyst for thermal balance
    cur[0] = 'extractor';
    cur[n - 1] = 'sink';
    for (let i = 1; i < n - 1; i++) {
      if (r % 2 === 0 && i % 4 === 0) cur[i] = 'chiller';
      else cur[i] = tileIds[Math.floor(rand() * tileIds.length)];
    }
    let curScore = evalCells(cur).lumensPerHr;
    if (curScore > bestScore) { bestScore = curScore; bestCells = cur.slice(); }

    for (let it = 0; it < iters; it++) {
      const idx = Math.floor(rand() * n);
      const prev = cur[idx];
      const pick = tileIds[Math.floor(rand() * tileIds.length)];
      if (pick === prev) continue;
      cur[idx] = pick;
      const sc = evalCells(cur).lumensPerHr;
      const temp = 0.25 * Math.pow(0.008, it / iters);
      if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
        curScore = sc;
        if (sc > bestScore) { bestScore = sc; bestCells = cur.slice(); }
      } else {
        cur[idx] = prev;
      }
    }
  }

  // Coordinate-descent polish (single-cell + pairwise swaps)
  for (let pass = 0; pass < (extraDeep ? 3 : 2); pass++) {
    for (let i = 0; i < n; i++) {
      const prev = bestCells[i];
      let bestPick = prev;
      for (const pick of tileIds) {
        if (pick === prev) continue;
        bestCells[i] = pick;
        const sc = evalCells(bestCells).lumensPerHr;
        if (sc > bestScore + 1e-9) { bestScore = sc; bestPick = pick; }
      }
      bestCells[i] = bestPick;
    }
  }

  u3.conduit.cells = bestCells;
  for (let i = 0; i < n; i++) {
    u3.conduit.levels[i] = bestCells[i] ? Math.max(1, u3.conduit.levels[i] || 1) : 0;
  }
  return evaluateU3Conduit(u3);
}

export function optimizeU3Astrolabe(state, extraDeep = false) {
  const u3 = state.u3;
  if (!isU3AstrolabeUnlocked(state)) return null;
  const ringCount = getU3AstrolabeRingCount(u3);
  const bodyIds = Object.keys(U3_ASTROLABE_BODIES);
  const gearIds = U3_ASTROLABE_GEARS.map((g) => g.id);
  let seed = 7777 + ringCount * 59 + (extraDeep ? 111 : 0);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const evalRings = (rings) => {
    const prev = u3.astrolabe.rings;
    u3.astrolabe.rings = rings;
    const ev = evaluateU3Astrolabe(u3);
    u3.astrolabe.rings = prev;
    return ev;
  };

  let bestRings = u3.astrolabe.rings.map((r) => ({ ...r }));
  let bestScore = evalRings(bestRings).harmonicsPerHr;
  const restarts = extraDeep ? 16 : 8;
  const iters = extraDeep ? 1600 : 600;

  for (let r = 0; r < restarts; r++) {
    const cur = u3.astrolabe.rings.map((x) => ({ ...x }));
    // Shuffle unique bodies + distinct gears for dynamic transits
    const pool = bodyIds.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    for (let i = 0; i < ringCount; i++) {
      cur[i] = {
        body: pool[i],
        gear: gearIds[(i + r) % gearIds.length],
        startSlot: Math.floor(rand() * U3_ASTROLABE_SLOTS),
      };
    }
    let curScore = evalRings(cur).harmonicsPerHr;
    if (curScore > bestScore) { bestScore = curScore; bestRings = cur.map((x) => ({ ...x })); }

    for (let it = 0; it < iters; it++) {
      const ri = Math.floor(rand() * ringCount);
      const prevCur = cur.map((x) => ({ ...x }));
      const mv = rand();
      if (mv < 0.40) {
        // Swap with another ring or replace with an unused unique body
        const used = new Set(cur.slice(0, ringCount).map((x) => x.body));
        const unused = bodyIds.filter((b) => !used.has(b));
        if (unused.length > 0 && rand() < 0.65) {
          cur[ri].body = unused[Math.floor(rand() * unused.length)];
        } else {
          const rj = Math.floor(rand() * ringCount);
          const tmp = cur[ri].body; cur[ri].body = cur[rj].body; cur[rj].body = tmp;
        }
      } else if (mv < 0.72) {
        cur[ri].gear = gearIds[Math.floor(rand() * gearIds.length)];
      } else {
        cur[ri].startSlot = Math.floor(rand() * U3_ASTROLABE_SLOTS);
      }
      const sc = evalRings(cur).harmonicsPerHr;
      const temp = 0.25 * Math.pow(0.008, it / iters);
      if (sc > curScore || rand() < Math.exp((sc / Math.max(1e-9, curScore) - 1) / Math.max(1e-4, temp))) {
        curScore = sc;
        if (sc > bestScore) { bestScore = sc; bestRings = cur.map((x) => ({ ...x })); }
      } else {
        for (let k = 0; k < ringCount; k++) cur[k] = prevCur[k];
      }
    }
  }

  // Coordinate-descent polish across unique bodies, gears, and startSlots
  for (let pass = 0; pass < (extraDeep ? 2 : 1); pass++) {
    for (let ri = 0; ri < ringCount; ri++) {
      const used = new Set(bestRings.slice(0, ringCount).filter((_, idx) => idx !== ri).map((x) => x.body));
      for (const b of bodyIds) {
        if (used.has(b)) continue;
        const prev = bestRings[ri].body;
        bestRings[ri].body = b;
        const sc = evalRings(bestRings).harmonicsPerHr;
        if (sc > bestScore + 1e-9) bestScore = sc;
        else bestRings[ri].body = prev;
      }
      for (const g of gearIds) {
        const prev = bestRings[ri].gear;
        bestRings[ri].gear = g;
        const sc = evalRings(bestRings).harmonicsPerHr;
        if (sc > bestScore + 1e-9) bestScore = sc;
        else bestRings[ri].gear = prev;
      }
      for (let sl = 0; sl < U3_ASTROLABE_SLOTS; sl++) {
        const prev = bestRings[ri].startSlot;
        bestRings[ri].startSlot = sl;
        const sc = evalRings(bestRings).harmonicsPerHr;
        if (sc > bestScore + 1e-9) bestScore = sc;
        else bestRings[ri].startSlot = prev;
      }
    }
  }

  u3.astrolabe.rings = bestRings;
  return evaluateU3Astrolabe(u3);
}

// ============================================================================
// 3. HIGH-LEVEL BOT HELPERS
// ============================================================================

function syncU3Optimizers(state, cache) {
  const u3 = state.u3;
  const dim = getU3GridDimension(u3);
  const unlockedCount = Object.keys(U3_GRID_NODES).filter(
    (id) => (u3.rift.maxZoneAll || 1) >= U3_GRID_NODES[id].unlockZone || u3.grid.unlockedNodes.includes(id)
  ).length;
  const w20 = (u3.warden.level || 0) >= 20 ? 1 : 0;
  const w10 = (u3.warden.level || 0) >= 10 ? 1 : 0;
  const gridSig = `${dim}:${unlockedCount}:${w10}:${w20}:${u3.trials.active || ''}`;
  if (cache.gridSig !== gridSig) {
    cache.gridSig = gridSig;
    const pushRes = optimizeU3Grid(u3, 'push');
    const farmRes = optimizeU3Grid(u3, 'farm');
    const harvestRes = optimizeU3Grid(u3, 'harvest');
    u3.grid.loadouts.push = pushRes.cells;
    u3.grid.loadouts.farm = farmRes.cells;
    u3.grid.loadouts.harvest = harvestRes.cells;
    loadU3GridLoadout(state, u3.grid.activeLoadout || 'push');
  }

  if (isU3ConduitUnlocked(state)) {
    const d = getU3ConduitDimensions(u3);
    const cSig = `${d.cols}x${d.rows}`;
    if (cache.conduitSig !== cSig) {
      cache.conduitSig = cSig;
      optimizeU3Conduit(state);
    }
  }

  if (isU3AstrolabeUnlocked(state)) {
    const rCnt = getU3AstrolabeRingCount(u3);
    if (cache.astrolabeSig !== rCnt) {
      cache.astrolabeSig = rCnt;
      optimizeU3Astrolabe(state);
    }
  }
}

function botSpendU3(state, isHarvestRun, actionIntervalMin = 120, stalledNow = false, canNebulaBurst = false) {
  const u3 = state.u3;
  setU3AutoPerkMaxPct(state, 100);
  setU3AutoArmamentMode(state, isHarvestRun ? 'echo' : 'balanced');

  buyMaxU3Tiers(state);
  buildU3Constructs(state, 'max');
  while (upgradeU3Chassis(state)) { /* buy all affordable chassis */ }

  // Buy cheapest Armaments
  if (u3.trials.active !== 't_unarmed_expanse') {
    for (let g = 0; g < 20; g++) {
      let bestId = null;
      let bestDust = Infinity;
      for (const a of U3_ARMAMENTS) {
        const c = getU3ArmamentCost(state, a.id);
        if (bnGte(u3.aether, c.aether) && u3.dust >= c.dust && c.dust < bestDust) {
          bestDust = c.dust;
          bestId = a.id;
        }
      }
      if (!bestId || !buyU3Armament(state, bestId)) break;
    }
  }

  // Buy Conduit Cores & cheap tile upgrades
  if (isU3ConduitUnlocked(state)) {
    for (let g = 0; g < 15; g++) {
      let bestId = null;
      let bestCost = Infinity;
      for (const c of U3_CONDUIT_CORES) {
        const lv = u3.conduit.cores[c.id] || 0;
        if (lv >= c.maxLevel) continue;
        const cost = getU3ConduitCoreCost(c.id, lv);
        if (u3.conduit.lumens >= cost && cost < bestCost) { bestCost = cost; bestId = c.id; }
      }
      if (bestId && buyU3ConduitCore(state, bestId)) continue;
      break;
    }
    const { cols, rows } = getU3ConduitDimensions(u3);
    for (let i = 0; i < cols * rows; i++) {
      const tid = u3.conduit.cells[i];
      if (!tid) continue;
      const cost = getU3ConduitTileCost(tid, u3.conduit.levels[i] || 1);
      if (u3.conduit.lumens >= cost * 4) upgradeU3ConduitTile(state, i);
    }
  }

  // Buy Astrolabe Crowns
  if (isU3AstrolabeUnlocked(state)) {
    for (let g = 0; g < 15; g++) {
      let bestId = null;
      let bestCost = Infinity;
      for (const c of U3_ASTROLABE_CROWNS) {
        const lv = u3.astrolabe.crowns[c.id] || 0;
        if (lv >= c.maxLevel) continue;
        const cost = getU3AstrolabeCrownCost(c.id, lv);
        if (u3.astrolabe.harmonics >= cost && cost < bestCost) { bestCost = cost; bestId = c.id; }
      }
      if (bestId && buyU3AstrolabeCrown(state, bestId)) continue;
      break;
    }
  }

  // Spend Sovereign Echoes on priority unlocks first, then cheapest visible perks
  const priorityPerks = [
    'auto_forge', 'auto_armaments', 'grid_expand_5', 'auto_chassis', 'zone_skip_1', 'auto_conduit',
    'multi_overkill', 'grid_expand_6', 'auto_astrolabe', 'auto_perks', 'grid_expand_7',
  ];
  const visible = getVisibleU3Perks(state);
  for (const id of priorityPerks) {
    const pk = visible.find((p) => p.id === id);
    if (!pk) continue;
    const lv = u3.perks[id] || 0;
    if (lv < pk.maxLevel && u3.ascension.echoes >= getU3PerkCost(id, lv)) {
      buyU3Perk(state, id);
    }
  }
  for (let g = 0; g < 30; g++) {
    let bestId = null;
    let bestCost = Infinity;
    for (const pk of getVisibleU3Perks(state)) {
      const lv = u3.perks[pk.id] || 0;
      if (lv >= pk.maxLevel) continue;
      const cost = getU3PerkCost(pk.id, lv);
      if (u3.ascension.echoes >= cost && cost < bestCost) {
        bestCost = cost;
        bestId = pk.id;
      }
    }
    if (!bestId || !buyU3Perk(state, bestId)) break;
  }

  // Toggle Overdrive when banked
  if (u3.trials.active !== 't_prism_trial' && !u3.overdrive.active && u3.overdrive.bankSeconds >= 30) {
    toggleU3Overdrive(state);
  }

  // Smart Rift Sector, Stance, Cryo-Idle Nebula Dust-Farming & Warden Discipline
  if (u3.rift.constructs > 0) {
    const mults = computeU3Multipliers(state);
    const cStats = getU3ConstructStats(state, mults);
    const eBoss = getU3EnemyStats(state, u3.rift.zone, U3_BALANCE.cellsPerZone);

    // On active profiles (<= 30m), if stalled at a wall (Z >= 15) AND Dust-gated on an Armament,
    // swap to Cryo `farm` grid + Relic Nebula for a bounded Dust burst (capped so it never loops)!
    let dustGated = false;
    if (canNebulaBurst && actionIntervalMin <= 30 && stalledNow && u3.rift.zone >= 15 && !u3.trials.active) {
      for (const a of U3_ARMAMENTS) {
        const ac = getU3ArmamentCost(state, a.id);
        if (bnGte(u3.aether, ac.aether) && u3.dust < ac.dust && ac.dust <= Math.max(200, u3.dust * 8)) {
          dustGated = true;
          break;
        }
      }
    }

    const baseLoadout = isHarvestRun ? 'harvest' : 'push';
    const desiredLoadout = dustGated ? 'farm' : baseLoadout;
    if (u3.grid.activeLoadout !== desiredLoadout) loadU3GridLoadout(state, desiredLoadout);

    const desiredSector = dustGated
      ? 'nebula'
      : !u3.trials.active && cStats.attack >= eBoss.maxHp * 3.0 && cStats.maxHp >= eBoss.attack * 5.0
      ? 'breach'
      : 'core';
    if (u3.rift.sector !== desiredSector && u3.rift.pendingSector !== desiredSector) {
      setU3Sector(state, desiredSector);
    }
    const thornsDanger =
      eBoss.thornsPct > 0 &&
      cStats.attack * eBoss.thornsPct * (1 - mults.mitigation) * 4.0 > cStats.maxHp;
    const atkDanger = eBoss.attack * (1 - mults.mitigation) * 3.5 > cStats.maxHp;
    const survivalThreat = thornsDanger || atkDanger;

    const desiredStance = dustGated
      ? 'scavenger'
      : survivalThreat
      ? 'bastion'
      : !eBoss.thornsPct && cStats.maxHp * 0.55 >= eBoss.attack * (1 - mults.mitigation) * 5.0
      ? 'vanguard'
      : 'balanced';
    if (u3.rift.stance !== desiredStance) setU3Stance(state, desiredStance);
    const desiredDisc =
      dustGated || isHarvestRun ? 'harvester' : survivalThreat ? 'aegis_bearer' : 'executioner';
    if (u3.warden.discipline !== desiredDisc) setU3WardenDiscipline(state, desiredDisc);
  }
}

// ============================================================================
// 4. FULL 8-PHASE (XIX–XXVI, Z1–Z300) SIMULATION
// ============================================================================

export function runU3Simulation(options = {}) {
  const opts = typeof options === 'number' ? { actionIntervalMin: options } : options;
  const actionIntervalMin = Math.max(5, Number(opts.actionIntervalMin) || 120);
  const maxDays = opts.maxDays || 160;
  const captureBlueprints = Boolean(opts.captureBlueprints);
  const enableNebulaFarming = opts.enableNebulaFarming !== false;

  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.aether = bn(50); // initial click start

  const cache = { gridSig: '', conduitSig: '', astrolabeSig: -1 };
  syncU3Optimizers(s, cache);

  const phaseStarts = { p19: 0 };
  const phaseResetHours = {};
  for (const ph of U3_PHASES) phaseResetHours[ph.phase] = [];
  const blueprints = {};
  const runTimeBreakdown = { climbingSec: 0, wallFightingSec: 0, nebulaIdleSec: 0 };
  let peakAether = BN_ZERO;
  let anomalies = 0;

  const intervalHrs = actionIntervalMin / 60;
  const minAscendHrs = intervalHrs; // ZERO arbitrary wall-clock floor!
  const stepSec = Math.round(actionIntervalMin * 60);
  const stepsPerDay = Math.round(86400 / stepSec);
  const engineChunkSec = 300; // constant 5m chunking across ALL profiles

  let peakEchoPerHr = 0;
  let echoBelowPeakSec = 0;
  let stalledAtWallSec = 0;
  let nebulaBurstSec = 0;
  let isHarvestRun = false;
  const trialRetryAfterAsc = {};

  for (let day = 1; day <= maxDays; day++) {
    for (let st = 0; st < stepsPerDay; st++) {
      let lastChunkZones = 0;
      let remStep = stepSec;
      while (remStep > 0) {
        const dt = Math.min(engineChunkSec, remStep);
        const zBefore = s.u3.rift.maxZoneRun;
        tickU3(s, dt);
        lastChunkZones = s.u3.rift.maxZoneRun - zBefore;
        if (s.u3.rift.sector === 'nebula') {
          runTimeBreakdown.nebulaIdleSec += dt;
          nebulaBurstSec += dt;
        } else if (lastChunkZones >= 1) {
          runTimeBreakdown.climbingSec += dt;
          stalledAtWallSec = 0;
          nebulaBurstSec = 0;
        } else {
          runTimeBreakdown.wallFightingSec += dt;
          stalledAtWallSec += dt;
        }
        remStep -= dt;
      }
      const slowedDown = lastChunkZones <= 1;
      const canNebulaBurst = enableNebulaFarming && nebulaBurstSec < Math.max(stepSec, 900);

      botSpendU3(s, isHarvestRun, actionIntervalMin, lastChunkZones === 0, canNebulaBurst);
      syncU3Optimizers(s, cache);

      const u3 = s.u3;
      const dNow = +(u3.playTime / 86400).toFixed(2);
      const z = u3.rift.maxZoneAll;

      if (!phaseStarts.p20 && z >= 31)  phaseStarts.p20 = dNow;
      if (!phaseStarts.p21 && z >= 66)  phaseStarts.p21 = dNow;
      if (!phaseStarts.p22 && z >= 106) phaseStarts.p22 = dNow;
      if (!phaseStarts.p23 && z >= 151) phaseStarts.p23 = dNow;
      if (!phaseStarts.p24 && z >= 196) phaseStarts.p24 = dNow;
      if (!phaseStarts.p25 && z >= 241) phaseStarts.p25 = dNow;
      if (!phaseStarts.p26 && z >= 276) phaseStarts.p26 = dNow;
      if (!phaseStarts.z300 && (z >= 300 || u3.ascension.sovereignCleared)) phaseStarts.z300 = dNow;

      if (captureBlueprints) {
        for (const milestoneZ of [30, 65, 105, 150, 200, 275]) {
          if (z >= milestoneZ && !blueprints[`Z${milestoneZ}`]) {
            const prevL = u3.grid.activeLoadout;
            const prevCells = u3.grid.cells.slice();
            const deepPush = optimizeU3Grid(u3, 'push', true);
            const deepHarv = optimizeU3Grid(u3, 'harvest', true);
            const deepFarm = optimizeU3Grid(u3, 'farm', true);
            u3.grid.cells = deepPush.cells; const pushBp = encodeU3GridBlueprint(s);
            u3.grid.cells = deepHarv.cells; const harvBp = encodeU3GridBlueprint(s);
            u3.grid.cells = deepFarm.cells; const farmBp = encodeU3GridBlueprint(s);
            u3.grid.cells = prevCells;
            u3.grid.activeLoadout = prevL;
            if (isU3ConduitUnlocked(s)) optimizeU3Conduit(s, true);
            if (isU3AstrolabeUnlocked(s)) optimizeU3Astrolabe(s, true);
            blueprints[`Z${milestoneZ}`] = {
              pushGrid: pushBp,
              harvestGrid: harvBp,
              farmGrid: farmBp,
              conduit: isU3ConduitUnlocked(s) ? encodeU3ConduitPreset(s) : null,
              astrolabe: isU3AstrolabeUnlocked(s) ? encodeU3AstrolabePreset(s) : null,
            };
          }
        }
      }

      const runHrs = u3.runTime / 3600;
      const eGain = u3.ascension.bankedEchoes || 0;
      const curEchoPerHr = eGain / Math.max(1 / 12, runHrs);
      if (curEchoPerHr > peakEchoPerHr) {
        peakEchoPerHr = curEchoPerHr;
        echoBelowPeakSec = 0;
      } else if (curEchoPerHr <= peakEchoPerHr * 0.85 && peakEchoPerHr > 0) {
        echoBelowPeakSec += stepSec;
      }
      const echoRolledOver = peakEchoPerHr > 0 && curEchoPerHr <= peakEchoPerHr * 0.85;

      // Attempt eligible Sovereign Trials once comfortably past goalZone + 6
      if (!u3.trials.active && u3.ascension.count >= 1 && runHrs >= intervalHrs && (slowedDown || echoRolledOver)) {
        const nextTrial = U3_TRIALS.find(
          (tr) =>
            !u3.trials.completed[tr.id] &&
            z >= tr.goalZone + 6 &&
            u3.ascension.count >= (trialRetryAfterAsc[tr.id] || 0)
        );
        if (nextTrial) {
          isHarvestRun = false;
          setU3Sector(s, 'core');
          loadU3GridLoadout(s, 'push');
          startU3Trial(s, nextTrial.id);
          peakEchoPerHr = 0;
          echoBelowPeakSec = 0;
          stalledAtWallSec = 0;
          nebulaBurstSec = 0;
          continue;
        }
      }

      // Abort stalled Trial after 6h and wait +3 Ascensions before retry
      if (u3.trials.active && runHrs >= 6) {
        trialRetryAfterAsc[u3.trials.active] = u3.ascension.count + 3;
        setU3Sector(s, 'core');
        abandonU3Trial(s);
        peakEchoPerHr = 0;
        echoBelowPeakSec = 0;
        stalledAtWallSec = 0;
        nebulaBurstSec = 0;
        continue;
      }

      // Cadence-invariant Sovereign Ascension: pure Echoes/hr rollover at a wall (zero 0.25x lifetime / 8h corpse-run trap!)
      const shouldAscend =
        !u3.trials.active &&
        canSovereignAscend(s) &&
        ((u3.ascension.count === 0 && (slowedDown || echoRolledOver) && runHrs >= minAscendHrs) ||
          (runHrs >= minAscendHrs &&
            echoRolledOver &&
            echoBelowPeakSec >= Math.max(stepSec, 900) &&
            stalledAtWallSec >= Math.max(stepSec, 600)) ||
          runHrs >= 24);

      if (shouldAscend) {
        const ph = U3_PHASES.find((p) => z >= p.minZone && z <= p.maxZone) || U3_PHASES[U3_PHASES.length - 1];
        phaseResetHours[ph.phase].push(runHrs);
        doSovereignAscension(s);
        setU3Sector(s, 'core');
        // Alternate strategic runs: 2 Temperate Echo Harvest runs per 1 Pyro Push run
        isHarvestRun = u3.ascension.count % 3 !== 0;
        loadU3GridLoadout(s, isHarvestRun ? 'harvest' : 'push');
        botSpendU3(s, isHarvestRun, actionIntervalMin, false, false);
        syncU3Optimizers(s, cache);
        peakEchoPerHr = 0;
        echoBelowPeakSec = 0;
        stalledAtWallSec = 0;
        nebulaBurstSec = 0;
        continue;
      }
    }

    const m = computeU3Multipliers(s);
    if (!bnIsFinite(s.u3.aether)) anomalies++;
    peakAether = bnMax(peakAether, s.u3.aether);
    for (const v of [s.u3.dust, m.forgeMult, m.atkMult, m.hpMult, m.echoMult]) {
      if (!Number.isFinite(v) || Number.isNaN(v)) anomalies++;
    }
    if (phaseStarts.z300 && day >= Math.ceil(phaseStarts.z300) + 1) break;
  }

  return { state: s, phaseStarts, phaseResetHours, runTimeBreakdown, blueprints, peakAether, anomalies };
}

// ============================================================================
// 5. EXPLICIT ANTI-SWAP VERIFICATION (PER-ZONE BANKING vs FINAL-ZONE SWAP)
// ============================================================================

function verifyAntiSwapInvariant() {
  const mk = () => {
    const s = createInitialState(1000);
    s.transcendence.omegaCleared = true;
    enterUniverse2(s);
    s.u2.reckoning.trueOmegaCleared = true;
    enterUniverse3(s);
    s.u3.rift.maxZoneAll = 160;
    s.u3.perks.grid_expand_6 = 1;
    s.u3.perks.combat_power = 28;
    s.u3.perks.overkill_surge = 8;
    s.u3.aether = bn(1e40);
    buildU3Constructs(s, 35);
    const cache = { gridSig: '', conduitSig: '', astrolabeSig: -1 };
    syncU3Optimizers(s, cache);
    return s;
  };

  // Run A: Wear Cryo Harvest across the entire run (Z15..Z50)
  const fullHarvest = mk();
  loadU3GridLoadout(fullHarvest, 'harvest');
  setU3WardenDiscipline(fullHarvest, 'harvester');
  let fullEchoes = 0;
  const mFull = computeU3Multipliers(fullHarvest);
  for (let z = 15; z <= 50; z++) fullEchoes += getU3ZoneEchoReward(fullHarvest, z, mFull);

  // Run B: Wear Push for Z15..Z49, then swap to Harvest ONLY for the final zone Z50
  const lastZoneSwap = mk();
  loadU3GridLoadout(lastZoneSwap, 'push');
  setU3WardenDiscipline(lastZoneSwap, 'executioner');
  const mPush = computeU3Multipliers(lastZoneSwap);
  let swapEchoes = 0;
  for (let z = 15; z <= 49; z++) swapEchoes += getU3ZoneEchoReward(lastZoneSwap, z, mPush);
  loadU3GridLoadout(lastZoneSwap, 'harvest');
  setU3WardenDiscipline(lastZoneSwap, 'harvester');
  swapEchoes += getU3ZoneEchoReward(lastZoneSwap, 50, computeU3Multipliers(lastZoneSwap));

  const finalZoneSharePct = (getU3ZoneEchoReward(fullHarvest, 50, mFull) / Math.max(1, fullEchoes)) * 100;
  const ratio = fullEchoes / Math.max(1, swapEchoes);
  return {
    pass: ratio >= 1.25 && finalZoneSharePct <= 10.0,
    fullEchoes,
    swapEchoes,
    ratio,
    finalZoneSharePct,
  };
}

// ============================================================================
// 6. CLI REPORT
// ============================================================================

const isDirectRun = process.argv[1] && process.argv[1].endsWith('u3_sim.mjs');
if (isDirectRun) {
  const t0 = Date.now();
  console.log('=== THE SOVEREIGN EXPANSE (PHASES XIX-XXVI, Z1-Z300) PRINCIPLED SIMULATOR ===\n');

  const antiSwap = verifyAntiSwapInvariant();
  console.log('[1. Anti-Swap Verification (Per-Zone Banked Echoes r=1.08)]');
  console.log(`  Full Cryo Harvest Run (Z15-50): ${antiSwap.fullEchoes.toExponential(2)} SE | Final-Zone Swap Only: ${antiSwap.swapEchoes.toExponential(2)} SE`);
  console.log(`  Full/Swap Advantage: ${antiSwap.ratio.toFixed(2)}x | Final-Zone Share: ${antiSwap.finalZoneSharePct.toFixed(2)}% (${antiSwap.pass ? 'PASS' : 'FAIL'})\n`);

  const profiles = [
    { key: '5m',   label: 'Active 5m',  opts: { actionIntervalMin: 5 } },
    { key: '10m',  label: 'Active 10m', opts: { actionIntervalMin: 10 } },
    { key: '15m',  label: 'Active 15m', opts: { actionIntervalMin: 15 } },
    { key: '30m',  label: 'Active 30m', opts: { actionIntervalMin: 30 } },
    { key: '120m', label: 'Std (2h)',   opts: { actionIntervalMin: 120, captureBlueprints: true } },
    { key: '240m', label: 'Idle (4h)',  opts: { actionIntervalMin: 240 } },
  ];

  const results = {};
  for (const p of profiles) results[p.key] = runU3Simulation(p.opts);

  const phaseDefs = [
    ['Phase XIX   (Z1-30)   Sovereign Awakening',  'p19', 'p20', 19],
    ['Phase XX    (Z31-65)  The Prism Conduit',    'p20', 'p21', 20],
    ['Phase XXI   (Z66-105) The Stellar Astrolabe','p21', 'p22', 21],
    ['Phase XXII  (Z106-150) Harmonic Convergence','p22', 'p23', 22],
    ['Phase XXIII (Z151-195) Celestial Crucible',  'p23', 'p24', 23],
    ['Phase XXIV  (Z196-240) Sovereign Dominion',  'p24', 'p25', 24],
    ['Phase XXV   (Z241-275) Astral Zenith',       'p25', 'p26', 25],
    ['Phase XXVI  (Z276-300) The Sovereign Crown', 'p26', 'z300', 26],
  ];

  console.log('[2. Apples-to-Apples 8-Phase Duration Table — Check-In Cadence (5m .. Idle 4h)]');
  const colW = 10;
  console.log(`  ${'Phase'.padEnd(44)} | ${profiles.map((p) => p.label.padStart(colW)).join(' | ')} | Std MeanRun`);
  console.log(`  ${'-'.repeat(44)}-+-${profiles.map(() => '-'.repeat(colW)).join('-+-')}-+------------`);

  const std = results['120m'];
  let stdPhasesOk = true;
  for (const [name, sKey, eKey, phNum] of phaseDefs) {
    const cols = profiles.map((p) => {
      const st = results[p.key].phaseStarts;
      const d = st[sKey] != null && st[eKey] != null ? +(st[eKey] - st[sKey]).toFixed(2) : null;
      if (p.key === '120m' && (d === null || d > 14.0)) stdPhasesOk = false;
      return (d !== null ? `${d.toFixed(2)}d` : 'N/A').padStart(colW);
    });
    const runs = std.phaseResetHours[phNum] || [];
    const meanHr = runs.length ? `${(runs.reduce((a, b) => a + b, 0) / runs.length).toFixed(2)}h (${runs.length})` : 'N/A';
    console.log(`  ${name.padEnd(44)} | ${cols.join(' | ')} | ${meanHr}`);
  }
  console.log(`  ${'-'.repeat(44)}-+-${profiles.map(() => '-'.repeat(colW)).join('-+-')}-+------------`);
  console.log(
    `  ${'TOTAL TO ZONE 300'.padEnd(44)} | ${profiles
      .map((p) => (results[p.key].phaseStarts.z300 != null ? `Day ${results[p.key].phaseStarts.z300.toFixed(2)}` : 'N/A').padStart(colW))
      .join(' | ')}`
  );

  const totals = profiles.map((p) => results[p.key].phaseStarts.z300);
  const allCleared = profiles.every((p) => results[p.key].phaseStarts.z300 != null && results[p.key].anomalies === 0);
  let monotonic = allCleared;
  for (let i = 1; i < totals.length; i++) {
    if (totals[i] == null || totals[i - 1] == null || totals[i] <= totals[i - 1]) monotonic = false;
  }

  console.log('');
  for (const p of profiles) {
    const r = results[p.key];
    const u3 = r.state.u3;
    console.log(
      `  ${p.label.padEnd(11)}: Z300=${String(r.phaseStarts.z300 ?? 'N/A').padStart(6)}d | MaxZ=${String(u3.rift.maxZoneAll).padStart(3)} | PeakAe=${formatNumber(r.peakAether, 'scientific', 2).padStart(10)} | Warden Lv.${String(u3.warden.level).padStart(2)} | Ascensions: ${String(u3.ascension.count).padStart(3)} | Grid ${getU3GridDimension(u3)}x${getU3GridDimension(u3)} | Anomalies: ${r.anomalies}`
    );
  }

  console.log('\n[3. Solver-Optimized Codex Wiki Blueprints (extraDeep from Std 2h)]');
  for (const [k, bp] of Object.entries(std.blueprints)) {
    console.log(`  ${k}:`);
    console.log(`    Push Grid (Pyro):         ${bp.pushGrid}`);
    console.log(`    Harvest Grid (Temperate): ${bp.harvestGrid}`);
    console.log(`    Idle/Farm Grid (Cryo):    ${bp.farmGrid}`);
    if (bp.conduit) console.log(`    Conduit:                  ${bp.conduit}`);
    if (bp.astrolabe) console.log(`    Astrolabe:                ${bp.astrolabe}`);
  }

  console.log(`\n=== SUMMARY (${Date.now() - t0}ms) ===`);
  console.log(`  Anti-Swap Invariant (r=1.08):          ${antiSwap.pass ? 'PASS' : 'FAIL'}`);
  console.log(`  All 6 Profiles Clear Z300 & 0 NaN:     ${allCleared ? 'PASS' : 'FAIL'}`);
  console.log(`  Strict 6-Profile Monotonicity:         ${monotonic ? 'PASS' : 'FAIL'}`);
  console.log(`  Std (2h) All Phases <= 14.0d:          ${stdPhasesOk ? 'PASS' : 'FAIL'}`);
  process.exit(antiSwap.pass && allCleared && monotonic && stdPhasesOk ? 0 : 1);
}
