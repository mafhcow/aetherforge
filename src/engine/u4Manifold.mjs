/**
 * The Axiom Citadel — Minigame 1: The Flux Manifold (13x13 Modron-Core Pipe Routing).
 * Pure deterministic pipe & ring acquisition (ZERO pipe/core/sink levelling!).
 * Even 1/k default splits, vanilla multipliers, conditional pipes, Resonance/Diagonal auras,
 * Dual-Bridge non-mixing overpass, cycle-safe topological flow propagation, and 10 linear Sinks.
 * Pure, DOM-free ES module.
 */

import {
  U4_MANIFOLD_SIZE,
  U4_MANIFOLD_CENTER,
  U4_MANIFOLD_RINGS,
  U4_MANIFOLD_WALLS,
  U4_MANIFOLD_SINKS,
  U4_MANIFOLD_PIPES,
} from './u4Config.mjs';

export const U4_MANIFOLD_CELLS = U4_MANIFOLD_SIZE * U4_MANIFOLD_SIZE; // 169

// Direction indices: 0=N, 1=E, 2=S, 3=W
const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];
const OPP = [2, 3, 0, 1];

// Precomputed Wall & Sink lookup maps
const WALL_SET = new Set(U4_MANIFOLD_WALLS.map(([r, c]) => r * U4_MANIFOLD_SIZE + c));
const SINK_BY_IDX = new Map(U4_MANIFOLD_SINKS.map((s) => [s.r * U4_MANIFOLD_SIZE + s.c, s]));
const CENTER_IDX = U4_MANIFOLD_CENTER * U4_MANIFOLD_SIZE + U4_MANIFOLD_CENTER;

export function getU4ManifoldRadius(u4) {
  const sb = u4?.superBossesCleared || {};
  let rad = 2;
  for (const ring of U4_MANIFOLD_RINGS) {
    if (!ring.superBoss || sb[ring.superBoss]) {
      rad = Math.max(rad, ring.radius);
    }
  }
  return rad;
}

export function isU4ManifoldCellPlayable(u4, r, c) {
  if (r < 0 || r >= U4_MANIFOLD_SIZE || c < 0 || c >= U4_MANIFOLD_SIZE) return false;
  const rad = getU4ManifoldRadius(u4);
  return Math.abs(r - U4_MANIFOLD_CENTER) <= rad && Math.abs(c - U4_MANIFOLD_CENTER) <= rad;
}

export function isU4ManifoldWall(r, c) {
  return WALL_SET.has(r * U4_MANIFOLD_SIZE + c);
}

export function getU4ManifoldSinkAt(r, c) {
  return SINK_BY_IDX.get(r * U4_MANIFOLD_SIZE + c) || null;
}

const LEGACY_PIPE_ALIAS = {
  elbow: 'elbow_ccw',
  t_junction: 't_split',
  cross: 'cross_split',
};

export function normalizeU4PipeId(pipeId) {
  if (!pipeId) return null;
  if (U4_MANIFOLD_PIPES[pipeId]) return pipeId;
  return LEGACY_PIPE_ALIAS[pipeId] || null;
}

export function getU4PipePorts(pipeId, rot = 0) {
  const normId = normalizeU4PipeId(pipeId);
  const def = normId ? U4_MANIFOLD_PIPES[normId] : null;
  if (!def) return [0, 0, 0, 0];
  const r = ((Math.floor(rot) % 4) + 4) % 4;
  const p = def.ports;
  // Rotate clockwise by r steps: newDir (d + r) % 4 gets p[d]
  const out = [0, 0, 0, 0];
  for (let d = 0; d < 4; d++) {
    out[(d + r) % 4] = p[d];
  }
  return out;
}

export function getU4PipeDirections(pipeId, rot = 0) {
  const normId = normalizeU4PipeId(pipeId);
  const def = normId ? U4_MANIFOLD_PIPES[normId] : null;
  if (!def) return { inPorts: [], outPorts: [], streams: null };
  const r = ((Math.floor(rot) % 4) + 4) % 4;
  const inPorts = (def.inPorts || []).map((d) => (d + r) % 4);
  const outPorts = (def.outPorts || []).map((d) => (d + r) % 4);
  const streams = def.streams
    ? def.streams.map(([inD, outD]) => [(inD + r) % 4, (outD + r) % 4])
    : null;
  return { inPorts, outPorts, streams };
}

