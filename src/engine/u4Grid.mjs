/**
 * The Axiom Citadel — Main Axiom Circuit Grid (4x4 -> 5x5 -> 6x6 -> 7x7, 49-cell backing array).
 * 15 Spatial Nodes + 3-Regime Thermal Polarity (Cryo Idle-Farm / Temperate H=0 Harvest / Pyro Push).
 * Pure, DOM-free ES module.
 */

import { U4_BALANCE, U4_GRID_NODES } from './u4Config.mjs';

export const U4_MAX_GRID_CELLS = 49;

export function getU4GridDimension(u4) {
  if (!u4) return 4;
  if (u4.challenges?.active === 'c_narrow_matrix') return 4;
  const p = u4.perks || {};
  if (p.grid_expand_7_u4 > 0) return 7;
  if (p.grid_expand_6_u4 > 0) return 6;
  if (p.grid_expand_5_u4 > 0) return 5;
  return 4;
}

export function getU4NodeMaxCopies(nodeId) {
  return U4_GRID_NODES[nodeId]?.maxCopies || 0;
}

export function countPlacedU4Node(u4, nodeId) {
  const dim = getU4GridDimension(u4);
  const cells = u4?.grid?.cells || [];
  let n = 0;
  for (let i = 0; i < dim * dim; i++) {
    if (cells[i] === nodeId) n++;
  }
  return n;
}

export function remapU4GridCells(cells, oldDim, newDim) {
  const out = Array(U4_MAX_GRID_CELLS).fill(null);
  if (!Array.isArray(cells)) return out;
  const limit = Math.min(oldDim, newDim);
  for (let r = 0; r < limit; r++) {
    for (let c = 0; c < limit; c++) {
      out[r * newDim + c] = cells[r * oldDim + c] || null;
    }
  }
  return out;
}

/**
 * Evaluates the Axiom Circuit Grid deterministically.
 * `ctx` optionally supplies `{ manifoldSinkSum, vaultScore }` for cross-system nodes.
 */
let _lastGridKey = '';
let _lastGridResult = null;

