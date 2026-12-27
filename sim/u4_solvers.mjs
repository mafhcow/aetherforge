/**
 * Deep, Non-Lazy Spatial Puzzle Solvers for The Axiom Citadel (Part 4):
 *  1. Tessellation Vault (NP-complete Polyomino Packing): BigInt bitmask exact Branch-and-Bound
 *     Ruin-and-Recreate (eject 2-4 plates & exact-repack the hole) + Multi-Restart SA across all 4 stages.
 *  2. Flux Manifold (13x13 Pipe Routing): Guided multi-sink pathfinding + Conditional/Multiplier pipe
 *     assignment + Multi-Restart LNS/SA exploring wall-hugging detours, Merge Condenser loops, & Auras.
 *  3. Axiom Circuit Grid (4x4..7x7): Multi-Restart Structural SA + Coordinate-Descent Polish for
 *     Pyro Push, Temperate (H=0) Harvest, and Cryo Idle-Farm loadouts (0 Meltdowns).
 */

import {
  U4_GRID_NODES,
  U4_MANIFOLD_SIZE,
  U4_MANIFOLD_CENTER,
  U4_MANIFOLD_SINKS,
  U4_MANIFOLD_PIPES,
  U4_VAULT_STAGES,
  U4_VAULT_PLATES,
} from '../src/engine/u4Config.mjs';
import {
  U4_MAX_GRID_CELLS,
  getU4GridDimension,
  evaluateU4Grid,
  encodeU4GridBlueprint,
} from '../src/engine/u4Grid.mjs';
import {
  U4_MANIFOLD_CELLS,
  getU4ManifoldRadius,
  isU4ManifoldCellPlayable,
  isU4ManifoldWall,
  getU4ManifoldSinkAt,
  normalizeU4PipeId,
  getU4PipePorts,
  getU4PipeDirections,
  getU4ManifoldInventory,
  evaluateU4Manifold,
  encodeU4ManifoldBlueprint,
} from '../src/engine/u4Manifold.mjs';
import {
  getU4VaultStageDef,
  isU4VaultCellValid,
  getRotatedPlateCells,
  getUnlockedU4VaultPlates,
  evaluateU4Vault,
  encodeU4VaultBlueprint,
} from '../src/engine/u4Vault.mjs';
import { createInitialState } from '../src/engine/state.mjs';
import { switchContinuum } from '../src/engine/engine.mjs';

// Deterministic PRNG (Mulberry32) so solver runs are 100% reproducible
function makeRng(seed = 1337) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================================
// 1. TESSELLATION VAULT SOLVER (BigInt Bitmask LNS + Exact Hole Branch-and-Bound)
// ============================================================================

export function solveU4Vault(u4, opts = {}) {
  const deep = Boolean(opts.deep);
  const restarts = opts.restarts || (deep ? 12 : 4);
  const lnsIters = opts.lnsIters || (deep ? 120 : 35);
  const bnbNodeCap = opts.bnbNodeCap || (deep ? 4000 : 1200);
  const rng = makeRng(opts.seed || 4242);

  const stageDef = getU4VaultStageDef(u4);
  const dim = stageDef.dim;
  const unlocked = getUnlockedU4VaultPlates(u4);
  if (unlocked.length === 0) {
    return { placements: [], eval: evaluateU4Vault(u4), blueprint: encodeU4VaultBlueprint(u4) };
  }

  // Map valid chamber cells to bit indices 0..N-1
  const cellToBit = new Map();
  let bitCount = 0;
  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      if (isU4VaultCellValid(dim, r, c)) {
        cellToBit.set(r * dim + c, bitCount++);
      }
    }
  }

  const socketBit = new Map();
  for (const s of stageDef.sockets) {
    const b = cellToBit.get(s.r * dim + s.c);
    if (b !== undefined) socketBit.set(b, s.type);
  }

  // Precompute all unique legal placements (with BigInt mask & heuristic priority) for each unlocked plate
  const candsByPlate = new Map();
  for (const plate of unlocked) {
    const seenMasks = new Set();
    const list = [];
    for (let rot = 0; rot < 4; rot++) {
      const rel = getRotatedPlateCells(plate.id, rot);
      for (let r = 0; r < dim; r++) {
        for (let c = 0; c < dim; c++) {
          let mask = 0n;
          let ok = true;
          let heur = plate.baseScore;
          for (const [dr, dc] of rel) {
            const nr = r + dr;
            const nc = c + dc;
            const b = cellToBit.get(nr * dim + nc);
            if (b === undefined) { ok = false; break; }
            mask |= 1n << BigInt(b);
            const st = socketBit.get(b);
            if (st === 'crown' && rel.length >= 5) heur += plate.baseScore * 1.1;
            else if (st === 'solar') heur += plate.baseScore * 0.55;
            else if (st === 'bridge') heur += 4;
            if (plate.kind === 'bar') {
              if (!isU4VaultCellValid(dim, nr - 1, nc)) heur += 1.5;
              if (!isU4VaultCellValid(dim, nr + 1, nc)) heur += 1.5;
              if (!isU4VaultCellValid(dim, nr, nc - 1)) heur += 1.5;
              if (!isU4VaultCellValid(dim, nr, nc + 1)) heur += 1.5;
            }
          }
          if (!ok) continue;
          const mKey = `${mask}:${rot}`;
          if (seenMasks.has(mKey)) continue;
          seenMasks.add(mKey);
          list.push({ id: plate.id, r, c, rot, mask, cells: rel.length, heur, baseScore: plate.baseScore });
        }
      }
    }
    list.sort((a, b) => b.heur - a.heur);
    candsByPlate.set(plate.id, list);
  }

  const evalPlacements = (pls) => {
    const tmp = { ...u4, vault: { ...u4.vault, placements: pls } };
    return evaluateU4Vault(tmp, 1.0);
  };

  let globalBestPls = [];
  let globalBestScore = -1;

  for (let rs = 0; rs < restarts; rs++) {
    // Phase A: Randomized Greedy Packing (weighted toward high-value socket & large plates)
    const order = unlocked.slice().sort((a, b) => {
      const va = a.baseScore * (1 + (rng() - 0.5) * 0.5);
      const vb = b.baseScore * (1 + (rng() - 0.5) * 0.5);
      return vb - va;
    });

    let curPls = [];
    let curMask = 0n;
    for (const plate of order) {
      const cands = candsByPlate.get(plate.id) || [];
      const topFits = [];
      for (let i = 0; i < cands.length && topFits.length < 6; i++) {
        if ((curMask & cands[i].mask) === 0n) topFits.push(cands[i]);
      }
      if (topFits.length > 0) {
        const pick = topFits[Math.floor(rng() * Math.min(topFits.length, rs === 0 ? 1 : 4))];
        curPls.push(pick);
        curMask |= pick.mask;
      }
    }

    let curScore = evalPlacements(curPls).totalScore;

    // Phase B: Ruin-and-Recreate with Exact BigInt Branch-and-Bound Hole Repacking
    for (let it = 0; it < lnsIters; it++) {
      if (curPls.length === 0) break;
      const ejectCount = Math.min(curPls.length, 2 + Math.floor(rng() * 3)); // eject 2..4 plates
      const keep = curPls.slice();
      for (let e = 0; e < ejectCount; e++) {
        const idx = Math.floor(rng() * keep.length);
        keep.splice(idx, 1);
      }

      let baseMask = 0n;
      const keptIds = new Set();
      for (const p of keep) {
        baseMask |= p.mask;
        keptIds.add(p.id);
      }

      // Candidate pool: all unlocked plates NOT in `keep`, sorted by baseScore desc (with mild shuffle)
      const pool = unlocked
        .filter((p) => !keptIds.has(p.id))
        .sort((a, b) => b.baseScore * (0.85 + rng() * 0.3) - a.baseScore * (0.85 + rng() * 0.3));

      // Filter per-plate placements that fit in the current hole (~baseMask)
      const poolCands = pool.map((p) => {
        const all = candsByPlate.get(p.id) || [];
        const fit = [];
        for (let i = 0; i < all.length; i++) {
          if ((baseMask & all[i].mask) === 0n) {
            fit.push(all[i]);
            if (fit.length >= (deep ? 14 : 8)) break;
          }
        }
        return { plate: p, fit };
      }).filter((x) => x.fit.length > 0);

      let bestHoleAdd = [];
      let bestHoleScore = curScore;
      let nodesVisited = 0;

      // Exact Branch-and-Bound over the hole
      const dfs = (pIdx, mask, chosen, remEmptyCells) => {
        nodesVisited++;
        if (nodesVisited > bnbNodeCap) return;

        // Evaluate current complete state when leaf or good density
        if (pIdx >= poolCands.length || remEmptyCells < 3) {
          if (chosen.length > 0) {
            const sc = evalPlacements([...keep, ...chosen]).totalScore;
            if (sc > bestHoleScore + 1e-9) {
              bestHoleScore = sc;
              bestHoleAdd = chosen.slice();
            }
          }
          return;
        }

        // Branch 1: try placing poolCands[pIdx] in top fitting positions
        const { fit } = poolCands[pIdx];
        for (let i = 0; i < fit.length; i++) {
          const cand = fit[i];
          if ((mask & cand.mask) !== 0n) continue;
          chosen.push(cand);
          dfs(pIdx + 1, mask | cand.mask, chosen, remEmptyCells - cand.cells);
          chosen.pop();
          if (nodesVisited > bnbNodeCap) return;
        }

        // Branch 2: skip this plate (allows smaller/higher-synergy subset to fill the hole)
        dfs(pIdx + 1, mask, chosen, remEmptyCells);
      };

      const usedCells = keep.reduce((s, p) => s + p.cells, 0);
      dfs(0, baseMask, [], stageDef.cells - usedCells);

      if (bestHoleScore > curScore + 1e-9) {
        curPls = [...keep, ...bestHoleAdd];
        curScore = bestHoleScore;
      }
    }

    if (curScore > globalBestScore) {
      globalBestScore = curScore;
      globalBestPls = curPls.map((p) => ({ id: p.id, r: p.r, c: p.c, rot: p.rot }));
    }
  }

  const finalEval = evalPlacements(globalBestPls);
  const bpU4 = { ...u4, vault: { ...u4.vault, placements: globalBestPls } };
  return {
    placements: globalBestPls,
    eval: finalEval,
    blueprint: encodeU4VaultBlueprint(bpU4),
  };
}

