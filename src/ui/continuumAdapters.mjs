/**
 * Continuum Adapter Registry — single dispatch table for all shared UI & engine
 * actions across the First Continuum (1), Shattered Continuum (2), and
 * The Sovereign Expanse (3).
 *
 * Prevents `isU2() ? u2 : u1` fallthrough regressions when adding or updating
 * Continua by enforcing an explicit adapter contract with fail-loud validation.
 */

import { CHALLENGES } from '../engine/config.mjs';
import { bnAdd } from '../engine/bignum.mjs';
import { U2_CHALLENGES } from '../engine/u2Config.mjs';
import { U3_BALANCE, U3_TRIALS } from '../engine/u3Config.mjs';
import { U4_BALANCE, U4_CHALLENGES } from '../engine/u4Config.mjs';
import {
  clickAether,
  buyTier,
  buyMaxTiers,
  buildConstructs,
  setStance,
  setSector,
  setAutoNebulaZone,
  toggleOverdrive,
  placeGridNode,
  swapGridCells,
  clearGrid,
  saveGridLoadout,
  loadGridLoadout,
  getGridDimension,
  encodeGridBlueprint,
  importGridBlueprint,
  startChallenge,
  abandonChallenge,
  // Shattered Continuum (2)
  clickU2Aether,
  buyU2Tier,
  buyMaxU2Tiers,
  buildU2Constructs,
  setU2Stance,
  setU2Sector,
  setU2AutoNebulaZone,
  toggleU2Overdrive,
  placeU2GridNode,
  swapU2GridCells,
  clearU2Grid,
  saveU2GridLoadout,
  loadU2GridLoadout,
  getU2GridDimension,
  encodeU2GridBlueprint,
  importU2GridBlueprint,
  startU2Challenge,
  abandonU2Challenge,
} from '../engine/engine.mjs';
import {
  getU3GridDimension,
  placeU3GridNode,
  swapU3GridCells,
  clearU3Grid,
  saveU3GridLoadout,
  loadU3GridLoadout,
  encodeU3GridBlueprint,
  importU3GridBlueprint,
} from '../engine/u3Grid.mjs';
import {
  computeU3Multipliers,
  buyU3Tier,
  buyMaxU3Tiers,
  buildU3Constructs,
  setU3Stance,
  setU3Sector,
  setU3AutoNebulaZone,
  toggleU3Overdrive,
  startU3Trial,
  abandonU3Trial,
} from '../engine/u3Engine.mjs';
import {
  renderHeader,
  renderAutomationStrip,
  renderTabs,
  renderForge,
  renderFocus,
  renderRift,
  renderIncubators,
  renderGrid,
  invalidateGridSynergy,
  renderCollapse,
  renderConvergence,
  renderEternity,
  renderTranscendence,
  renderStats,
  renderStatsAnalytics,
  renderCombatBreakdown,
  resetU1DomCaches,
} from './renderers.mjs';
import {
  renderU2Header,
  renderU2AutomationStrip,
  renderU2Tabs,
  renderU2Forge,
  renderU2Focus,
  renderU2Rift,
  renderU2Sentinel,
  renderU2Grid,
  invalidateU2GridSynergy,
  renderU2Void,
  renderU2Fracture,
  renderU2Reckoning,
  renderU2Stats,
  renderU2CombatBreakdown,
  resetU2DomCaches,
} from './u2Renderers.mjs';
import {
  renderU3Header,
  renderU3AutomationStrip,
  renderU3Tabs,
  renderU3Forge,
  renderU3Rift,
  renderU3Warden,
  renderU3Grid,
  invalidateU3GridSynergy,
  renderU3Ascension,
  renderU3Stats,
  renderU3CombatBreakdown,
  resetU3DomCache,
} from './u3Renderers.mjs';
import {
  getU4GridDimension,
  placeU4GridNode,
  swapU4GridCells,
  clearU4Grid,
  saveU4GridLoadout,
  loadU4GridLoadout,
  encodeU4GridBlueprint,
  importU4GridBlueprint,
} from '../engine/u4Grid.mjs';
import {
  computeU4Multipliers,
  buyU4Tier,
  buyMaxU4Tiers,
  buildU4Constructs,
  setU4Stance,
  setU4Sector,
  setU4AutoNebulaZone,
  toggleU4Overdrive,
  startU4Challenge,
  abandonU4Challenge,
} from '../engine/u4Engine.mjs';
import {
  renderU4Header,
  renderU4AutomationStrip,
  renderU4Tabs,
  renderU4Forge,
  renderU4Rift,
  renderU4Warden,
  renderU4Grid,
  invalidateU4GridSynergy,
  renderU4Realignment,
  renderU4Stats,
  renderU4CombatBreakdown,
  resetU4DomCache,
} from './u4Renderers.mjs';

