/**
 * Dynamic Resonance Circuit Grid evaluator (3x3 -> 4x4 -> 5x5 -> 6x6).
 * Features:
 *  - Orthogonal adjacency Amplifiers, Omega Relays, Omega Cores, and Echo Mirrors.
 *  - Thermal Load (Heat vs. Coolant): Staying cool grants +25% Focus & Incubator Stability;
 *    Overheating grants +20% extra Forge & Combat per excess Heat at the cost of Construct HP & Focus speed!
 *  - Zone Flux Anomalies: Every 5 zones shifts which row/slot is supercharged (+40%).
 *  - Parallel Timeline II (unlocked at Convergence): Passively runs your saved 'idle' loadout in the background!
 *  - Parallel Timeline III (unlocked at Transcendence): Passively runs BOTH 'idle' AND 'harvest' loadouts alongside Push!
 */

import { GRID_NODES } from './config.mjs';

export function getGridDimension(state) {
  if ((state.transcendence?.upgrades?.grid_expand_6 || 0) > 0) return 6;
  if ((state.eternity?.upgrades?.grid_expand_5 || 0) > 0) return 5;
  if ((state.convergence?.upgrades?.grid_expand_4 || 0) > 0) return 4;
  return 3;
}

/**
 * Remaps a flat row-major grid array from oldDim×oldDim to newDim×newDim,
 * preserving each cell's (row, col) coordinates in the top-left and filling
 * newly added right columns / bottom rows with null.
 */
export function remapGridCells(cells, oldDim, newDim) {
  const out = Array(36).fill(null);
  if (!Array.isArray(cells) || oldDim <= 0 || newDim <= 0) return out;
  const copyDim = Math.min(oldDim, newDim);
  for (let r = 0; r < copyDim; r++) {
    for (let c = 0; c < copyDim; c++) {
      out[r * newDim + c] = cells[r * oldDim + c] ?? null;
    }
  }
  return out;
}

/**
 * Remaps active grid cells and all saved loadouts when the Resonance Grid expands.
 */
export function remapStateGrid(state, oldDim, newDim) {
  if (!state?.grid || oldDim === newDim || oldDim <= 0 || newDim <= 0) return;
  state.grid.cells = remapGridCells(state.grid.cells, oldDim, newDim);
  if (state.grid.loadouts) {
    for (const key of Object.keys(state.grid.loadouts)) {
      if (Array.isArray(state.grid.loadouts[key])) {
        state.grid.loadouts[key] = remapGridCells(state.grid.loadouts[key], oldDim, newDim);
      }
    }
  }
}

export function getThermalCap(dim) {
  return dim === 6 ? 27 : dim === 5 ? 18 : dim === 4 ? 11 : 6;
}

export function getMaxCopiesPerNode(state) {
  let copies = 2;
  if (state.challenges?.completed?.hollow_circuit) copies += 1;
  if ((state.transcendence?.count || 0) >= 4) copies += 1;
  if (state.challenges?.completed?.cosmic_entropy) copies += 1;
  return copies;
}

export const MAX_COPIES_PER_NODE = 2;

const NEIGHBOR_CACHE = {};
for (const dim of [3, 4, 5, 6]) {
  const table = new Array(dim * dim);
  for (let index = 0; index < dim * dim; index++) {
    const row = Math.floor(index / dim);
    const col = index % dim;
    const out = [];
    if (row > 0) out.push((row - 1) * dim + col);
    if (row < dim - 1) out.push((row + 1) * dim + col);
    if (col > 0) out.push(row * dim + (col - 1));
    if (col < dim - 1) out.push(row * dim + (col + 1));
    table[index] = out;
  }
  NEIGHBOR_CACHE[dim] = table;
}

export function getNeighbors(index, dim = 3) {
  const cached = NEIGHBOR_CACHE[dim];
  if (cached && index >= 0 && index < cached.length) return cached[index];
  const row = Math.floor(index / dim);
  const col = index % dim;
  const out = [];
  if (row > 0) out.push((row - 1) * dim + col);
  if (row < dim - 1) out.push((row + 1) * dim + col);
  if (col > 0) out.push(row * dim + (col - 1));
  if (col < dim - 1) out.push(row * dim + (col + 1));
  return out;
}

/**
 * Returns the active Zone Flux Anomaly that supercharges specific cells (+40%)
 * so optimal layouts shift dynamically as you push through Rift Zones.
 */
