/**
 * Unified Per-Layer Prestige Cycle Telemetry & Dynamic-Scale Graph engine.
 * Stored in `localStorage`-only (`aetherforge_telemetry_v1`) — 0 bytes in cookies & export strings!
 *
 * Every prestige layer tracks its own independent Cycle Clock (`cycleSec`) and
 * Sub-Prestige Counter (`subCount`) across all lower-tier prestiges:
 *  - `currentCycles`: { [layerKey]: { cycleSec, subCount, maxZone, lastSubZone, peakPerHr, points } }
 *      where each point is a compact 7-tuple:
 *        [cycleSec, subCount, zone, pending, aether, dustOrRelics, isSubReset]
 *  - `pastCycles`:    { [layerKey]: [ { id, u, layer, cycleSec, subCount, maxZone, reward, perHr, at, points }, ... ] }
 */

import { isBn, bnIsFinite, bnToNumber } from './bignum.mjs';

export const TELEMETRY_MAX_CYCLE_POINTS = 120;
export const TELEMETRY_MAX_PAST_CYCLES = 20;

export const TELEMETRY_LAYERS = {
  1: [
    {
      key: 'shards',
      label: 'Singularity Shards',
      shortLabel: 'Shards',
      subLabel: 'Zones',
      subSingular: 'Zone',
      stepMetricLabel: 'Time / Zone',
      tierIndex: 0,
    },
    {
      key: 'chronons',
      label: 'Chronons',
      shortLabel: 'Chronons',
      subLabel: 'Collapses',
      subSingular: 'Collapse',
      stepMetricLabel: 'Time / Collapse',
      tierIndex: 1,
    },
    {
      key: 'essence',
      label: 'Eternity Essence',
      shortLabel: 'Essence',
      subLabel: 'Convergences',
      subSingular: 'Convergence',
      stepMetricLabel: 'Time / Convergence',
      tierIndex: 2,
    },
    {
      key: 'cores',
      label: 'Cosmic Cores',
      shortLabel: 'Cores',
      subLabel: 'Eternities',
      subSingular: 'Eternity',
      stepMetricLabel: 'Time / Eternity',
      tierIndex: 3,
    },
  ],
  2: [
    {
      key: 'void_shards',
      label: 'Void Shards',
      shortLabel: 'Void Shards',
      subLabel: 'Zones',
      subSingular: 'Zone',
      stepMetricLabel: 'Time / Zone',
      tierIndex: 0,
    },
    {
      key: 'prisms',
      label: 'Astral Prisms',
      shortLabel: 'Prisms',
      subLabel: 'Void Collapses',
      subSingular: 'Collapse',
      stepMetricLabel: 'Time / Collapse',
      tierIndex: 1,
    },
    {
      key: 'pearls',
      label: 'Entropy Pearls',
      shortLabel: 'Pearls',
      subLabel: 'Astral Fractures',
      subSingular: 'Fracture',
      stepMetricLabel: 'Time / Fracture',
      tierIndex: 2,
    },
  ],
  3: [
    {
      key: 'echoes',
      label: 'Sovereign Echoes',
      shortLabel: 'Echoes',
      subLabel: 'Zones',
      subSingular: 'Zone',
      stepMetricLabel: 'Time / Zone',
      tierIndex: 0,
    },
  ],
  4: [
    {
      key: 'axiom_shards',
      label: 'Axiom Shards',
      shortLabel: 'Axiom',
      subLabel: 'Zones',
      subSingular: 'Zone',
      stepMetricLabel: 'Time / Zone',
      tierIndex: 0,
    },
  ],
};

export const TELEMETRY_XP_LAYERS = {
  2: {
    key: 'xp_u2',
    label: 'Astral Sentinel XP',
    shortLabel: 'Sentinel XP',
    subLabel: 'Zones',
    subSingular: 'Zone',
    stepMetricLabel: 'Time / Zone',
    tierIndex: 0,
  },
  3: {
    key: 'xp_u3',
    label: 'Sovereign Warden XP',
    shortLabel: 'Warden XP',
    subLabel: 'Zones',
    subSingular: 'Zone',
    stepMetricLabel: 'Time / Zone',
    tierIndex: 0,
  },
  4: {
    key: 'xp_u4',
    label: 'Axiom Warden XP',
    shortLabel: 'Warden XP',
    subLabel: 'Zones',
    subSingular: 'Zone',
    stepMetricLabel: 'Time / Zone',
    tierIndex: 0,
  },
};