export const ADAPTER_REQUIRED_KEYS = Object.freeze([
  // Forge
  'condenseAether',
  'buyTier',
  'buyTierMax',
  'buyAllTiers',
  // Rift
  'buildConstruct',
  'setStance',
  'setSector',
  'getRiftZone',
  'setAutoNebulaZone',
  'activateOverdrive',
  // Grid
  'getGridDimension',
  'getGridCells',
  'placeGridNode',
  'swapGridCells',
  'clearGrid',
  'saveGridLoadout',
  'loadGridLoadout',
  'encodeGridBlueprint',
  'importGridBlueprint',
  'invalidateGridSynergy',
  // Challenges / Trials
  'startChallenge',
  'abandonChallenge',
  'getChallengeById',
  // Rendering
  'renderHeader',
  'renderAutomationStrip',
  'renderTabs',
  'renderForge',
  'renderRift',
  'renderGrid',
  'renderPrestige',
  'renderStats',
  'renderCombatBreakdown',
  'resetDomCache',
  // Hotkeys
  'getTabHotkeys',
]);

function validateAdapter(universeKey, adapter) {
  if (!adapter || typeof adapter !== 'object') {
    throw new Error(`Missing Continuum adapter for universe=${String(universeKey)}`);
  }
  for (const key of ADAPTER_REQUIRED_KEYS) {
    if (typeof adapter[key] !== 'function') {
      throw new Error(`Continuum adapter [${universeKey}] is missing required function "${key}"`);
    }
  }
  return Object.freeze(adapter);
}

