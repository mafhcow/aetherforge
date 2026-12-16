/**
 * The Shattered Continuum Geometric & Thermal Resonance Circuit (3x3 -> 7x7, 49 cells).
 * Features:
 *  - 16 interactive geometric & thermal nodes:
 *      Orthogonal Amps, Diagonal Prisms, Row+Col Beam Conduits, Solitary Void Hermits,
 *      Neighbor-Chilling Cryo Sinks, Echo Mirrors, Sentinel Beacons, Entropy Heart,
 *      Phase Inverters, Void Bridges, Thermal Dynamo (rawHeat @ NetHeat <= 0), and Singularity Lens.
 *  - Meaningful Two-Sided Thermal Load:
 *      * Net Heat > 0 (Overheating): -12% Construct HP & Forge Output per Heat (floor 0.15x),
 *        and at Net Heat >= +6 triggers Thermal Throttling (halves Amp/Prism/Beam/Bridge buffs).
 *      * Net Heat <= -3 (Supercooled): Cryo-Superconductivity (+15%..+30% Grid & +20%..+40% HP
 *        scaling linearly from -3 to -6).
 *  - Parallel Astral Circuits (Phase XVI): passively blends saved `idle` (50%) & `harvest` (40%)
 *    loadouts alongside the active Circuit loadout.
 *  - Structured SVG synergy links: { amp, diag, line, mirror, chill, thermal, bridge, invert, diagMirror }.
 */

import {
  U2_GRID_NODES,
  VOID_HERMIT_ISOLATED_BONUS,
  U2_PARALLEL_CIRCUIT_WEIGHTS,
} from './u2Config.mjs';

const U2_MAX_CELLS = 49;

const ORTHO_CACHE = {};
const DIAG_CACHE = {};
const LINE_CACHE = {};

for (const d of [3, 4, 5, 6, 7]) {
  const oArr = new Array(d * d);
  const dgArr = new Array(d * d);
  const lnArr = new Array(d * d);
  for (let i = 0; i < d * d; i++) {
    const r = Math.floor(i / d);
    const c = i % d;
    const o = [];
    if (r > 0) o.push((r - 1) * d + c);
    if (r < d - 1) o.push((r + 1) * d + c);
    if (c > 0) o.push(r * d + (c - 1));
    if (c < d - 1) o.push(r * d + (c + 1));

    const dg = [];
    for (const dr of [-1, 1]) {
      for (const dc of [-1, 1]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < d && nc >= 0 && nc < d) dg.push(nr * d + nc);
      }
    }

    const ln = [];
    for (let k = 0; k < d; k++) {
      if (k !== c) ln.push(r * d + k);
      if (k !== r) ln.push(k * d + c);
    }

    oArr[i] = o;
    dgArr[i] = dg;
    lnArr[i] = ln;
  }
  ORTHO_CACHE[d] = oArr;
  DIAG_CACHE[d] = dgArr;
  LINE_CACHE[d] = lnArr;
}

const U2_MIRROR_PRIORITY = [
  'thermal_reactor',
  'entropy_heart',
  'void_hermit',
  'void_blade_node',
  'astral_conduit',
  'aegis_lattice',
  'phase_inverter',
  'line_resonator',
  'prism_splitter',
  'phase_amplifier',
  'dust_harvester',
  'sentinel_beacon',
  'cryo_sink',
  'void_bridge',
];

export function remapU2GridCells(cells, oldDim, newDim) {
  const out = Array(U2_MAX_CELLS).fill(null);
  if (!Array.isArray(cells) || oldDim <= 0 || newDim <= 0) return out;
  const copyDim = Math.min(oldDim, newDim);
  for (let r = 0; r < copyDim; r++) {
    for (let c = 0; c < copyDim; c++) {
      out[r * newDim + c] = cells[r * oldDim + c] ?? null;
    }
  }
  return out;
}

export function getRawU2GridDimension(u2) {
  if (!u2) return 3;
  if ((u2.reckoning?.upgrades?.grid_expand_7 || 0) > 0) return 7;
  if ((u2.reckoning?.upgrades?.grid_expand_6 || 0) > 0) return 6;
  if ((u2.fracture?.upgrades?.grid_expand_5 || 0) > 0) return 5;
  if ((u2.void?.upgrades?.grid_expand_4 || 0) > 0) return 4;
  return 3;
}

