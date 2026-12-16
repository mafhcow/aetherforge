/**
 * The Sovereign Expanse — Sovereign Circuit (4x4 -> 7x7) evaluator, loadouts, & AFG3 blueprint codec.
 * Pure, deterministic, DOM-free. Continuous Cryo/Pyro polarity (-18..+18), Meltdown (>= +19 / +22),
 * ZERO minigame speed from heat, and 3 distinct loadouts (push / farm / harvest — no free passive Push cloning).
 */

import { U3_BALANCE, U3_GRID_NODES } from './u3Config.mjs';

export const U3_MAX_GRID_DIM = 7;
export const U3_MAX_GRID_CELLS = U3_MAX_GRID_DIM * U3_MAX_GRID_DIM; // 49

export function getU3GridDimension(u3) {
  if (!u3) return 4;
  let dim = 4;
  if ((u3.perks?.grid_expand_5 || 0) > 0) dim = 5;
  if ((u3.perks?.grid_expand_6 || 0) > 0) dim = 6;
  if ((u3.perks?.grid_expand_7 || 0) > 0) dim = 7;
  if (u3.trials?.active === 't_prism_trial') dim = Math.min(dim, 4);
  if (u3.trials?.active === 't_sovereign_gauntlet') dim = Math.min(dim, 5);
  return dim;
}

export function getU3NodeMaxCopies(u3, nodeId) {
  const def = U3_GRID_NODES[nodeId];
  if (!def) return 0;
  const wardenBonus = (u3?.warden?.level || 0) >= 10 ? 1 : 0;
  return def.maxCopies + wardenBonus;
}

export function remapU3GridCells(cells, oldDim, newDim) {
  const out = Array(U3_MAX_GRID_CELLS).fill(null);
  if (!Array.isArray(cells)) return out;
  const copyDim = Math.min(oldDim, newDim);
  for (let r = 0; r < copyDim; r++) {
    for (let c = 0; c < copyDim; c++) {
      out[r * newDim + c] = cells[r * oldDim + c] || null;
    }
  }
  return out;
}

function getOrthoNeighbors(idx, dim) {
  const r = Math.floor(idx / dim);
  const c = idx % dim;
  const out = [];
  if (r > 0) out.push((r - 1) * dim + c);
  if (r < dim - 1) out.push((r + 1) * dim + c);
  if (c > 0) out.push(r * dim + (c - 1));
  if (c < dim - 1) out.push(r * dim + (c + 1));
  return out;
}

function getDiagNeighbors(idx, dim) {
  const r = Math.floor(idx / dim);
  const c = idx % dim;
  const out = [];
  if (r > 0 && c > 0) out.push((r - 1) * dim + (c - 1));
  if (r > 0 && c < dim - 1) out.push((r - 1) * dim + (c + 1));
  if (r < dim - 1 && c > 0) out.push((r + 1) * dim + (c - 1));
  if (r < dim - 1 && c < dim - 1) out.push((r + 1) * dim + (c + 1));
  return out;
}

function isCorner(r, c, dim) {
  return (r === 0 || r === dim - 1) && (c === 0 || c === dim - 1);
}

function isPerimeter(r, c, dim) {
  return r === 0 || r === dim - 1 || c === 0 || c === dim - 1;
}

function isCenter(r, c, dim) {
  const mid = (dim - 1) / 2;
  return Math.abs(r - mid) <= 0.5 && Math.abs(c - mid) <= 0.5;
}

/**
 * Evaluates a Sovereign Circuit cell array with all 16 geometric/thermal node rules.
 * Accepts either a full state (`state.u3`) or a `u3` sub-object directly.
 */
