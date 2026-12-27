/**
 * The Axiom Citadel — Minigame 2: The Tessellation Vault (Polyomino Packing & Interlocking Shapes).
 * Expanding chamfered octagonal chamber (21 -> 32 -> 45 -> 60 cells) with fixed Floor Sockets,
 * 18 deterministic rotation-only Polyomino Plates (0/90/180/270 deg), shape-specific edge/socket
 * synergies, passive Vault Essence/hr (O(1) live-vs-offline parity), and zone-gated linear Blessings.
 * Pure, DOM-free ES module.
 */

import { U4_VAULT_STAGES, U4_VAULT_PLATES, U4_VAULT_BLESSINGS } from './u4Config.mjs';

const PLATE_BY_ID = new Map(U4_VAULT_PLATES.map((p) => [p.id, p]));
const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

export function isU4VaultUnlocked(state) {
  return (state?.u4?.rift?.maxZoneAll || 1) >= U4_VAULT_STAGES[0].unlockZone;
}

export function getU4VaultStageDef(u4) {
  const st = Math.max(1, Math.min(4, u4?.vault?.stage || 1));
  return U4_VAULT_STAGES[st - 1];
}

export function isU4VaultCellValid(dim, r, c) {
  if (r < 0 || r >= dim || c < 0 || c >= dim) return false;
  // Chamfered octagon: exclude the 4 outer corners
  if ((r === 0 || r === dim - 1) && (c === 0 || c === dim - 1)) return false;
  return true;
}

/**
 * Rotates a polyomino's relative cell coordinates clockwise by `rot` (0..3) 90-degree turns
 * and normalizes so min(r) = 0 and min(c) = 0.
 */
export function getRotatedPlateCells(plateId, rot = 0) {
  const def = PLATE_BY_ID.get(plateId);
  if (!def) return [];
  const turns = ((Math.floor(rot) % 4) + 4) % 4;
  let pts = def.cells.map(([r, c]) => [r, c]);
  for (let t = 0; t < turns; t++) {
    pts = pts.map(([r, c]) => [c, -r]);
  }
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of pts) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  return pts.map(([r, c]) => [r - minR, c - minC]);
}

export function getUnlockedU4VaultPlates(u4) {
  const z = Math.max(1, u4?.rift?.maxZoneAll || 1);
  return U4_VAULT_PLATES.filter((p) => z >= p.unlockZone);
}

export function canPlaceU4VaultPlate(u4, plateId, anchorR, anchorC, rot = 0, ignorePlateId = null) {
  const def = PLATE_BY_ID.get(plateId);
  if (!def) return false;
  if ((u4?.rift?.maxZoneAll || 1) < def.unlockZone) return false;
  const stageDef = getU4VaultStageDef(u4);
  const dim = stageDef.dim;

  // Enforce 1 copy per unique plate (unless replacing itself)
  const placements = u4?.vault?.placements || [];
  const occupied = new Set();
  for (const pl of placements) {
    if (pl.id === ignorePlateId) continue;
    if (pl.id === plateId) return false;
    for (const [dr, dc] of getRotatedPlateCells(pl.id, pl.rot)) {
      occupied.add((pl.r + dr) * dim + (pl.c + dc));
    }
  }

  const rel = getRotatedPlateCells(plateId, rot);
  for (const [dr, dc] of rel) {
    const r = anchorR + dr;
    const c = anchorC + dc;
    if (!isU4VaultCellValid(dim, r, c)) return false;
    if (occupied.has(r * dim + c)) return false;
  }
  return true;
}

/**
 * Evaluates all placed Polyomino Plates, Floor Sockets, and shape-specific edge synergies.
 * Strictly linear: Vault Essence/hr = totalScore * 2.0 * externalMult.
 */
let _lastVaultKey = '';
let _lastVaultResult = null;