export function getU2GridDimension(stateOrU2) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  const raw = getRawU2GridDimension(u2);
  if (u2?.challenges?.active === 'astral_gauntlet') return Math.min(4, raw);
  return raw;
}

export function remapU2StateGrid(stateOrU2, oldDim, newDim) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid || oldDim === newDim || oldDim <= 0 || newDim <= 0) return;
  u2.grid.cells = remapU2GridCells(u2.grid.cells, oldDim, newDim);
  if (u2.grid.loadouts) {
    for (const key of Object.keys(u2.grid.loadouts)) {
      if (Array.isArray(u2.grid.loadouts[key])) {
        u2.grid.loadouts[key] = remapU2GridCells(u2.grid.loadouts[key], oldDim, newDim);
      }
    }
  }
}

export function countPlacedU2Node(stateOrU2, nodeId) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid?.cells) return 0;
  const limit = getU2GridDimension(u2) ** 2;
  let count = 0;
  for (let i = 0; i < limit; i++) {
    if (u2.grid.cells[i] === nodeId) count++;
  }
  return count;
}

export function getU2NodeMaxCopies(stateOrU2, nodeId) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  const node = U2_GRID_NODES[nodeId];
  if (!node) return 0;
  const bonus = (u2?.sentinel?.level || 0) >= 5 ? 1 : 0;
  return node.maxCopies + bonus;
}

export function placeU2GridNode(stateOrU2, cellIndex, nodeId) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid) return false;
  const maxCells = getU2GridDimension(u2) ** 2;
  if (cellIndex < 0 || cellIndex >= maxCells) return false;

  if (nodeId === null) {
    u2.grid.cells[cellIndex] = null;
    return true;
  }

  const node = U2_GRID_NODES[nodeId];
  if (!node || !u2.grid.unlockedNodes.includes(nodeId)) return false;
  if (u2.grid.cells[cellIndex] === nodeId) return true;

  const placed = countPlacedU2Node(u2, nodeId);
  if (placed >= getU2NodeMaxCopies(u2, nodeId)) return false;

  u2.grid.cells[cellIndex] = nodeId;
  return true;
}

export function swapU2GridCells(stateOrU2, fromIdx, toIdx) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid) return false;
  const maxCells = getU2GridDimension(u2) ** 2;
  if (
    !Number.isInteger(fromIdx) ||
    !Number.isInteger(toIdx) ||
    fromIdx === toIdx ||
    fromIdx < 0 ||
    fromIdx >= maxCells ||
    toIdx < 0 ||
    toIdx >= maxCells
  ) {
    return false;
  }
  const tmp = u2.grid.cells[fromIdx];
  u2.grid.cells[fromIdx] = u2.grid.cells[toIdx];
  u2.grid.cells[toIdx] = tmp;
  return true;
}

export function clearU2Grid(stateOrU2) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid) return;
  u2.grid.cells = Array(U2_MAX_CELLS).fill(null);
}

export function saveU2GridLoadout(stateOrU2, name) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid?.loadouts || !(name in u2.grid.loadouts)) return false;
  const out = Array(U2_MAX_CELLS).fill(null);
  for (let i = 0; i < Math.min(U2_MAX_CELLS, u2.grid.cells.length); i++) {
    out[i] = u2.grid.cells[i];
  }
  u2.grid.loadouts[name] = out;
  u2.grid.activeLoadout = name;
  return true;
}

export function loadU2GridLoadout(stateOrU2, name) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid?.loadouts || !Array.isArray(u2.grid.loadouts[name])) return false;
  const saved = u2.grid.loadouts[name];
  const activeDim = getU2GridDimension(u2);
  const savedSide = Math.round(Math.sqrt(saved.length));
  if (
    savedSide * savedSide === saved.length &&
    [3, 4, 5, 6].includes(savedSide) &&
    savedSide < activeDim
  ) {
    u2.grid.cells = remapU2GridCells(saved, savedSide, activeDim);
  } else {
    const out = Array(U2_MAX_CELLS).fill(null);
    for (let i = 0; i < Math.min(U2_MAX_CELLS, saved.length); i++) out[i] = saved[i];
    u2.grid.cells = out;
  }
  u2.grid.activeLoadout = name;
  return true;
}