export function getZoneFluxAnomaly(zone, dim) {
  const phase = Math.floor(Math.max(0, zone - 1) / 5) % 3;
  if (phase === 0) {
    return {
      name: 'Crown Surge (Top Row +40%)',
      isBoosted: (idx) => Math.floor(idx / dim) === 0,
    };
  }
  if (phase === 1) {
    const center = Math.floor(dim / 2);
    return {
      name: 'Core Spine (Center Col +40%)',
      isBoosted: (idx) => idx % dim === center,
    };
  }
  return {
    name: 'Diagonal Flux (Main Diagonal +40%)',
    isBoosted: (idx) => Math.floor(idx / dim) === idx % dim,
  };
}

/**
 * Spatial Rift Boss Hazards (active every 5th Zone: Z5, Z10, Z15, ...).
 * Directly couples Rift combat to your Resonance Circuit board!
 */
export function getBossCircuitHazard(zone) {
  if (zone < 5 || zone % 5 !== 0) {
    return { id: 'none', name: 'None', ambientHeat: 0, anomalyMult: 1.4, freezesBottomRow: false };
  }
  const mod = zone % 15;
  if (mod === 5) {
    return {
      id: 'solar_flare',
      name: 'Solar Flare (+3 Ambient Heat)',
      ambientHeat: 3,
      anomalyMult: 1.4,
      freezesBottomRow: false,
    };
  }
  if (mod === 10) {
    return {
      id: 'cryo_lock',
      name: 'Cryo Lock (-3 Heat · Bottom Row Frozen unless Coolant-adjacent)',
      ambientHeat: -3,
      anomalyMult: 1.4,
      freezesBottomRow: true,
    };
  }
  return {
    id: 'phase_storm',
    name: 'Phase Storm (Zone Flux Surge boosted to +90%!)',
    ambientHeat: 0,
    anomalyMult: 1.9,
    freezesBottomRow: false,
  };
}

export function getThermalTemperMult(thermalFlux = 0) {
  return 1 + Math.log10(1 + Math.max(0, thermalFlux)) * 0.14;
}

const MIRROR_PRIORITY = [
  'omega_core',
  'astral_prism',
  'void_conduit',
  'timeline_anchor',
  'quantum_core',
  'cosmic_cryo',
  'siphon',
  'temporal_nexus',
  'singularity_lens',
  'catalyst',
  'bastion_core',
  'chronometer',
  'prism',
  'omega_relay',
  'amplifier',
];

