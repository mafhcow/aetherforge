/**
 * The Sovereign Expanse — Minigame 1: Harmonic Prism Conduit (unlocks Zone 30).
 * Expandable 4x3 -> 5x4 -> 6x4 -> 6x5 snaking chamber, 7 tile types, exact deterministic Lumens/hr
 * (100% O(1) live-vs-offline parity), Harmonic Core outer-game upgrades, and AFC3: preset codec.
 */

import { U3_BALANCE, U3_CONDUIT_TILES, U3_CONDUIT_CORES } from './u3Config.mjs';

export const U3_CONDUIT_MAX_CELLS = 30; // 6x5

export function isU3ConduitUnlocked(state) {
  return (state?.u3?.rift?.maxZoneAll || 0) >= U3_BALANCE.conduitUnlockZone;
}

export function getU3ConduitDimensions(u3) {
  const sb = u3?.superBossesCleared || {};
  if (sb.sb_200) return { cols: 6, rows: 5 };
  if (sb.sb_125) return { cols: 6, rows: 4 };
  if (sb.sb_050) return { cols: 5, rows: 4 };
  return { cols: 4, rows: 3 };
}

export function remapU3ConduitCells(u3, oldCols, oldRows, newCols, newRows) {
  if (!u3?.conduit) return;
  const nextCells = Array(U3_CONDUIT_MAX_CELLS).fill(null);
  const nextLevels = Array(U3_CONDUIT_MAX_CELLS).fill(0);
  const copyRows = Math.min(oldRows, newRows);
  const copyCols = Math.min(oldCols, newCols);
  for (let r = 0; r < copyRows; r++) {
    for (let c = 0; c < copyCols; c++) {
      const oldIdx = r * oldCols + c;
      const newIdx = r * newCols + c;
      nextCells[newIdx] = u3.conduit.cells?.[oldIdx] || null;
      nextLevels[newIdx] = nextCells[newIdx] ? Math.max(1, u3.conduit.levels?.[oldIdx] || 1) : 0;
    }
  }
  u3.conduit.cells = nextCells;
  u3.conduit.levels = nextLevels;
}

/**
 * Generates the deterministic snaking path through the chamber (row 0 L->R, row 1 R->L, ...).
 * Returns array of { r, c, idx, isBend, isEnd }.
 */
export function buildConduitPath(cols, rows) {
  const path = [];
  for (let r = 0; r < rows; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < cols; c++) path.push({ r, c, idx: r * cols + c });
    } else {
      for (let c = cols - 1; c >= 0; c--) path.push({ r, c, idx: r * cols + c });
    }
  }
  for (let p = 0; p < path.length; p++) {
    const prev = p > 0 ? path[p - 1] : null;
    const next = p < path.length - 1 ? path[p + 1] : null;
    const isBend = Boolean(prev && next && prev.r !== next.r && prev.c !== next.c);
    path[p].isBend = isBend;
    path[p].isEnd = p === path.length - 1;
  }
  return path;
}

export function getU3ConduitSpeedMult(u3) {
  const perkSpeed = (u3?.perks?.conduit_speed_1 || 0) * 0.03;
  const wardenSpeed = (u3?.warden?.level || 0) >= 25 ? 0.10 : 0;
  return Math.min(U3_BALANCE.minigameSpeedCap, 1 + perkSpeed + wardenSpeed);
}

export function getU3ConduitCoreCost(coreId, currentLevel) {
  const cfg = U3_CONDUIT_CORES.find((c) => c.id === coreId);
  if (!cfg || currentLevel >= cfg.maxLevel) return Infinity;
  return Math.floor(cfg.baseCost * Math.pow(cfg.costScale, currentLevel));
}