function evaluateSingleU2Grid(cells, dim, globalGridMult = 1.0, activeChallenge = null) {
  const n = dim * dim;
  const orthoTable = ORTHO_CACHE[dim];
  const diagTable = DIAG_CACHE[dim];
  const lineTable = LINE_CACHE[dim];

  const links = {
    amp: [],
    diag: [],
    line: [],
    mirror: [],
    chill: [],
    thermal: [],
    bridge: [],
    invert: [],
    diagMirror: [],
  };

  // 1. Resolve echo_prism mirrors (75% of strongest orthogonal non-mirror neighbor)
  const cellEffective = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    if (id === 'echo_prism') {
      const cands = orthoTable[i]
        .map((j) => ({ idx: j, id: cells[j] }))
        .filter((c) => c.id && c.id !== 'echo_prism' && c.id !== 'singularity_mirror' && U2_GRID_NODES[c.id]);
      if (cands.length > 0) {
        cands.sort((a, b) => {
          const pa = U2_MIRROR_PRIORITY.indexOf(a.id);
          const pb = U2_MIRROR_PRIORITY.indexOf(b.id);
          return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
        });
        cellEffective[i] = { id: 'echo_prism', copied: cands[0].id, scale: 0.75 };
        links.mirror.push({ from: cands[0].idx, to: i, copiedId: cands[0].id });
      } else {
        cellEffective[i] = { id: 'echo_prism', copied: null, scale: 0 };
      }
    } else {
      cellEffective[i] = { id, copied: id, scale: 1.0 };
    }
  }

  // 2. Per-cell raw & effective heat
  //    - cryo_sink chills orthogonal hot neighbors by -1 Heat each (min 0)
  //    - phase_inverter: if adjacent to cryo_sink -> active (+55% Forge/ATK/HP);
  //      else absorbs -1 Heat from each orthogonal hot neighbor & adds +2 self Heat
  const cellHeat = new Array(n).fill(0);
  const inverterHasCryo = new Array(n).fill(false);
  let rawHeat = 0;
  let netHeat = 0;

  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    const baseH = U2_GRID_NODES[id].heat;
    if (baseH > 0) rawHeat += baseH;
    if (id === 'phase_inverter') {
      for (const j of orthoTable[i]) {
        if (cells[j] === 'cryo_sink') {
          inverterHasCryo[i] = true;
          links.invert.push({ from: j, to: i, mode: 'cryo_boost' });
        }
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    let h = U2_GRID_NODES[id].heat;
    if (h > 0) {
      let chill = 0;
      for (const j of orthoTable[i]) {
        if (cells[j] === 'cryo_sink') {
          chill += 1;
          links.chill.push({ from: j, to: i });
        } else if (cells[j] === 'phase_inverter' && !inverterHasCryo[j]) {
          chill += 1;
          links.invert.push({ from: i, to: j, mode: 'heat_absorb' });
        }
      }
      h = Math.max(0, h - chill);
    }
    if (id === 'phase_inverter' && !inverterHasCryo[i]) {
      h += 2;
    }
    cellHeat[i] = h;
    netHeat += h;
  }

  // 3. Meaningful Two-Sided Thermal Load
  const isThrottled = netHeat >= 6;
  const buffThrottle = isThrottled ? 0.5 : 1.0;

  let thermalForgeMult = 1.0;
  let thermalHpMult = 1.0;
  let supercoolGridMult = 1.0;
  let thermalStatus = 'neutral';

  if (activeChallenge === 'thermal_inversion' && netHeat > 0) {
    thermalForgeMult = Math.max(0.10, 1 - netHeat * 0.15);
    thermalHpMult = thermalForgeMult;
    thermalStatus = isThrottled ? 'throttled' : 'overheated';
  } else if (netHeat > 0) {
    const pen = Math.max(0.15, 1 - netHeat * 0.12);
    thermalForgeMult = pen;
    thermalHpMult = pen;
    thermalStatus = isThrottled ? 'throttled' : 'overheated';
  } else if (netHeat <= -3) {
    const t = Math.min(1.0, (-netHeat - 3) / 3);
    supercoolGridMult = 1.15 + 0.15 * t;
    thermalHpMult = 1.20 + 0.20 * t;
    thermalStatus = 'supercooled';
  }

  // 4. Precompute Void Bridge opposite-side orthogonal amplifier relays (50% across Left<->Right & Top<->Bottom)
  const bridgeAmpBonus = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const e = cellEffective[i];
    if (!e || e.copied !== 'void_bridge') continue;
    const r = Math.floor(i / dim);
    const c = i % dim;
    const pairs = [
      [c > 0 ? r * dim + (c - 1) : -1, c < dim - 1 ? r * dim + (c + 1) : -1],
      [r > 0 ? (r - 1) * dim + c : -1, r < dim - 1 ? (r + 1) * dim + c : -1],
    ];
    for (const [a, b] of pairs) {
      if (a < 0 || b < 0) continue;
      const ea = cellEffective[a];
      const eb = cellEffective[b];
      if (ea && ea.copied && U2_GRID_NODES[ea.copied].orthoBoost && cells[b]) {
        const boost = U2_GRID_NODES[ea.copied].orthoBoost * ea.scale * 0.50 * e.scale * buffThrottle;
        bridgeAmpBonus[b] += boost;
        links.bridge.push({ from: a, via: i, to: b, boost });
      }
      if (eb && eb.copied && U2_GRID_NODES[eb.copied].orthoBoost && cells[a]) {
        const boost = U2_GRID_NODES[eb.copied].orthoBoost * eb.scale * 0.50 * e.scale * buffThrottle;
        bridgeAmpBonus[a] += boost;
        links.bridge.push({ from: b, via: i, to: a, boost });
      }
    }
  }

  // 5. Accumulate geometric buffs, links, and linear node outputs
  const cellPower = new Array(n).fill(0);
  const hermitIsolated = new Array(n).fill(false);
  let forgeAdd = 0;
  let atkAdd = 0;
  let hpAdd = 0;
  let dustAdd = 0;
  let focusAdd = 0;
  let armCostDivAdd = 0;
  let prestigeAdd = 0;
  let sentinelXpAdd = 0;

  const applyNodeStats = (node, pwr, cellIdx, orthoOccupied, adjHeatSum) => {
    if (node.isHermit) {
      if (orthoOccupied === 0) {
        hermitIsolated[cellIdx] = true;
        atkAdd += VOID_HERMIT_ISOLATED_BONUS.combatBonus * pwr;
        hpAdd += VOID_HERMIT_ISOLATED_BONUS.combatBonus * pwr;
        forgeAdd += VOID_HERMIT_ISOLATED_BONUS.forgeBonus * pwr;
      } else {
        atkAdd += VOID_HERMIT_ISOLATED_BONUS.crowdedCombat * pwr;
        hpAdd += VOID_HERMIT_ISOLATED_BONUS.crowdedCombat * pwr;
        forgeAdd += VOID_HERMIT_ISOLATED_BONUS.crowdedForge * pwr;
      }
    }
    if (node.isInverter && inverterHasCryo[cellIdx]) {
      forgeAdd += 0.55 * pwr;
      atkAdd += 0.55 * pwr;
      hpAdd += 0.55 * pwr;
    }
    if (node.isThermalDynamo && netHeat <= 0 && rawHeat > 0) {
      const dynamoBonus = 0.25 * rawHeat * pwr;
      forgeAdd += dynamoBonus;
      atkAdd += dynamoBonus;
      hpAdd += dynamoBonus;
    }
    if (node.forge) forgeAdd += node.forge * pwr;
    if (node.atk) atkAdd += node.atk * pwr;
    if (node.hp) hpAdd += node.hp * pwr;
    if (node.dust) dustAdd += node.dust * pwr;
    if (node.focus) focusAdd += node.focus * pwr;
    if (node.armCostDiv) armCostDivAdd += node.armCostDiv * pwr;
    if (node.prestigeGain) prestigeAdd += node.prestigeGain * pwr;
    if (node.sentinelXp) sentinelXpAdd += node.sentinelXp * pwr;
    if (node.heatAtkPerAdj && adjHeatSum > 0) {
      atkAdd += node.heatAtkPerAdj * adjHeatSum * pwr;
    }
  };

  for (let i = 0; i < n; i++) {
    const e = cellEffective[i];
    if (!e || !e.copied) continue;
    const node = U2_GRID_NODES[e.copied];

    let amp = bridgeAmpBonus[i];
    let orthoOccupied = 0;
    let adjHeatSum = 0;

    for (const j of orthoTable[i]) {
      if (cells[j]) orthoOccupied++;
      if (cellHeat[j] > 0) {
        adjHeatSum += cellHeat[j];
        if (node.heatAtkPerAdj) {
          links.thermal.push({ from: j, to: i, heat: cellHeat[j] });
        }
      }
      const ne = cellEffective[j];
      if (ne && ne.copied && U2_GRID_NODES[ne.copied].orthoBoost) {
        amp += U2_GRID_NODES[ne.copied].orthoBoost * ne.scale * buffThrottle;
      }
    }
    for (const j of diagTable[i]) {
      const ne = cellEffective[j];
      if (ne && ne.copied && U2_GRID_NODES[ne.copied].diagBoost) {
        amp += U2_GRID_NODES[ne.copied].diagBoost * ne.scale * buffThrottle;
      }
    }
    for (const j of lineTable[i]) {
      const ne = cellEffective[j];
      if (ne && ne.copied && U2_GRID_NODES[ne.copied].lineBoost) {
        amp += U2_GRID_NODES[ne.copied].lineBoost * ne.scale * buffThrottle;
      }
    }

    // Record outgoing synergy links for SVG visualization
    if (node.orthoBoost) {
      for (const j of orthoTable[i]) {
        if (cells[j]) {
          links.amp.push({ from: i, to: j, boost: node.orthoBoost * e.scale * buffThrottle });
        }
      }
    }
    if (node.diagBoost) {
      for (const j of diagTable[i]) {
        if (cells[j]) {
          links.diag.push({ from: i, to: j, boost: node.diagBoost * e.scale * buffThrottle });
        }
      }
    }
    if (node.lineBoost) {
      for (const j of lineTable[i]) {
        if (cells[j]) {
          links.line.push({ from: i, to: j, boost: node.lineBoost * e.scale * buffThrottle });
        }
      }
    }

    const pwr = (1 + amp) * e.scale * globalGridMult * supercoolGridMult;
    cellPower[i] = pwr;

    if (node.isDiagMirror) {
      // Singularity Lens: copies ALL 4 diagonally adjacent non-mirror nodes at 35% strength each
      for (const j of diagTable[i]) {
        const did = cells[j];
        if (!did || did === 'echo_prism' || did === 'singularity_mirror' || !U2_GRID_NODES[did]) continue;
        links.diagMirror.push({ from: j, to: i, copiedId: did });
        applyNodeStats(U2_GRID_NODES[did], pwr * 0.35, i, orthoOccupied, adjHeatSum);
      }
      continue;
    }

    applyNodeStats(node, pwr, i, orthoOccupied, adjHeatSum);
  }

  return {
    dim,
    rawHeat,
    netHeat,
    isThrottled,
    supercooled: netHeat <= -3,
    thermalStatus,
    thermalForgeMult,
    thermalHpMult,
    supercoolGridMult,
    forgeMult: (1 + forgeAdd) * thermalForgeMult,
    atkMult: 1 + atkAdd,
    hpMult: (1 + hpAdd) * thermalHpMult,
    dustMult: 1 + dustAdd,
    focusMult: 1 + focusAdd,
    armCostDiv: 1 + armCostDivAdd,
    prestigeMult: 1 + prestigeAdd,
    sentinelXpMult: 1 + sentinelXpAdd,
    cellHeat,
    cellHeats: Array.from({ length: n }, (_, i) => (cells[i] && U2_GRID_NODES[cells[i]] ? cellHeat[i] : null)),
    cellPower,
    cellEffective,
    hermitIsolated,
    links,
  };
}