export function evaluateU4Vault(u4, externalMult = 1.0) {
  const stageDef = getU4VaultStageDef(u4);
  const dim = stageDef.dim;
  const maxZone = Math.max(1, u4?.rift?.maxZoneAll || 1);
  const placements = u4?.vault?.placements || [];

  let key = `${stageDef.stage}|${maxZone}|${externalMult}`;
  for (let i = 0; i < placements.length; i++) {
    const pl = placements[i];
    if (pl) key += `|${pl.id}@${pl.r},${pl.c}:${pl.rot}`;
  }
  if (key === _lastVaultKey && _lastVaultResult) return _lastVaultResult;

  const socketMap = new Map();
  for (const s of stageDef.sockets) {
    socketMap.set(s.r * dim + s.c, s.type);
  }

  // Validate placements & build cell ownership grid
  const owner = new Map(); // cellKey -> plateId
  const plateCells = new Map(); // plateId -> [[r, c], ...]
  const validPlacements = [];
  const seenIds = new Set();

  for (const pl of u4?.vault?.placements || []) {
    const def = PLATE_BY_ID.get(pl?.id);
    if (!def || maxZone < def.unlockZone || seenIds.has(pl.id)) continue;
    const rel = getRotatedPlateCells(pl.id, pl.rot);
    const abs = [];
    let ok = true;
    for (const [dr, dc] of rel) {
      const r = pl.r + dr;
      const c = pl.c + dc;
      const key = r * dim + c;
      if (!isU4VaultCellValid(dim, r, c) || owner.has(key)) {
        ok = false;
        break;
      }
      abs.push([r, c]);
    }
    if (!ok) continue;
    seenIds.add(pl.id);
    plateCells.set(pl.id, abs);
    for (const [r, c] of abs) owner.set(r * dim + c, pl.id);
    validPlacements.push({ ...pl, def, cells: abs });
  }

  // Adjacency edge counts between distinct plates
  const sharedEdges = new Map(); // `${idA}|${idB}` -> count
  const neighborsOf = new Map(); // id -> Set<otherId>
  for (const vp of validPlacements) neighborsOf.set(vp.id, new Set());

  for (const vp of validPlacements) {
    for (const [r, c] of vp.cells) {
      for (let d = 0; d < 4; d++) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        const other = owner.get(nr * dim + nc);
        if (other && other !== vp.id) {
          neighborsOf.get(vp.id).add(other);
          const k = `${vp.id}|${other}`;
          sharedEdges.set(k, (sharedEdges.get(k) || 0) + 1);
        }
      }
    }
  }

  // Compute aura bonuses from Bridge Sockets & Cross (+-5) plates
  const externalPlateBonus = new Map(); // plateId -> additive bonus
  const externalPlateReasons = new Map(); // plateId -> string[]
  const addExtReason = (pid, msg) => {
    if (!externalPlateReasons.has(pid)) externalPlateReasons.set(pid, []);
    externalPlateReasons.get(pid).push(msg);
  };
  const links = [];

  for (const vp of validPlacements) {
    let coversBridge = false;
    for (const [r, c] of vp.cells) {
      if (socketMap.get(r * dim + c) === 'bridge') coversBridge = true;
    }
    if (coversBridge) {
      for (const otherId of neighborsOf.get(vp.id)) {
        externalPlateBonus.set(otherId, (externalPlateBonus.get(otherId) || 0) + 0.20);
        addExtReason(otherId, 'Bridge Aura +20%');
        links.push({ from: vp.id, to: otherId, type: 'bridge', label: '+20%' });
      }
    }
    if (vp.def.kind === 'cross') {
      for (const otherId of neighborsOf.get(vp.id)) {
        const ec = sharedEdges.get(`${vp.id}|${otherId}`) || 0;
        if (ec >= 2) {
          externalPlateBonus.set(otherId, (externalPlateBonus.get(otherId) || 0) + 0.30);
          addExtReason(otherId, 'Cross Aura +30%');
          links.push({ from: vp.id, to: otherId, type: 'cross', label: '+30%' });
        }
      }
    }
  }

  // Score each plate with Floor Sockets + Shape-Specific Geometric Synergies
  const plateScores = {};
  let totalScore = 0;
  let filledCells = 0;

  for (const vp of validPlacements) {
    const { id, def, cells: abs } = vp;
    filledCells += abs.length;
    let bonus = externalPlateBonus.get(id) || 0;
    const reasons = externalPlateReasons.has(id) ? externalPlateReasons.get(id).slice() : [];

    // Floor Sockets covered
    let coversAnySocket = false;
    let solarCount = 0;
    let crownCount = 0;
    for (const [r, c] of abs) {
      const st = socketMap.get(r * dim + c);
      if (st) coversAnySocket = true;
      if (st === 'solar') solarCount++;
      if (st === 'crown' && abs.length >= 5) crownCount++;
    }
    if (solarCount > 0) {
      bonus += solarCount * 0.50;
      reasons.push(`Solar Socket +${solarCount * 50}%`);
    }
    if (crownCount > 0) {
      bonus += crownCount * 1.00;
      reasons.push(`Crown Socket +${crownCount * 100}%`);
    }

    // Shape-specific geometric synergies
    if (def.kind === 'bar') {
      let wallEdges = 0;
      for (const [r, c] of abs) {
        for (let d = 0; d < 4; d++) {
          if (!isU4VaultCellValid(dim, r + DR[d], c + DC[d])) wallEdges++;
        }
      }
      if (wallEdges > 0) {
        bonus += wallEdges * 0.25;
        reasons.push(`Flush Wall (${wallEdges}) +${wallEdges * 25}%`);
      }
    } else if (def.kind === 'core') {
      if (coversAnySocket) {
        bonus += 0.60;
        reasons.push('Socket Core +60%');
      }
    } else if (def.kind === 'crook_l' || def.kind === 'crook_j') {
      // Inner nook: bounding-box cells NOT occupied by this plate that are orthogonally adjacent to >= 2 of this plate's cells
      const selfSet = new Set(abs.map(([r, c]) => r * dim + c));
      let minR = Infinity, maxR = -1, minC = Infinity, maxC = -1;
      for (const [r, c] of abs) {
        if (r < minR) minR = r; if (r > maxR) maxR = r;
        if (c < minC) minC = c; if (c > maxC) maxC = c;
      }
      const nestled = new Set();
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const k = r * dim + c;
          if (selfSet.has(k)) continue;
          let adjSelf = 0;
          for (let d = 0; d < 4; d++) {
            if (selfSet.has((r + DR[d]) * dim + (c + DC[d]))) adjSelf++;
          }
          if (adjSelf >= 2) {
            const occ = owner.get(k);
            if (occ && occ !== id) nestled.add(occ);
          }
        }
      }
      if (nestled.size > 0) {
        bonus += nestled.size * 0.40;
        reasons.push(`Inner Nook (${nestled.size}) +${nestled.size * 40}%`);
      }
    } else if (def.kind === 'wedge') {
      // Flat 3-cell spine: distinct neighboring plates touching the flat side
      const nCount = neighborsOf.get(id).size;
      if (nCount > 0) {
        bonus += nCount * 0.30;
        reasons.push(`Wedge Contact (${nCount}) +${nCount * 30}%`);
      }
    } else if (def.kind === 'zigzag') {
      const nCount = neighborsOf.get(id).size;
      if (nCount > 0) {
        bonus += nCount * 0.25;
        reasons.push(`Weave Neighbors (${nCount}) +${nCount * 25}%`);
      }
    } else if (def.kind === 'cradle') {
      // U-5 inner pocket cell: cell inside bounding box surrounded on 3 sides by this U-5
      const selfSet = new Set(abs.map(([r, c]) => r * dim + c));
      let minR = Infinity, maxR = -1, minC = Infinity, maxC = -1;
      for (const [r, c] of abs) {
        if (r < minR) minR = r; if (r > maxR) maxR = r;
        if (c < minC) minC = c; if (c > maxC) maxC = c;
      }
      let pocketFilled = false;
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const k = r * dim + c;
          if (selfSet.has(k)) continue;
          let adjSelf = 0;
          for (let d = 0; d < 4; d++) {
            if (selfSet.has((r + DR[d]) * dim + (c + DC[d]))) adjSelf++;
          }
          if (adjSelf === 3 && owner.get(k) && owner.get(k) !== id) {
            pocketFilled = true;
          }
        }
      }
      if (pocketFilled) {
        bonus += 0.90;
        reasons.push('Cradle Pocket +90%');
      }
    } else if (def.kind === 'staircase') {
      // +20% per adjacent Socket or corner-wall contact (capped at 6)
      let hits = 0;
      const seenS = new Set();
      for (const [r, c] of abs) {
        for (let d = 0; d < 4; d++) {
          const nr = r + DR[d];
          const nc = c + DC[d];
          const nk = nr * dim + nc;
          if (!isU4VaultCellValid(dim, nr, nc)) {
            hits++;
          } else if (socketMap.has(nk) && !seenS.has(nk)) {
            seenS.add(nk);
            hits++;
          }
        }
      }
      const effHits = Math.min(6, hits);
      if (effHits > 0) {
        bonus += effHits * 0.20;
        reasons.push(`Staircase Steps (${effHits}) +${effHits * 20}%`);
      }
    }

    const score = def.baseScore * (1 + bonus);
    plateScores[id] = { score, bonus, reasons };
    totalScore += score;
  }

  const essencePerHr = totalScore * 0.015 * Math.max(0, Number(externalMult) || 1.0);
  const density = stageDef.cells > 0 ? filledCells / stageDef.cells : 0;

  const result = {
    stage: stageDef.stage,
    dim,
    totalCells: stageDef.cells,
    filledCells,
    density,
    plateCount: validPlacements.length,
    totalScore,
    essencePerHr,
    plateScores,
    links,
    validPlacements,
  };
  _lastVaultKey = key;
  _lastVaultResult = result;
  return result;
}