// ============================================================================
// 2. FLUX MANIFOLD (13x13) DIRECTED SOLVER (Explicit inPorts->outPorts + South-Only Source + Kahn's DAG)
// ============================================================================

const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];
const OPP = [2, 3, 0, 1];
const CENTER_IDX = U4_MANIFOLD_CENTER * U4_MANIFOLD_SIZE + U4_MANIFOLD_CENTER;

const DIR_PIPE_TABLE = new Map();
const BRIDGE_STREAM_TABLE = new Map();
for (const def of Object.values(U4_MANIFOLD_PIPES)) {
  if (def.cat === 'aura') continue;
  for (let rot = 0; rot < 4; rot++) {
    const dirs = getU4PipeDirections(def.id, rot);
    if (def.id === 'dual_bridge' && dirs.streams) {
      const [s0, s1] = dirs.streams;
      BRIDGE_STREAM_TABLE.set(`${s0[0]}>${s0[1]}|${s1[0]}>${s1[1]}`, rot);
      BRIDGE_STREAM_TABLE.set(`${s1[0]}>${s1[1]}|${s0[0]}>${s0[1]}`, rot);
      continue;
    }
    let inMask = 0;
    let outMask = 0;
    for (const d of dirs.inPorts) inMask |= 1 << d;
    for (const d of dirs.outPorts) outMask |= 1 << d;
    const key = `${inMask}:${outMask}`;
    if (!DIR_PIPE_TABLE.has(key)) DIR_PIPE_TABLE.set(key, []);
    const list = DIR_PIPE_TABLE.get(key);
    if (!list.some((e) => e.id === def.id && e.rot === rot)) {
      list.push({ id: def.id, rot });
    }
  }
}

function setToMask(s) {
  let m = 0;
  if (s) for (const d of s) m |= 1 << d;
  return m;
}

function pickDirectedPipe(inMask, outMask, invLeft, isWallAdj, isDiagOpen, preferSpecial = true) {
  const cands = DIR_PIPE_TABLE.get(`${inMask}:${outMask}`);
  if (!cands || cands.length === 0) return null;

  const rank = (id) => {
    if (!preferSpecial) {
      return U4_MANIFOLD_PIPES[id].cat === 'routing' ? 100 : 10;
    }
    switch (id) {
      case 'merge_condenser': return 95;
      case 'wall_hugger':     return isWallAdj ? 92 : 45;
      case 'overdrive_cross': return 90;
      case 'open_air_relay':  return isDiagOpen ? 88 : 50;
      case 'booster_t':       return 86;
      case 'corner_turbine':  return 82;
      case 'momentum_tube':   return 80;
      case 'prism_elbow':     return 78;
      case 'amp_straight':    return 75;
      default:                return 20;
    }
  };

  let best = null;
  let bestR = -1;
  for (const c of cands) {
    if ((invLeft[c.id] || 0) <= 0) continue;
    const r = rank(c.id);
    if (r > bestR) {
      bestR = r;
      best = c;
    }
  }
  if (!best) return null;
  invLeft[best.id]--;
  return { id: best.id, rot: best.rot };
}

