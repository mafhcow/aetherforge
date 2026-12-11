/**
 * True AutoTrimps-inspired Multi-Layer Per-Zone Multi-Run Telemetry & Dynamic-Scale Graph engine.
 * Stored in `localStorage`-only (`aetherforge_telemetry_v1`) — 0 bytes in cookies & export strings!
 *
 * Data Model:
 *  - `currentRun`: { u, layer, zones: [ [zone, runSec, pendingByLayer, aether, dustOrRelics], ... ] }
 *      where `pendingByLayer` is:
 *        * First Continuum (u === 1):     [shards, chronons, essence, cores]
 *        * Shattered Continuum (u === 2): [voidShards, prisms, pearls]
 *  - `pastRuns`:   Array (max 20, newest last) of { id, u, layer, runSec, maxZone, reward, perHr, at, zones }
 *  - `peakByLayer`: { [layerKey]: peakCurrencyPerHr } for the current run.
 *  - `peakPrestigePerHr`: Legacy peak currency/hr across active layers in the current run.
 */

export const TELEMETRY_MAX_PAST_RUNS = 20;
export const TELEMETRY_MAX_ZONES_PER_RUN = 250;

export const TELEMETRY_LAYERS = {
  1: [
    { key: 'shards',   label: 'Singularity Shards', shortLabel: 'Shards' },
    { key: 'chronons', label: 'Chronons',           shortLabel: 'Chronons' },
    { key: 'essence',  label: 'Eternity Essence',   shortLabel: 'Essence' },
    { key: 'cores',    label: 'Cosmic Cores',       shortLabel: 'Cores' },
  ],
  2: [
    { key: 'void_shards', label: 'Void Shards',    shortLabel: 'Void Shards' },
    { key: 'prisms',      label: 'Astral Prisms',  shortLabel: 'Prisms' },
    { key: 'pearls',      label: 'Entropy Pearls', shortLabel: 'Pearls' },
  ],
};

export function getLayerIndex(u, layerKey) {
  const list = TELEMETRY_LAYERS[u === 2 ? 2 : 1];
  const idx = list.findIndex((l) => l.key === layerKey);
  return idx >= 0 ? idx : 0;
}

function roundCompact(n) {
  if (!Number.isFinite(n) || n === 0) return 0;
  if (Math.abs(n) < 1e6) return Math.round(n * 100) / 100;
  return Number(n.toPrecision(4));
}

export function createInitialTelemetry(universe = 1) {
  const u = universe === 2 ? 2 : 1;
  return {
    currentRun: {
      u,
      layer: u === 2 ? 'void_shards' : 'shards',
      zones: [],
    },
    pastRuns: [],
    peakByLayer: {},
    peakPrestigePerHr: 0,
  };
}

function normalizePendingArray(rawPending, u, fallbackLayer) {
  const list = TELEMETRY_LAYERS[u === 2 ? 2 : 1];
  if (Array.isArray(rawPending)) {
    return list.map((_, idx) => roundCompact(Math.max(0, Number(rawPending[idx]) || 0)));
  }
  // Backward compatibility: older scalar pendingPrestige placed into fallbackLayer slot
  const out = list.map(() => 0);
  const val = Math.max(0, Number(rawPending) || 0);
  if (val > 0) {
    out[getLayerIndex(u, fallbackLayer)] = roundCompact(val);
  }
  return out;
}

function sanitizeZoneTuples(arr, u = 1, fallbackLayer = null) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  let lastZ = 0;
  for (let i = 0; i < arr.length && out.length < TELEMETRY_MAX_ZONES_PER_RUN; i++) {
    const r = arr[i];
    if (!Array.isArray(r) || r.length < 5) continue;
    const z = Math.floor(Number(r[0]) || 0);
    if (z <= lastZ) continue;
    lastZ = z;
    out.push([
      z,
      Math.max(0, Math.round((Number(r[1]) || 0) * 10) / 10),
      normalizePendingArray(r[2], u, fallbackLayer),
      Math.max(0, Number(r[3]) || 0),
      Math.max(0, Number(r[4]) || 0),
    ]);
  }
  return out;
}