export function evaluateU3Grid(stateOrU3, overrideCells = null, overrideDim = null) {
  const u3 = stateOrU3?.u3 ? stateOrU3.u3 : stateOrU3;
  const dim = overrideDim || getU3GridDimension(u3);
  const totalCells = dim * dim;
  const rawCells = overrideCells || u3?.grid?.cells || [];
  const cells = new Array(totalCells);
  for (let i = 0; i < totalCells; i++) {
    const id = rawCells[i];
    cells[i] = id && U3_GRID_NODES[id] ? id : null;
  }

  const circuitMasteryLvl = u3?.perks?.circuit_mastery || 0;
  const globalStrength = 1 + circuitMasteryLvl * 0.15;
  const thermalAmpLvl = u3?.perks?.thermal_amp || 0;
  const sbThermalMult = u3?.superBossesCleared?.sb_175 ? 1.25 : 1.0;
  const cryoTrialMult = u3?.trials?.completed?.t_cold_iron ? 1.30 : 1.0;
  const thermalScale = (1 + thermalAmpLvl * 0.15) * sbThermalMult;

  const wardenLv = u3?.warden?.level || 0;
  const meltdownLimit = wardenLv >= 20 ? U3_BALANCE.wardenMeltdownThreshold : U3_BALANCE.meltdownThreshold;

  // Pass 1: Compute per-cell amplification factors, polarity inversions, and distinct node count
  const amp = new Array(totalCells).fill(1.0);
  const heatSign = new Array(totalCells).fill(1);
  const distinctTypes = new Set();
  const links = {
    amp: [],
    diag: [],
    relay: [],
    beam: [],
    dup: [],
    invert: [],
    valve: [],
  };

  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id) continue;
    distinctTypes.add(id);
    const r = Math.floor(i / dim);
    const c = i % dim;
    const def = U3_GRID_NODES[id];

    if (id === 'center_nexus') {
      const bonus = isCenter(r, c, dim) ? def.centerAmp : def.nonCenterAmp;
      for (const n of [...getOrthoNeighbors(i, dim), ...getDiagNeighbors(i, dim)]) {
        if (cells[n]) {
          amp[n] += bonus;
          links.amp.push({ from: i, to: n });
        }
      }
    } else if (id === 'diagonal_prism') {
      for (const n of getDiagNeighbors(i, dim)) {
        if (cells[n]) {
          amp[n] += def.diagAmp;
          links.diag.push({ from: i, to: n });
        }
      }
    } else if (id === 'vector_beam') {
      for (let cc = c + 1; cc < dim; cc++) {
        const target = r * dim + cc;
        if (cells[target]) {
          amp[target] += def.rowRightAmp;
          links.beam.push({ from: i, to: target });
        }
      }
    } else if (id === 'harmonic_relay') {
      for (const n of getOrthoNeighbors(i, dim)) {
        if (cells[n]) {
          amp[n] += def.orthoAmp;
          links.relay.push({ from: i, to: n });
        }
      }
    } else if (id === 'polarity_inverter') {
      for (const n of getOrthoNeighbors(i, dim)) {
        if (cells[n]) {
          heatSign[n] *= -1;
          links.invert.push({ from: i, to: n });
        }
      }
    } else if (id === 'thermal_valve') {
      for (const n of getOrthoNeighbors(i, dim)) {
        if (cells[n] && (U3_GRID_NODES[cells[n]]?.heat || 0) !== 0) {
          links.valve.push({ from: i, to: n });
        }
      }
    }
  }

  // Helper to compute raw base contribution of a single cell (used by echo_duplicator too)
  const baseContrib = (i) => {
    const id = cells[i];
    if (!id) return { forge: 0, atk: 0, hp: 0, dust: 0, echo: 0, wardenXp: 0, score: 0 };
    const r = Math.floor(i / dim);
    const c = i % dim;
    const def = U3_GRID_NODES[id];
    let forge = 0, atk = 0, hp = 0, dust = 0, echo = 0, wardenXp = 0;

    switch (id) {
      case 'cryo_core':
        hp = def.hpBonus;
        dust = def.dustBonus;
        break;
      case 'pyro_furnace':
        atk = def.atkBonus;
        forge = def.forgeBonus;
        break;
      case 'thermal_valve':
        forge = def.allBonus;
        atk = def.allBonus;
        hp = def.allBonus;
        break;
      case 'corner_anchor': {
        const m = isCorner(r, c, dim) ? def.cornerMult : def.nonCornerMult;
        forge = m;
        atk = m;
        hp = m;
        break;
      }
      case 'perimeter_bastion':
        if (isPerimeter(r, c, dim)) {
          hp = def.edgeHpBonus;
          dust = 0.30;
        } else {
          hp = def.interiorHpBonus;
        }
        break;
      case 'center_nexus':
        forge = 0.20;
        atk = 0.20;
        hp = 0.20;
        break;
      case 'parity_lattice':
        if ((r + c) % 2 === 0) forge = def.evenForge;
        else atk = def.oddAtk;
        break;
      case 'void_monolith': {
        const isolated = getOrthoNeighbors(i, dim).every((n) => !cells[n]);
        if (isolated) {
          atk = def.isolatedPower;
          hp = def.isolatedPower;
          echo = def.isolatedEcho;
        } else {
          atk = def.crowdedPower;
          hp = def.crowdedPower;
        }
        break;
      }
      case 'diagonal_prism':
        forge = 0.15;
        break;
      case 'axial_rail': {
        let count = 0;
        for (let cc = 0; cc < dim; cc++) if (cc !== c && cells[r * dim + cc]) count++;
        for (let rr = 0; rr < dim; rr++) if (rr !== r && cells[rr * dim + c]) count++;
        atk = count * def.linePerNode;
        forge = count * def.linePerNode;
        break;
      }
      case 'vector_beam':
        atk = 0.15;
        break;
      case 'harmonic_relay':
        wardenXp = def.wardenXpBonus;
        break;
      case 'polarity_inverter':
        forge = def.invertBonus;
        atk = def.invertBonus;
        hp = def.invertBonus;
        break;
      case 'echo_collector':
        echo = def.echoBonus;
        dust = def.dustBonus;
        break;
      case 'resonance_anchor': {
        const b = distinctTypes.size * def.distinctNodeBonus;
        forge = b;
        atk = b;
        hp = b;
        break;
      }
      default:
        break;
    }
    return { forge, atk, hp, dust, echo, wardenXp, score: forge + atk + hp + dust + echo + wardenXp };
  };

  // Pass 2: Accumulate node bonuses & heat
  let forgeAdd = 0, atkAdd = 0, hpAdd = 0, dustAdd = 0, echoAdd = 0, wardenXpAdd = 0;
  let rawHeat = 0;
  let valveDampen = 0;

  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id) continue;
    const def = U3_GRID_NODES[id];
    const cellAmp = amp[i] * globalStrength;

    rawHeat += (def.heat || 0) * heatSign[i];
    if (id === 'thermal_valve') valveDampen += def.heatDampen;

    let contrib;
    if (id === 'echo_duplicator') {
      let best = { forge: 0, atk: 0, hp: 0, dust: 0, echo: 0, wardenXp: 0, score: -1 };
      let bestIdx = -1;
      for (const n of getOrthoNeighbors(i, dim)) {
        if (!cells[n] || cells[n] === 'echo_duplicator') continue;
        const c = baseContrib(n);
        if (c.score > best.score) {
          best = c;
          bestIdx = n;
        }
      }
      if (bestIdx >= 0) {
        links.dup.push({ from: i, to: bestIdx });
        contrib = {
          forge: best.forge * def.copyFactor,
          atk: best.atk * def.copyFactor,
          hp: best.hp * def.copyFactor,
          dust: best.dust * def.copyFactor,
          echo: best.echo * def.copyFactor,
          wardenXp: best.wardenXp * def.copyFactor,
        };
      } else {
        contrib = { forge: 0, atk: 0, hp: 0, dust: 0, echo: 0, wardenXp: 0 };
      }
    } else {
      contrib = baseContrib(i);
    }

    forgeAdd += contrib.forge * cellAmp;
    atkAdd += contrib.atk * cellAmp;
    hpAdd += contrib.hp * cellAmp;
    dustAdd += contrib.dust * cellAmp;
    echoAdd += contrib.echo * cellAmp;
    wardenXpAdd += contrib.wardenXp * cellAmp;
  }

  // Pull Net Heat toward 0 by thermal_valve dampening
  let netHeat = rawHeat;
  if (valveDampen > 0) {
    if (netHeat > 0) netHeat = Math.max(0, netHeat - valveDampen);
    else if (netHeat < 0) netHeat = Math.min(0, netHeat + valveDampen);
  }

  // Continuous 3-Regime Thermal Polarity (-18..-3 Cryo | -2..+2 Temperate | +3..+18/+21 Pyro | >= +19/+22 Meltdown)
  // ZERO minigame speed coupling from heat!
  const isMeltdown = netHeat >= meltdownLimit;
  const isPyro = !isMeltdown && netHeat >= 3;
  const isCryo = netHeat <= -3;
  const isTemperate = !isMeltdown && Math.abs(netHeat) <= 2;

  let thermalForgeMult = 1.0;
  let thermalAtkMult = 1.0;
  let thermalHpMult = 1.0;
  let thermalDustMult = 1.0;
  let thermalEchoMult = 1.0;
  let thermalWardenXpMult = 1.0;
  let thermalSpeedMult = 1.0;
  let thermalSuperBossMult = 1.0;
  let thermalOverkillBonus = 0;
  let thermalRegime = 'temperate';

  if (isMeltdown) {
    thermalRegime = 'meltdown';
    thermalForgeMult = U3_BALANCE.meltdownPenalty;
    thermalAtkMult = U3_BALANCE.meltdownPenalty;
    thermalHpMult = U3_BALANCE.meltdownPenalty;
  } else if (isPyro) {
    thermalRegime = 'pyro';
    const clampedPyro = Math.min(meltdownLimit - 1, netHeat);
    const f = clampedPyro / U3_BALANCE.thermalMax; // up to 1.0 at +18, 1.167 at +21 (Warden Lv.20)
    thermalAtkMult = 1 + f * U3_BALANCE.pyroAtkMax * thermalScale;
    thermalSpeedMult = 1 + Math.min(1.2, f) * U3_BALANCE.pyroSpeedMax;
    thermalSuperBossMult = 1 + f * U3_BALANCE.pyroSuperBossMax * thermalScale;
    thermalOverkillBonus = Math.floor(clampedPyro / 6) * U3_BALANCE.pyroOverkillPer6Deg;
    thermalEchoMult = Math.max(0.40, 1 - Math.min(1, f) * U3_BALANCE.pyroEchoPenaltyMax);
    thermalDustMult = Math.max(0.60, 1 - Math.min(1, f) * U3_BALANCE.pyroDustPenaltyMax);
  } else if (isCryo) {
    thermalRegime = 'cryo';
    const clampedCryo = Math.min(Math.abs(U3_BALANCE.thermalMin), -netHeat);
    const f = clampedCryo / Math.abs(U3_BALANCE.thermalMin);
    thermalForgeMult = 1 + f * U3_BALANCE.cryoForgeMax * thermalScale * cryoTrialMult;
    thermalDustMult = 1 + f * U3_BALANCE.cryoDustMax * thermalScale * cryoTrialMult;
    thermalWardenXpMult = 1 + f * U3_BALANCE.cryoWardenXpMax * thermalScale * cryoTrialMult;
    thermalHpMult = 1 + f * U3_BALANCE.cryoHpMax * thermalScale * cryoTrialMult;
    thermalAtkMult = Math.max(0.75, 1 - f * U3_BALANCE.cryoAtkPenaltyMax);
  } else if (isTemperate) {
    thermalRegime = 'temperate';
    const tFactor = 1 - Math.abs(netHeat) * 0.20; // 1.0 at H=0, 0.8 at |H|=1, 0.6 at |H|=2
    thermalEchoMult = 1 + tFactor * U3_BALANCE.tempEchoMax * thermalScale;
    thermalAtkMult = 1 + tFactor * U3_BALANCE.tempCombatMax * thermalScale;
    thermalHpMult = 1 + tFactor * U3_BALANCE.tempCombatMax * thermalScale;
    thermalForgeMult = 1 + tFactor * U3_BALANCE.tempForgeDustMax * thermalScale;
    thermalDustMult = 1 + tFactor * U3_BALANCE.tempForgeDustMax * thermalScale;
  }

  // Cold Iron Trial penalty: positive net heat slashes ATK to 0.25x
  if (u3?.trials?.active === 't_cold_iron' && netHeat > 0) {
    thermalAtkMult *= 0.25;
  }

  const forgeMult = (1 + forgeAdd) * thermalForgeMult;
  const atkMult = (1 + atkAdd) * thermalAtkMult;
  const hpMult = (1 + hpAdd) * thermalHpMult;
  const dustMult = (1 + dustAdd) * thermalDustMult;
  const echoMult = (1 + echoAdd) * thermalEchoMult;
  const wardenXpMult = (1 + wardenXpAdd) * thermalWardenXpMult;

  return {
    dim,
    forgeMult,
    atkMult,
    hpMult,
    dustMult,
    echoMult,
    wardenXpMult,
    attackSpeedMult: thermalSpeedMult,
    superBossDmgMult: thermalSuperBossMult,
    overkillBonus: thermalOverkillBonus,
    rawHeat,
    netHeat,
    meltdownLimit,
    isMeltdown,
    thermalRegime,
    distinctCount: distinctTypes.size,
    cellMults: amp.map((a, i) => (cells[i] ? a * globalStrength : 0)),
    cellHeats: cells.map((id, i) => (id ? (U3_GRID_NODES[id].heat || 0) * heatSign[i] : null)),
    links,
  };
}