export function getU3ConduitCoreEffects(u3) {
  const cores = u3?.conduit?.cores || {};
  const multOf = (id) => {
    const cfg = U3_CONDUIT_CORES.find((c) => c.id === id);
    return cfg ? Math.pow(cfg.perLevelMult, cores[id] || 0) : 1.0;
  };
  return {
    forgeMult: multOf('core_forge'),
    combatMult: multOf('core_combat'),
    echoMult: multOf('core_echo'),
    dustMult: multOf('core_dust'),
    lumensMult: multOf('core_lumens'),
    totalCoreLevels: Object.values(cores).reduce((a, b) => a + (Number(b) || 0), 0),
  };
}

export function getU3ConduitTileCost(tileId, currentLevel = 0) {
  const cfg = U3_CONDUIT_TILES[tileId];
  if (!cfg) return Infinity;
  return Math.floor(cfg.baseCost * Math.pow(cfg.costScale, Math.max(0, currentLevel)));
}

/**
 * Exact, closed-form, O(1) evaluation of Prism Conduit Lumens/hr.
 * Guarantees 100% deterministic parity between live ticks and offline catch-up!
 */
export function evaluateU3Conduit(stateOrU3) {
  const u3 = stateOrU3?.u3 ? stateOrU3.u3 : stateOrU3;
  const { cols, rows } = getU3ConduitDimensions(u3);
  const totalCells = cols * rows;
  const path = buildConduitPath(cols, rows);
  const rawCells = u3?.conduit?.cells || [];
  const rawLevels = u3?.conduit?.levels || [];

  const cells = new Array(totalCells);
  const levels = new Array(totalCells);
  const tileCounts = {};
  const distinct = new Set();

  for (let i = 0; i < totalCells; i++) {
    const id = rawCells[i];
    if (id && U3_CONDUIT_TILES[id]) {
      cells[i] = id;
      levels[i] = Math.max(1, Math.floor(Number(rawLevels[i]) || 1));
      tileCounts[id] = (tileCounts[id] || 0) + 1;
      distinct.add(id);
    } else {
      cells[i] = null;
      levels[i] = 0;
    }
  }

  // Pass 1: Resonator adjacency boost map + Chamber Heat
  const adjAmp = new Array(totalCells).fill(1.0);
  let netHeat = 0;
  for (let i = 0; i < totalCells; i++) {
    const id = cells[i];
    if (!id) continue;
    const def = U3_CONDUIT_TILES[id];
    const lv = levels[i];
    if (id === 'chiller') {
      netHeat += (def.heat || -4) - Math.floor((lv - 1) / 2);
    } else {
      netHeat += def.heat || 0;
    }
    if (id === 'resonator') {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const boost = def.adjBonus * (1 + (lv - 1) * 0.15);
      const nbrs = [];
      if (r > 0) nbrs.push((r - 1) * cols + c);
      if (r < rows - 1) nbrs.push((r + 1) * cols + c);
      if (c > 0) nbrs.push(r * cols + (c - 1));
      if (c < cols - 1) nbrs.push(r * cols + (c + 1));
      for (const n of nbrs) if (cells[n]) adjAmp[n] += boost;
    }
  }

  // Pass 2: Walk the snaking beam path
  let beam = 0;
  let catalystBonus = 0;

  for (const step of path) {
    const id = cells[step.idx];
    if (!id) continue;
    const def = U3_CONDUIT_TILES[id];
    const lv = levels[step.idx];
    const lvFactor = 1 + (lv - 1) * 0.25;
    const amp = adjAmp[step.idx];

    if (id === 'extractor') {
      beam += def.basePower * lvFactor * amp;
    } else if (id === 'condenser' && beam > 0) {
      beam *= 1 + (def.mult - 1) * lvFactor * amp;
    } else if (id === 'refractor' && beam > 0) {
      const baseM = step.isBend ? def.turnMult : def.straightMult;
      beam *= 1 + (baseM - 1) * lvFactor * amp;
    } else if (id === 'catalyst') {
      // Additive stacking across multiple Catalysts so 1-3 Catalysts shine without crowding out Condensers/Refractors
      catalystBonus += (def.flatMult - 1) * distinct.size * 0.45 * lvFactor * amp;
    } else if (id === 'sink' && beam > 0) {
      const baseM = step.isEnd ? def.endMult : def.midMult;
      beam *= 1 + (baseM - 1) * lvFactor * amp;
    }
  }

  const rawLumensPerHr = beam * (1 + catalystBonus);
  const throttled = netHeat > 0;
  // Uncapped exponential overheating: every +1 excess Chamber Heat costs -25%, making Chiller essential at all tiers!
  const throttleMult = throttled ? Math.pow(0.75, netHeat) : 1.0;

  const coreFx = getU3ConduitCoreEffects(u3);
  const perkMult = Math.pow(1.65, u3?.perks?.conduit_efficiency || 0);
  const trialMult = u3?.trials?.completed?.t_prism_trial ? 2.0 : 1.0;
  const speedMult = getU3ConduitSpeedMult(u3);

  const lumensPerHr = rawLumensPerHr * throttleMult * coreFx.lumensMult * perkMult * trialMult * speedMult;

  return {
    cols,
    rows,
    path,
    rawLumensPerHr,
    lumensPerHr,
    netHeat,
    throttled,
    throttleMult,
    speedMult,
    tileCounts,
    distinctCount: distinct.size,
  };
}