function evaluateCells(cells, dim, maxZone, zone, globalGridMult, thermalFlux = 0) {
  const totalCells = dim * dim;
  const anomaly = getZoneFluxAnomaly(zone, dim);
  const hazard = getBossCircuitHazard(zone);
  const temperMult = getThermalTemperMult(thermalFlux);

  let forgeAdd = 0;
  let combatAdd = 0;
  let focusAdd = 0;
  let costDivAdd = 0;
  let shardAdd = 0;
  let chrononAdd = 0;
  let essenceAdd = 0;
  let coreAdd = 0;
  let lootAdd = 0;
  let incubatorAdd = 0;
  let chronoGen = 0;
  let totalHeat = hazard.ambientHeat;

  const links = { amp: [], mirror: [], thaw: [], catalyst: [] };

  const frozenCells = Array(totalCells).fill(false);
  if (hazard.freezesBottomRow) {
    const startBottom = (dim - 1) * dim;
    for (let i = startBottom; i < totalCells; i++) {
      const coolantNeighbors = getNeighbors(i, dim).filter((n) => {
        const nid = cells[n];
        return nid && (GRID_NODES[nid]?.heat || 0) < 0;
      });
      const hasAdjacentCoolant = coolantNeighbors.length > 0;
      const selfCoolant = cells[i] && (GRID_NODES[cells[i]]?.heat || 0) < 0;
      if (!hasAdjacentCoolant && !selfCoolant) {
        frozenCells[i] = true;
      } else if (hasAdjacentCoolant && cells[i]) {
        for (const coolantIdx of coolantNeighbors) {
          links.thaw.push({ from: coolantIdx, to: i });
        }
      }
    }
  }

  const cellEffective = Array(totalCells).fill(null);
  const cellHeats = Array(totalCells).fill(null);

  for (let i = 0; i < totalCells; i++) {
    const nodeId = cells[i];
    if (!nodeId || !GRID_NODES[nodeId]) continue;
    if (frozenCells[i]) {
      cellHeats[i] = 0;
      continue;
    }
    const h = GRID_NODES[nodeId].heat || 0;
    cellHeats[i] = h;
    totalHeat += h;

    if (nodeId === 'mirror') {
      const candidates = getNeighbors(i, dim)
        .map((n) => ({ idx: n, id: cells[n] }))
        .filter((c) => c.id && c.id !== 'mirror' && GRID_NODES[c.id]);
      if (candidates.length === 0) {
        cellEffective[i] = { id: 'mirror', copied: null };
      } else {
        candidates.sort((a, b) => {
          const pa = MIRROR_PRIORITY.indexOf(a.id);
          const pb = MIRROR_PRIORITY.indexOf(b.id);
          return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
        });
        cellEffective[i] = { id: 'mirror', copied: candidates[0].id };
        links.mirror.push({ from: candidates[0].idx, to: i, copiedId: candidates[0].id });
      }
    } else {
      cellEffective[i] = { id: nodeId, copied: nodeId };
    }
  }

  const cellPower = Array(totalCells).fill(0);

  for (let i = 0; i < totalCells; i++) {
    const eff = cellEffective[i];
    if (!eff || !eff.copied) continue;

    const neighbors = getNeighbors(i, dim);
    let ampBoost = 0;
    let ampCount = 0;
    let nonEmptyNeighbors = 0;

    for (const n of neighbors) {
      if (cells[n]) nonEmptyNeighbors++;
      const nEff = cellEffective[n];
      if (nEff && nEff.copied) {
        const nb = GRID_NODES[nEff.copied]?.baseEffect?.neighborBoost;
        if (nb) {
          ampBoost += nb;
          ampCount++;
        }
      }
    }

    const anomalyMult = anomaly.isBoosted(i) ? hazard.anomalyMult : 1.0;
    const totalMult = (1 + ampBoost) * anomalyMult * globalGridMult * temperMult;
    cellPower[i] = totalMult;

    const node = GRID_NODES[eff.copied];
    const b = node.baseEffect;

    if (b.neighborBoost) {
      for (const n of neighbors) {
        if (!frozenCells[n] && cells[n]) {
          links.amp.push({ from: i, to: n, boost: b.neighborBoost });
        }
      }
    }

    if (eff.copied === 'catalyst') {
      for (const n of neighbors) {
        if (!frozenCells[n] && cells[n]) {
          links.catalyst.push({ from: n, to: i });
        }
      }
    }

    if (b.forgeMult) {
      const synergyBonus = eff.copied === 'catalyst' ? nonEmptyNeighbors * 0.25 : 0;
      forgeAdd += (b.forgeMult + synergyBonus) * totalMult;
    }
    if (b.forgePerZone) forgeAdd += b.forgePerZone * maxZone * totalMult;
    if (b.combatMult) combatAdd += b.combatMult * totalMult;
    if (b.combatPerZone) combatAdd += b.combatPerZone * maxZone * totalMult;
    if (b.focusMult) focusAdd += b.focusMult * totalMult;
    if (b.chronoGen) chronoGen += b.chronoGen * totalMult;
    if (b.costDiv) costDivAdd += (b.costDiv + ampCount * 0.15) * totalMult;
    if (b.shardMult) shardAdd += b.shardMult * totalMult;
    if (b.chrononMult) chrononAdd += b.chrononMult * totalMult;
    if (b.essenceMult) essenceAdd += b.essenceMult * totalMult;
    if (b.coreMult) coreAdd += b.coreMult * totalMult;
    if (b.lootMult) lootAdd += b.lootMult * totalMult;
    if (b.incubatorMult) incubatorAdd += b.incubatorMult * totalMult;
  }

  // Thermal load tradeoff
  const thermalCap = getThermalCap(dim);
  const overheat = Math.max(0, totalHeat - thermalCap);
  const isOverheated = overheat > 0;
  const thermalOutputMult = isOverheated ? 1 + overheat * 0.20 : 1.0;
  const thermalHpMult = isOverheated ? Math.max(0.45, 1 - overheat * 0.10) : 1.0;
  const thermalIdleMult = isOverheated ? Math.max(0.50, 1 - overheat * 0.08) : 1.25; // +25% stability when cool!

  return {
    dim,
    anomaly,
    hazard,
    frozenCells,
    thermalFlux,
    thermalTemperMult: temperMult,
    heat: totalHeat,
    thermalCap,
    overheat,
    isOverheated,
    thermalHpMult,
    forgeMult: (1 + forgeAdd) * thermalOutputMult,
    combatMult: (1 + combatAdd) * thermalOutputMult,
    focusSpeedMult: (1 + focusAdd) * thermalIdleMult,
    costDivisor: 1 + costDivAdd,
    shardMult: 1 + shardAdd,
    chrononMult: 1 + chrononAdd,
    essenceMult: 1 + essenceAdd,
    coreMult: 1 + coreAdd,
    lootMult: 1 + lootAdd,
    incubatorSpeedMult: (1 + incubatorAdd) * thermalIdleMult,
    chronoGen,
    cellPower,
    cellHeats,
    cellEffective,
    links,
  };
}