export function placeU3GridNode(state, cellIndex, nodeId) {
  const u3 = state?.u3;
  if (!u3) return false;
  const dim = getU3GridDimension(u3);
  const maxCells = dim * dim;
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= maxCells) return false;
  if (nodeId === null) {
    u3.grid.cells[cellIndex] = null;
    return true;
  }
  const def = U3_GRID_NODES[nodeId];
  if (!def) return false;
  if ((u3.rift.maxZoneAll || 1) < def.unlockZone && !u3.grid.unlockedNodes.includes(nodeId)) return false;
  if (u3.grid.cells[cellIndex] === nodeId) return true;

  let placed = 0;
  for (let i = 0; i < maxCells; i++) if (u3.grid.cells[i] === nodeId) placed++;
  if (placed >= getU3NodeMaxCopies(u3, nodeId)) return false;

  u3.grid.cells[cellIndex] = nodeId;
  return true;
}

export function swapU3GridCells(state, fromIdx, toIdx) {
  const u3 = state?.u3;
  if (!u3) return false;
  const maxCells = getU3GridDimension(u3) ** 2;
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
  const tmp = u3.grid.cells[fromIdx];
  u3.grid.cells[fromIdx] = u3.grid.cells[toIdx];
  u3.grid.cells[toIdx] = tmp;
  return true;
}