export const CONTINUUM_ADAPTERS = Object.freeze({
  1: validateAdapter(1, {
    // Forge
    condenseAether: (state) => clickAether(state),
    buyTier: (state, tierId, buyMode) => buyTier(state, tierId, buyMode),
    buyTierMax: (state, tierId) => buyTier(state, tierId, 'max'),
    buyAllTiers: (state) => buyMaxTiers(state),

    // Rift
    buildConstruct: (state, mode) => buildConstructs(state, mode),
    setStance: (state, stanceId) => setStance(state, stanceId),
    setSector: (state, sectorId) => setSector(state, sectorId),
    getRiftZone: (state) => state.rift.zone,
    setAutoNebulaZone: (state, zone) => setAutoNebulaZone(state, zone),
    activateOverdrive: (state) => toggleOverdrive(state),

    // Grid
    getGridDimension: (state) => getGridDimension(state),
    getGridCells: (state) => state.grid.cells,
    placeGridNode: (state, idx, nodeId) => placeGridNode(state, idx, nodeId),
    swapGridCells: (state, fromIdx, toIdx) => swapGridCells(state, fromIdx, toIdx),
    clearGrid: (state) => clearGrid(state),
    saveGridLoadout: (state, slot) => saveGridLoadout(state, slot),
    loadGridLoadout: (state, slot) => loadGridLoadout(state, slot),
    encodeGridBlueprint: (state) => encodeGridBlueprint(state.grid.cells, getGridDimension(state)),
    importGridBlueprint: (state, raw) => importGridBlueprint(state, raw),
    invalidateGridSynergy: () => invalidateGridSynergy(),

    // Challenges / Trials
    startChallenge: (state, id) => startChallenge(state, id),
    abandonChallenge: (state) => abandonChallenge(state),
    getChallengeById: (id) => CHALLENGES.find((c) => c.id === id) || null,

    // Rendering
    renderHeader: (state, ctx) => renderHeader(state, ctx),
    renderAutomationStrip: (state) => renderAutomationStrip(state),
    renderTabs: (state, activeTab, subTabs) => renderTabs(state, activeTab, subTabs),
    renderForge: (state) => {
      renderForge(state);
      renderFocus(state);
    },
    renderRift: (state, ctx = {}) => {
      if (ctx.riftSubTab === 'incubators') renderIncubators(state);
      else renderRift(state);
    },
    renderGrid: (state, selectedNodeId, hoveredGridCell) => renderGrid(state, selectedNodeId, hoveredGridCell),
    renderPrestige: (state, ctx = {}) => {
      if (ctx.prestigeSubTab === 'collapse') renderCollapse(state);
      else if (ctx.prestigeSubTab === 'convergence') renderConvergence(state);
      else if (ctx.prestigeSubTab === 'eternity') renderEternity(state);
      else if (ctx.prestigeSubTab === 'transcendence') renderTranscendence(state);
    },
    renderStats: (state) => {
      renderStats(state);
      renderStatsAnalytics(state);
    },
    renderCombatBreakdown: (state) => renderCombatBreakdown(state),
    resetDomCache: () => resetU1DomCaches(),

    // Hotkeys
    getTabHotkeys: () => ['forge', 'rift', 'grid', 'prestige', 'stats'],
  }),

  2: validateAdapter(2, {
    // Forge
    condenseAether: (state) => clickU2Aether(state),
    buyTier: (state, tierId, buyMode) => buyU2Tier(state, tierId, buyMode),
    buyTierMax: (state, tierId) => buyU2Tier(state, tierId, 'max'),
    buyAllTiers: (state) => buyMaxU2Tiers(state),

    // Rift
    buildConstruct: (state, mode) => buildU2Constructs(state, mode),
    setStance: (state, stanceId) => setU2Stance(state, stanceId),
    setSector: (state, sectorId) => setU2Sector(state, sectorId),
    getRiftZone: (state) => state.u2.rift.zone,
    setAutoNebulaZone: (state, zone) => setU2AutoNebulaZone(state, zone),
    activateOverdrive: (state) => toggleU2Overdrive(state),

    // Grid
    getGridDimension: (state) => getU2GridDimension(state),
    getGridCells: (state) => state.u2.grid.cells,
    placeGridNode: (state, idx, nodeId) => placeU2GridNode(state, idx, nodeId),
    swapGridCells: (state, fromIdx, toIdx) => swapU2GridCells(state, fromIdx, toIdx),
    clearGrid: (state) => clearU2Grid(state),
    saveGridLoadout: (state, slot) => saveU2GridLoadout(state, slot),
    loadGridLoadout: (state, slot) => loadU2GridLoadout(state, slot),
    encodeGridBlueprint: (state) => encodeU2GridBlueprint(state.u2.grid.cells, getU2GridDimension(state)),
    importGridBlueprint: (state, raw) => importU2GridBlueprint(state, raw),
    invalidateGridSynergy: () => invalidateU2GridSynergy(),

    // Challenges / Trials
    startChallenge: (state, id) => startU2Challenge(state, id),
    abandonChallenge: (state) => abandonU2Challenge(state),
    getChallengeById: (id) => U2_CHALLENGES.find((c) => c.id === id) || null,

    // Rendering
    renderHeader: (state, ctx) => renderU2Header(state, ctx),
    renderAutomationStrip: (state) => renderU2AutomationStrip(state),
    renderTabs: (state, activeTab, subTabs) => renderU2Tabs(state, activeTab, subTabs),
    renderForge: (state) => {
      renderU2Forge(state);
      renderU2Focus(state);
    },
    renderRift: (state, ctx = {}) => {
      if (ctx.riftSubTab === 'sentinel') renderU2Sentinel(state);
      else renderU2Rift(state);
    },
    renderGrid: (state, selectedNodeId, hoveredGridCell) => renderU2Grid(state, selectedNodeId, hoveredGridCell),
    renderPrestige: (state, ctx = {}) => {
      if (ctx.prestigeSubTab === 'u2_void') renderU2Void(state);
      else if (ctx.prestigeSubTab === 'u2_fracture') renderU2Fracture(state);
      else if (ctx.prestigeSubTab === 'u2_reckoning') renderU2Reckoning(state);
    },
    renderStats: (state) => {
      renderU2Stats(state);
      renderStatsAnalytics(state);
    },
    renderCombatBreakdown: (state) => renderU2CombatBreakdown(state),
    resetDomCache: () => resetU2DomCaches(),

    // Hotkeys
    getTabHotkeys: () => ['forge', 'rift', 'grid', 'prestige', 'stats'],
  }),

  3: validateAdapter(3, {
    // Forge
    condenseAether: (state) => {
      const m = computeU3Multipliers(state);
      const gain = U3_BALANCE.baseClickAether * (m?.forgeMult || 1);
      state.u3.aether = bnAdd(state.u3.aether, gain);
      state.u3.totalAetherRun = bnAdd(state.u3.totalAetherRun, gain);
      state.u3.totalAetherAll = bnAdd(state.u3.totalAetherAll, gain);
      return gain;
    },
    buyTier: (state, tierId, buyMode) => buyU3Tier(state, tierId, buyMode),
    buyTierMax: (state, tierId) => buyU3Tier(state, tierId, 'max'),
    buyAllTiers: (state) => buyMaxU3Tiers(state),

    // Rift
    buildConstruct: (state, mode) => buildU3Constructs(state, mode),
    setStance: (state, stanceId) => setU3Stance(state, stanceId),
    setSector: (state, sectorId) => setU3Sector(state, sectorId),
    getRiftZone: (state) => state.u3.rift.zone,
    setAutoNebulaZone: (state, zone) => setU3AutoNebulaZone(state, zone),
    activateOverdrive: (state) => toggleU3Overdrive(state),

    // Grid
    getGridDimension: (state) => getU3GridDimension(state),
    getGridCells: (state) => state.u3.grid.cells,
    placeGridNode: (state, idx, nodeId) => placeU3GridNode(state, idx, nodeId),
    swapGridCells: (state, fromIdx, toIdx) => swapU3GridCells(state, fromIdx, toIdx),
    clearGrid: (state) => clearU3Grid(state),
    saveGridLoadout: (state, slot) => saveU3GridLoadout(state, slot),
    loadGridLoadout: (state, slot) => loadU3GridLoadout(state, slot),
    encodeGridBlueprint: (state) => encodeU3GridBlueprint(state),
    importGridBlueprint: (state, raw) => importU3GridBlueprint(state, raw),
    invalidateGridSynergy: () => invalidateU3GridSynergy(),

    // Challenges / Trials
    startChallenge: (state, id) => startU3Trial(state, id),
    abandonChallenge: (state) => abandonU3Trial(state),
    getChallengeById: (id) => U3_TRIALS.find((t) => t.id === id) || null,

    // Rendering
    renderHeader: (state, ctx = {}) =>
      renderU3Header(state, ctx.lastSaveAt, ctx.lastSaveStorage, ctx.saveClash),
    renderAutomationStrip: (state) => renderU3AutomationStrip(state),
    renderTabs: (state, activeTab) => renderU3Tabs(state, activeTab),
    renderForge: (state) => renderU3Forge(state, state.settings?.buyMode || '1'),
    renderRift: (state, ctx = {}) => {
      if (ctx.riftSubTab === 'warden') renderU3Warden(state);
      else renderU3Rift(state);
    },
    renderGrid: (state, selectedNodeId, hoveredGridCell) => renderU3Grid(state, selectedNodeId, hoveredGridCell),
    renderPrestige: (state, ctx = {}) => renderU3Ascension(state, Boolean(ctx.u3ShowMaxedPerks)),
    renderStats: (state) => renderU3Stats(state),
    renderCombatBreakdown: (state) => renderU3CombatBreakdown(state),
    resetDomCache: () => resetU3DomCache(),

    // Hotkeys
    getTabHotkeys: () => ['forge', 'rift', 'grid', 'conduit', 'astrolabe', 'prestige', 'stats'],
  }),

  4: validateAdapter(4, {
    // Forge
    condenseAether: (state) => {
      const m = computeU4Multipliers(state);
      const gain = (U4_BALANCE.baseClickAether || 5) * (m?.forgeMult || 1);
      state.u4.aether += gain;
      state.u4.totalAetherRun += gain;
      state.u4.totalAetherAll += gain;
      return gain;
    },
    buyTier: (state, tierId, buyMode) => buyU4Tier(state, tierId, buyMode),
    buyTierMax: (state, tierId) => buyU4Tier(state, tierId, 'max'),
    buyAllTiers: (state) => buyMaxU4Tiers(state),

    // Rift
    buildConstruct: (state, mode) => buildU4Constructs(state, mode),
    setStance: (state, stanceId) => setU4Stance(state, stanceId),
    setSector: (state, sectorId) => setU4Sector(state, sectorId),
    getRiftZone: (state) => state.u4.rift.zone,
    setAutoNebulaZone: (state, zone) => setU4AutoNebulaZone(state, zone),
    activateOverdrive: (state) => toggleU4Overdrive(state),

    // Grid
    getGridDimension: (state) => getU4GridDimension(state.u4),
    getGridCells: (state) => state.u4.grid.cells,
    placeGridNode: (state, idx, nodeId) => placeU4GridNode(state, idx, nodeId),
    swapGridCells: (state, fromIdx, toIdx) => swapU4GridCells(state, fromIdx, toIdx),
    clearGrid: (state) => clearU4Grid(state),
    saveGridLoadout: (state, slot) => saveU4GridLoadout(state, slot),
    loadGridLoadout: (state, slot) => loadU4GridLoadout(state, slot),
    encodeGridBlueprint: (state) => encodeU4GridBlueprint(state.u4),
    importGridBlueprint: (state, raw) => importU4GridBlueprint(state, raw),
    invalidateGridSynergy: () => invalidateU4GridSynergy(),

    // Challenges / Trials
    startChallenge: (state, id) => startU4Challenge(state, id),
    abandonChallenge: (state) => abandonU4Challenge(state),
    getChallengeById: (id) => U4_CHALLENGES.find((c) => c.id === id) || null,

    // Rendering
    renderHeader: (state, ctx) => renderU4Header(state, ctx),
    renderAutomationStrip: (state) => renderU4AutomationStrip(state),
    renderTabs: (state, activeTab) => renderU4Tabs(state, activeTab),
    renderForge: (state) => renderU4Forge(state, state.settings?.buyMode || '1'),
    renderRift: (state, ctx = {}) => {
      if (ctx.riftSubTab === 'u4_warden') renderU4Warden(state);
      else renderU4Rift(state);
    },
    renderGrid: (state, selectedNodeId, hoveredGridCell) => renderU4Grid(state, selectedNodeId, hoveredGridCell),
    renderPrestige: (state, ctx = {}) => renderU4Realignment(state, Boolean(ctx.u4ShowMaxedPerks), Boolean(ctx.u4SmartPerks)),
    renderStats: (state) => renderU4Stats(state),
    renderCombatBreakdown: (state) => renderU4CombatBreakdown(state),
    resetDomCache: () => resetU4DomCache(),

    // Hotkeys
    getTabHotkeys: () => ['forge', 'rift', 'grid', 'manifold', 'vault', 'prestige', 'stats'],
  }),
});

/**
 * Returns the validated Continuum adapter for `state.universe`.
 * Throws loudly if `state.universe` is unknown or any required key is missing.
 */
export function getContinuumAdapter(state) {
  const universe = state?.universe ?? 1;
  const adapter = CONTINUUM_ADAPTERS[universe];
  if (!adapter) {
    throw new Error(`Unknown Continuum universe: ${String(universe)}`);
  }
  for (const key of ADAPTER_REQUIRED_KEYS) {
    if (typeof adapter[key] !== 'function') {
      throw new Error(`Continuum adapter [${universe}] missing required key "${key}"`);
    }
  }
  return adapter;
}