export function stepU3Conduit(state, dtSeconds) {
  const u3 = state?.u3;
  if (!u3 || !isU3ConduitUnlocked(state) || dtSeconds <= 0) return 0;
  const ev = evaluateU3Conduit(u3);
  const gain = (ev.lumensPerHr / 3600) * dtSeconds;
  if (gain > 0 && Number.isFinite(gain)) {
    u3.conduit.lumens += gain;
    u3.conduit.totalLumens += gain;
  }
  return gain;
}

export function getU3ConduitTileRefund(tileId, level) {
  if (!tileId || !U3_CONDUIT_TILES[tileId] || !Number.isFinite(level) || level <= 1) return 0;
  let refund = 0;
  const lv = Math.floor(level);
  for (let k = 1; k < lv; k++) {
    refund += getU3ConduitTileCost(tileId, k);
  }
  return refund;
}

export function placeU3ConduitTile(state, cellIndex, tileId) {
  const u3 = state?.u3;
  if (!u3 || !isU3ConduitUnlocked(state)) return false;
  const { cols, rows } = getU3ConduitDimensions(u3);
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= cols * rows) return false;
  const prevTile = u3.conduit.cells[cellIndex];
  const prevLv = u3.conduit.levels[cellIndex] || 0;
  if (tileId === prevTile) return true;
  if (tileId === null) {
    if (prevTile && prevLv > 1) {
      u3.conduit.lumens += getU3ConduitTileRefund(prevTile, prevLv);
    }
    u3.conduit.cells[cellIndex] = null;
    u3.conduit.levels[cellIndex] = 0;
    return true;
  }
  if (!U3_CONDUIT_TILES[tileId]) return false;
  if (prevTile && prevLv > 1) {
    u3.conduit.lumens += getU3ConduitTileRefund(prevTile, prevLv);
  }
  u3.conduit.cells[cellIndex] = tileId;
  u3.conduit.levels[cellIndex] = 1;
  return true;
}

export function swapU3ConduitCells(state, fromIdx, toIdx) {
  const u3 = state?.u3;
  if (!u3 || !isU3ConduitUnlocked(state)) return false;
  const { cols, rows } = getU3ConduitDimensions(u3);
  const maxCells = cols * rows;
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
  const tmpTile = u3.conduit.cells[fromIdx];
  u3.conduit.cells[fromIdx] = u3.conduit.cells[toIdx];
  u3.conduit.cells[toIdx] = tmpTile;
  const tmpLv = u3.conduit.levels[fromIdx] || 0;
  u3.conduit.levels[fromIdx] = u3.conduit.levels[toIdx] || 0;
  u3.conduit.levels[toIdx] = tmpLv;
  return true;
}