/**
 * Deterministic inventory of every pipe type earned from Highest Zone, Super-Bosses & Challenges.
 * ZERO RNG, ZERO levelling!
 */
export function getU4ManifoldInventory(u4) {
  const z = Math.max(1, u4?.rift?.maxZoneAll || 1);
  const sb = u4?.superBossesCleared || {};
  const ch = u4?.challenges?.completed || {};

  return {
    // Generous deterministic directed routing stock scaling with zone progress
    straight:        8 + Math.floor(z / 5) * 2,
    elbow_ccw:       6 + Math.floor(z / 6) * 2,
    elbow_cw:        6 + Math.floor(z / 6) * 2,
    t_split:         3 + Math.floor(z / 12),
    t_merge:         3 + Math.floor(z / 12),
    cross_split:     1 + Math.floor(z / 25),
    cross_merge:     1 + Math.floor(z / 25),

    // Vanilla multiplier pipes (high supply for dense 80%+ board packing!)
    amp_straight:    2 + Math.floor(z / 10) + (sb.sb_020 ? 2 : 0) + (sb.sb_100 ? 2 : 0) + (sb.sb_160 ? 3 : 0),
    prism_elbow:     2 + Math.floor(z / 10) + (sb.sb_040 ? 2 : 0) + (sb.sb_140 ? 2 : 0) + (sb.sb_180 ? 3 : 0),
    booster_t:       (z >= 15 ? 2 : 0) + Math.floor(z / 25) + (sb.sb_060 ? 2 : 0),
    overdrive_cross: (z >= 40 ? 1 : 0) + Math.floor(z / 50) + (ch.c_apex_citadel ? 2 : 0),

    // Conditional spatial puzzle pipes
    wall_hugger:     (z >= 8 ? 2 : 0) + Math.floor(z / 15) + (sb.sb_020 ? 2 : 0) + (sb.sb_120 ? 3 : 0),
    corner_turbine:  (z >= 12 ? 2 : 0) + Math.floor(z / 15) + (sb.sb_040 ? 2 : 0) + (sb.sb_140 ? 3 : 0),
    momentum_tube:   (z >= 25 ? 2 : 0) + Math.floor(z / 18) + (sb.sb_080 ? 2 : 0) + (sb.sb_180 ? 3 : 0),
    merge_condenser: (sb.sb_060 ? 3 : 0) + Math.floor(Math.max(0, z - 60) / 25) + (ch.c_silent_manifold ? 2 : 0),
    open_air_relay:  (z >= 35 ? 2 : 0) + Math.floor(z / 25) + (sb.sb_120 ? 2 : 0),

    // Aura & Bridge pipes
    resonance_node:  (sb.sb_100 ? 3 : 0) + Math.floor(Math.max(0, z - 100) / 25) + (ch.c_mirror_gauntlet ? 1 : 0),
    diagonal_harm:   (sb.sb_140 ? 3 : 0) + Math.floor(Math.max(0, z - 140) / 25) + (ch.c_narrow_matrix ? 1 : 0),
    dual_bridge:     (z >= 30 ? 2 : 0) + Math.floor(z / 30) + (sb.sb_180 ? 3 : 0),
  };
}

export function getU4ManifoldUsedCounts(u4) {
  const used = {};
  for (const id of Object.keys(U4_MANIFOLD_PIPES)) used[id] = 0;
  const cells = u4?.manifold?.cells || [];
  for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
    const cell = cells[i];
    const normId = normalizeU4PipeId(cell?.id);
    if (normId) {
      used[normId] = (used[normId] || 0) + 1;
    }
  }
  return used;
}

function idExists(id) {
  return Boolean(U4_MANIFOLD_PIPES[id]);
}

function isStraightKind(id) {
  return id === 'straight' || id === 'amp_straight' || id === 'momentum_tube';
}