export function evaluateU4Grid(u4, ctx = null) {
  const dim = getU4GridDimension(u4);
  const totalCells = dim * dim;
  const cells = u4?.grid?.cells || [];
  const wardenLv = u4?.warden?.level || 0;
  const meltdownLimit = U4_BALANCE.meltdownBase + (wardenLv >= 20 ? U4_BALANCE.meltdownWardenBonus : 0);

  let key = `${dim}|${meltdownLimit}|${ctx?.manifoldSinkSum || 0}|${ctx?.vaultScore || 0}`;
  for (let i = 0; i < totalCells; i++) {
    if (cells[i]) key += `|${i}:${cells[i]}`;
  }
  if (key === _lastGridKey && _lastGridResult) return _lastGridResult;

  // 1. Per-cell effective heat (Thermal Inverter flips heat sign of the node directly north of it!)
  const cellHeats = Array(totalCells).fill(0);
  const invertedSet = new Set();
  for (let i = 0; i < totalCells; i++) {
    if (cells[i] === 'thermal_inverter') {
      const r = Math.floor(i / dim);
      const c = i % dim;
      if (r > 0 && cells[(r - 1) * dim + c]) {
        invertedSet.add((r - 1) * dim + c);
      }
    }
  }

  let netHeat = 0;
  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id || !U4_GRID_NODES[id]) continue;
    let h = U4_GRID_NODES[id].heat || 0;
    if (invertedSet.has(i)) h = -h;
    cellHeats[i] = h;
    netHeat += h;
  }

  const isMeltdown = netHeat >= meltdownLimit;
  const clampedHeat = Math.max(U4_BALANCE.thermalMin, Math.min(U4_BALANCE.thermalMax, netHeat));

  // 3-Regime Thermal Polarity
  let regime = 'temperate';
  if (isMeltdown) regime = 'meltdown';
  else if (netHeat >= 4) regime = 'pyro';
  else if (netHeat <= -4) regime = 'cryo';

  // Linear thermal bonuses (zero runaway exponentials!)
  let thermalAtkBonus = 0;
  let thermalHpBonus = 0;
  let thermalForgeBonus = 0;
  let thermalDustBonus = 0;
  let thermalShardBonus = 0;

  if (!isMeltdown) {
    if (clampedHeat > 0) {
      // Pyro Push: up to +90% ATK & +45% Forge at +18
      thermalAtkBonus = clampedHeat * 0.05;
      thermalForgeBonus = clampedHeat * 0.025;
    } else if (clampedHeat < 0) {
      // Cryo Idle-Farm: up to +90% Dust, +54% Forge, +36% HP at -18
      const cold = -clampedHeat;
      thermalDustBonus = cold * 0.05;
      thermalForgeBonus = cold * 0.03;
      thermalHpBonus = cold * 0.02;
    } else {
      // Temperate H=0 Harvest: crisp +50% Axiom Shards & +25% Row-Clear Rewards
      thermalShardBonus = 0.50;
    }
  }
  const thermalRowBonus = !isMeltdown && netHeat === 0 ? 0.25 : 0;

  // 2. Spatial amplifiers & synergy links
  const cellMults = Array(totalCells).fill(1.0);
  const links = [];

  const isGen = (id) => {
    const r = U4_GRID_NODES[id]?.role;
    return r === 'forge' || r === 'atk' || r === 'hp' || r === 'dust' || r === 'shards';
  };

  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id) continue;
    const r = Math.floor(i / dim);
    const c = i % dim;

    if (id === 'perimeter_anchor') {
      const onRim = r === 0 || r === dim - 1 || c === 0 || c === dim - 1;
      if (onRim) {
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < dim && nc >= 0 && nc < dim) {
            const ni = nr * dim + nc;
            if (isGen(cells[ni])) {
              cellMults[ni] += 0.60;
              links.push({ from: i, to: ni, type: 'amp', label: '+60%' });
            }
          }
        }
      }
    } else if (id === 'diagonal_lens') {
      const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < dim && nc >= 0 && nc < dim) {
          const ni = nr * dim + nc;
          if (isGen(cells[ni])) {
            cellMults[ni] += 0.30;
            links.push({ from: i, to: ni, type: 'diag', label: '+30%' });
          }
        }
      }
    } else if (id === 'parity_conduit') {
      const parity = (r + c) & 1;
      for (let k = 0; k < dim; k++) {
        if (k !== c && ((r + k) & 1) === parity) {
          const ni = r * dim + k;
          if (isGen(cells[ni])) {
            cellMults[ni] += 0.15;
            links.push({ from: i, to: ni, type: 'parity', label: '+15%' });
          }
        }
        if (k !== r && ((k + c) & 1) === parity) {
          const ni = k * dim + c;
          if (isGen(cells[ni])) {
            cellMults[ni] += 0.15;
            links.push({ from: i, to: ni, type: 'parity', label: '+15%' });
          }
        }
      }
    } else if (id === 'knight_relay') {
      const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of jumps) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < dim && nc >= 0 && nc < dim) {
          const ni = nr * dim + nc;
          if (isGen(cells[ni])) {
            cellMults[ni] += 0.35;
            links.push({ from: i, to: ni, type: 'knight', label: '+35%' });
          }
        }
      }
    } else if (id === 'thermal_inverter') {
      if (r > 0 && cells[(r - 1) * dim + c]) {
        links.push({ from: i, to: (r - 1) * dim + c, type: 'invert', label: 'Flip Heat' });
      }
    }
  }

  // 3. Sum linear node contributions
  let forgeAdd = thermalForgeBonus;
  let atkAdd = thermalAtkBonus;
  let hpAdd = thermalHpBonus;
  let dustAdd = thermalDustBonus;
  let shardAdd = thermalShardBonus;
  let rowAdd = thermalRowBonus;

  const manifoldSinkSum = Math.max(0, Number(ctx?.manifoldSinkSum) || 0);
  const vaultScore = Math.max(0, Number(ctx?.vaultScore) || 0);

  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id) continue;
    const cm = cellMults[i];
    const r = Math.floor(i / dim);
    const c = i % dim;

    switch (id) {
      case 'axiom_forge':
        forgeAdd += 0.45 * cm;
        break;
      case 'war_spire':
        atkAdd += 0.45 * cm;
        break;
      case 'bastion_core':
        hpAdd += 0.45 * cm;
        break;
      case 'dust_harvester':
        dustAdd += 0.50 * cm;
        break;
      case 'shard_mint':
        shardAdd += 0.35 * cm;
        break;
      case 'cryo_siphon':
        if (!isMeltdown && netHeat <= -6) {
          dustAdd += 0.20;
          forgeAdd += 0.15;
        }
        break;
      case 'pyro_igniter':
        if (!isMeltdown && netHeat >= 6) {
          atkAdd += 0.25;
        }
        break;
      case 'row_harmonizer': {
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < dim && nc >= 0 && nc < dim) {
            const ni = nr * dim + nc;
            if (cells[ni] === 'shard_mint' || cells[ni] === 'axiom_forge') {
              rowAdd += 0.20;
              links.push({ from: i, to: ni, type: 'row', label: '+20% Row' });
            }
          }
        }
        break;
      }
      case 'manifold_coupler': {
        const bonus = 0.15 * manifoldSinkSum;
        atkAdd += bonus;
        hpAdd += bonus;
        forgeAdd += bonus;
        break;
      }
      case 'vault_resonator': {
        const bonus = 0.0025 * vaultScore;
        atkAdd += bonus;
        hpAdd += bonus;
        shardAdd += bonus;
        break;
      }
      default:
        break;
    }
  }

  const penalty = isMeltdown ? U4_BALANCE.meltdownPenalty : 1.0;

  const result = {
    dim,
    netHeat,
    meltdownLimit,
    isMeltdown,
    regime,
    cellHeats,
    cellMults,
    links,
    forgeMult: Math.max(0.25, (1 + forgeAdd) * penalty),
    atkMult: Math.max(0.25, (1 + atkAdd) * penalty),
    hpMult: Math.max(0.25, (1 + hpAdd) * penalty),
    dustMult: Math.max(0.25, (1 + dustAdd) * penalty),
    shardMult: Math.max(0.25, (1 + shardAdd) * penalty),
    rowRewardMult: Math.max(0.25, (1 + rowAdd) * penalty),
  };
  _lastGridKey = key;
  _lastGridResult = result;
  return result;
}