export function evaluateU2Grid(stateOrU2, globalGridMult = 1.0) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  const dim = getU2GridDimension(u2);
  const cells = u2?.grid?.cells || [];
  const activeChallenge = u2?.challenges?.active || null;

  const primary = evaluateSingleU2Grid(cells, dim, globalGridMult, activeChallenge);

  // Phase XVI: Parallel Astral Circuits (passive Idle @ 50% & Harvest @ 40%)
  const ru = u2?.reckoning?.upgrades || {};
  const activeLoadout = u2?.grid?.activeLoadout || 'push';
  const idleCells = u2?.grid?.loadouts?.idle;
  const harvestCells = u2?.grid?.loadouts?.harvest;

  const parallelIdleWeight =
    (ru.parallel_circuits_2 || 0) > 0 &&
    activeLoadout !== 'idle' &&
    Array.isArray(idleCells) &&
    idleCells.some(Boolean)
      ? U2_PARALLEL_CIRCUIT_WEIGHTS.idle
      : 0;

  const parallelHarvestWeight =
    (ru.parallel_circuits_3 || 0) > 0 &&
    activeLoadout !== 'harvest' &&
    Array.isArray(harvestCells) &&
    harvestCells.some(Boolean)
      ? U2_PARALLEL_CIRCUIT_WEIGHTS.harvest
      : 0;

  if (parallelIdleWeight > 0 || parallelHarvestWeight > 0) {
    const blend = (secondary, w) => {
      primary.forgeMult += Math.max(0, secondary.forgeMult - 1) * w;
      primary.atkMult += Math.max(0, secondary.atkMult - 1) * w;
      primary.hpMult += Math.max(0, secondary.hpMult - 1) * w;
      primary.dustMult += Math.max(0, secondary.dustMult - 1) * w;
      primary.focusMult += Math.max(0, secondary.focusMult - 1) * w;
      primary.armCostDiv += Math.max(0, secondary.armCostDiv - 1) * w;
      primary.prestigeMult += Math.max(0, secondary.prestigeMult - 1) * w;
      primary.sentinelXpMult += Math.max(0, secondary.sentinelXpMult - 1) * w;
    };
    if (parallelIdleWeight > 0) {
      blend(evaluateSingleU2Grid(idleCells, dim, globalGridMult, activeChallenge), parallelIdleWeight);
    }
    if (parallelHarvestWeight > 0) {
      blend(evaluateSingleU2Grid(harvestCells, dim, globalGridMult, activeChallenge), parallelHarvestWeight);
    }
  }

  return {
    ...primary,
    parallelIdleWeight,
    parallelHarvestWeight,
  };
}