export function stepU4Vault(state, dtSec, externalMult = 1.0) {
  const u4 = state?.u4;
  if (!u4 || !isU4VaultUnlocked(state) || dtSec <= 0) return;
  const ev = evaluateU4Vault(u4, externalMult);
  const gain = (ev.essencePerHr / 3600) * dtSec;
  if (gain > 0) {
    u4.vault.essence += gain;
    u4.vault.totalEssence += gain;
  }
}

export function getU4VaultBlessingCap(u4) {
  const z = Math.max(1, u4?.rift?.maxZoneAll || 1);
  return Math.max(5, Math.floor(z / 3) + 5); // Lv.8 at Z10 -> Lv.85 at Z240
}

export function getU4VaultBlessingCost(blessingId, currentLevel) {
  const def = U4_VAULT_BLESSINGS.find((b) => b.id === blessingId);
  if (!def) return Infinity;
  return Math.floor(def.baseCost * Math.pow(def.costScale, Math.max(0, currentLevel)));
}

export function getU4VaultBlessingEffects(u4, masteryMult = 1.0) {
  const b = u4?.vault?.blessings || {};
  const m = Math.max(1, Number(masteryMult) || 1.0);
  return {
    atkMult: 1 + (b.vb_atk || 0) * 0.16 * m,
    hpMult: 1 + (b.vb_hp || 0) * 0.16 * m,
    forgeMult: 1 + (b.vb_forge || 0) * 0.20 * m,
    shardMult: 1 + (b.vb_shards || 0) * 0.10 * m,
    dustMult: 1 + (b.vb_dust || 0) * 0.18 * m,
    rowMult: 1 + (b.vb_row || 0) * 0.06 * m,
  };
}