export function evaluateGrid(state, globalGridMult = 1.0) {
  const dim = getGridDimension(state);
  const totalCells = dim * dim;

  if (state.challenges?.active === 'hollow_circuit' || state.challenges?.active === 'void_eclipse') {
    return {
      dim,
      anomaly: getZoneFluxAnomaly(state.rift.zone, dim),
      hazard: getBossCircuitHazard(state.rift.zone),
      frozenCells: Array(totalCells).fill(false),
      thermalFlux: state.grid.thermalFlux || 0,
      thermalTemperMult: 1,
      heat: 0,
      thermalCap: getThermalCap(dim),
      overheat: 0,
      isOverheated: false,
      thermalHpMult: 1,
      forgeMult: 1,
      combatMult: 1,
      focusSpeedMult: 1,
      costDivisor: 1,
      shardMult: 1,
      chrononMult: 1,
      essenceMult: 1,
      coreMult: 1,
      lootMult: 1,
      incubatorSpeedMult: 1,
      chronoGen: 0,
      parallelActive: false,
      parallelWeight: 0,
      parallelHarvestActive: false,
      parallelHarvestWeight: 0,
      cellPower: Array(totalCells).fill(0),
      cellHeats: Array(totalCells).fill(null),
      cellEffective: Array(totalCells).fill(null),
      links: { amp: [], mirror: [], thaw: [], catalyst: [] },
    };
  }

  const primary = evaluateCells(
    state.grid.cells,
    dim,
    Math.max(0, state.rift.maxZoneRun),
    state.rift.zone,
    globalGridMult,
    state.grid.thermalFlux || 0
  );

  // Parallel Timeline II (unlocked on Convergence / upgraded on Eternity & Transcendence):
  // Passively runs your saved 'idle' loadout alongside your active circuit!
  const parallelWeight =
    (state.transcendence?.count || 0) > 0
      ? 0.80
      : (state.eternity?.count || 0) > 0
      ? 0.65
      : (state.convergence?.count || 0) > 0
      ? 0.35
      : 0;

  const idleCells = state.grid.loadouts?.idle;
  const hasIdleLoadout = Array.isArray(idleCells) && idleCells.some((c) => c !== null);

  if (parallelWeight > 0 && hasIdleLoadout && state.grid.activeLoadout !== 'idle') {
    const bg = evaluateCells(
      idleCells,
      dim,
      Math.max(0, state.rift.maxZoneRun),
      state.rift.zone,
      globalGridMult * parallelWeight
    );
    primary.focusSpeedMult += (bg.focusSpeedMult - 1);
    primary.incubatorSpeedMult += (bg.incubatorSpeedMult - 1);
    primary.chronoGen += bg.chronoGen;
    primary.forgeMult += (bg.forgeMult - 1) * 0.5;
    primary.parallelActive = true;
    primary.parallelWeight = parallelWeight;
  } else {
    primary.parallelActive = false;
    primary.parallelWeight = parallelWeight;
  }

  // Parallel Timeline III (Phase IX, unlocked via Transcendence upgrade):
  // Passively runs your saved 'harvest' loadout alongside BOTH Push and Idle!
  const hasParallel3 = (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0;
  const parallelHarvestWeight = hasParallel3 ? 0.60 : 0;
  const harvestCells = state.grid.loadouts?.harvest;
  const hasHarvestLoadout = Array.isArray(harvestCells) && harvestCells.some((c) => c !== null);

  if (parallelHarvestWeight > 0 && hasHarvestLoadout && state.grid.activeLoadout !== 'harvest') {
    const bgH = evaluateCells(
      harvestCells,
      dim,
      Math.max(0, state.rift.maxZoneRun),
      state.rift.zone,
      globalGridMult * parallelHarvestWeight
    );
    primary.shardMult += (bgH.shardMult - 1);
    primary.chrononMult += (bgH.chrononMult - 1);
    primary.essenceMult += (bgH.essenceMult - 1);
    primary.coreMult += (bgH.coreMult - 1);
    primary.lootMult += (bgH.lootMult - 1);
    primary.forgeMult += (bgH.forgeMult - 1) * 0.5;
    primary.combatMult += (bgH.combatMult - 1) * 0.5;
    primary.parallelHarvestActive = true;
    primary.parallelHarvestWeight = parallelHarvestWeight;
  } else {
    primary.parallelHarvestActive = false;
    primary.parallelHarvestWeight = parallelHarvestWeight;
  }

  return primary;
}

/**
 * Encodes the active dim×dim Resonance Circuit cells into a compact shareable blueprint string:
 *   AFG1:<dim>:<comma-separated nodeIds or '-' for empty>
 */
export function encodeGridBlueprint(cells, dim = 3) {
  const d = [3, 4, 5, 6].includes(dim) ? dim : 3;
  const total = d * d;
  const tokens = new Array(total);
  for (let i = 0; i < total; i++) {
    const id = Array.isArray(cells) ? cells[i] : null;
    tokens[i] = id && GRID_NODES[id] ? id : '-';
  }
  return `AFG1:${d}:${tokens.join(',')}`;
}

/**
 * Validates and applies an AFG1:<dim>:<nodes> Resonance Circuit blueprint to state.grid.cells.
 * Preserves 2D row/col adjacency when importing a smaller blueprint into a larger grid,
 * skips locked/unknown nodes cleanly, and respects getMaxCopiesPerNode(state).
 */
export function importGridBlueprint(state, rawCode) {
  if (typeof rawCode !== 'string' || !rawCode.trim()) {
    return { ok: false, error: 'Blueprint code is empty.' };
  }
  const trimmed = rawCode.trim();
  const parts = trimmed.split(':');
  if (parts.length !== 3 || parts[0] !== 'AFG1') {
    return { ok: false, error: 'Invalid blueprint format. Expected AFG1:<dim>:<nodes>.' };
  }

  const dim = Number(parts[1]);
  if (!Number.isInteger(dim) || ![3, 4, 5, 6].includes(dim)) {
    return { ok: false, error: 'Unsupported grid dimension in blueprint (must be 3, 4, 5, or 6).' };
  }

  const activeDim = getGridDimension(state);
  if (dim > activeDim) {
    return {
      ok: false,
      error: `Blueprint requires a ${dim}×${dim} Resonance Grid (current grid is ${activeDim}×${activeDim}).`,
    };
  }

  const tokens = parts[2].split(',').map((t) => t.trim());
  const expected = dim * dim;
  if (tokens.length !== expected) {
    return {
      ok: false,
      error: `Expected ${expected} cells for a ${dim}×${dim} blueprint, got ${tokens.length}.`,
    };
  }

  const unlocked = new Set(state.grid?.unlockedNodes || []);
  const maxCopies = getMaxCopiesPerNode(state);
  const counts = {};
  const nextCells = Array(36).fill(null);

  let placed = 0;
  let skippedLocked = 0;
  let skippedCap = 0;

  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      const token = tokens[r * dim + c];
      if (!token || token === '-') continue;
      if (!GRID_NODES[token] || !unlocked.has(token)) {
        skippedLocked++;
        continue;
      }
      const used = counts[token] || 0;
      if (used >= maxCopies) {
        skippedCap++;
        continue;
      }
      nextCells[r * activeDim + c] = token;
      counts[token] = used + 1;
      placed++;
    }
  }

  state.grid.cells = nextCells;
  return { ok: true, dim, placed, skippedLocked, skippedCap };
}

export function countPlacedNode(state, nodeId) {
  const limit = getGridDimension(state) ** 2;
  let count = 0;
  for (let i = 0; i < limit; i++) {
    if (state.grid.cells[i] === nodeId) count++;
  }
  return count;
}