export function mergeTelemetryWithDefaults(raw) {
  const base = createInitialTelemetry();
  if (!raw || typeof raw !== 'object') return base;

  const rawCur = raw.currentRun && typeof raw.currentRun === 'object' ? raw.currentRun : null;
  const curU = rawCur?.u === 2 ? 2 : 1;
  const curLayer = String(rawCur?.layer || (curU === 2 ? 'void_shards' : 'shards'));
  const currentRun = rawCur
    ? {
        u: curU,
        layer: curLayer,
        zones: sanitizeZoneTuples(rawCur.zones, curU, curLayer),
      }
    : base.currentRun;

  const pastRuns = Array.isArray(raw.pastRuns)
    ? raw.pastRuns
        .slice(-TELEMETRY_MAX_PAST_RUNS)
        .filter((p) => p && typeof p === 'object')
        .map((p, idx) => {
          const pu = p.u === 2 ? 2 : 1;
          const pl = String(p.layer || (pu === 2 ? 'void_shards' : 'shards'));
          return {
            id: Number(p.id) || idx + 1,
            u: pu,
            layer: pl,
            runSec: Math.max(0, Number(p.runSec) || 0),
            maxZone: Math.max(0, Math.floor(Number(p.maxZone) || 0)),
            reward: Math.max(0, Number(p.reward) || 0),
            perHr: Math.max(0, Number(p.perHr) || 0),
            at: Number(p.at) || 0,
            zones: sanitizeZoneTuples(p.zones, pu, pl),
          };
        })
    : [];

  const peakByLayer = {};
  if (raw.peakByLayer && typeof raw.peakByLayer === 'object') {
    for (const [k, v] of Object.entries(raw.peakByLayer)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) peakByLayer[k] = n;
    }
  }

  return {
    currentRun,
    pastRuns,
    peakByLayer,
    peakPrestigePerHr: Math.max(0, Number(raw.peakPrestigePerHr) || 0),
  };
}

export function resetRunTelemetry(state) {
  if (!state) return;
  const u = state.universe === 2 ? 2 : 1;
  if (!state.telemetry) state.telemetry = createInitialTelemetry(u);
  state.telemetry.currentRun = {
    u,
    layer: u === 2 ? 'void_shards' : 'shards',
    zones: [],
  };
  state.telemetry.peakByLayer = {};
  state.telemetry.peakPrestigePerHr = 0;
}

/**
 * Records a compact 5-tuple [zone, runSec, pendingByLayer, aether, dustOrRelics]
 * on the FIRST clear of each Zone in the current run.
 * Strictly deduplicated by zone (Relic Nebula loops never spam duplicate entries!).
 */
export function recordZoneClear(state, clearedZone, snapshotOrRunSec) {
  if (!state) return false;
  const u = state.universe === 2 ? 2 : 1;
  if (!state.telemetry || !state.telemetry.currentRun) {
    state.telemetry = createInitialTelemetry(u);
  }
  const tel = state.telemetry;
  if (!tel.peakByLayer) tel.peakByLayer = {};
  const cur = tel.currentRun;
  const z = Math.floor(Number(clearedZone) || 0);
  if (z <= 0) return false;

  // Deduplicate by zone: ignore if already recorded this run (e.g. Relic Nebula repeat clears)
  const last = cur.zones.length > 0 ? cur.zones[cur.zones.length - 1] : null;
  if (last && z <= last[0]) return false;
  if (cur.zones.length >= TELEMETRY_MAX_ZONES_PER_RUN) return false;

  const snap =
    snapshotOrRunSec && typeof snapshotOrRunSec === 'object'
      ? snapshotOrRunSec
      : { runSec: Number(snapshotOrRunSec) || 0 };

  const runU = snap.universe === 2 ? 2 : u;
  const layers = TELEMETRY_LAYERS[runU];
  const runSec = Math.max(0, Math.round((Number(snap.runSec) || 0) * 10) / 10);
  const aether = Math.max(0, Number(snap.aether) || 0);
  const dustOrRelics = Math.max(0, Number(snap.dustOrRelics) || 0);

  const pendingByLayer = Array.isArray(snap.pendingByLayer)
    ? normalizePendingArray(snap.pendingByLayer, runU, snap.layer)
    : normalizePendingArray(snap.pendingPrestige || 0, runU, snap.layer || cur.layer);

  cur.u = runU;
  if (snap.layer) cur.layer = String(snap.layer);

  cur.zones.push([
    z,
    runSec,
    pendingByLayer,
    roundCompact(aether),
    roundCompact(dustOrRelics),
  ]);

  if (runSec >= 10) {
    const hrs = runSec / 3600;
    for (let i = 0; i < layers.length; i++) {
      const val = pendingByLayer[i] || 0;
      if (val > 0) {
        const perHr = roundCompact(val / hrs);
        const key = layers[i].key;
        if (perHr > (tel.peakByLayer[key] || 0)) {
          tel.peakByLayer[key] = perHr;
        }
        if (perHr > tel.peakPrestigePerHr) {
          tel.peakPrestigePerHr = perHr;
        }
      }
    }
  }
  return true;
}