export function placeU4GridNode(state, cellIdx, nodeId) {
  const u4 = state?.u4;
  if (!u4) return false;
  const dim = getU4GridDimension(u4);
  if (!Number.isInteger(cellIdx) || cellIdx < 0 || cellIdx >= dim * dim) return false;

  if (nodeId === null || nodeId === '') {
    u4.grid.cells[cellIdx] = null;
    return true;
  }
  const def = U4_GRID_NODES[nodeId];
  if (!def || (u4.rift.maxZoneAll || 1) < def.unlockZone) return false;
  if (u4.grid.cells[cellIdx] === nodeId) return true;
  if (countPlacedU4Node(u4, nodeId) >= def.maxCopies) return false;

  u4.grid.cells[cellIdx] = nodeId;
  return true;
}

export function swapU4GridCells(state, idxA, idxB) {
  const u4 = state?.u4;
  if (!u4) return false;
  const dim = getU4GridDimension(u4);
  const maxCells = dim * dim;
  if (
    !Number.isInteger(idxA) ||
    !Number.isInteger(idxB) ||
    idxA === idxB ||
    idxA < 0 ||
    idxB < 0 ||
    idxA >= maxCells ||
    idxB >= maxCells
  ) {
    return false;
  }
  const tmp = u4.grid.cells[idxA];
  u4.grid.cells[idxA] = u4.grid.cells[idxB];
  u4.grid.cells[idxB] = tmp;
  return true;
}