/**
 * Evaluates the 13x13 Flux Manifold deterministically using pure directed Kahn's topological sort.
 * - Central Source at (6, 6) emits F_0 = 1.0 strictly South (d = 2, Down) into (7, 6).
 * - Flow propagates strictly along directed OUT->IN edges; directed cycles are blocked (cellInCycle).
 * - Multiple incoming streams into the same pipe SUM before applying that pipe's multiplier & auras.
 * - `sinkEffectMult` amplifies Sink output bonuses ONLY (never adds pipe flow!).
 */
let _lastManifoldKey = '';
let _lastManifoldResult = null;

export function evaluateU4Manifold(u4, sinkEffectMult = 1.0) {
  const rad = getU4ManifoldRadius(u4);
  const cells = u4?.manifold?.cells || [];
  const disabled = u4?.challenges?.active === 'c_silent_manifold';

  let key = `${rad}|${disabled ? 1 : 0}|${sinkEffectMult}`;
  for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
    const c = cells[i];
    if (c && c.id) key += `|${i}:${c.id}:${c.rot || 0}`;
  }
  if (key === _lastManifoldKey && _lastManifoldResult) return _lastManifoldResult;

  // 1. Precompute Aura bonuses per cell (Resonance Node orthogonal +25%, Diagonal Harmonizer diagonal +20%)
  const auraMult = new Float64Array(U4_MANIFOLD_CELLS).fill(1.0);
  const auraLinks = [];
  for (let idx = 0; idx < U4_MANIFOLD_CELLS; idx++) {
    const cell = cells[idx];
    if (!cell || !cell.id) continue;
    const r = Math.floor(idx / U4_MANIFOLD_SIZE);
    const c = idx % U4_MANIFOLD_SIZE;
    if (!isU4ManifoldCellPlayable(u4, r, c)) continue;

    if (cell.id === 'resonance_node') {
      const resBonus = U4_MANIFOLD_PIPES.resonance_node.auraBonus || 0.30;
      for (let d = 0; d < 4; d++) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (!isU4ManifoldCellPlayable(u4, nr, nc)) continue;
        const ni = nr * U4_MANIFOLD_SIZE + nc;
        if (cells[ni]?.id && U4_MANIFOLD_PIPES[cells[ni].id]?.cat !== 'aura') {
          auraMult[ni] += resBonus;
          auraLinks.push({ from: idx, to: ni, type: 'resonance' });
        }
      }
    } else if (cell.id === 'diagonal_harm') {
      const diagBonus = U4_MANIFOLD_PIPES.diagonal_harm.auraBonus || 0.25;
      const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of diag) {
        const nr = r + dr;
        const nc = c + dc;
        if (!isU4ManifoldCellPlayable(u4, nr, nc)) continue;
        const ni = nr * U4_MANIFOLD_SIZE + nc;
        if (cells[ni]?.id && U4_MANIFOLD_PIPES[cells[ni].id]?.cat !== 'aura') {
          auraMult[ni] += diagBonus;
          auraLinks.push({ from: idx, to: ni, type: 'diagonal' });
        }
      }
    }
  }

  // 2. Build strictly directed graph (OUT port -> neighbor IN port) and run Kahn's topological sort
  //    Node key = idx * 2 + axis (axis=0 for normal pipes / dual_bridge stream 0, axis=1 for dual_bridge stream 1).
  const NODES = U4_MANIFOLD_CELLS * 2;
  const adj = Array.from({ length: NODES }, () => []);

  // Resolve target node key when flow exits a cell in direction `fromDir` into neighbor (nr, nc)
  const resolveReceiver = (nr, nc, fromDir) => {
    if (!isU4ManifoldCellPlayable(u4, nr, nc)) return -1;
    const nIdx = nr * U4_MANIFOLD_SIZE + nc;
    if (nIdx === CENTER_IDX || WALL_SET.has(nIdx)) return -1;
    if (SINK_BY_IDX.has(nIdx)) return nIdx * 2;
    const nCell = cells[nIdx];
    const normId = normalizeU4PipeId(nCell?.id);
    if (!normId) return -1;
    const nDef = U4_MANIFOLD_PIPES[normId];
    if (!nDef || nDef.cat === 'aura') return -1;
    const needIn = OPP[fromDir];
    const dirs = getU4PipeDirections(normId, nCell.rot);
    if (normId === 'dual_bridge' && dirs.streams) {
      if (dirs.streams[0][0] === needIn) return nIdx * 2;
      if (dirs.streams[1][0] === needIn) return nIdx * 2 + 1;
      return -1;
    }
    return dirs.inPorts.includes(needIn) ? nIdx * 2 : -1;
  };

  // Build directed adjacency for all playable non-aura placed pipes
  for (let uIdx = 0; uIdx < U4_MANIFOLD_CELLS; uIdx++) {
    if (uIdx === CENTER_IDX || WALL_SET.has(uIdx) || SINK_BY_IDX.has(uIdx)) continue;
    const uCell = cells[uIdx];
    const normId = normalizeU4PipeId(uCell?.id);
    if (!normId) continue;
    const uDef = U4_MANIFOLD_PIPES[normId];
    if (!uDef || uDef.cat === 'aura') continue;
    const r = Math.floor(uIdx / U4_MANIFOLD_SIZE);
    const c = uIdx % U4_MANIFOLD_SIZE;
    if (!isU4ManifoldCellPlayable(u4, r, c)) continue;

    const dirs = getU4PipeDirections(normId, uCell.rot);
    if (normId === 'dual_bridge' && dirs.streams) {
      for (let axis = 0; axis < 2; axis++) {
        const outD = dirs.streams[axis][1];
        const nKey = resolveReceiver(r + DR[outD], c + DC[outD], outD);
        if (nKey !== -1) {
          adj[uIdx * 2 + axis].push({ nKey, nIdx: nKey >> 1 });
        }
      }
    } else {
      const uKey = uIdx * 2;
      for (const outD of dirs.outPorts) {
        const nKey = resolveReceiver(r + DR[outD], c + DC[outD], outD);
        if (nKey !== -1) {
          adj[uKey].push({ nKey, nIdx: nKey >> 1 });
        }
      }
    }
  }

  // Find single South-only Source (6,6) -> (7,6) receiver and compute reachable subgraph
  const startKey = resolveReceiver(U4_MANIFOLD_CENTER + DR[2], U4_MANIFOLD_CENTER + DC[2], 2);
  const reachable = new Uint8Array(NODES);
  const inDegree = new Int32Array(NODES);
  if (startKey !== -1) {
    const rQueue = [startKey];
    reachable[startKey] = 1;
    let rHead = 0;
    while (rHead < rQueue.length) {
      const uKey = rQueue[rHead++];
      for (const o of adj[uKey]) {
        inDegree[o.nKey] += 1;
        if (!reachable[o.nKey]) {
          reachable[o.nKey] = 1;
          rQueue.push(o.nKey);
        }
      }
    }
  }

  // 3. Pure Directed Kahn's Topological Sort (any node in/downstream of a directed cycle stays blocked!)
  const inFlow = new Float64Array(NODES);
  const inFlowCount = new Int32Array(NODES);
  const inFromStraight = new Uint8Array(NODES);
  const straightStreak = new Int32Array(NODES);
  const cellFlow = new Float64Array(U4_MANIFOLD_CELLS);
  const cellFlowIn = new Float64Array(U4_MANIFOLD_CELLS);
  const cellPipeMult = new Float64Array(U4_MANIFOLD_CELLS);
  const cellLeaked = new Float64Array(U4_MANIFOLD_CELLS);
  const cellLeakedPorts = new Int32Array(U4_MANIFOLD_CELLS);
  const cellOutPortCount = new Int32Array(U4_MANIFOLD_CELLS);
  const cellInCycle = new Uint8Array(U4_MANIFOLD_CELLS);
  const processed = new Uint8Array(NODES);
  const flowEdges = []; // { from, to, flow } for SVG rendering

  // Seed initial F_0 = 1.0 strictly South (d = 2) from Source (6, 6) into (7, 6)
  cellFlow[CENTER_IDX] = 1.0;
  const kahnQ = [];
  if (startKey !== -1) {
    if (inDegree[startKey] === 0) {
      inFlow[startKey] += 1.0;
      inFlowCount[startKey] += 1;
      flowEdges.push({ from: CENTER_IDX, to: startKey >> 1, flow: 1.0 });
      kahnQ.push(startKey);
    }
  }

  let kHead = 0;
  while (kHead < kahnQ.length) {
    const uKey = kahnQ[kHead++];
    processed[uKey] = 1;

    const uIdx = uKey >> 1;
    const fIn = inFlow[uKey];

    // Decrement inDegree for all outgoing neighbors regardless of fIn
    const outs = adj[uKey];
    for (const o of outs) {
      inDegree[o.nKey] -= 1;
      if (inDegree[o.nKey] === 0) {
        kahnQ.push(o.nKey);
      }
    }

    if (fIn <= 0) continue;

    if (SINK_BY_IDX.has(uIdx)) {
      cellFlow[uIdx] += fIn;
      continue;
    }

    const uCell = cells[uIdx];
    const normId = normalizeU4PipeId(uCell?.id);
    if (!normId) continue;
    const def = U4_MANIFOLD_PIPES[normId];
    const r = Math.floor(uIdx / U4_MANIFOLD_SIZE);
    const c = uIdx % U4_MANIFOLD_SIZE;
    const isBridge = normId === 'dual_bridge';

    // Compute pipe-specific multiplier (vanilla, conditional, or bridge)
    let pipeMult = def.mult;
    if (normId === 'wall_hugger') {
      let adjWall = false;
      for (let d = 0; d < 4; d++) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (!isU4ManifoldCellPlayable(u4, nr, nc) || WALL_SET.has(nr * U4_MANIFOLD_SIZE + nc)) {
          adjWall = true;
          break;
        }
      }
      pipeMult = adjWall ? def.mult : def.baseMult;
    } else if (normId === 'corner_turbine') {
      pipeMult = inFromStraight[uKey] ? def.mult : def.baseMult;
    } else if (normId === 'momentum_tube') {
      pipeMult = Math.min(def.mult, 1.0 + straightStreak[uKey] * 0.03);
    } else if (normId === 'merge_condenser') {
      pipeMult = inFlowCount[uKey] >= 2 ? def.mult : def.baseMult;
    } else if (normId === 'open_air_relay') {
      let openCount = 0;
      const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of diag) {
        const nr = r + dr;
        const nc = c + dc;
        if (!isU4ManifoldCellPlayable(u4, nr, nc)) continue;
        const ni = nr * U4_MANIFOLD_SIZE + nc;
        if (ni !== CENTER_IDX && !WALL_SET.has(ni) && !SINK_BY_IDX.has(ni) && !cells[ni]?.id) {
          openCount++;
        }
      }
      pipeMult = openCount >= 2 ? def.mult : def.baseMult;
    }

    const totalOutFlow = fIn * pipeMult * auraMult[uIdx];
    cellFlowIn[uIdx] += fIn;
    cellPipeMult[uIdx] = Math.max(cellPipeMult[uIdx], pipeMult);
    cellFlow[uIdx] += totalOutFlow;

    // True open-port splitting: split evenly across ALL declared outPorts (unconnected outPorts leak!)
    const outPortCount = isBridge ? 1 : Math.max(1, (def.outPorts || []).length);
    const perOut = totalOutFlow / outPortCount;
    const leakedPorts = Math.max(0, outPortCount - outs.length);
    if (leakedPorts > 0) {
      cellLeaked[uIdx] += perOut * leakedPorts;
      cellLeakedPorts[uIdx] += leakedPorts;
    }
    cellOutPortCount[uIdx] += outPortCount;

    if (outs.length === 0) continue;
    const uIsStraight = isStraightKind(normId);
    const nextStreak = uIsStraight ? straightStreak[uKey] + 1 : 0;

    for (const o of outs) {
      inFlow[o.nKey] += perOut;
      inFlowCount[o.nKey] += 1;
      if (uIsStraight) inFromStraight[o.nKey] = 1;
      if (nextStreak > straightStreak[o.nKey]) straightStreak[o.nKey] = nextStreak;
      flowEdges.push({ from: uIdx, to: o.nIdx, flow: perOut });
    }
  }

  // Flag any reachable node blocked by a directed cycle
  for (let uKey = 0; uKey < NODES; uKey++) {
    if (reachable[uKey] && !processed[uKey]) {
      cellInCycle[uKey >> 1] = 1;
    }
  }

  // 4. Evaluate 10 Fixed Sinks (linear bonus up to flowCap; amplified by sinkEffectMult, NOT flow!)
  const sinks = {};
  let totalSinkBonusSum = 0;
  let baseSinkBonusSum = 0;
  const effMult = disabled ? 0 : Math.max(0, Number(sinkEffectMult) || 1.0);

  for (const s of U4_MANIFOLD_SINKS) {
    const idx = s.r * U4_MANIFOLD_SIZE + s.c;
    const unlocked = s.ringRadius <= rad;
    const flowIn = unlocked ? cellFlow[idx] : 0;
    const cappedFlow = Math.min(flowIn, s.flowCap);
    const fillRatio = s.flowCap > 0 ? cappedFlow / s.flowCap : 0;
    const baseBonus = unlocked ? fillRatio * s.maxBonus : 0;
    const bonus = baseBonus * effMult;
    sinks[s.id] = {
      ...s,
      unlocked,
      flowIn,
      cappedFlow,
      fillRatio,
      bonus,
    };
    if (unlocked) {
      baseSinkBonusSum += baseBonus;
      totalSinkBonusSum += bonus;
    }
  }

  const aegisRatio = sinks.aegis_sink?.fillRatio || 0;
  const result = {
    radius: rad,
    dim: rad * 2 + 1,
    disabled,
    cellFlow,
    cellFlowIn,
    cellPipeMult,
    cellLeaked,
    cellLeakedPorts,
    cellOutPortCount,
    cellInCycle,
    auraMult,
    auraLinks,
    flowEdges,
    sinks,
    baseSinkBonusSum,
    totalSinkBonusSum,
    // Direct linear outer-game multipliers derived from Sinks
    forgeMult: 1 + (sinks.forge_sink?.bonus || 0) + (sinks.ascendant_sink?.bonus || 0),
    combatMult: 1 + (sinks.vanguard_sink?.bonus || 0) + (sinks.ascendant_sink?.bonus || 0),
    shardMult: 1 + (sinks.axiom_sink?.bonus || 0) + (sinks.ascendant_sink?.bonus || 0),
    dustMult: 1 + (sinks.dust_sink?.bonus || 0) + (sinks.ascendant_sink?.bonus || 0),
    vaultMult: 1 + (sinks.vault_sink?.bonus || 0),
    circuitMult: 1 + (sinks.circuit_sink?.bonus || 0),
    aegisMitBonus: disabled ? 0 : Math.min(0.35, aegisRatio * 0.30 * Math.min(1.5, effMult)),
    aegisWardBonus: disabled ? 0 : Math.min(0.30, aegisRatio * 0.15 * Math.min(1.5, effMult)),
    rowMult: 1 + (sinks.bounty_sink?.bonus || 0),
    armamentMult: 1 + (sinks.armament_sink?.bonus || 0),
  };
  _lastManifoldKey = key;
  _lastManifoldResult = result;
  return result;
}