function normU(u) {
  return u === 4 ? 4 : u === 3 ? 3 : u === 2 ? 2 : 1;
}

export function getXpLayerMeta(u) {
  return TELEMETRY_XP_LAYERS[normU(u)] || null;
}

export function getLayerIndex(u, layerKey) {
  const list = TELEMETRY_LAYERS[normU(u)];
  const idx = list.findIndex((l) => l.key === layerKey);
  return idx >= 0 ? idx : 0;
}

export function getLayerMeta(u, layerKey) {
  const list = TELEMETRY_LAYERS[normU(u)];
  return list.find((l) => l.key === layerKey) || list[0];
}

function safeTelemetryNum(v) {
  if (isBn(v)) {
    if (!bnIsFinite(v) || v.m <= 0) return 0;
    if (v.e >= 300) return 1e300;
    const num = bnToNumber(v);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1e300, n);
}

function roundCompact(n) {
  const safe = safeTelemetryNum(n);
  if (safe === 0) return 0;
  if (safe < 1e6) return Math.round(safe * 100) / 100;
  return Number(safe.toPrecision(4));
}

function createEmptyCycle() {
  return {
    cycleSec: 0,
    subCount: 0,
    maxZone: 0,
    lastSubZone: 0,
    peakPerHr: 0,
    points: [],
  };
}

export function createInitialTelemetry() {
  const currentCycles = {};
  const pastCycles = {};
  for (const list of [TELEMETRY_LAYERS[1], TELEMETRY_LAYERS[2], TELEMETRY_LAYERS[3], TELEMETRY_LAYERS[4]]) {
    for (const l of list) {
      currentCycles[l.key] = createEmptyCycle();
      pastCycles[l.key] = [];
    }
  }
  for (const xpMeta of Object.values(TELEMETRY_XP_LAYERS)) {
    currentCycles[xpMeta.key] = createEmptyCycle();
    pastCycles[xpMeta.key] = [];
  }
  return {
    currentCycles,
    pastCycles,
  };
}

function sanitizePoints(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const p = arr[i];
    if (!Array.isArray(p) || p.length < 7) continue;
    out.push([
      Math.max(0, Math.round((Number(p[0]) || 0) * 10) / 10),
      Math.max(0, Math.floor(Number(p[1]) || 0)),
      Math.max(0, Math.floor(Number(p[2]) || 0)),
      roundCompact(Math.max(0, Number(p[3]) || 0)),
      roundCompact(Math.max(0, Number(p[4]) || 0)),
      roundCompact(Math.max(0, Number(p[5]) || 0)),
      p[6] ? 1 : 0,
    ]);
  }
  return thinCyclePoints(out);
}

/**
 * Thins a cycle's points to <= TELEMETRY_MAX_CYCLE_POINTS while ALWAYS preserving:
 *  - points[0]
 *  - ALL sub-prestige reset markers (isSubReset === 1)
 *  - the newest points
 */
function thinCyclePoints(points) {
  if (points.length <= TELEMETRY_MAX_CYCLE_POINTS) return points;
  let pts = points.slice();
  while (pts.length > TELEMETRY_MAX_CYCLE_POINTS) {
    const half = Math.floor(pts.length / 2);
    const kept = [pts[0]];
    let droppedAny = false;
    for (let i = 1; i < half; i++) {
      if (pts[i][6] === 1 || i % 2 === 0) {
        kept.push(pts[i]);
      } else {
        droppedAny = true;
      }
    }
    for (let i = half; i < pts.length; i++) {
      kept.push(pts[i]);
    }
    if (!droppedAny) {
      // Fallback if older half was all sub-reset markers: drop oldest non-0 non-marker in whole array
      const dropIdx = kept.findIndex((p, idx) => idx > 0 && idx < kept.length - 1 && p[6] !== 1);
      if (dropIdx > 0) {
        kept.splice(dropIdx, 1);
      } else {
        kept.splice(1, 1);
      }
    }
    pts = kept;
  }
  return pts;
}