export function upgradeU3ConduitTile(state, cellIndex) {
  const u3 = state?.u3;
  if (!u3 || !isU3ConduitUnlocked(state)) return false;
  const { cols, rows } = getU3ConduitDimensions(u3);
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= cols * rows) return false;
  const tileId = u3.conduit.cells[cellIndex];
  if (!tileId || !U3_CONDUIT_TILES[tileId]) return false;
  const lv = Math.max(1, u3.conduit.levels[cellIndex] || 1);
  const cost = getU3ConduitTileCost(tileId, lv);
  if (u3.conduit.lumens < cost) return false;
  u3.conduit.lumens -= cost;
  u3.conduit.levels[cellIndex] = lv + 1;
  return true;
}

export function buyU3ConduitCore(state, coreId) {
  const u3 = state?.u3;
  if (!u3 || !isU3ConduitUnlocked(state)) return false;
  const cfg = U3_CONDUIT_CORES.find((c) => c.id === coreId);
  if (!cfg) return false;
  const lv = u3.conduit.cores[coreId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU3ConduitCoreCost(coreId, lv);
  if (u3.conduit.lumens < cost) return false;
  u3.conduit.lumens -= cost;
  u3.conduit.cores[coreId] = lv + 1;
  return true;
}

export function encodeU3ConduitPreset(state) {
  const u3 = state?.u3;
  if (!u3?.conduit) return 'AFC3:4x3:';
  const { cols, rows } = getU3ConduitDimensions(u3);
  const cells = u3.conduit.cells.slice(0, cols * rows).map((c) => c || '');
  return `AFC3:${cols}x${rows}:${cells.join(',')}`;
}

export function importU3ConduitPreset(state, code) {
  const u3 = state?.u3;
  if (!u3?.conduit || !isU3ConduitUnlocked(state) || typeof code !== 'string') {
    return { ok: false, error: 'Invalid or locked Prism Conduit preset.' };
  }
  const trimmed = code.trim();
  if (!trimmed.startsWith('AFC3:')) return { ok: false, error: 'Preset must start with AFC3:.' };
  const parts = trimmed.split(':');
  if (parts.length !== 3) return { ok: false, error: 'Malformed AFC3 preset format.' };
  const [srcCols, srcRows] = parts[1].split('x').map(Number);
  if (!Number.isInteger(srcCols) || !Number.isInteger(srcRows) || srcCols < 1 || srcRows < 1) {
    return { ok: false, error: 'Invalid chamber dimensions.' };
  }
  const { cols, rows } = getU3ConduitDimensions(u3);
  const tokens = parts[2] === '' ? [] : parts[2].split(',');
  const nextCells = Array(U3_CONDUIT_MAX_CELLS).fill(null);
  const nextLevels = Array(U3_CONDUIT_MAX_CELLS).fill(0);
  let placed = 0;
  let skipped = 0;

  for (let i = 0; i < Math.min(srcCols * srcRows, tokens.length); i++) {
    const id = tokens[i].trim();
    if (!id) continue;
    const r = Math.floor(i / srcCols);
    const c = i % srcCols;
    if (r >= rows || c >= cols || !U3_CONDUIT_TILES[id]) {
      skipped++;
      continue;
    }
    const dst = r * cols + c;
    nextCells[dst] = id;
    placed++;
  }
  let refunded = 0;
  for (let dst = 0; dst < U3_CONDUIT_MAX_CELLS; dst++) {
    const prevTile = u3.conduit.cells[dst];
    const prevLv = u3.conduit.levels[dst] || 0;
    if (nextCells[dst] && nextCells[dst] === prevTile) {
      nextLevels[dst] = Math.max(1, prevLv);
    } else {
      if (prevTile && prevLv > 1) {
        const ref = getU3ConduitTileRefund(prevTile, prevLv);
        u3.conduit.lumens += ref;
        refunded += ref;
      }
      nextLevels[dst] = nextCells[dst] ? 1 : 0;
    }
  }
  u3.conduit.cells = nextCells;
  u3.conduit.levels = nextLevels;
  return { ok: true, placed, skipped, refunded };
}