export function placeU4ManifoldPipe(state, idx, pipeId, rot = 0) {
  const u4 = state?.u4;
  if (!u4 || !Number.isInteger(idx) || idx < 0 || idx >= U4_MANIFOLD_CELLS) return false;
  if (idx === CENTER_IDX || WALL_SET.has(idx) || SINK_BY_IDX.has(idx)) return false;
  const r = Math.floor(idx / U4_MANIFOLD_SIZE);
  const c = idx % U4_MANIFOLD_SIZE;
  if (!isU4ManifoldCellPlayable(u4, r, c)) return false;

  if (!pipeId) {
    u4.manifold.cells[idx] = null;
    return true;
  }
  const normId = normalizeU4PipeId(pipeId);
  if (!normId) return false;

  const inv = getU4ManifoldInventory(u4);
  const used = getU4ManifoldUsedCounts(u4);
  const prev = u4.manifold.cells[idx];
  const prevNorm = normalizeU4PipeId(prev?.id);
  const effectiveUsed = used[normId] - (prevNorm === normId ? 1 : 0);
  if (effectiveUsed >= (inv[normId] || 0)) return false;

  u4.manifold.cells[idx] = { id: normId, rot: ((Math.floor(rot) % 4) + 4) % 4 };
  return true;
}

export function rotateU4ManifoldPipe(state, idx, delta = 1) {
  const u4 = state?.u4;
  const cell = u4?.manifold?.cells?.[idx];
  if (!cell || !cell.id) return false;
  cell.rot = (((cell.rot || 0) + delta) % 4 + 4) % 4;
  return true;
}