function ensureTelemetryShape(state) {
  if (!state.telemetry || !state.telemetry.currentCycles || !state.telemetry.pastCycles) {
    state.telemetry = createInitialTelemetry();
    return state.telemetry;
  }
  for (const list of [TELEMETRY_LAYERS[1], TELEMETRY_LAYERS[2], TELEMETRY_LAYERS[3], TELEMETRY_LAYERS[4]]) {
    for (const l of list) {
      if (!state.telemetry.currentCycles[l.key]) {
        state.telemetry.currentCycles[l.key] = createEmptyCycle();
      }
      if (!Array.isArray(state.telemetry.pastCycles[l.key])) {
        state.telemetry.pastCycles[l.key] = [];
      }
    }
  }
  for (const xpMeta of Object.values(TELEMETRY_XP_LAYERS)) {
    if (!state.telemetry.currentCycles[xpMeta.key]) {
      state.telemetry.currentCycles[xpMeta.key] = createEmptyCycle();
    }
    if (!Array.isArray(state.telemetry.pastCycles[xpMeta.key])) {
      state.telemetry.pastCycles[xpMeta.key] = [];
    }
  }
  return state.telemetry;
}

export function mergeTelemetryWithDefaults(raw) {
  const base = createInitialTelemetry();
  if (!raw || typeof raw !== 'object') return base;

  // Backward-compatible: gracefully handles older runSamples/currentRun shapes by returning fresh cycles
  if (raw.currentCycles && typeof raw.currentCycles === 'object') {
    for (const key of Object.keys(base.currentCycles)) {
      const rc = raw.currentCycles[key];
      if (!rc || typeof rc !== 'object') continue;
      base.currentCycles[key] = {
        cycleSec: Math.max(0, Number(rc.cycleSec) || 0),
        subCount: Math.max(0, Math.floor(Number(rc.subCount) || 0)),
        maxZone: Math.max(0, Math.floor(Number(rc.maxZone) || 0)),
        lastSubZone: Math.max(0, Math.floor(Number(rc.lastSubZone) || 0)),
        peakPerHr: Math.max(0, Number(rc.peakPerHr) || 0),
        points: sanitizePoints(rc.points),
      };
    }
  }

  if (raw.pastCycles && typeof raw.pastCycles === 'object') {
    for (const key of Object.keys(base.pastCycles)) {
      const rp = raw.pastCycles[key];
      if (!Array.isArray(rp)) continue;
      base.pastCycles[key] = rp
        .slice(-TELEMETRY_MAX_PAST_CYCLES)
        .filter((c) => c && typeof c === 'object')
        .map((c, idx) => ({
          id: Number(c.id) || idx + 1,
          u: normU(c.u),
          layer: String(c.layer || key),
          cycleSec: Math.max(1, Number(c.cycleSec) || 1),
          subCount: Math.max(0, Math.floor(Number(c.subCount) || 0)),
          maxZone: Math.max(0, Math.floor(Number(c.maxZone) || 0)),
          reward: Math.max(0, Number(c.reward) || 0),
          perHr: Math.max(0, Number(c.perHr) || 0),
          at: Number(c.at) || 0,
          points: sanitizePoints(c.points),
        }));
    }
  }

  return base;
}

export function resetRunTelemetry(state) {
  if (!state) return;
  const tel = ensureTelemetryShape(state);
  const u = normU(state.universe);
  for (const l of TELEMETRY_LAYERS[u]) {
    tel.currentCycles[l.key] = createEmptyCycle();
  }
  const xpMeta = getXpLayerMeta(u);
  if (xpMeta) {
    tel.currentCycles[xpMeta.key] = createEmptyCycle();
  }
}

/**
 * Advances `cycleSec += dt` on every prestige layer (and per-reset XP cycle) in the active Continuum.
 * Called inside `tick()`, `tickU2()`, `tickU3()`, `tickU4()`, and offline progress stepping.
 */
export function tickTelemetryCycles(state, dt) {
  if (!state || !Number.isFinite(dt) || dt <= 0) return;
  const tel = ensureTelemetryShape(state);
  const u = normU(state.universe);
  for (const l of TELEMETRY_LAYERS[u]) {
    tel.currentCycles[l.key].cycleSec += dt;
  }
  const xpMeta = getXpLayerMeta(u);
  if (xpMeta) {
    tel.currentCycles[xpMeta.key].cycleSec += dt;
  }
}

/**
 * Records a newly cleared Zone across all prestige layers (and per-reset XP cycle) of the active Continuum:
 *  - Layer 1 & XP cycle: sets subCount = clearedZone, deduplicated by zone (Relic Nebula loops ignored!)
 *  - Layer 2+: appends progress point within the current sub-run, updates maxZone & peakPerHr
 */
