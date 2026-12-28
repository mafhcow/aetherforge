import {
  SAVE_VERSION,
  BALANCE,
  FORGE_TIERS,
  FOCUS_CHANNELS,
  INCUBATORS,
  COLLAPSE_PERKS,
  CHALLENGES,
  CONVERGENCE_UPGRADES,
  ETERNITY_UPGRADES,
  TRANSCENDENCE_UPGRADES,
} from './config.mjs';
import { mergeU2WithDefaults } from './u2Engine.mjs';
import { mergeU3WithDefaults } from './u3Engine.mjs';
import { mergeU4WithDefaults } from './u4Engine.mjs';
import { createInitialTelemetry, mergeTelemetryWithDefaults } from './telemetry.mjs';

export function createInitialState(now = Date.now()) {
  const focusAllocated = {};
  const focusLevels = {};
  const focusProgress = {};
  const focusBestLevels = {};
  for (const ch of FOCUS_CHANNELS) {
    focusAllocated[ch.id] = 0;
    focusLevels[ch.id] = 0;
    focusProgress[ch.id] = 0;
    focusBestLevels[ch.id] = 0;
  }

  const perks = {};
  for (const p of COLLAPSE_PERKS) perks[p.id] = 0;

  const completedChallenges = {};
  for (const c of CHALLENGES) completedChallenges[c.id] = false;

  const metaUpgrades = {};
  for (const u of CONVERGENCE_UPGRADES) metaUpgrades[u.id] = 0;

  const eternityUpgrades = {};
  for (const u of ETERNITY_UPGRADES) eternityUpgrades[u.id] = 0;

  const transcendenceUpgrades = {};
  for (const u of TRANSCENDENCE_UPGRADES) transcendenceUpgrades[u.id] = 0;

  const incubators = {};
  for (const inc of INCUBATORS) {
    incubators[inc.id] = {
      tier: 1,
      progressSec: 0,
      harvestedPoints: 0,
      harvestCount: 0,
    };
  }

  return {
    version: SAVE_VERSION,
    universe: 1,
    u1Legacy: null,
    u2: null,
    u2Legacy: null,
    u3: null,
    u4: null,
    createdAt: now,
    lastTickAt: now,
    totalPlayTime: 0,
    runTime: 0,

    aether: 0,
    totalAetherRun: 0,
    totalAetherAll: 0,
    bestAetherRun: 0,

    tiers: FORGE_TIERS.map(() => ({ amount: 0, bought: 0 })),

    focus: {
      allocated: focusAllocated,
      levels: focusLevels,
      progress: focusProgress,
      bestLevels: focusBestLevels,
    },

    rift: {
      zone: 1,
      cell: 1,
      maxZoneRun: 0,
      maxZoneAll: 0,
      constructs: 0,
      constructHp: 0,
      enemyHp: BALANCE.enemyHpBase,
      enemyMaxHp: BALANCE.enemyHpBase,
      stance: 'balanced',
      sector: 'core',
      pendingSector: null,
      autoNebulaZone: 0,
      relicShards: 0,
      relicForgeLvl: 0,
      relicCombatLvl: 0,
      relicFocusLvl: 0,
      respawnTimer: 0,
      kills: 0,
      attackAccumulator: 0,
    },

    // Always store 36 cells (up to 6x6) + 3 saved circuit loadouts (Push / Idle / Harvest) + Thermal Flux
    grid: {
      cells: Array(36).fill(null),
      unlockedNodes: [],
      activeLoadout: 'push',
      thermalFlux: 0,
      loadouts: {
        push: Array(36).fill(null),
        idle: Array(36).fill(null),
        harvest: Array(36).fill(null),
      },
    },

    incubators,

    overdrive: {
      bankSeconds: 0,
      active: false,
    },

    collapse: {
      count: 0,
      shards: 0,
      totalShards: 0,
      perks,
      autoPerkMaxPct: 25,
      autoEnabled: {
        forge: true,
        construct: true,
        focus: true,
        relics: true,
        perks: true,
        convergence: true,
        eternity: true,
      },
    },

    challenges: {
      active: null,
      completed: completedChallenges,
    },

    convergence: {
      count: 0,
      chronons: 0,
      totalChronons: 0,
      autoConvergenceMaxPct: 100,
      upgrades: metaUpgrades,
    },

    eternity: {
      count: 0,
      essence: 0,
      totalEssence: 0,
      autoEternityMaxPct: 100,
      upgrades: eternityUpgrades,
      spireCleared: false,
    },

    transcendence: {
      count: 0,
      cores: 0,
      totalCores: 0,
      upgrades: transcendenceUpgrades,
      omegaCleared: false,
    },

    milestones: {
      focusUnlocked: false,
      riftUnlocked: false,
      gridUnlocked: false,
      collapseUnlocked: false,
      incubatorsUnlocked: false,
      convergenceUnlocked: false,
      eternityUnlocked: false,
      transcendenceUnlocked: false,
    },

    seenTutorials: {},

    settings: {
      notation: 'standard',
      buyMode: '1',
      autosaveSec: 10,
      graphMetric: 'prestige_hr',
      graphRateMode: 'hr',
      graphScale: 'auto',
      graphCompare: 'prev_best',
      graphLayer: 'auto',
      graphXAxis: 'time',
      u3ShowMaxedPerks: true,
      u4ShowMaxedPerks: true,
      u4SmartPerks: false,
    },

    telemetry: createInitialTelemetry(),

    log: [
      { t: 0, text: 'The Stellar Engine lies dormant. Gather Aether to ignite your first Spark Emitter.' },
    ],
  };
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function mergeWithDefaults(raw) {
  const base = createInitialState(raw?.createdAt || Date.now());
  if (!raw || typeof raw !== 'object') return base;

  // Migrate 9-cell (3x3) or 25-cell (5x5) grids cleanly into 36-cell (6x6) backing array
  const normalizeGridArray = (arr, fallback) => {
    const out = fallback.slice();
    if (!Array.isArray(arr)) return out;
    const len = Math.min(36, arr.length);
    for (let i = 0; i < len; i++) out[i] = arr[i];
    return out;
  };
  const mergedCells = normalizeGridArray(raw.grid?.cells, base.grid.cells);

  const mergedIncubators = {};
  for (const inc of INCUBATORS) {
    mergedIncubators[inc.id] = {
      ...base.incubators[inc.id],
      ...(raw.incubators?.[inc.id] || {}),
    };
  }

  return {
    ...base,
    ...raw,
    version: SAVE_VERSION,
    universe: raw.universe === 4 ? 4 : raw.universe === 3 ? 3 : raw.universe === 2 ? 2 : 1,
    u1Legacy: raw.u1Legacy && typeof raw.u1Legacy === 'object' ? { ...raw.u1Legacy } : null,
    u2: raw.u2 && typeof raw.u2 === 'object' ? mergeU2WithDefaults(raw.u2) : null,
    u2Legacy: raw.u2Legacy && typeof raw.u2Legacy === 'object' ? { ...raw.u2Legacy } : null,
    u3: raw.u3 && typeof raw.u3 === 'object' ? mergeU3WithDefaults(raw.u3) : null,
    u4: raw.u4 && typeof raw.u4 === 'object' ? mergeU4WithDefaults(raw.u4) : null,
    tiers: FORGE_TIERS.map((_, i) => ({
      amount: Number(raw.tiers?.[i]?.amount) || 0,
      bought: Number(raw.tiers?.[i]?.bought) || 0,
    })),
    focus: {
      allocated: { ...base.focus.allocated, ...(raw.focus?.allocated || {}) },
      levels: { ...base.focus.levels, ...(raw.focus?.levels || {}) },
      progress: { ...base.focus.progress, ...(raw.focus?.progress || {}) },
      bestLevels: { ...base.focus.bestLevels, ...(raw.focus?.bestLevels || {}) },
    },
    rift: { ...base.rift, ...(raw.rift || {}) },
    grid: {
      cells: mergedCells,
      unlockedNodes: Array.isArray(raw.grid?.unlockedNodes)
        ? [...new Set(raw.grid.unlockedNodes)]
        : [],
      activeLoadout: raw.grid?.activeLoadout || 'push',
      thermalFlux: Number(raw.grid?.thermalFlux) || 0,
      loadouts: {
        push: normalizeGridArray(raw.grid?.loadouts?.push, base.grid.loadouts.push),
        idle: normalizeGridArray(raw.grid?.loadouts?.idle, base.grid.loadouts.idle),
        harvest: normalizeGridArray(raw.grid?.loadouts?.harvest, base.grid.loadouts.harvest),
      },
    },
    incubators: mergedIncubators,
    overdrive: { ...base.overdrive, ...(raw.overdrive || {}) },
    collapse: {
      ...base.collapse,
      ...(raw.collapse || {}),
      autoPerkMaxPct: Math.min(
        100,
        Math.max(1, Math.round(Number(raw.collapse?.autoPerkMaxPct) || base.collapse.autoPerkMaxPct))
      ),
      perks: { ...base.collapse.perks, ...(raw.collapse?.perks || {}) },
      autoEnabled: { ...base.collapse.autoEnabled, ...(raw.collapse?.autoEnabled || {}) },
    },
    challenges: {
      active: raw.challenges?.active || null,
      completed: { ...base.challenges.completed, ...(raw.challenges?.completed || {}) },
    },
    convergence: {
      ...base.convergence,
      ...(raw.convergence || {}),
      autoConvergenceMaxPct: Math.min(
        100,
        Math.max(
          1,
          Math.round(Number(raw.convergence?.autoConvergenceMaxPct) || base.convergence.autoConvergenceMaxPct)
        )
      ),
      upgrades: { ...base.convergence.upgrades, ...(raw.convergence?.upgrades || {}) },
    },
    eternity: {
      ...base.eternity,
      ...(raw.eternity || {}),
      autoEternityMaxPct: Math.min(
        100,
        Math.max(
          1,
          Math.round(Number(raw.eternity?.autoEternityMaxPct) || base.eternity.autoEternityMaxPct)
        )
      ),
      upgrades: { ...base.eternity.upgrades, ...(raw.eternity?.upgrades || {}) },
    },
    transcendence: {
      ...base.transcendence,
      ...(raw.transcendence || {}),
      upgrades: { ...base.transcendence.upgrades, ...(raw.transcendence?.upgrades || {}) },
    },
    milestones: { ...base.milestones, ...(raw.milestones || {}) },
    seenTutorials: { ...base.seenTutorials, ...(raw.seenTutorials || {}) },
    settings: { ...base.settings, ...(raw.settings || {}) },
    telemetry: mergeTelemetryWithDefaults(raw.telemetry),
    log: Array.isArray(raw.log) ? raw.log.slice(0, 25) : base.log,
  };
}