export function buyU4VaultBlessing(state, blessingId) {
  const u4 = state?.u4;
  if (!u4 || !isU4VaultUnlocked(state)) return false;
  const def = U4_VAULT_BLESSINGS.find((b) => b.id === blessingId);
  if (!def) return false;
  const lv = u4.vault.blessings[blessingId] || 0;
  if (lv >= getU4VaultBlessingCap(u4)) return false;
  const cost = getU4VaultBlessingCost(blessingId, lv);
  if (u4.vault.essence < cost) return false;
  u4.vault.essence -= cost;
  u4.vault.blessings[blessingId] = lv + 1;
  return true;
}

export function canExpandU4VaultStage(state) {
  const u4 = state?.u4;
  if (!u4 || !isU4VaultUnlocked(state)) return false;
  const next = U4_VAULT_STAGES.find((s) => s.stage === (u4.vault.stage || 1) + 1);
  if (!next) return false;
  return (u4.rift.maxZoneAll || 1) >= next.unlockZone && u4.vault.essence >= next.costEssence;
}

export function expandU4VaultStage(state) {
  if (!canExpandU4VaultStage(state)) return false;
  const u4 = state.u4;
  const next = U4_VAULT_STAGES.find((s) => s.stage === (u4.vault.stage || 1) + 1);
  u4.vault.essence -= next.costEssence;
  u4.vault.stage = next.stage;
  // Every valid cell of dim x dim stays valid at the exact same (r, c) in (dim+1) x (dim+1);
  // keep all existing placements in-place, filtering defensively for validity on the new dim.
  const newDim = next.dim;
  u4.vault.placements = (u4.vault.placements || []).filter((pl) => {
    const rel = getRotatedPlateCells(pl.id, pl.rot);
    if (!rel.length) return false;
    return rel.every(([dr, dc]) => isU4VaultCellValid(newDim, pl.r + dr, pl.c + dc));
  });
  return true;
}