export function solveU4Manifold(u4, opts = {}) {
  const deep = Boolean(opts.deep);
  const saIters = opts.saIters || (deep ? 2000 : 200);
  const rng = makeRng(opts.seed || 7777);

  const rad = getU4ManifoldRadius(u4);
  const inv = getU4ManifoldInventory(u4);
  const unlockedSinks = U4_MANIFOLD_SINKS.filter((s) => s.ringRadius <= rad);

  const countDangling = (cells, ev) => {
    let leakedPorts = 0;
    let openPorts = 0;
    let unpowered = 0;
    let inCycle = 0;
    for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
      if (ev.cellLeakedPorts?.[i] > 0) leakedPorts += ev.cellLeakedPorts[i];
      if (ev.cellInCycle?.[i]) inCycle++;
      const cell = cells[i];
      const normId = normalizeU4PipeId(cell?.id);
      if (!normId) continue;
      const def = U4_MANIFOLD_PIPES[normId];
      if (!def || def.cat === 'aura') continue;
      if ((ev.cellFlow[i] || 0) <= 1e-9) unpowered++;
      const r = Math.floor(i / U4_MANIFOLD_SIZE);
      const c = i % U4_MANIFOLD_SIZE;
      const dirs = getU4PipeDirections(normId, cell.rot);
      for (const d of dirs.outPorts) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) { openPorts++; continue; }
        const ni = nr * U4_MANIFOLD_SIZE + nc;
        if (ni === CENTER_IDX) { openPorts++; continue; }
        if (getU4ManifoldSinkAt(nr, nc)) continue;
        const nCell = cells[ni];
        const nNorm = normalizeU4PipeId(nCell?.id);
        if (!nNorm || U4_MANIFOLD_PIPES[nNorm]?.cat === 'aura') { openPorts++; continue; }
        const nDirs = getU4PipeDirections(nNorm, nCell.rot);
        if (!nDirs.inPorts.includes(OPP[d])) openPorts++;
      }
      for (const d of dirs.inPorts) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) { openPorts++; continue; }
        const ni = nr * U4_MANIFOLD_SIZE + nc;
        if (ni === CENTER_IDX) {
          if (r === U4_MANIFOLD_CENTER + 1 && c === U4_MANIFOLD_CENTER && d === 0) continue;
          openPorts++;
          continue;
        }
        if (getU4ManifoldSinkAt(nr, nc)) { openPorts++; continue; }
        const nCell = cells[ni];
        const nNorm = normalizeU4PipeId(nCell?.id);
        if (!nNorm || U4_MANIFOLD_PIPES[nNorm]?.cat === 'aura') { openPorts++; continue; }
        const nDirs = getU4PipeDirections(nNorm, nCell.rot);
        if (!nDirs.outPorts.includes(OPP[d])) openPorts++;
      }
    }
    return { leakedPorts, openPorts, unpowered, inCycle, total: leakedPorts + openPorts + unpowered + inCycle };
  };

  const scoreEval = (ev, cells = null) => {
    let sc = ev.totalSinkBonusSum * 100;
    for (const s of unlockedSinks) {
      const sk = ev.sinks[s.id];
      if (sk) {
        if (sk.flowIn > 0) sc += 180;
        sc += Math.min(1.0, sk.fillRatio) * 25;
      }
    }
    if (ev.cellLeakedPorts) {
      for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
        if (ev.cellLeakedPorts[i] > 0) sc -= ev.cellLeakedPorts[i] * 300;
        if (ev.cellInCycle?.[i]) sc -= 500;
      }
    }
    if (cells) {
      const d = countDangling(cells, ev);
      sc -= d.openPorts * 320 + d.unpowered * 200;
    }
    return sc;
  };

  const evalCells = (cells) => {
    const tmp = { ...u4, manifold: { ...u4.manifold, cells } };
    return evaluateU4Manifold(tmp, 1.0);
  };

  let bestCells = Array(U4_MANIFOLD_CELLS).fill(null);
  let bestScore = -1e9;
  const startCellIdx = (U4_MANIFOLD_CENTER + 1) * U4_MANIFOLD_SIZE + U4_MANIFOLD_CENTER;

  const buildAttempts = deep ? (rad >= 6 ? 44 : rad >= 5 ? 28 : 20) : (rad >= 6 ? 10 : rad >= 5 ? 6 : 4);
  for (let att = 0; att < buildAttempts; att++) {
    const inMap = new Map();
    const outMap = new Map();
    const bridgeMap = new Map();

    const getInMask = (idx) => setToMask(inMap.get(idx));
    const getOutMask = (idx) => setToMask(outMap.get(idx));

    const addDirEdge = (aIdx, bIdx, d) => {
      if (aIdx !== CENTER_IDX && !getU4ManifoldSinkAt(Math.floor(aIdx / 13), aIdx % 13)) {
        if (!outMap.has(aIdx)) outMap.set(aIdx, new Set());
        outMap.get(aIdx).add(d);
      }
      if (bIdx !== CENTER_IDX && !getU4ManifoldSinkAt(Math.floor(bIdx / 13), bIdx % 13)) {
        if (!inMap.has(bIdx)) inMap.set(bIdx, new Set());
        inMap.get(bIdx).add(OPP[d]);
      }
    };

    const canBranchFrom = (uIdx, d) => {
      if (bridgeMap.has(uIdx)) return false;
      const inM = getInMask(uIdx);
      const outM = getOutMask(uIdx);
      if (inM === 0 || (inM & (1 << d)) !== 0 || (outM & (1 << d)) !== 0) return false;
      return DIR_PIPE_TABLE.has(`${inM}:${outM | (1 << d)}`);
    };

    const canBridgeAcross = (vIdx, d, bridgesLeft) => {
      if (bridgesLeft <= 0 || bridgeMap.has(vIdx)) return false;
      const inS = inMap.get(vIdx);
      const outS = outMap.get(vIdx);
      if (!inS || !outS || inS.size !== 1 || outS.size !== 1) return false;
      const in0 = [...inS][0];
      const out0 = [...outS][0];
      if (OPP[in0] !== out0) return false;
      const in1 = OPP[d];
      const out1 = d;
      if (in1 === in0 || in1 === out0) return false;
      return BRIDGE_STREAM_TABLE.has(`${in0}>${out0}|${in1}>${out1}`);
    };

    // For Ring 4+ on even attempts, first build an unsplit Shared Upstream Pre-Amplifier Spine
    // from (7,6) to a distant anchor so all Sinks branch AFTER the shared upstream amplifier trunk!
    const spineNodes = new Set();
    let spineTip = -1;
    if (rad >= 4 && att % 2 === 0) {
      const anchors = [
        [6 + rad - 1, 6 - rad + 2],
        [6 + rad - 1, 6 + rad - 2],
        [6 - rad + 2, 6 + rad - 1],
        [6 - rad + 2, 6 - rad + 1],
      ];
      const [ar, ac] = anchors[(att >> 1) % anchors.length];
      const anchorIdx = ar * 13 + ac;
      if (isU4ManifoldCellPlayable(u4, ar, ac) && !isU4ManifoldWall(ar, ac) && !getU4ManifoldSinkAt(ar, ac)) {
        const sDist = new Float64Array(U4_MANIFOLD_CELLS).fill(1e9);
        const sPrev = new Int32Array(U4_MANIFOLD_CELLS).fill(-1);
        const sPrevDir = new Int32Array(U4_MANIFOLD_CELLS).fill(-1);
        const sVis = new Uint8Array(U4_MANIFOLD_CELLS);
        sDist[startCellIdx] = 0; sPrev[startCellIdx] = CENTER_IDX; sPrevDir[startCellIdx] = 2;
        for (let step = 0; step < U4_MANIFOLD_CELLS; step++) {
          let u = -1, bd = 1e9;
          for (let i = 0; i < U4_MANIFOLD_CELLS; i++) if (!sVis[i] && sDist[i] < bd) { bd = sDist[i]; u = i; }
          if (u === -1 || u === anchorIdx) break;
          sVis[u] = 1;
          const r = Math.floor(u / 13), c = u % 13;
          for (let d = 0; d < 4; d++) {
            if (d === OPP[sPrevDir[u]]) continue;
            const nr = r + DR[d], nc = c + DC[d];
            if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) continue;
            const v = nr * 13 + nc;
            if (v === CENTER_IDX || getU4ManifoldSinkAt(nr, nc)) continue;
            const w = 1.0 + rng() * 0.6;
            if (sDist[u] + w < sDist[v]) { sDist[v] = sDist[u] + w; sPrev[v] = u; sPrevDir[v] = d; }
          }
        }
        if (sPrev[anchorIdx] !== -1) {
          const sp = [];
          let cur = anchorIdx;
          while (cur !== -1 && sPrev[cur] !== -1) {
            sp.push([sPrev[cur], cur, sPrevDir[cur]]);
            if (sPrev[cur] === CENTER_IDX) break;
            cur = sPrev[cur];
          }
          sp.reverse();
          for (const [a, b, d] of sp) {
            addDirEdge(a, b, d);
            if (b !== anchorIdx) spineNodes.add(b);
          }
          spineTip = anchorIdx;
        }
      }
    }

    const routeToSink = (targetIdx, avoidSet, wallBias, bridgesLeft, onlyFromTip = false) => {
      const dist = new Float64Array(U4_MANIFOLD_CELLS).fill(1e9);
      const prev = new Int32Array(U4_MANIFOLD_CELLS).fill(-1);
      const prevDir = new Int32Array(U4_MANIFOLD_CELLS).fill(-1);
      const visited = new Uint8Array(U4_MANIFOLD_CELLS);

      if (!inMap.has(startCellIdx)) {
        dist[startCellIdx] = 0;
        prev[startCellIdx] = CENTER_IDX;
        prevDir[startCellIdx] = 2;
      } else {
        const seeds = onlyFromTip && spineTip !== -1
          ? [spineTip]
          : [...inMap.keys()].filter((k) => !spineNodes.has(k));
        if (seeds.length === 0) seeds.push(...inMap.keys());
        for (const uIdx of seeds) {
          if (bridgeMap.has(uIdx)) continue;
          const r = Math.floor(uIdx / 13);
          const c = uIdx % 13;
          const tr = Math.floor(targetIdx / 13);
          const tc = targetIdx % 13;
          const baseD = (Math.abs(r - tr) + Math.abs(c - tc)) * 0.15 + (att > 0 ? rng() * 1.2 : 0);
          for (let d = 0; d < 4; d++) {
            if (!canBranchFrom(uIdx, d)) continue;
            const nr = r + DR[d];
            const nc = c + DC[d];
            if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) continue;
            const v = nr * 13 + nc;
            if (v === CENTER_IDX) continue;
            if (v !== targetIdx && (getU4ManifoldSinkAt(nr, nc) || inMap.has(v))) continue;
            if (avoidSet && v !== targetIdx && avoidSet.has(v)) continue;
            const stepCost = baseD + 1.0;
            if (stepCost < dist[v]) {
              dist[v] = stepCost;
              prev[v] = uIdx;
              prevDir[v] = d;
            }
          }
        }
      }

      for (let step = 0; step < U4_MANIFOLD_CELLS; step++) {
        let u = -1;
        let bestD = 1e9;
        for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
          if (!visited[i] && dist[i] < bestD) { bestD = dist[i]; u = i; }
        }
        if (u === -1 || u === targetIdx) break;
        visited[u] = 1;

        const r = Math.floor(u / 13);
        const c = u % 13;
        const incomingDir = prevDir[u];
        for (let d = 0; d < 4; d++) {
          if (incomingDir !== -1 && d === OPP[incomingDir]) continue;
          if (inMap.has(u) && d !== incomingDir) continue;
          const nr = r + DR[d];
          const nc = c + DC[d];
          if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) continue;
          const v = nr * 13 + nc;
          if (v === CENTER_IDX) continue;
          if (v !== targetIdx && getU4ManifoldSinkAt(nr, nc)) continue;
          if (avoidSet && v !== targetIdx && avoidSet.has(v)) continue;

          let w = 1.0 + (att > 0 ? rng() * 0.45 : 0);
          if (inMap.has(v)) {
            if (v === targetIdx) continue;
            if (!canBridgeAcross(v, d, bridgesLeft)) continue;
            const er = nr + DR[d];
            const ec = nc + DC[d];
            if (!isU4ManifoldCellPlayable(u4, er, ec) || isU4ManifoldWall(er, ec)) continue;
            const eIdx = er * 13 + ec;
            if (eIdx === CENTER_IDX || (eIdx !== targetIdx && (inMap.has(eIdx) || getU4ManifoldSinkAt(er, ec)))) continue;
            w *= 0.85;
          }
          let adjW = false;
          for (let k = 0; k < 4; k++) {
            if (!isU4ManifoldCellPlayable(u4, nr + DR[k], nc + DC[k]) || isU4ManifoldWall(nr + DR[k], nc + DC[k])) {
              adjW = true;
              break;
            }
          }
          if (adjW) w *= wallBias;
          if (rad >= 6 && att >= 12 && (nr <= 1 || nr >= 11 || nc <= 1 || nc >= 11)) w *= 0.72;
          if (dist[u] + w < dist[v]) {
            dist[v] = dist[u] + w;
            prev[v] = u;
            prevDir[v] = d;
          }
        }
      }

      if (prev[targetIdx] === -1) return null;
      const path = [];
      let cur = targetIdx;
      while (cur !== -1 && prev[cur] !== -1) {
        const p = prev[cur];
        const d = prevDir[cur];
        path.push([p, cur, d]);
        if (p === CENTER_IDX || (inMap.has(p) && !canBridgeAcross(p, d, bridgesLeft))) break;
        if (prev[p] === -1) break;
        cur = p;
      }
      path.reverse();
      return path;
    };

    const sinkOrder = unlockedSinks.slice().sort((a, b) => {
      if (att === 0) return a.ringRadius - b.ringRadius;
      if (att === 1) return b.ringRadius - a.ringRadius;
      return rng() - 0.5;
    });

    let bridgesLeft = inv.dual_bridge || 0;
    for (let si = 0; si < sinkOrder.length; si++) {
      const sink = sinkOrder[si];
      const targetIdx = sink.r * U4_MANIFOLD_SIZE + sink.c;
      let path = routeToSink(targetIdx, null, 0.78, bridgesLeft, si === 0 && spineTip !== -1);
      if (!path) path = routeToSink(targetIdx, null, 0.78, bridgesLeft, false);
      if (!path) continue;
      for (const [a, b, d] of path) {
        if (b !== targetIdx && inMap.has(b) && canBridgeAcross(b, d, bridgesLeft)) {
          const in0 = [...inMap.get(b)][0];
          const out0 = [...outMap.get(b)][0];
          const bRot = BRIDGE_STREAM_TABLE.get(`${in0}>${out0}|${OPP[d]}>${d}`);
          if (bRot !== undefined) {
            bridgeMap.set(b, bRot);
            bridgesLeft--;
          }
        }
        addDirEdge(a, b, d);
      }
    }

    const invLeft = { ...inv };
    const cells = Array(U4_MANIFOLD_CELLS).fill(null);

    const assignPipeAt = (idx, inM, outM, stock) => {
      if (bridgeMap.has(idx) && (stock.dual_bridge || 0) > 0) {
        stock.dual_bridge--;
        return { id: 'dual_bridge', rot: bridgeMap.get(idx) };
      }
      const r = Math.floor(idx / 13);
      const c = idx % 13;
      let adjWall = false;
      for (let d = 0; d < 4; d++) {
        if (!isU4ManifoldCellPlayable(u4, r + DR[d], c + DC[d]) || isU4ManifoldWall(r + DR[d], c + DC[d])) {
          adjWall = true;
          break;
        }
      }
      let openDiag = 0;
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (!isU4ManifoldCellPlayable(u4, nr, nc) || isU4ManifoldWall(nr, nc)) continue;
        const ni = nr * 13 + nc;
        if (!inMap.has(ni) && ni !== CENTER_IDX && !getU4ManifoldSinkAt(nr, nc)) openDiag++;
      }
      return pickDirectedPipe(inM, outM, stock, adjWall, openDiag >= 2, true);
    };

    const allIdxs = [...inMap.keys()].sort((a, b) => {
      const degA = (inMap.get(a)?.size || 0) + (outMap.get(a)?.size || 0);
      const degB = (inMap.get(b)?.size || 0) + (outMap.get(b)?.size || 0);
      if ((degA >= 3) !== (degB >= 3)) return degB - degA;
      return a - b;
    });
    for (const idx of allIdxs) {
      const p = assignPipeAt(idx, getInMask(idx), getOutMask(idx), invLeft);
      if (p) cells[idx] = p;
    }

    let curBaseSc = scoreEval(evalCells(cells), cells);

    const runCoilPass = (limit, allowNeutralExpand = false) => {
      for (let cl = 0; cl < limit; cl++) {
        let bestMove = null;
        let bestMoveSc = curBaseSc + (allowNeutralExpand ? -1e-6 : 1e-4);
        let bestAdded = 0;
        const curKeys = [...inMap.keys()];

        for (let ki = 0; ki < curKeys.length; ki++) {
          const aIdx = curKeys[ki];
          if (bridgeMap.has(aIdx)) continue;
          const outA = outMap.get(aIdx);
          if (!outA) continue;
          const ra = Math.floor(aIdx / 13), ca = aIdx % 13;

          for (const d of outA) {
            const rb = ra + DR[d], cb = ca + DC[d];
            const bIdx = rb * 13 + cb;
            if (bridgeMap.has(bIdx) || !inMap.has(bIdx)) continue;
            const inB = inMap.get(bIdx);
            if (!inB || !inB.has(OPP[d])) continue;

            const perpDirs = (d === 1 || d === 3) ? [0, 2] : [1, 3];
            for (const pd of perpDirs) {
              const ra2 = ra + DR[pd], ca2 = ca + DC[pd];
              const rb2 = rb + DR[pd], cb2 = cb + DC[pd];
              if (!isU4ManifoldCellPlayable(u4, ra2, ca2) || !isU4ManifoldCellPlayable(u4, rb2, cb2)) continue;
              if (isU4ManifoldWall(ra2, ca2) || isU4ManifoldWall(rb2, cb2)) continue;
              const a2 = ra2 * 13 + ca2, b2 = rb2 * 13 + cb2;
              if (a2 === CENTER_IDX || b2 === CENTER_IDX || inMap.has(a2) || inMap.has(b2)) continue;
              if (getU4ManifoldSinkAt(ra2, ca2) || getU4ManifoldSinkAt(rb2, cb2)) continue;

              const inMA = getInMask(aIdx);
              const outMA = (getOutMask(aIdx) & ~(1 << d)) | (1 << pd);
              if ((inMA & (1 << pd)) !== 0 || (getOutMask(aIdx) & (1 << pd)) !== 0) continue;
              const inMB = (getInMask(bIdx) & ~(1 << OPP[d])) | (1 << pd);
              const outMB = getOutMask(bIdx);
              if ((outMB & (1 << pd)) !== 0 || (getInMask(bIdx) & (1 << pd)) !== 0) continue;
              if (!DIR_PIPE_TABLE.has(`${inMA}:${outMA}`) || !DIR_PIPE_TABLE.has(`${inMB}:${outMB}`)) continue;

              const inMA2 = 1 << OPP[pd], outMA2 = 1 << d;
              const inMB2 = 1 << OPP[d], outMB2 = 1 << OPP[pd];

              const trialStock = { ...invLeft };
              if (cells[aIdx]) trialStock[cells[aIdx].id] = (trialStock[cells[aIdx].id] || 0) + 1;
              if (cells[bIdx]) trialStock[cells[bIdx].id] = (trialStock[cells[bIdx].id] || 0) + 1;

              const pA = assignPipeAt(aIdx, inMA, outMA, trialStock);
              const pB = assignPipeAt(bIdx, inMB, outMB, trialStock);
              const pA2 = assignPipeAt(a2, inMA2, outMA2, trialStock);
              const pB2 = assignPipeAt(b2, inMB2, outMB2, trialStock);
              if (pA && pB && pA2 && pB2) {
                const oldA = cells[aIdx], oldB = cells[bIdx];
                cells[aIdx] = pA; cells[bIdx] = pB; cells[a2] = pA2; cells[b2] = pB2;
                const sc = scoreEval(evalCells(cells), cells);
                cells[aIdx] = oldA; cells[bIdx] = oldB; cells[a2] = null; cells[b2] = null;
                if (sc > bestMoveSc + 1e-6 || (allowNeutralExpand && sc >= bestMoveSc - 1e-6 && 2 > bestAdded)) {
                  bestMoveSc = Math.max(bestMoveSc, sc);
                  bestAdded = 2;
                  bestMove = {
                    updates: [
                      [aIdx, inMA, outMA, pA],
                      [bIdx, inMB, outMB, pB],
                      [a2, inMA2, outMA2, pA2],
                      [b2, inMB2, outMB2, pB2],
                    ],
                    trialStock,
                  };
                }
              }

              const ra3 = ra2 + DR[pd], ca3 = ca2 + DC[pd];
              const rb3 = rb2 + DR[pd], cb3 = cb2 + DC[pd];
              if (
                isU4ManifoldCellPlayable(u4, ra3, ca3) && isU4ManifoldCellPlayable(u4, rb3, cb3) &&
                !isU4ManifoldWall(ra3, ca3) && !isU4ManifoldWall(rb3, cb3)
              ) {
                const a3 = ra3 * 13 + ca3, b3 = rb3 * 13 + cb3;
                if (
                  a3 !== CENTER_IDX && b3 !== CENTER_IDX && !inMap.has(a3) && !inMap.has(b3) &&
                  !getU4ManifoldSinkAt(ra3, ca3) && !getU4ManifoldSinkAt(rb3, cb3)
                ) {
                  const ts2 = { ...invLeft };
                  if (cells[aIdx]) ts2[cells[aIdx].id] = (ts2[cells[aIdx].id] || 0) + 1;
                  if (cells[bIdx]) ts2[cells[bIdx].id] = (ts2[cells[bIdx].id] || 0) + 1;
                  const sInA2 = 1 << OPP[pd], sOutA2 = 1 << pd;
                  const sInA3 = 1 << OPP[pd], sOutA3 = 1 << d;
                  const sInB3 = 1 << OPP[d],  sOutB3 = 1 << OPP[pd];
                  const sInB2 = 1 << pd,      sOutB2 = 1 << OPP[pd];
                  const qA = assignPipeAt(aIdx, inMA, outMA, ts2);
                  const qB = assignPipeAt(bIdx, inMB, outMB, ts2);
                  const qA2 = assignPipeAt(a2, sInA2, sOutA2, ts2);
                  const qA3 = assignPipeAt(a3, sInA3, sOutA3, ts2);
                  const qB3 = assignPipeAt(b3, sInB3, sOutB3, ts2);
                  const qB2 = assignPipeAt(b2, sInB2, sOutB2, ts2);
                  if (qA && qB && qA2 && qA3 && qB3 && qB2) {
                    const oldA = cells[aIdx], oldB = cells[bIdx];
                    cells[aIdx] = qA; cells[bIdx] = qB;
                    cells[a2] = qA2; cells[a3] = qA3; cells[b3] = qB3; cells[b2] = qB2;
                    const sc2 = scoreEval(evalCells(cells), cells);
                    cells[aIdx] = oldA; cells[bIdx] = oldB;
                    cells[a2] = null; cells[a3] = null; cells[b3] = null; cells[b2] = null;
                    if (sc2 > bestMoveSc + 1e-6 || (allowNeutralExpand && sc2 >= bestMoveSc - 1e-6 && 4 > bestAdded)) {
                      bestMoveSc = Math.max(bestMoveSc, sc2);
                      bestAdded = 4;
                      bestMove = {
                        updates: [
                          [aIdx, inMA, outMA, qA],
                          [bIdx, inMB, outMB, qB],
                          [a2, sInA2, sOutA2, qA2],
                          [a3, sInA3, sOutA3, qA3],
                          [b3, sInB3, sOutB3, qB3],
                          [b2, sInB2, sOutB2, qB2],
                        ],
                        trialStock: ts2,
                      };
                    }
                  }
                }
              }
            }
          }
        }

        if (!bestMove) break;
        for (const [uIdx, uInM, uOutM, uPipe] of bestMove.updates) {
          const sIn = new Set(), sOut = new Set();
          for (let d = 0; d < 4; d++) {
            if (uInM & (1 << d)) sIn.add(d);
            if (uOutM & (1 << d)) sOut.add(d);
          }
          inMap.set(uIdx, sIn);
          outMap.set(uIdx, sOut);
          cells[uIdx] = uPipe;
        }
        Object.assign(invLeft, bestMove.trialStock);
        curBaseSc = bestMoveSc;
      }
    };

    // Stage 1: Directed Split-Merge Motif Splicer (2x3 Compact Diamond, 3x3 Hollow Diamond, Wall-Hugger Side-Merge, & Overdrive Cross 2->2 Ladder)
    const runDiamondPass = (limit) => {
      for (let dm = 0; dm < limit; dm++) {
        let bestMove = null;
        let bestMoveSc = curBaseSc + 1e-4;
        const curKeys = [...inMap.keys()];

        // Operator 1: 2x3 Compact Split-Merge Diamond on ANY 2-cell straight (a -> b)
        // Activates t_split/booster_t (x1.32) -> 4 elbows -> t_merge/merge_condenser (x1.48) = x1.95 in 6 cells!
        for (let ki = 0; ki < curKeys.length; ki++) {
          const aIdx = curKeys[ki];
          if (bridgeMap.has(aIdx)) continue;
          const inA = inMap.get(aIdx), outA = outMap.get(aIdx);
          if (!inA || !outA || inA.size !== 1 || outA.size !== 1) continue;
          const bwd = [...inA][0], fwd = [...outA][0];
          if (OPP[bwd] !== fwd) continue;

          const ra = Math.floor(aIdx / 13), ca = aIdx % 13;
          const rb = ra + DR[fwd], cb = ca + DC[fwd];
          const bIdx = rb * 13 + cb;
          if (!inMap.has(bIdx) || bridgeMap.has(bIdx)) continue;
          const inB = inMap.get(bIdx), outB = outMap.get(bIdx);
          if (!inB || !outB || inB.size !== 1 || outB.size !== 1) continue;
          if ([...inB][0] !== bwd || [...outB][0] !== fwd) continue;

          const p1 = (fwd === 0 || fwd === 2) ? 1 : 0;
          const p2 = OPP[p1];
          const coords = [
            [ra + DR[p1], ca + DC[p1]], [rb + DR[p1], cb + DC[p1]],
            [ra + DR[p2], ca + DC[p2]], [rb + DR[p2], cb + DC[p2]],
          ];
          let ok = true;
          const armIdxs = [];
          for (const [rr, cc2] of coords) {
            if (!isU4ManifoldCellPlayable(u4, rr, cc2) || isU4ManifoldWall(rr, cc2) || getU4ManifoldSinkAt(rr, cc2)) { ok = false; break; }
            const idx2 = rr * 13 + cc2;
            if (idx2 === CENTER_IDX || inMap.has(idx2)) { ok = false; break; }
            armIdxs.push(idx2);
          }
          if (!ok) continue;

          const newInA = 1 << bwd, newOutA = (1 << p1) | (1 << p2);
          const newInB = (1 << p1) | (1 << p2), newOutB = 1 << fwd;
          const armSpecs = [
            [1 << p2, 1 << fwd], [1 << bwd, 1 << p2],
            [1 << p1, 1 << fwd], [1 << bwd, 1 << p1],
          ];

          const trialStock = { ...invLeft };
          if (cells[aIdx]) trialStock[cells[aIdx].id] = (trialStock[cells[aIdx].id] || 0) + 1;
          if (cells[bIdx]) trialStock[cells[bIdx].id] = (trialStock[cells[bIdx].id] || 0) + 1;

          const pA = assignPipeAt(aIdx, newInA, newOutA, trialStock);
          const pB = assignPipeAt(bIdx, newInB, newOutB, trialStock);
          const armPipes = armIdxs.map((idx2, j) => assignPipeAt(idx2, armSpecs[j][0], armSpecs[j][1], trialStock));
          if (!pA || !pB || armPipes.some((x) => !x)) continue;

          const oldA = cells[aIdx], oldB = cells[bIdx];
          cells[aIdx] = pA; cells[bIdx] = pB;
          for (let j = 0; j < 4; j++) cells[armIdxs[j]] = armPipes[j];
          const sc = scoreEval(evalCells(cells), cells);
          cells[aIdx] = oldA; cells[bIdx] = oldB;
          for (let j = 0; j < 4; j++) cells[armIdxs[j]] = null;

          if (sc > bestMoveSc) {
            bestMoveSc = sc;
            bestMove = {
              updates: [
                [aIdx, newInA, newOutA, pA],
                [bIdx, newInB, newOutB, pB],
                ...armIdxs.map((idx2, j) => [idx2, armSpecs[j][0], armSpecs[j][1], armPipes[j]]),
              ],
              clear: [],
              trialStock,
            };
          }
        }

        // Operator 2: 3x3 Hollow Split-Merge Diamond on any 3-cell straight (a -> b -> c, leaves hollow center for Aura!)
        for (let ki = 0; ki < curKeys.length; ki++) {
          const bIdx = curKeys[ki];
          if (bridgeMap.has(bIdx)) continue;
          const inB = inMap.get(bIdx), outB = outMap.get(bIdx);
          if (!inB || !outB || inB.size !== 1 || outB.size !== 1) continue;
          const bwd = [...inB][0], fwd = [...outB][0];
          if (OPP[bwd] !== fwd) continue;

          const rb = Math.floor(bIdx / 13), cb = bIdx % 13;
          const ra = rb + DR[bwd], ca = cb + DC[bwd];
          const rc = rb + DR[fwd], cc = cb + DC[fwd];
          const aIdx = ra * 13 + ca, cIdx = rc * 13 + cc;
          if (!inMap.has(aIdx) || !inMap.has(cIdx) || bridgeMap.has(aIdx) || bridgeMap.has(cIdx)) continue;
          const inA = inMap.get(aIdx), outA = outMap.get(aIdx);
          const inC = inMap.get(cIdx), outC = outMap.get(cIdx);
          if (!inA || !outA || !inC || !outC || inA.size !== 1 || outA.size !== 1 || inC.size !== 1 || outC.size !== 1) continue;
          if ([...inA][0] !== bwd || [...outA][0] !== fwd) continue;
          if ([...inC][0] !== bwd || [...outC][0] !== fwd) continue;

          const p1 = (fwd === 0 || fwd === 2) ? 1 : 0;
          const p2 = OPP[p1];
          const coords = [
            [ra + DR[p1], ca + DC[p1]], [rb + DR[p1], cb + DC[p1]], [rc + DR[p1], cc + DC[p1]],
            [ra + DR[p2], ca + DC[p2]], [rb + DR[p2], cb + DC[p2]], [rc + DR[p2], cc + DC[p2]],
          ];
          let ok = true;
          const armIdxs = [];
          for (const [rr, cc2] of coords) {
            if (!isU4ManifoldCellPlayable(u4, rr, cc2) || isU4ManifoldWall(rr, cc2) || getU4ManifoldSinkAt(rr, cc2)) { ok = false; break; }
            const idx2 = rr * 13 + cc2;
            if (idx2 === CENTER_IDX || inMap.has(idx2)) { ok = false; break; }
            armIdxs.push(idx2);
          }
          if (!ok) continue;

          const newInA = 1 << bwd, newOutA = (1 << p1) | (1 << p2);
          const newInC = (1 << p1) | (1 << p2), newOutC = 1 << fwd;
          const armSpecs = [
            [1 << p2, 1 << fwd], [1 << bwd, 1 << fwd], [1 << bwd, 1 << p2],
            [1 << p1, 1 << fwd], [1 << bwd, 1 << fwd], [1 << bwd, 1 << p1],
          ];

          const trialStock = { ...invLeft };
          if (cells[aIdx]) trialStock[cells[aIdx].id] = (trialStock[cells[aIdx].id] || 0) + 1;
          if (cells[bIdx]) trialStock[cells[bIdx].id] = (trialStock[cells[bIdx].id] || 0) + 1;
          if (cells[cIdx]) trialStock[cells[cIdx].id] = (trialStock[cells[cIdx].id] || 0) + 1;

          const pA = assignPipeAt(aIdx, newInA, newOutA, trialStock);
          const pC = assignPipeAt(cIdx, newInC, newOutC, trialStock);
          const armPipes = armIdxs.map((idx2, j) => assignPipeAt(idx2, armSpecs[j][0], armSpecs[j][1], trialStock));
          if (!pA || !pC || armPipes.some((x) => !x)) continue;

          const oldA = cells[aIdx], oldB = cells[bIdx], oldC = cells[cIdx];
          cells[aIdx] = pA; cells[bIdx] = null; cells[cIdx] = pC;
          for (let j = 0; j < 6; j++) cells[armIdxs[j]] = armPipes[j];
          const sc = scoreEval(evalCells(cells), cells);
          cells[aIdx] = oldA; cells[bIdx] = oldB; cells[cIdx] = oldC;
          for (let j = 0; j < 6; j++) cells[armIdxs[j]] = null;

          if (sc > bestMoveSc) {
            bestMoveSc = sc;
            bestMove = {
              updates: [
                [aIdx, newInA, newOutA, pA],
                [cIdx, newInC, newOutC, pC],
                ...armIdxs.map((idx2, j) => [idx2, armSpecs[j][0], armSpecs[j][1], armPipes[j]]),
              ],
              clear: [bIdx],
              trialStock,
            };
          }
        }

        // Operator 3: 2x3 Wall-Hugger Side-Merge Loop on any elbow->straight (a: oppSide->fwd, b: bwd->fwd)
        // Activates t_split/booster_t -> 4-cell side loop -> wall_hugger (x1.38 adj wall/rim, x1.05 else)!
        for (let ki = 0; ki < curKeys.length; ki++) {
          const aIdx = curKeys[ki];
          if (bridgeMap.has(aIdx)) continue;
          const inA = inMap.get(aIdx), outA = outMap.get(aIdx);
          if (!inA || !outA || inA.size !== 1 || outA.size !== 1) continue;
          const dInA = [...inA][0], fwd = [...outA][0];
          const bwd = OPP[fwd];
          const side = (fwd + 3) % 4;
          const oppSide = OPP[side];
          if (dInA !== oppSide) continue; // a must be elbow oppSide -> fwd

          const ra = Math.floor(aIdx / 13), ca = aIdx % 13;
          const rb = ra + DR[fwd], cb = ca + DC[fwd];
          const bIdx = rb * 13 + cb;
          if (!inMap.has(bIdx) || bridgeMap.has(bIdx)) continue;
          const inB = inMap.get(bIdx), outB = outMap.get(bIdx);
          if (!inB || !outB || inB.size !== 1 || outB.size !== 1) continue;
          if ([...inB][0] !== bwd || [...outB][0] !== fwd) continue;

          const coords = [
            [ra + DR[bwd], ca + DC[bwd]],
            [ra + DR[bwd] + DR[side], ca + DC[bwd] + DC[side]],
            [ra + DR[side], ca + DC[side]],
            [rb + DR[side], cb + DC[side]],
          ];
          let ok = true;
          const loopIdxs = [];
          for (const [rr, cc2] of coords) {
            if (!isU4ManifoldCellPlayable(u4, rr, cc2) || isU4ManifoldWall(rr, cc2) || getU4ManifoldSinkAt(rr, cc2)) { ok = false; break; }
            const idx2 = rr * 13 + cc2;
            if (idx2 === CENTER_IDX || inMap.has(idx2)) { ok = false; break; }
            loopIdxs.push(idx2);
          }
          if (!ok) continue;

          const newInA = 1 << oppSide, newOutA = (1 << fwd) | (1 << bwd);
          const newInB = (1 << bwd) | (1 << side), newOutB = 1 << fwd;
          const loopSpecs = [
            [1 << fwd, 1 << side],
            [1 << oppSide, 1 << fwd],
            [1 << bwd, 1 << fwd],
            [1 << bwd, 1 << oppSide],
          ];

          const trialStock = { ...invLeft };
          if (cells[aIdx]) trialStock[cells[aIdx].id] = (trialStock[cells[aIdx].id] || 0) + 1;
          if (cells[bIdx]) trialStock[cells[bIdx].id] = (trialStock[cells[bIdx].id] || 0) + 1;

          const pA = assignPipeAt(aIdx, newInA, newOutA, trialStock);
          const pB = assignPipeAt(bIdx, newInB, newOutB, trialStock);
          const loopPipes = loopIdxs.map((idx2, j) => assignPipeAt(idx2, loopSpecs[j][0], loopSpecs[j][1], trialStock));
          if (!pA || !pB || loopPipes.some((x) => !x)) continue;

          const oldA = cells[aIdx], oldB = cells[bIdx];
          cells[aIdx] = pA; cells[bIdx] = pB;
          for (let j = 0; j < 4; j++) cells[loopIdxs[j]] = loopPipes[j];
          const sc = scoreEval(evalCells(cells), cells);
          cells[aIdx] = oldA; cells[bIdx] = oldB;
          for (let j = 0; j < 4; j++) cells[loopIdxs[j]] = null;

          if (sc > bestMoveSc) {
            bestMoveSc = sc;
            bestMove = {
              updates: [
                [aIdx, newInA, newOutA, pA],
                [bIdx, newInB, newOutB, pB],
                ...loopIdxs.map((idx2, j) => [idx2, loopSpecs[j][0], loopSpecs[j][1], loopPipes[j]]),
              ],
              clear: [],
              trialStock,
            };
          }
        }

        // Operator 4: 2x2 Compact Side-Merge Diamond on any L-corner (a -> b -> c) where opposite cell d is empty
        for (let ki = 0; ki < curKeys.length; ki++) {
          const bIdx = curKeys[ki];
          if (bridgeMap.has(bIdx)) continue;
          const inB = inMap.get(bIdx), outB = outMap.get(bIdx);
          if (!inB || !outB || inB.size !== 1 || outB.size !== 1) continue;
          const dInB = [...inB][0], dOutB = [...outB][0];
          if (OPP[dInB] === dOutB) continue;

          const rb = Math.floor(bIdx / 13), cb = bIdx % 13;
          const ra = rb + DR[dInB], ca = cb + DC[dInB];
          const rc = rb + DR[dOutB], cc = cb + DC[dOutB];
          const rd = rb + DR[dInB] + DR[dOutB], cd = cb + DC[dInB] + DC[dOutB];
          if (!isU4ManifoldCellPlayable(u4, rd, cd) || isU4ManifoldWall(rd, cd)) continue;
          const aIdx = ra * 13 + ca, cIdx = rc * 13 + cc, dIdx = rd * 13 + cd;
          if (dIdx === CENTER_IDX || inMap.has(dIdx) || getU4ManifoldSinkAt(rd, cd)) continue;
          if (!inMap.has(aIdx) || !inMap.has(cIdx) || bridgeMap.has(aIdx) || bridgeMap.has(cIdx)) continue;

          const newInA = getInMask(aIdx);
          const newOutA = getOutMask(aIdx) | (1 << dOutB);
          const newInC = getInMask(cIdx) | (1 << dInB);
          const newOutC = getOutMask(cIdx);
          if ((newInA & (1 << dOutB)) !== 0 || (getOutMask(aIdx) & (1 << dOutB)) !== 0) continue;
          if ((newOutC & (1 << dInB)) !== 0 || (getInMask(cIdx) & (1 << dInB)) !== 0) continue;
          if (!DIR_PIPE_TABLE.has(`${newInA}:${newOutA}`) || !DIR_PIPE_TABLE.has(`${newInC}:${newOutC}`)) continue;

          const newInD = 1 << OPP[dOutB], newOutD = 1 << OPP[dInB];
          const trialStock = { ...invLeft };
          if (cells[aIdx]) trialStock[cells[aIdx].id] = (trialStock[cells[aIdx].id] || 0) + 1;
          if (cells[cIdx]) trialStock[cells[cIdx].id] = (trialStock[cells[cIdx].id] || 0) + 1;

          const pA = assignPipeAt(aIdx, newInA, newOutA, trialStock);
          const pC = assignPipeAt(cIdx, newInC, newOutC, trialStock);
          const pD = assignPipeAt(dIdx, newInD, newOutD, trialStock);
          if (!pA || !pC || !pD) continue;

          const oldA = cells[aIdx], oldC = cells[cIdx];
          cells[aIdx] = pA; cells[cIdx] = pC; cells[dIdx] = pD;
          const sc = scoreEval(evalCells(cells), cells);
          cells[aIdx] = oldA; cells[cIdx] = oldC; cells[dIdx] = null;

          if (sc > bestMoveSc) {
            bestMoveSc = sc;
            bestMove = {
              updates: [
                [aIdx, newInA, newOutA, pA],
                [cIdx, newInC, newOutC, pC],
                [dIdx, newInD, newOutD, pD],
              ],
              clear: [],
              trialStock,
            };
          }
        }

        // Operator 5: Overdrive Cross (2->2) + Wall-Hugger Ladder Upgrade on any wall_hugger -> elbow (b -> c)
        // Turns wall_hugger (b) into overdrive_cross (x1.42) and elbow (c) into wall_hugger (x1.38) in +2 cells!
        for (let ki = 0; ki < curKeys.length; ki++) {
          const bIdx = curKeys[ki];
          if (bridgeMap.has(bIdx)) continue;
          const inB = inMap.get(bIdx), outB = outMap.get(bIdx);
          if (!inB || !outB || inB.size !== 2 || outB.size !== 1) continue;
          const fwd = [...outB][0];
          const bwd = OPP[fwd];
          const side = (fwd + 3) % 4;
          const oppSide = OPP[side];
          if (!inB.has(bwd) || !inB.has(side)) continue; // b is a wall_hugger shape

          const rb = Math.floor(bIdx / 13), cb = bIdx % 13;
          const rc = rb + DR[fwd], cc = cb + DC[fwd];
          const cIdx = rc * 13 + cc;
          if (!inMap.has(cIdx) || bridgeMap.has(cIdx)) continue;
          const inC = inMap.get(cIdx), outC = outMap.get(cIdx);
          if (!inC || !outC || inC.size !== 1 || outC.size !== 1) continue;
          if ([...inC][0] !== bwd || [...outC][0] !== side) continue; // c is elbow bwd -> side

          const rbo = rb + DR[oppSide], cbo = cb + DC[oppSide];
          const rco = rc + DR[oppSide], cco = cc + DC[oppSide];
          if (!isU4ManifoldCellPlayable(u4, rbo, cbo) || !isU4ManifoldCellPlayable(u4, rco, cco)) continue;
          if (isU4ManifoldWall(rbo, cbo) || isU4ManifoldWall(rco, cco)) continue;
          if (getU4ManifoldSinkAt(rbo, cbo) || getU4ManifoldSinkAt(rco, cco)) continue;
          const boIdx = rbo * 13 + cbo, coIdx = rco * 13 + cco;
          if (boIdx === CENTER_IDX || coIdx === CENTER_IDX || inMap.has(boIdx) || inMap.has(coIdx)) continue;

          const newInB = (1 << bwd) | (1 << side), newOutB = (1 << fwd) | (1 << oppSide);
          const newInC = (1 << bwd) | (1 << oppSide), newOutC = 1 << side;
          const inBO = 1 << side, outBO = 1 << fwd;
          const inCO = 1 << bwd, outCO = 1 << side;

          const trialStock = { ...invLeft };
          if (cells[bIdx]) trialStock[cells[bIdx].id] = (trialStock[cells[bIdx].id] || 0) + 1;
          if (cells[cIdx]) trialStock[cells[cIdx].id] = (trialStock[cells[cIdx].id] || 0) + 1;

          const pB = assignPipeAt(bIdx, newInB, newOutB, trialStock);
          const pC = assignPipeAt(cIdx, newInC, newOutC, trialStock);
          const pBO = assignPipeAt(boIdx, inBO, outBO, trialStock);
          const pCO = assignPipeAt(coIdx, inCO, outCO, trialStock);
          if (!pB || !pC || !pBO || !pCO) continue;

          const oldB = cells[bIdx], oldC = cells[cIdx];
          cells[bIdx] = pB; cells[cIdx] = pC; cells[boIdx] = pBO; cells[coIdx] = pCO;
          const sc = scoreEval(evalCells(cells), cells);
          cells[bIdx] = oldB; cells[cIdx] = oldC; cells[boIdx] = null; cells[coIdx] = null;

          if (sc > bestMoveSc) {
            bestMoveSc = sc;
            bestMove = {
              updates: [
                [bIdx, newInB, newOutB, pB],
                [cIdx, newInC, newOutC, pC],
                [boIdx, inBO, outBO, pBO],
                [coIdx, inCO, outCO, pCO],
              ],
              clear: [],
              trialStock,
            };
          }
        }

        if (!bestMove) break;
        for (const cIdx of bestMove.clear) {
          inMap.delete(cIdx);
          outMap.delete(cIdx);
          cells[cIdx] = null;
        }
        for (const [uIdx, uInM, uOutM, uPipe] of bestMove.updates) {
          const sIn = new Set(), sOut = new Set();
          for (let d = 0; d < 4; d++) {
            if (uInM & (1 << d)) sIn.add(d);
            if (uOutM & (1 << d)) sOut.add(d);
          }
          inMap.set(uIdx, sIn);
          outMap.set(uIdx, sOut);
          cells[uIdx] = uPipe;
        }
        Object.assign(invLeft, bestMove.trialStock);
        curBaseSc = bestMoveSc;
      }
    };

    const maxDiamonds = deep
      ? (rad >= 6 ? 16 : rad >= 5 ? 10 : rad >= 4 ? 6 : 3)
      : (rad >= 6 ? 8 : rad >= 5 ? 5 : rad >= 4 ? 3 : 1);
    const maxCoils = deep
      ? (rad >= 6 ? 44 : rad >= 5 ? 28 : rad >= 4 ? 16 : 8)
      : (rad >= 6 ? 20 : rad >= 5 ? 12 : rad >= 4 ? 6 : 3);

    if (att % 2 === 0) {
      runDiamondPass(maxDiamonds);
      runCoilPass(maxCoils, false);
      if (rad >= 4) runDiamondPass(deep ? (rad >= 6 ? 10 : 6) : 3);
      if (rad >= 4) runCoilPass(deep ? (rad >= 6 ? 22 : 12) : (rad >= 6 ? 8 : 4), false);
    } else {
      runCoilPass(maxCoils, false);
      runDiamondPass(maxDiamonds);
      if (rad >= 4) runCoilPass(deep ? (rad >= 6 ? 22 : 12) : (rad >= 6 ? 8 : 4), false);
      if (rad >= 4) runDiamondPass(deep ? (rad >= 6 ? 10 : 6) : 3);
    }

    const placeAuras = (board, stock) => {
      for (const auraId of ['resonance_node', 'diagonal_harm']) {
        while ((stock[auraId] || 0) > 0) {
          let bestIdx = -1;
          let bestSc = scoreEval(evalCells(board), board);
          for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
            if (board[i] || i === CENTER_IDX) continue;
            const r = Math.floor(i / 13), c = i % 13;
            if (!isU4ManifoldCellPlayable(u4, r, c) || isU4ManifoldWall(r, c) || getU4ManifoldSinkAt(r, c)) continue;
            board[i] = { id: auraId, rot: 0 };
            const sc = scoreEval(evalCells(board), board);
            if (sc > bestSc + 1e-9) {
              bestSc = sc;
              bestIdx = i;
            }
            board[i] = null;
          }
          if (bestIdx === -1) break;
          board[bestIdx] = { id: auraId, rot: 0 };
          stock[auraId]--;
        }
      }
    };

    placeAuras(cells, invLeft);

    let curSc = scoreEval(evalCells(cells), cells);
    const activePipeIdxs = [];
    for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
      if (cells[i] && U4_MANIFOLD_PIPES[cells[i].id].cat !== 'aura' && cells[i].id !== 'dual_bridge') {
        activePipeIdxs.push(i);
      }
    }

    const sigOf = (cell) => {
      const dirs = getU4PipeDirections(cell.id, cell.rot);
      let inM = 0, outM = 0;
      for (const d of dirs.inPorts) inM |= 1 << d;
      for (const d of dirs.outPorts) outM |= 1 << d;
      return `${inM}:${outM}`;
    };

    for (const idx of activePipeIdxs) {
      const p = cells[idx];
      const cands = DIR_PIPE_TABLE.get(sigOf(p)) || [];
      for (const cand of cands) {
        if (cand.id === p.id || (invLeft[cand.id] || 0) <= 0) continue;
        const oldId = p.id, oldRot = p.rot;
        p.id = cand.id; p.rot = cand.rot;
        const sc = scoreEval(evalCells(cells), cells);
        if (sc > curSc + 1e-9) {
          invLeft[cand.id]--;
          invLeft[oldId] = (invLeft[oldId] || 0) + 1;
          curSc = sc;
        } else {
          p.id = oldId; p.rot = oldRot;
        }
      }
    }

    for (let it = 0; it < saIters && activePipeIdxs.length >= 2; it++) {
      if (rng() < 0.35) {
        const idx = activePipeIdxs[Math.floor(rng() * activePipeIdxs.length)];
        const p = cells[idx];
        const cands = DIR_PIPE_TABLE.get(sigOf(p)) || [];
        if (cands.length <= 1) continue;
        const cand = cands[Math.floor(rng() * cands.length)];
        if (cand.id === p.id || (invLeft[cand.id] || 0) <= 0) continue;
        const oldId = p.id, oldRot = p.rot;
        p.id = cand.id; p.rot = cand.rot;
        const nextSc = scoreEval(evalCells(cells), cells);
        if (nextSc > curSc + 1e-9) {
          invLeft[cand.id]--;
          invLeft[oldId] = (invLeft[oldId] || 0) + 1;
          curSc = nextSc;
        } else {
          p.id = oldId; p.rot = oldRot;
        }
        continue;
      }

      const iA = activePipeIdxs[Math.floor(rng() * activePipeIdxs.length)];
      const iB = activePipeIdxs[Math.floor(rng() * activePipeIdxs.length)];
      if (iA === iB) continue;
      const pA = cells[iA], pB = cells[iB];
      if (pA.id === pB.id) continue;
      const sigA = sigOf(pA), sigB = sigOf(pB);
      const matchBInA = (DIR_PIPE_TABLE.get(sigA) || []).find((c) => c.id === pB.id);
      const matchAInB = (DIR_PIPE_TABLE.get(sigB) || []).find((c) => c.id === pA.id);
      if (!matchBInA || !matchAInB) continue;

      const oldA = { ...pA }, oldB = { ...pB };
      pA.id = matchBInA.id; pA.rot = matchBInA.rot;
      pB.id = matchAInB.id; pB.rot = matchAInB.rot;
      const nextSc = scoreEval(evalCells(cells), cells);
      if (nextSc >= curSc - 1e-9) {
        curSc = nextSc;
      } else {
        pA.id = oldA.id; pA.rot = oldA.rot;
        pB.id = oldB.id; pB.rot = oldB.rot;
      }
    }

    for (let i = 0; i < U4_MANIFOLD_CELLS; i++) {
      if (cells[i] && U4_MANIFOLD_PIPES[cells[i].id].cat === 'aura') {
        invLeft[cells[i].id] = (invLeft[cells[i].id] || 0) + 1;
        cells[i] = null;
      }
    }
    if (deep && rad >= 4) {
      for (let polish = 0; polish < (rad >= 6 ? 2 : 1); polish++) {
        curBaseSc = scoreEval(evalCells(cells), cells);
        runDiamondPass(rad >= 6 ? 12 : 6);
        runCoilPass(rad >= 6 ? 20 : 10, false);
      }
      if (rad >= 6) runCoilPass(20, true);
    }
    placeAuras(cells, invLeft);
    curSc = scoreEval(evalCells(cells), cells);

    if (curSc > bestScore) {
      bestScore = curSc;
      bestCells = cells.map((c) => (c ? { ...c } : null));
    }
  }

  const finalEval = evalCells(bestCells);
  const bpU4 = { ...u4, manifold: { ...u4.manifold, cells: bestCells } };
  return {
    cells: bestCells,
    eval: finalEval,
    blueprint: encodeU4ManifoldBlueprint(bpU4),
  };
}