export function encodeU2GridBlueprint(cells, dim = 3) {
  const d = [3, 4, 5, 6, 7].includes(dim) ? dim : 3;
  const total = d * d;
  const tokens = new Array(total);
  for (let i = 0; i < total; i++) {
    const id = Array.isArray(cells) ? cells[i] : null;
    tokens[i] = id && U2_GRID_NODES[id] ? id : '-';
  }
  return `AFG2:${d}:${tokens.join(',')}`;
}

export function importU2GridBlueprint(stateOrU2, rawCode) {
  const u2 = stateOrU2?.u2 ? stateOrU2.u2 : stateOrU2;
  if (!u2?.grid) return { ok: false, error: 'Astral Circuit not initialized.' };
  if (typeof rawCode !== 'string' || !rawCode.trim()) {
    return { ok: false, error: 'Blueprint code is empty.' };
  }
  const parts = rawCode.trim().split(':');
  if (parts.length !== 3 || parts[0] !== 'AFG2') {
    return { ok: false, error: 'Invalid Astral Circuit blueprint format. Expected AFG2:<dim>:<nodes>.' };
  }
  const dim = Number(parts[1]);
  if (!Number.isInteger(dim) || ![3, 4, 5, 6, 7].includes(dim)) {
    return { ok: false, error: 'Unsupported Astral Circuit dimension (must be 3, 4, 5, 6, or 7).' };
  }
  const activeDim = getU2GridDimension(u2);
  if (dim > activeDim) {
    return {
      ok: false,
      error: `Blueprint requires a ${dim}×${dim} Astral Circuit (current circuit is ${activeDim}×${activeDim}).`,
    };
  }
  const tokens = parts[2].split(',').map((t) => t.trim());
  if (tokens.length !== dim * dim) {
    return { ok: false, error: `Expected ${dim * dim} cells for a ${dim}×${dim} blueprint.` };
  }

  const unlocked = new Set(u2.grid.unlockedNodes || []);
  const counts = {};
  const nextCells = Array(U2_MAX_CELLS).fill(null);
  let placed = 0;
  let skippedLocked = 0;
  let skippedCap = 0;

  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      const token = tokens[r * dim + c];
      if (!token || token === '-') continue;
      const node = U2_GRID_NODES[token];
      if (!node || !unlocked.has(token)) {
        skippedLocked++;
        continue;
      }
      const used = counts[token] || 0;
      if (used >= getU2NodeMaxCopies(u2, token)) {
        skippedCap++;
        continue;
      }
      nextCells[r * activeDim + c] = token;
      counts[token] = used + 1;
      placed++;
    }
  }

  u2.grid.cells = nextCells;
  return { ok: true, dim, placed, skippedLocked, skippedCap };
}