export function recordZoneClear(state, clearedZone, snapshotOrRunSec) {
  if (!state) return false;
  const tel = ensureTelemetryShape(state);
  const z = Math.floor(Number(clearedZone) || 0);
  if (z <= 0) return false;

  const snap =
    snapshotOrRunSec && typeof snapshotOrRunSec === 'object'
      ? snapshotOrRunSec
      : { runSec: Number(snapshotOrRunSec) || 0 };

  const u = normU(snap.universe || state.universe);
  const layers = TELEMETRY_LAYERS[u];
  const aether = roundCompact(snap.aether);
  const dust = roundCompact(snap.dustOrRelics);
  const pendingArr = Array.isArray(snap.pendingByLayer)
    ? layers.map((_, idx) => roundCompact(snap.pendingByLayer[idx]))
    : layers.map((l) => (l.key === snap.layer ? roundCompact(snap.pendingPrestige) : 0));

  let recordedAny = false;
  const snapRunSec = Math.max(0, Number(snap.runSec) || 0);

  for (let i = 0; i < layers.length; i++) {
    const meta = layers[i];
    const cyc = tel.currentCycles[meta.key];
    // Deduplicate within the current sub-run (Relic Nebula repeat clears never spam!)
    if (z <= cyc.lastSubZone) continue;

    // Fallback sync if caller invoked recordZoneClear in a unit test without ticking cycleSec
    if (cyc.cycleSec === 0 && snapRunSec > 0) {
      cyc.cycleSec = snapRunSec;
    }

    cyc.lastSubZone = z;
    if (z > cyc.maxZone) cyc.maxZone = z;
    if (meta.tierIndex === 0) {
      cyc.subCount = z;
    }

    const sec = Math.max(0, Math.round(cyc.cycleSec * 10) / 10);
    const pending = pendingArr[i] || 0;
    if (sec >= 10 && pending > 0) {
      const perHr = roundCompact(pending / (sec / 3600));
      if (perHr > cyc.peakPerHr) cyc.peakPerHr = perHr;
    }

    cyc.points.push([sec, cyc.subCount, z, pending, aether, dust, 0]);
    if (cyc.points.length > TELEMETRY_MAX_CYCLE_POINTS) {
      cyc.points = thinCyclePoints(cyc.points);
    }
    recordedAny = true;
  }

  // Per-reset Sentinel / Warden XP telemetry (U2, U3, U4)
  const xpMeta = getXpLayerMeta(u);
  if (xpMeta) {
    const xpCyc = tel.currentCycles[xpMeta.key];
    if (z > xpCyc.lastSubZone) {
      if (xpCyc.cycleSec === 0 && snapRunSec > 0) {
        xpCyc.cycleSec = snapRunSec;
      }
      xpCyc.lastSubZone = z;
      if (z > xpCyc.maxZone) xpCyc.maxZone = z;
      xpCyc.subCount = z;

      const rawRunXp =
        snap.runXp !== undefined
          ? snap.runXp
          : u === 2
          ? state.u2?.sentinel?.runXp
          : u === 3
          ? state.u3?.warden?.runXp
          : state.u4?.warden?.runXp;
      const xpVal = roundCompact(rawRunXp);
      const sec = Math.max(0, Math.round(xpCyc.cycleSec * 10) / 10);
      if (sec >= 10 && xpVal > 0) {
        const perHr = roundCompact(xpVal / (sec / 3600));
        if (perHr > xpCyc.peakPerHr) xpCyc.peakPerHr = perHr;
      }

      xpCyc.points.push([sec, xpCyc.subCount, z, xpVal, aether, dust, 0]);
      if (xpCyc.points.length > TELEMETRY_MAX_CYCLE_POINTS) {
        xpCyc.points = thinCyclePoints(xpCyc.points);
      }
      recordedAny = true;
    }
  }

  return recordedAny;
}

/**
 * Archives `currentCycles[layer]` into `pastCycles[layer]` (max 20),
 * resets `layer` and all lower layers (`tierIndex <= targetIdx`),
 * resets `lastSubZone = 0` on all higher layers, and on `L + 1` increments
 * `subCount += 1` + appends an `isSubReset = 1` marker point!
 * For U2/U3/U4, also archives & resets the per-reset Sentinel/Warden XP cycle on ANY prestige reset.
 */