export function clearU4ManifoldCell(state, idx) {
  const u4 = state?.u4;
  if (!u4 || !Number.isInteger(idx) || idx < 0 || idx >= U4_MANIFOLD_CELLS) return false;
  u4.manifold.cells[idx] = null;
  return true;
}

export function clearU4Manifold(state) {
  if (!state?.u4?.manifold) return false;
  state.u4.manifold.cells = Array(U4_MANIFOLD_CELLS).fill(null);
  return true;
}

export function saveU4ManifoldBlueprint(state, slotIdx) {
  const u4 = state?.u4;
  if (!u4?.manifold?.blueprints || slotIdx < 0 || slotIdx >= 3) return false;
  u4.manifold.blueprints[slotIdx] = encodeU4ManifoldBlueprint(u4);
  return true;
}

export function loadU4ManifoldBlueprint(state, slotIdx) {
  const code = state?.u4?.manifold?.blueprints?.[slotIdx];
  if (!code) return { ok: false, placed: 0, skipped: 0, error: 'Empty blueprint slot' };
  return importU4ManifoldBlueprint(state, code);
}

export function encodeU4ManifoldBlueprint(u4) {
  const rad = getU4ManifoldRadius(u4);
  const cells = u4?.manifold?.cells || [];
  const entries = [];
  for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
    const cell = cells[i];
    if (cell && cell.id) {
      entries.push(`${i}:${cell.id}:${cell.rot || 0}`);
    }
  }
  return `AFM4:${rad}:${entries.join(',')}`;
}