/**
 * Archives the completed run (with its full multi-layer per-zone curve) into `pastRuns` (max 20)
 * and resets `currentRun` for the next run.
 */
export function recordPrestigeRun(state, { universe, layer, runSec, maxZone, reward }) {
  if (!state) return;
  const u = universe === 2 ? 2 : state.universe === 2 ? 2 : 1;
  if (!state.telemetry || !state.telemetry.currentRun) {
    state.telemetry = createInitialTelemetry(u);
  }
  const tel = state.telemetry;
  const sec = Math.max(1, Math.round(Number(runSec) || 0));
  const rew = Math.max(0, Number(reward) || 0);
  const perHr = rew > 0 ? roundCompact(rew / (sec / 3600)) : 0;
  const prevMaxId = tel.pastRuns.length > 0 ? tel.pastRuns[tel.pastRuns.length - 1].id || tel.pastRuns.length : 0;

  tel.pastRuns.push({
    id: prevMaxId + 1,
    u,
    layer: String(layer || (u === 2 ? 'void_shards' : 'shards')),
    runSec: sec,
    maxZone: Math.max(0, Math.floor(Number(maxZone) || 0)),
    reward: roundCompact(rew),
    perHr,
    at: Date.now(),
    zones: tel.currentRun.zones.slice(),
  });

  if (tel.pastRuns.length > TELEMETRY_MAX_PAST_RUNS) {
    tel.pastRuns.splice(0, tel.pastRuns.length - TELEMETRY_MAX_PAST_RUNS);
  }

  resetRunTelemetry(state);
}

/**
 * On-the-fly per-zone series extractor for AutoTrimps-style multi-run overlays.
 * Returns Array<{ x: number, y: number, runSec: number, pending: number }> from `run.zones`.
 * Supported metrics: 'prestige_hr' | 'prestige' | 'zone_time' | 'cum_time' | 'aether' | 'dust'
 * When `layerKey` is specified, reads `pendingByLayer[layerIdx]` (zero mid-run discontinuities!).
 */
export function extractRunSeries(run, metric = 'prestige_hr', layerKey = null) {
  const zones = Array.isArray(run?.zones) ? run.zones : [];
  const u = run?.u === 2 ? 2 : 1;
  const targetLayer = layerKey || run?.layer || (u === 2 ? 'void_shards' : 'shards');
  const layerIdx = getLayerIndex(u, targetLayer);
  const pts = [];

  for (let i = 0; i < zones.length; i++) {
    const [z, runSec, pendingRaw, aether, dust] = zones[i];
    const pending = Array.isArray(pendingRaw)
      ? Math.max(0, Number(pendingRaw[layerIdx]) || 0)
      : Math.max(0, Number(pendingRaw) || 0);

    let y = 0;
    if (metric === 'prestige_hr') {
      y = runSec > 0 && pending > 0 ? pending / (runSec / 3600) : 0;
    } else if (metric === 'prestige') {
      y = pending;
    } else if (metric === 'zone_time') {
      const prevSec = i > 0 ? zones[i - 1][1] : 0;
      y = Math.max(0.1, Math.round((runSec - prevSec) * 10) / 10);
    } else if (metric === 'cum_time') {
      y = Math.round((runSec / 60) * 100) / 100;
    } else if (metric === 'aether') {
      y = aether;
    } else if (metric === 'dust') {
      y = dust;
    }
    pts.push({ x: z, y, runSec, pending });
  }
  return pts;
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