export function recordPrestigeRun(
  state,
  { universe, layer, runSec, maxZone, reward, pendingByLayer, aether, dustOrRelics, runXp }
) {
  if (!state) return;
  const tel = ensureTelemetryShape(state);
  const u = normU(universe || state.universe);
  const layers = TELEMETRY_LAYERS[u];
  const targetIdx = getLayerIndex(u, layer);
  const targetMeta = layers[targetIdx];
  const targetCyc = tel.currentCycles[targetMeta.key];

  const cycleSec = Math.max(1, Math.round(targetCyc.cycleSec || Number(runSec) || 1));
  const finalMaxZone = Math.max(targetCyc.maxZone, Math.floor(Number(maxZone) || 0));
  const rew = Math.max(0, Number(reward) || 0);
  const perHr = rew > 0 ? roundCompact(rew / (cycleSec / 3600)) : 0;

  const list = tel.pastCycles[targetMeta.key];
  const prevMaxId = list.length > 0 ? list[list.length - 1].id || list.length : 0;

  list.push({
    id: prevMaxId + 1,
    u,
    layer: targetMeta.key,
    cycleSec,
    subCount: targetCyc.subCount,
    maxZone: finalMaxZone,
    reward: roundCompact(rew),
    perHr,
    at: Date.now(),
    points: targetCyc.points.slice(),
  });
  if (list.length > TELEMETRY_MAX_PAST_CYCLES) {
    list.splice(0, list.length - TELEMETRY_MAX_PAST_CYCLES);
  }

  // Archive & reset per-reset Sentinel / Warden XP cycle on ANY prestige in U2/U3/U4
  const xpMeta = getXpLayerMeta(u);
  if (xpMeta) {
    const xpCyc = tel.currentCycles[xpMeta.key];
    const xpSec = Math.max(1, Math.round(xpCyc.cycleSec || Number(runSec) || 1));
    const xpMaxZ = Math.max(xpCyc.maxZone, Math.floor(Number(maxZone) || 0));
    const rawRunXp =
      runXp !== undefined
        ? runXp
        : u === 2
        ? state.u2?.sentinel?.runXp
        : u === 3
        ? state.u3?.warden?.runXp
        : state.u4?.warden?.runXp;
    const xpRew = Math.max(0, Number(rawRunXp) || 0);
    const xpPerHr = xpRew > 0 ? roundCompact(xpRew / (xpSec / 3600)) : 0;
    const xpList = tel.pastCycles[xpMeta.key];
    const prevXpId = xpList.length > 0 ? xpList[xpList.length - 1].id || xpList.length : 0;
    xpList.push({
      id: prevXpId + 1,
      u,
      layer: xpMeta.key,
      cycleSec: xpSec,
      subCount: xpCyc.subCount,
      maxZone: xpMaxZ,
      reward: roundCompact(xpRew),
      perHr: xpPerHr,
      at: Date.now(),
      points: xpCyc.points.slice(),
    });
    if (xpList.length > TELEMETRY_MAX_PAST_CYCLES) {
      xpList.splice(0, xpList.length - TELEMETRY_MAX_PAST_CYCLES);
    }
    tel.currentCycles[xpMeta.key] = createEmptyCycle();
  }

  // Reset this layer and all lower layers
  for (let i = 0; i <= targetIdx; i++) {
    tel.currentCycles[layers[i].key] = createEmptyCycle();
  }

  // Reset lastSubZone on all higher layers, and append a sub-prestige marker on L + 1
  for (let i = targetIdx + 1; i < layers.length; i++) {
    const hiMeta = layers[i];
    const hiCyc = tel.currentCycles[hiMeta.key];
    hiCyc.lastSubZone = 0;
    if (finalMaxZone > hiCyc.maxZone) hiCyc.maxZone = finalMaxZone;

    if (i === targetIdx + 1) {
      hiCyc.subCount += 1;
      const hiSec = Math.max(0, Math.round(hiCyc.cycleSec * 10) / 10);
      const hiPending = Array.isArray(pendingByLayer)
        ? roundCompact(Math.max(0, Number(pendingByLayer[i]) || 0))
        : 0;
      const ae = roundCompact(aether);
      const du = roundCompact(dustOrRelics);
      if (hiSec >= 10 && hiPending > 0) {
        const hiPerHr = roundCompact(hiPending / (hiSec / 3600));
        if (hiPerHr > hiCyc.peakPerHr) hiCyc.peakPerHr = hiPerHr;
      }
      hiCyc.points.push([hiSec, hiCyc.subCount, finalMaxZone, hiPending, ae, du, 1]);
      if (hiCyc.points.length > TELEMETRY_MAX_CYCLE_POINTS) {
        hiCyc.points = thinCyclePoints(hiCyc.points);
      }
    }
  }
}