export function clearU3Grid(state) {
  if (!state?.u3?.grid) return;
  state.u3.grid.cells = Array(U3_MAX_GRID_CELLS).fill(null);
}

export function saveU3GridLoadout(state, name) {
  const u3 = state?.u3;
  if (!u3?.grid?.loadouts || !(name in u3.grid.loadouts)) return false;
  u3.grid.loadouts[name] = u3.grid.cells.slice(0, U3_MAX_GRID_CELLS);
  u3.grid.activeLoadout = name;
  return true;
}

export function loadU3GridLoadout(state, name) {
  const u3 = state?.u3;
  if (!u3?.grid?.loadouts || !Array.isArray(u3.grid.loadouts[name])) return false;
  const saved = u3.grid.loadouts[name];
  const out = Array(U3_MAX_GRID_CELLS).fill(null);
  for (let i = 0; i < Math.min(U3_MAX_GRID_CELLS, saved.length); i++) out[i] = saved[i] || null;
  u3.grid.cells = out;
  u3.grid.activeLoadout = name;
  return true;
}

export function encodeU3GridBlueprint(state) {
  const u3 = state?.u3;
  if (!u3?.grid) return 'AFG3:4:';
  const dim = getU3GridDimension(u3);
  const cells = u3.grid.cells.slice(0, dim * dim).map((c) => c || '');
  return `AFG3:${dim}:${cells.join(',')}`;
}