export function placeU4VaultPlate(state, plateId, r, c, rot = 0) {
  const u4 = state?.u4;
  if (!u4 || !isU4VaultUnlocked(state)) return false;
  if (!canPlaceU4VaultPlate(u4, plateId, r, c, rot, plateId)) return false;
  u4.vault.placements = u4.vault.placements.filter((p) => p.id !== plateId);
  u4.vault.placements.push({ id: plateId, r, c, rot: ((Math.floor(rot) % 4) + 4) % 4 });
  return true;
}

export function removeU4VaultPlate(state, plateId) {
  const u4 = state?.u4;
  if (!u4?.vault?.placements) return false;
  const before = u4.vault.placements.length;
  u4.vault.placements = u4.vault.placements.filter((p) => p.id !== plateId);
  return u4.vault.placements.length < before;
}

export function clearU4Vault(state) {
  if (!state?.u4?.vault) return false;
  state.u4.vault.placements = [];
  return true;
}

export function saveU4VaultBlueprint(state, slotIdx) {
  const u4 = state?.u4;
  if (!u4?.vault?.blueprints || slotIdx < 0 || slotIdx >= 3) return false;
  u4.vault.blueprints[slotIdx] = encodeU4VaultBlueprint(u4);
  return true;
}

export function loadU4VaultBlueprint(state, slotIdx) {
  const code = state?.u4?.vault?.blueprints?.[slotIdx];
  if (!code) return { ok: false, placed: 0, skipped: 0, error: 'Empty blueprint slot' };
  return importU4VaultBlueprint(state, code);
}

export function encodeU4VaultBlueprint(u4) {
  const stage = u4?.vault?.stage || 1;
  const entries = (u4?.vault?.placements || []).map((p) => `${p.id}/${p.r}/${p.c}/${p.rot || 0}`);
  return `AFV4:${stage}:${entries.join(',')}`;
}

export function importU4VaultBlueprint(state, code) {
  const u4 = state?.u4;
  if (!u4 || typeof code !== 'string') return { ok: false, placed: 0, skipped: 0, error: 'Invalid code' };
  const trimmed = code.trim();
  if (!trimmed.startsWith('AFV4:')) return { ok: false, placed: 0, skipped: 0, error: 'Expected AFV4:<stage>:<entries>' };
  const secondColon = trimmed.indexOf(':', 5);
  if (secondColon === -1) return { ok: false, placed: 0, skipped: 0, error: 'Malformed AFV4 code' };
  const payload = trimmed.slice(secondColon + 1);

  const prev = u4.vault.placements;
  u4.vault.placements = [];
  let placed = 0;
  let skipped = 0;

  if (payload.length > 0) {
    for (const token of payload.split(',')) {
      const [id, rStr, cStr, rotStr] = token.split('/');
      const r = Math.floor(Number(rStr));
      const c = Math.floor(Number(cStr));
      const rot = ((Math.floor(Number(rotStr) || 0) % 4) + 4) % 4;
      if (canPlaceU4VaultPlate(u4, id, r, c, rot)) {
        u4.vault.placements.push({ id, r, c, rot });
        placed++;
      } else {
        skipped++;
      }
    }
  }
  if (placed === 0 && payload.length > 0) {
    u4.vault.placements = prev;
    return { ok: false, placed: 0, skipped, error: 'No valid plates in blueprint for current Vault stage' };
  }
  return { ok: true, placed, skipped };
}