// ============================================================================
// 3. AXIOM CIRCUIT GRID SOLVER (Multi-Restart Structural SA + Coordinate Polish)
// ============================================================================

export function solveU4Grid(u4, mode = 'push', ctx = null, opts = {}) {
  const deep = Boolean(opts.deep);
  const restarts = opts.restarts || (deep ? 12 : 4);
  const steps = opts.steps || (deep ? 1500 : 450);
  const rng = makeRng(opts.seed || (mode === 'push' ? 101 : mode === 'harvest' ? 202 : 303));

  const dim = getU4GridDimension(u4);
  const totalCells = dim * dim;
  const maxZone = Math.max(1, u4?.rift?.maxZoneAll || 1);
  const unlockedIds = Object.values(U4_GRID_NODES)
    .filter((n) => maxZone >= n.unlockZone)
    .map((n) => n.id);

  // Structural placement constraints: never put perimeter_anchor off-rim or thermal_inverter on row 0
  const isRimCell = new Uint8Array(totalCells);
  for (let i = 0; i < totalCells; i++) {
    const r = Math.floor(i / dim);
    const c = i % dim;
    if (r === 0 || r === dim - 1 || c === 0 || c === dim - 1) isRimCell[i] = 1;
  }
  const isValidCellForNode = (id, idx) => {
    if (!id) return true;
    if (id === 'perimeter_anchor') return isRimCell[idx] === 1;
    if (id === 'thermal_inverter') return idx >= dim; // row > 0 so there is a cell directly north
    return true;
  };

  // Precompute valid candidate list per cell for fast seeding/mutation/polish
  const validCandsByCell = Array.from({ length: totalCells }, (_, idx) =>
    unlockedIds.filter((id) => isValidCellForNode(id, idx))
  );

  // Amplifier / special nodes that must produce at least one outgoing link to be non-dead
  const LINK_DEPENDENT = new Set([
    'perimeter_anchor',
    'diagonal_lens',
    'parity_conduit',
    'knight_relay',
    'row_harmonizer',
    'thermal_inverter',
  ]);

  const scoreGrid = (cells) => {
    const tmp = { ...u4, grid: { ...u4.grid, cells } };
    const g = evaluateU4Grid(tmp, ctx);
    if (g.isMeltdown) return -1e6 - g.netHeat * 100;

    let primary;
    let tieBreak = 0;
    if (mode === 'push') {
      primary = g.atkMult * Math.pow(g.hpMult, 0.70) * Math.pow(g.forgeMult, 0.12);
      tieBreak = 1e-4 * Math.log(Math.max(1, g.dustMult));
    } else if (mode === 'harvest') {
      const heatPen = g.netHeat === 0 ? 1.0 : Math.max(0.25, 1.0 - Math.abs(g.netHeat) * 0.08);
      primary = g.shardMult * Math.pow(g.rowRewardMult, 0.35) * Math.pow(g.atkMult, 0.20) * heatPen;
      tieBreak =
        1e-4 *
        (Math.log(Math.max(1, g.dustMult)) +
          0.5 * Math.log(Math.max(1, g.forgeMult)) +
          0.25 * Math.log(Math.max(1, g.hpMult)));
    } else {
      // Cryo Idle-Farm
      primary = g.dustMult * Math.pow(g.forgeMult, 0.45) * Math.pow(g.hpMult, 0.25);
      tieBreak = 1e-4 * Math.log(Math.max(1, g.atkMult));
    }

    // Penalize dead link-dependent nodes so polish always removes or relocates them
    let deadNodes = 0;
    const activeFrom = new Uint8Array(totalCells);
    for (let k = 0; k < g.links.length; k++) {
      const fr = g.links[k].from;
      if (fr >= 0 && fr < totalCells) activeFrom[fr] = 1;
    }
    for (let i = 0; i < totalCells; i++) {
      const id = cells[i];
      if (id && LINK_DEPENDENT.has(id) && !activeFrom[i]) deadNodes++;
    }

    return primary + tieBreak - deadNodes * 1e-3;
  };

  let bestCells = Array(U4_MAX_GRID_CELLS).fill(null);
  let bestScore = -1e9;

  for (let rs = 0; rs < restarts; rs++) {
    const cells = Array(U4_MAX_GRID_CELLS).fill(null);
    const counts = {};
    // Random valid seed respecting rim/row constraints
    for (let i = 0; i < totalCells; i++) {
      const cands = validCandsByCell[i];
      if (cands.length === 0) continue;
      const id = cands[Math.floor(rng() * cands.length)];
      if ((counts[id] || 0) < U4_GRID_NODES[id].maxCopies) {
        cells[i] = id;
        counts[id] = (counts[id] || 0) + 1;
      }
    }

    let curScore = scoreGrid(cells);
    for (let st = 0; st < steps; st++) {
      const temp = Math.max(0.008, 1.5 * (1 - st / steps));
      const roll = rng();
      if (roll < 0.40) {
        // 2-cell swap (respecting structural placement constraints)
        const a = Math.floor(rng() * totalCells);
        const b = Math.floor(rng() * totalCells);
        if (a === b || cells[a] === cells[b]) continue;
        if (!isValidCellForNode(cells[a], b) || !isValidCellForNode(cells[b], a)) continue;
        const t = cells[a];
        cells[a] = cells[b];
        cells[b] = t;
        const ns = scoreGrid(cells);
        if (ns >= curScore || rng() < Math.exp((ns - curScore) / temp)) {
          curScore = ns;
        } else {
          cells[b] = cells[a];
          cells[a] = t;
        }
      } else if (roll < 0.58) {
        // 2-cell simultaneous mutation (helps jump between H=0 Temperate configurations)
        const a = Math.floor(rng() * totalCells);
        const b = Math.floor(rng() * totalCells);
        if (a === b) continue;
        const prevA = cells[a];
        const prevB = cells[b];
        const candsA = validCandsByCell[a];
        const candsB = validCandsByCell[b];
        const candA = rng() < 0.08 ? null : candsA[Math.floor(rng() * candsA.length)];
        const candB = rng() < 0.08 ? null : candsB[Math.floor(rng() * candsB.length)];
        if (candA === prevA && candB === prevB) continue;

        if (prevA) counts[prevA]--;
        if (prevB) counts[prevB]--;
        const needA = candA ? 1 + (candB === candA ? 1 : 0) : 0;
        const needB = candB && candB !== candA ? 1 : 0;
        const okA = !candA || (counts[candA] || 0) + needA <= U4_GRID_NODES[candA].maxCopies;
        const okB = !candB || candB === candA || (counts[candB] || 0) + needB <= U4_GRID_NODES[candB].maxCopies;
        if (!okA || !okB) {
          if (prevA) counts[prevA]++;
          if (prevB) counts[prevB]++;
          continue;
        }
        if (candA) counts[candA] = (counts[candA] || 0) + 1;
        if (candB) counts[candB] = (counts[candB] || 0) + 1;
        cells[a] = candA;
        cells[b] = candB;
        const ns = scoreGrid(cells);
        if (ns >= curScore || rng() < Math.exp((ns - curScore) / temp)) {
          curScore = ns;
        } else {
          cells[a] = prevA;
          cells[b] = prevB;
          if (candA) counts[candA]--;
          if (candB) counts[candB]--;
          if (prevA) counts[prevA]++;
          if (prevB) counts[prevB]++;
        }
      } else {
        // 1-cell mutation (including empty null)
        const idx = Math.floor(rng() * totalCells);
        const prev = cells[idx];
        const cands = validCandsByCell[idx];
        const cand = rng() < 0.08 ? null : cands[Math.floor(rng() * cands.length)];
        if (cand === prev) continue;
        if (cand && (counts[cand] || 0) >= U4_GRID_NODES[cand].maxCopies) continue;
        if (prev) counts[prev]--;
        if (cand) counts[cand] = (counts[cand] || 0) + 1;
        cells[idx] = cand;
        const ns = scoreGrid(cells);
        if (ns >= curScore || rng() < Math.exp((ns - curScore) / temp)) {
          curScore = ns;
        } else {
          cells[idx] = prev;
          if (cand) counts[cand]--;
          if (prev) counts[prev]++;
        }
      }
    }

    // Deterministic Polish: 1-cell coordinate descent + 2-cell swap polish
    const run1CellPolish = (maxPasses) => {
      let improved = true;
      let passes = 0;
      while (improved && passes < maxPasses) {
        improved = false;
        passes++;
        for (let i = 0; i < totalCells; i++) {
          const prev = cells[i];
          let bestLocal = prev;
          let bestLocalSc = curScore;
          if (prev) counts[prev]--;
          const cands = validCandsByCell[i];
          for (let ci = -1; ci < cands.length; ci++) {
            const cand = ci === -1 ? null : cands[ci];
            if (cand && (counts[cand] || 0) >= U4_GRID_NODES[cand].maxCopies) continue;
            cells[i] = cand;
            const sc = scoreGrid(cells);
            if (sc > bestLocalSc + 1e-9) {
              bestLocalSc = sc;
              bestLocal = cand;
              improved = true;
            }
          }
          cells[i] = bestLocal;
          if (bestLocal) counts[bestLocal] = (counts[bestLocal] || 0) + 1;
          curScore = bestLocalSc;
        }
      }
    };

    const run2CellSwapPolish = (maxPasses) => {
      let anySwap = false;
      let improved = true;
      let passes = 0;
      while (improved && passes < maxPasses) {
        improved = false;
        passes++;
        for (let a = 0; a < totalCells; a++) {
          for (let b = a + 1; b < totalCells; b++) {
            const ca = cells[a];
            const cb = cells[b];
            if (ca === cb) continue;
            if (!isValidCellForNode(ca, b) || !isValidCellForNode(cb, a)) continue;
            cells[a] = cb;
            cells[b] = ca;
            const sc = scoreGrid(cells);
            if (sc > curScore + 1e-9) {
              curScore = sc;
              improved = true;
              anySwap = true;
            } else {
              cells[a] = ca;
              cells[b] = cb;
            }
          }
        }
      }
      return anySwap;
    };

    run1CellPolish(3);
    if (run2CellSwapPolish(2)) {
      run1CellPolish(2);
    }

    if (curScore > bestScore) {
      bestScore = curScore;
      bestCells = cells.slice();
    }
  }

  const finalEval = evaluateU4Grid({ ...u4, grid: { ...u4.grid, cells: bestCells } }, ctx);
  const bpU4 = { ...u4, grid: { ...u4.grid, cells: bestCells } };
  return {
    cells: bestCells,
    eval: finalEval,
    blueprint: encodeU4GridBlueprint(bpU4),
  };
}