export function clearU4Grid(state) {
  if (!state?.u4?.grid) return false;
  state.u4.grid.cells = Array(U4_MAX_GRID_CELLS).fill(null);
  return true;
}

export function saveU4GridLoadout(state, name) {
  const u4 = state?.u4;
  if (!u4?.grid?.loadouts || !(name in u4.grid.loadouts)) return false;
  u4.grid.loadouts[name] = u4.grid.cells.slice(0, U4_MAX_GRID_CELLS);
  u4.grid.activeLoadout = name;
  return true;
}

export function loadU4GridLoadout(state, name) {
  const u4 = state?.u4;
  if (!u4?.grid?.loadouts || !Array.isArray(u4.grid.loadouts[name])) return false;
  const dim = getU4GridDimension(u4);
  const maxZone = u4.rift?.maxZoneAll || 1;
  const src = u4.grid.loadouts[name];
  const out = Array(U4_MAX_GRID_CELLS).fill(null);
  const counts = {};
  for (let i = 0; i < dim * dim; i++) {
    const id = src[i];
    if (!id || !U4_GRID_NODES[id]) continue;
    const def = U4_GRID_NODES[id];
    if (maxZone < def.unlockZone) continue;
    if ((counts[id] || 0) >= def.maxCopies) continue;
    out[i] = id;
    counts[id] = (counts[id] || 0) + 1;
  }
  u4.grid.cells = out;
  u4.grid.activeLoadout = name;
  return true;
}

export function encodeU4GridBlueprint(u4) {
  const dim = getU4GridDimension(u4);
  const slice = (u4?.grid?.cells || []).slice(0, dim * dim).map((c) => c || '');
  return `AFG4:${dim}:${slice.join(',')}`;
}

export function importU4GridBlueprint(state, code) {
  const u4 = state?.u4;
  if (!u4 || typeof code !== 'string') return { ok: false, placed: 0, skipped: 0, error: 'Invalid code' };
  const parts = code.trim().split(':');
  if (parts.length !== 3 || parts[0] !== 'AFG4') {
    return { ok: false, placed: 0, skipped: 0, error: 'Expected AFG4:<dim>:<cells>' };
  }
  const srcDim = Math.floor(Number(parts[1]));
  if (![4, 5, 6, 7].includes(srcDim)) {
    return { ok: false, placed: 0, skipped: 0, error: 'Unsupported grid dimension' };
  }
  const tokens = parts[2].split(',');
  if (tokens.length !== srcDim * srcDim) {
    return { ok: false, placed: 0, skipped: 0, error: 'Cell count mismatch' };
  }

  const curDim = getU4GridDimension(u4);
  const maxZone = u4.rift?.maxZoneAll || 1;
  const out = Array(U4_MAX_GRID_CELLS).fill(null);
  const counts = {};
  let placed = 0;
  let skipped = 0;

  for (let r = 0; r < srcDim; r++) {
    for (let c = 0; c < srcDim; c++) {
      const id = tokens[r * srcDim + c].trim();
      if (!id) continue;
      if (r >= curDim || c >= curDim) {
        skipped++;
        continue;
      }
      const def = U4_GRID_NODES[id];
      if (!def || maxZone < def.unlockZone || (counts[id] || 0) >= def.maxCopies) {
        skipped++;
        continue;
      }
      out[r * curDim + c] = id;
      counts[id] = (counts[id] || 0) + 1;
      placed++;
    }
  }
  u4.grid.cells = out;
  return { ok: true, placed, skipped };
}