export function importU3GridBlueprint(state, code) {
  const u3 = state?.u3;
  if (!u3?.grid || typeof code !== 'string') return { ok: false, error: 'Invalid Sovereign Circuit blueprint.' };
  const trimmed = code.trim();
  if (!trimmed.startsWith('AFG3:')) return { ok: false, error: 'Blueprint must start with AFG3:.' };
  const parts = trimmed.split(':');
  if (parts.length !== 3) return { ok: false, error: 'Malformed AFG3 blueprint format.' };
  const srcDim = Number(parts[1]);
  if (![4, 5, 6, 7].includes(srcDim)) return { ok: false, error: 'Invalid blueprint grid dimension.' };
  const activeDim = getU3GridDimension(u3);
  const tokens = parts[2] === '' ? [] : parts[2].split(',');
  const next = Array(U3_MAX_GRID_CELLS).fill(null);
  const counts = {};
  let placed = 0;
  let skipped = 0;

  for (let i = 0; i < Math.min(srcDim * srcDim, tokens.length); i++) {
    const id = tokens[i].trim();
    if (!id) continue;
    const r = Math.floor(i / srcDim);
    const c = i % srcDim;
    if (r >= activeDim || c >= activeDim) {
      skipped++;
      continue;
    }
    const def = U3_GRID_NODES[id];
    if (!def) {
      skipped++;
      continue;
    }
    const unlocked = (u3.rift.maxZoneAll || 1) >= def.unlockZone || u3.grid.unlockedNodes.includes(id);
    if (!unlocked) {
      skipped++;
      continue;
    }
    const cap = getU3NodeMaxCopies(u3, id);
    if ((counts[id] || 0) >= cap) {
      skipped++;
      continue;
    }
    next[r * activeDim + c] = id;
    counts[id] = (counts[id] || 0) + 1;
    placed++;
  }

  u3.grid.cells = next;
  return { ok: true, placed, skipped };
}
