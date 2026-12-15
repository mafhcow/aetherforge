/**
 * Ordered, forward-only Save Migration Pipeline for Aetherforge.
 *
 * REQUIREMENT: Updates to Aetherforge MUST NEVER break pre-existing player saves.
 * Whenever game state schema changes structurally, increment SAVE_VERSION in
 * config.mjs and append a pure migration step here, plus add a frozen legacy
 * fixture test in test/engine.test.mjs.
 */

import { SAVE_VERSION } from './config.mjs';
import { mergeWithDefaults } from './state.mjs';

/**
 * Migration registry keyed by source version -> transforms state to version + 1.
 */
const MIGRATIONS = {
  // v1 -> v2: Expand 3x3 (9-cell) grid to 5x5 (25-cell) backing array, add loadouts, sectors, incubators, eternity
  1: (raw) => {
    const next = { ...raw, version: 2 };
    if (next.grid && Array.isArray(next.grid.cells) && next.grid.cells.length === 9) {
      const expanded = Array(25).fill(null);
      for (let i = 0; i < 9; i++) expanded[i] = next.grid.cells[i];
      next.grid = {
        ...next.grid,
        cells: expanded,
        activeLoadout: next.grid.activeLoadout || 'push',
        loadouts: {
          push: expanded.slice(),
          idle: Array(25).fill(null),
          harvest: Array(25).fill(null),
        },
      };
    }
    if (next.rift && !next.rift.sector) {
      next.rift = { ...next.rift, sector: 'core' };
    }
    return next;
  },

  // v2 -> v3: Add Thermal Flux transmutation counter on grid state
  2: (raw) => {
    const next = { ...raw, version: 3 };
    next.grid = {
      ...(next.grid || {}),
      thermalFlux: Number(next.grid?.thermalFlux) || 0,
    };
    return next;
  },

  // v3 -> v4: Expand 5x5 (25-cell) grids/loadouts to 6x6 (36-cell) backing arrays,
  // initialize Layer 4 Transcendence state & Auto-Relic toggle.
  3: (raw) => {
    const next = { ...raw, version: 4 };
    const expand36 = (arr) => {
      const out = Array(36).fill(null);
      if (Array.isArray(arr)) {
        for (let i = 0; i < Math.min(36, arr.length); i++) out[i] = arr[i];
      }
      return out;
    };
    if (next.grid) {
      next.grid = {
        ...next.grid,
        cells: expand36(next.grid.cells),
        loadouts: {
          push: expand36(next.grid.loadouts?.push),
          idle: expand36(next.grid.loadouts?.idle),
          harvest: expand36(next.grid.loadouts?.harvest),
        },
      };
    }
    if (!next.transcendence) {
      next.transcendence = {
        count: 0,
        cores: 0,
        totalCores: 0,
        upgrades: {},
        omegaCleared: false,
      };
    }
    next.milestones = {
      ...(next.milestones || {}),
      transcendenceUnlocked: Boolean(next.milestones?.transcendenceUnlocked),
    };
    if (next.collapse) {
      next.collapse = {
        ...next.collapse,
        autoEnabled: {
          forge: true,
          construct: true,
          focus: true,
          relics: true,
          ...(next.collapse.autoEnabled || {}),
        },
      };
    }
    return next;
  },

  // v4 -> v5: Add seenTutorials tracking map; mark already-unlocked milestones as seen
  // so returning players are not spammed with tutorial popups on upgrade.
  4: (raw) => {
    const next = { ...raw, version: 5 };
    const m = next.milestones || {};
    const seen = { ...(next.seenTutorials || {}) };
    const milestoneToTutorial = [
      ['focusUnlocked', 'focus'],
      ['riftUnlocked', 'rift'],
      ['gridUnlocked', 'grid'],
      ['collapseUnlocked', 'collapse'],
      ['incubatorsUnlocked', 'incubators'],
      ['convergenceUnlocked', 'convergence'],
      ['eternityUnlocked', 'eternity'],
      ['transcendenceUnlocked', 'transcendence'],
    ];
    for (const [mKey, tKey] of milestoneToTutorial) {
      if (m[mKey] && !(tKey in seen)) {
        seen[tKey] = true;
      }
    }
    next.seenTutorials = seen;
    return next;
  },

  // v5 -> v6: Add Universe II schema fields (universe, u1Legacy, u2); existing U1 saves default to universe: 1 untouched.
  5: (raw) => {
    return {
      ...raw,
      version: 6,
      universe: raw.universe === 2 ? 2 : 1,
      u1Legacy: raw.u1Legacy || null,
      u2: raw.u2 || null,
    };
  },

  // v6 -> v7: Add Sovereign Expanse schema fields (u2Legacy, u3); existing v6 saves stay in universe 1 or 2 untouched.
  6: (raw) => {
    return {
      ...raw,
      version: 7,
      universe: raw.universe === 3 ? 3 : raw.universe === 2 ? 2 : 1,
      u2Legacy: raw.u2Legacy || null,
      u3: raw.u3 || null,
    };
  },
};

/**
 * Migrates any legacy save object (v1..SAVE_VERSION) forward to the latest schema
 * and safely merges with current defaults so no missing field can ever crash the game.
 */
export function migrateSaveState(raw) {
  if (!raw || typeof raw !== 'object') {
    return mergeWithDefaults(null);
  }

  let current = { ...raw };
  let ver = Number.isInteger(current.version) && current.version >= 1 ? current.version : 1;

  while (ver < SAVE_VERSION) {
    const step = MIGRATIONS[ver];
    if (typeof step === 'function') {
      current = step(current);
    }
    ver += 1;
    current.version = ver;
  }

  return mergeWithDefaults(current);
}