// ============================================================================
// 4. STANDALONE CLI BENCHMARK
// ============================================================================

const isDirectRun = process.argv[1] && process.argv[1].endsWith('u4_solvers.mjs');
if (isDirectRun) {
  const t0 = Date.now();
  console.log('=== PART 4 (THE AXIOM CITADEL) DEEP PUZZLE SOLVER BENCHMARK ===\n');

  const mkU4AtZone = (z, stage) => {
    const s = createInitialState(1000);
    switchContinuum(s, 4);
    s.u4.rift.maxZoneAll = z;
    s.u4.vault.stage = stage;
    for (const sb of [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240]) {
      if (z >= sb) s.u4.superBossesCleared[`sb_${String(sb).padStart(3, '0')}`] = true;
    }
    if (z >= 20) s.u4.perks.grid_expand_5_u4 = 1;
    if (z >= 80) s.u4.perks.grid_expand_6_u4 = 1;
    if (z >= 160) s.u4.perks.grid_expand_7_u4 = 1;
    return s.u4;
  };

  console.log('[1. Tessellation Vault (BigInt Branch-and-Bound LNS) across all 4 Stages]');
  for (const [stage, z] of [[1, 35], [2, 85], [3, 145], [4, 225]]) {
    const u4 = mkU4AtZone(z, stage);
    const res = solveU4Vault(u4, { deep: true });
    const ev = res.eval;
    console.log(
      `  Stage ${stage} (${ev.dim}x${ev.dim}, ${ev.totalCells} cells @ Z${z}): ` +
      `Filled ${ev.filledCells}/${ev.totalCells} (${(ev.density * 100).toFixed(1)}%) | ` +
      `Plates: ${ev.plateCount} | Score: ${ev.totalScore.toFixed(1)} | Essence/hr: ${ev.essencePerHr.toFixed(1)}`
    );
  }

  console.log('\n[2. Flux Manifold (13x13 Serpentine Detour + Dual-Bridge + Aura LNS) across all 5 Rings]');
  for (const [ring, z] of [[2, 15], [3, 50], [4, 100], [5, 160], [6, 220]]) {
    const u4 = mkU4AtZone(z, 1);
    const res = solveU4Manifold(u4, { deep: true });
    const ev = res.eval;
    const pipeCount = res.cells.filter(Boolean).length;
    const unlockedSinks = Object.values(ev.sinks).filter((s) => s.unlocked);
    const powered = unlockedSinks.filter((s) => s.flowIn > 0).length;
    const avgFill = unlockedSinks.reduce((a, s) => a + s.fillRatio, 0) / Math.max(1, unlockedSinks.length);
    console.log(
      `  Ring ${ring} (${ev.dim}x${ev.dim} @ Z${z}): ` +
      `Pipes: ${pipeCount} | Powered ${powered}/${unlockedSinks.length} Sinks | Avg Cap Fill: ${(avgFill * 100).toFixed(1)}% | ` +
      `Total Sink Bonus: +${(ev.totalSinkBonusSum * 100).toFixed(0)}%`
    );
  }

  console.log('\n[3. Axiom Circuit Grid (4x4 -> 7x7) Pyro Push / Temperate H=0 / Cryo Farm]');
  for (const [dimLabel, z] of [['4x4', 18], ['5x5', 60], ['6x6', 130], ['7x7', 210]]) {
    const u4 = mkU4AtZone(z, 4);
    const ctx = { manifoldSinkSum: 6.0, vaultScore: 150 };
    const push = solveU4Grid(u4, 'push', ctx, { deep: true });
    const harv = solveU4Grid(u4, 'harvest', ctx, { deep: true });
    const farm = solveU4Grid(u4, 'farm', ctx, { deep: true });
    console.log(
      `  ${dimLabel} @ Z${z}: ` +
      `Push(H=${push.eval.netHeat}, ATK=${push.eval.atkMult.toFixed(1)}x, HP=${push.eval.hpMult.toFixed(1)}x, Melt=${push.eval.isMeltdown}) | ` +
      `Harvest(H=${harv.eval.netHeat}, Shards=${harv.eval.shardMult.toFixed(1)}x, Row=${harv.eval.rowRewardMult.toFixed(1)}x) | ` +
      `Farm(H=${farm.eval.netHeat}, Dust=${farm.eval.dustMult.toFixed(1)}x, Forge=${farm.eval.forgeMult.toFixed(1)}x)`
    );
  }

  console.log(`\nDone in ${Date.now() - t0}ms.`);
}