/**
 * Extracts plot points from a cycle for either X-axis mode:
 *  - `xAxis === 'time'`: x = cycleSec / 60 (minutes), preserving `isSubReset` markers
 *  - `xAxis === 'sub'`:  x = subCount; for Layer 2+ (`!isLayer1`), collapses multiple points
 *    at the same `subCount` to the peak Y value achieved at that sub-prestige step!
 * Supported metrics: 'prestige_hr' | 'prestige' | 'zone_time' | 'step_time' | 'cum_time' | 'total_time' | 'aether' | 'dust'
 */
export function extractCycleSeries(cycle, metric = 'prestige_hr', xAxis = 'time', isLayer1 = false) {
  const rawPoints = Array.isArray(cycle?.points) ? cycle.points : [];
  if (rawPoints.length === 0) return [];

  const isStepTime = metric === 'zone_time' || metric === 'step_time';
  const isTotalTime = metric === 'cum_time' || metric === 'total_time';

  const evalMetric = (p, prevSec) => {
    const [cycleSec, , , pending, aether, dust] = p;
    if (metric === 'prestige_hr') {
      return cycleSec > 0 && pending > 0 ? pending / (cycleSec / 3600) : 0;
    }
    if (metric === 'prestige') return pending;
    if (isStepTime) return Math.max(0.1, Math.round((cycleSec - prevSec) * 10) / 10);
    if (isTotalTime) return Math.round((cycleSec / 60) * 100) / 100;
    if (metric === 'aether') return aether;
    if (metric === 'dust') return dust;
    return 0;
  };

  if (xAxis === 'sub' && !isLayer1) {
    // Collapse multiple points at the same subCount into one step point (peak Y at that subCount)
    const groups = new Map();
    for (let i = 0; i < rawPoints.length; i++) {
      const p = rawPoints[i];
      const sub = p[1];
      if (!groups.has(sub)) groups.set(sub, []);
      groups.get(sub).push(p);
    }
    const sortedSubs = [...groups.keys()].sort((a, b) => a - b);
    const out = [];
    let prevStepEndSec = 0;
    for (const sub of sortedSubs) {
      const grp = groups.get(sub);
      const lastP = grp[grp.length - 1];
      const stepEndSec = lastP[0];
      let bestY = -1;
      let bestP = lastP;
      if (isStepTime) {
        bestY = Math.max(0.1, Math.round((stepEndSec - prevStepEndSec) * 10) / 10);
      } else {
        for (const p of grp) {
          const y = evalMetric(p, prevStepEndSec);
          if (y >= bestY) {
            bestY = y;
            bestP = p;
          }
        }
      }
      out.push({
        x: sub,
        y: Math.max(0, bestY),
        cycleSec: bestP[0],
        subCount: sub,
        zone: bestP[2],
        pending: bestP[3],
        isSubReset: grp.some((p) => p[6] === 1) ? 1 : 0,
      });
      prevStepEndSec = stepEndSec;
    }
    return out;
  }

  const out = [];
  for (let i = 0; i < rawPoints.length; i++) {
    const p = rawPoints[i];
    const prevSec = i > 0 ? rawPoints[i - 1][0] : 0;
    const x = xAxis === 'sub' ? p[1] : Math.round((p[0] / 60) * 100) / 100;
    out.push({
      x,
      y: evalMetric(p, prevSec),
      cycleSec: p[0],
      subCount: p[1],
      zone: p[2],
      pending: p[3],
      isSubReset: p[6] ? 1 : 0,
    });
  }
  return out;
}

/**
 * Dynamic Axis Scale Selector:
 * - Respects explicit 'linear' or 'log' override.
 * - In 'auto' mode: returns 'log' if positive non-zero values span >= 2 orders of magnitude
 *   (maxVal / minPosVal >= 100); otherwise returns 'linear'.
 */
export function chooseAxisScale(values, mode = 'auto') {
  if (mode === 'linear' || mode === 'log') return mode;
  if (!Array.isArray(values) || values.length < 2) return 'linear';
  let minPos = Infinity;
  let maxPos = 0;
  for (let i = 0; i < values.length; i++) {
    const v = Number(values[i]);
    if (Number.isFinite(v) && v > 0) {
      if (v < minPos) minPos = v;
      if (v > maxPos) maxPos = v;
    }
  }
  if (!Number.isFinite(minPos) || minPos <= 0 || maxPos <= 0) return 'linear';
  return maxPos / minPos >= 100 ? 'log' : 'linear';
}