export function importU4ManifoldBlueprint(state, code) {
  const u4 = state?.u4;
  if (!u4 || typeof code !== 'string') return { ok: false, placed: 0, skipped: 0, error: 'Invalid code' };
  const trimmed = code.trim();
  if (!trimmed.startsWith('AFM4:')) return { ok: false, placed: 0, skipped: 0, error: 'Expected AFM4:<rad>:<entries>' };
  const secondColon = trimmed.indexOf(':', 5);
  if (secondColon === -1) return { ok: false, placed: 0, skipped: 0, error: 'Malformed AFM4 code' };
  const payload = trimmed.slice(secondColon + 1);

  const inv = getU4ManifoldInventory(u4);
  const used = {};
  const nextCells = Array(U4_MANIFOLD_CELLS).fill(null);
  let placed = 0;
  let skipped = 0;

  if (payload.length > 0) {
    for (const token of payload.split(',')) {
      const [idxStr, pipeId, rotStr] = token.split(':');
      const idx = Math.floor(Number(idxStr));
      const rot = ((Math.floor(Number(rotStr) || 0) % 4) + 4) % 4;
      if (!Number.isInteger(idx) || idx < 0 || idx >= U4_MANIFOLD_CELLS) { skipped++; continue; }
      if (idx === CENTER_IDX || WALL_SET.has(idx) || SINK_BY_IDX.has(idx)) { skipped++; continue; }
      const r = Math.floor(idx / U4_MANIFOLD_SIZE);
      const c = idx % U4_MANIFOLD_SIZE;
      if (!isU4ManifoldCellPlayable(u4, r, c)) { skipped++; continue; }
      const normId = normalizeU4PipeId(pipeId);
      if (!normId) { skipped++; continue; }
      if ((used[normId] || 0) >= (inv[normId] || 0)) { skipped++; continue; }
      nextCells[idx] = { id: normId, rot };
      used[normId] = (used[normId] || 0) + 1;
      placed++;
    }
  }

  u4.manifold.cells = nextCells;
  return { ok: true, placed, skipped };
}
