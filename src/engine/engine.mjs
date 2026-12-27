/**
 * Core deterministic simulation loop, Forge/Focus/Grid/Overdrive actions,
 * and public facade re-exporting all domain engine modules.
 */

import {
  BALANCE,
  FORGE_TIERS,
  FOCUS_CHANNELS,
  GRID_NODES,
  COLLAPSE_PERKS,
  CONVERGENCE_UPGRADES,
  ETERNITY_UPGRADES,
} from './config.mjs';
import { createInitialState } from './state.mjs';
import {
  countPlacedNode,
  getGridDimension,
  getMaxCopiesPerNode,
  remapGridCells,
  encodeGridBlueprint,
  importGridBlueprint,
} from './grid.mjs';
import {
  isIncubatorUnlocked,
  getIncubatorTierCost,
  getIncubatorMaturity,
  getIncubatorYield,
  getIncubatorEffects,
  harvestIncubator,
  harvestAllReadyIncubators,
  upgradeIncubatorTier,
  stepIncubators,
} from './incubators.mjs';
import {
  computeMultipliers,
  isTierUnlocked,
  getTierCost,
  getTierBulkCost,
  getTierProduction,
  getClickAether,
  getMaxFocus,
  getAllocatedFocusTotal,
  getUnassignedFocus,
  getFocusChannelCost,
  getStance,
} from './multipliers.mjs';
import {
  getConstructCost,
  getConstructStats,
  getEnemyStats,
  getRelicDropBreakdown,
  getRelicUpgradeCost,
  getSector,
  setSector,
  setAutoNebulaZone,
  buildConstructs,
  setStance,
  buyRelicUpgrade,
  stepRiftCombat,
} from './rift.mjs';
import {
  addLog,
  getPerkCost,
  getMetaUpgradeCost,
  getEternityUpgradeCost,
  getTranscendenceUpgradeCost,
  hasEternityMilestone,
  hasTranscendenceMilestone,
  getCurrentPhase as getU1CurrentPhase,
  canCollapse,
  getCollapseReward,
  canConverge,
  getConvergenceReward,
  canEternity,
  getEternityReward,
  canTranscend,
  getTranscendenceReward,
  doCollapse,
  buyPerk,
  startChallenge,
  abandonChallenge,
  doConverge,
  buyMetaUpgrade,
  doEternity,
  buyEternityUpgrade,
  doTranscend,
  buyTranscendenceUpgrade,
} from './prestige.mjs';
import {
  getU2GridDimension,
  getU2NodeMaxCopies,
  countPlacedU2Node,
  placeU2GridNode,
  swapU2GridCells,
  clearU2Grid,
  saveU2GridLoadout,
  loadU2GridLoadout,
  remapU2GridCells,
  remapU2StateGrid,
  evaluateU2Grid,
  encodeU2GridBlueprint,
  importU2GridBlueprint,
} from './u2Grid.mjs';
import {
  createInitialU2State,
  canEnterUniverse2,
  enterUniverse2,
  getU2Phase,
  hasU2VoidMilestone,
  hasU2PrismMilestone,
  hasU2PearlMilestone,
  getU2TotalArmamentLevels,
  getU2ChassisEvolution,
  getU2SentinelXpRequired,
  hasU2SentinelMilestone,
  getU2SentinelEffects,
  getU2SentinelBossXp,
  getU2MaxFocus,
  getU2AllocatedFocusTotal,
  getU2UnassignedFocus,
  computeU2Multipliers,
  isU2TierUnlocked,
  getU2TierCost,
  getU2TierBulkCost,
  getU2TierProduction,
  getU2ClickAether,
  clickU2Aether,
  buyU2Tier,
  buyMaxU2Tiers,
  getU2ArmamentCost,
  buyU2Armament,
  isU2ModulatorsUnlocked,
  getU2ModulatorCost,
  buyU2Modulator,
  allocateU2Focus,
  clearAllU2Focus,
  balanceAllU2Focus,
  getU2ConstructCost,
  getU2BossArchetype,
  setU2SentinelStance,
  setU2AutoArmamentMode,
  getU2ConstructStats,
  getU2EnemyStats,
  getU2DropBreakdown,
  buildU2Constructs,
  setU2Stance,
  setU2Sector,
  setU2AutoNebulaZone,
  getU2RelicUpgradeCost,
  buyU2RelicUpgrade,
  getU2VoidUpgradeCost,
  getU2PrismUpgradeCost,
  getU2PearlUpgradeCost,
  canVoidCollapse,
  getVoidCollapseReward,
  canAstralFracture,
  getAstralFractureReward,
  canReckoning,
  getReckoningReward,
  doVoidCollapse,
  buyU2VoidUpgrade,
  doAstralFracture,
  buyU2PrismUpgrade,
  doReckoning,
  buyU2PearlUpgrade,
  setU2AutoVoidMaxPct,
  setU2AutoPrismMaxPct,
  setU2AutoPearlMaxPct,
  startU2Challenge,
  abandonU2Challenge,
  toggleU2Overdrive,
  tickU2,
  applyU2OfflineProgress,
} from './u2Engine.mjs';
import {
  createInitialU3State,
  tickU3,
  applyU3OfflineProgress,
} from './u3Engine.mjs';
import {
  createInitialU4State,
  tickU4,
  applyU4OfflineProgress,
} from './u4Engine.mjs';
export * from './bignum.mjs';
export * from './u3Grid.mjs';
export * from './u3Conduit.mjs';
export * from './u3Astrolabe.mjs';
export * from './u3Engine.mjs';
export * from './u4Grid.mjs';
export * from './u4Manifold.mjs';
export * from './u4Vault.mjs';
export * from './u4Engine.mjs';
import {
  TELEMETRY_MAX_CYCLE_POINTS,
  TELEMETRY_MAX_PAST_CYCLES,
  TELEMETRY_LAYERS,
  getLayerIndex,
  getLayerMeta,
  getXpLayerMeta,
  createInitialTelemetry,
  mergeTelemetryWithDefaults,
  resetRunTelemetry,
  tickTelemetryCycles,
  recordZoneClear,
  recordPrestigeRun,
  extractCycleSeries,
  chooseAxisScale,
} from './telemetry.mjs';

export function getUnlockedTelemetryLayers(state) {
  if (!state) return [TELEMETRY_LAYERS[1][0]];
  if (state.universe === 4 && state.u4) {
    return [TELEMETRY_LAYERS[4][0]];
  }
  if (state.universe === 3 && state.u3) {
    return [TELEMETRY_LAYERS[3][0]];
  }
  if (state.universe === 2 && state.u2) {
    const u2 = state.u2;
    const z = u2.rift?.maxZoneAll || 0;
    const out = [TELEMETRY_LAYERS[2][0]];
    if ((u2.fracture?.count || 0) > 0 || (u2.reckoning?.count || 0) > 0 || z >= 45) {
      out.push(TELEMETRY_LAYERS[2][1]);
    }
    if ((u2.reckoning?.count || 0) > 0 || z >= 110) {
      out.push(TELEMETRY_LAYERS[2][2]);
    }
    return out;
  }
  const z = state.rift?.maxZoneAll || 0;
  const out = [TELEMETRY_LAYERS[1][0]];
  if (
    (state.convergence?.count || 0) > 0 ||
    (state.eternity?.count || 0) > 0 ||
    (state.transcendence?.count || 0) > 0 ||
    z >= 25
  ) {
    out.push(TELEMETRY_LAYERS[1][1]);
  }
  if ((state.eternity?.count || 0) > 0 || (state.transcendence?.count || 0) > 0 || z >= 68) {
    out.push(TELEMETRY_LAYERS[1][2]);
  }
  if ((state.transcendence?.count || 0) > 0 || z >= 100) {
    out.push(TELEMETRY_LAYERS[1][3]);
  }
  return out;
}

export function getPrestigeMetricForLayer(state, layerKey = 'auto') {
  if (!state) return { layer: 'shards', label: 'Singularity Shards', pending: 0, perHr: 0 };
  if (!layerKey || layerKey === 'auto') {
    const unlocked = getUnlockedTelemetryLayers(state);
    layerKey = unlocked[unlocked.length - 1].key;
  }
  if (state.universe === 4 && state.u4) {
    const runHrs = Math.max(10 / 3600, (state.u4.runTime || 0) / 3600);
    const p = state.u4.realignment?.bankedShards || 0;
    return { layer: 'axiom_shards', label: 'Axiom Shards', pending: p, perHr: p / runHrs };
  }
  if (state.universe === 3 && state.u3) {
    const runHrs = Math.max(10 / 3600, (state.u3.runTime || 0) / 3600);
    const p = state.u3.ascension?.bankedEchoes || 0;
    return { layer: 'echoes', label: 'Sovereign Echoes', pending: p, perHr: p / runHrs };
  }
  if (state.universe === 2 && state.u2) {
    const runHrs = Math.max(10 / 3600, (state.u2.runTime || 0) / 3600);
    if (layerKey === 'pearls') {
      const p = getReckoningReward(state);
      return { layer: 'pearls', label: 'Entropy Pearls', pending: p, perHr: p / runHrs };
    }
    if (layerKey === 'prisms') {
      const p = getAstralFractureReward(state);
      return { layer: 'prisms', label: 'Astral Prisms', pending: p, perHr: p / runHrs };
    }
    const p = getVoidCollapseReward(state);
    return { layer: 'void_shards', label: 'Void Shards', pending: p, perHr: p / runHrs };
  }
  const runHrs = Math.max(10 / 3600, (state.runTime || 0) / 3600);
  if (layerKey === 'cores') {
    const p = getTranscendenceReward(state);
    return { layer: 'cores', label: 'Cosmic Cores', pending: p, perHr: p / runHrs };
  }
  if (layerKey === 'essence') {
    const p = getEternityReward(state);
    return { layer: 'essence', label: 'Eternity Essence', pending: p, perHr: p / runHrs };
  }
  if (layerKey === 'chronons') {
    const p = getConvergenceReward(state);
    return { layer: 'chronons', label: 'Chronons', pending: p, perHr: p / runHrs };
  }
  const p = getCollapseReward(state);
  return { layer: 'shards', label: 'Singularity Shards', pending: p, perHr: p / runHrs };
}

export function getCycleMetricForLayer(state, layerKey = 'auto') {
  const u = state?.universe === 4 ? 4 : state?.universe === 3 ? 3 : state?.universe === 2 ? 2 : 1;
  const unlocked = getUnlockedTelemetryLayers(state);
  const resolvedKey =
    layerKey && layerKey !== 'auto' && unlocked.some((l) => l.key === layerKey)
      ? layerKey
      : unlocked[unlocked.length - 1].key;
  const meta = getLayerMeta(u, resolvedKey);
  const base = getPrestigeMetricForLayer(state, resolvedKey);
  const cyc = state?.telemetry?.currentCycles?.[resolvedKey] || null;
  const pastCycles = Array.isArray(state?.telemetry?.pastCycles?.[resolvedKey])
    ? state.telemetry.pastCycles[resolvedKey]
    : [];
  const fallbackRunSec =
    u === 4 ? state?.u4?.runTime || 0 : u === 3 ? state?.u3?.runTime || 0 : u === 2 ? state?.u2?.runTime || 0 : state?.runTime || 0;
  const cycleSec = Math.max(0, Number(cyc?.cycleSec) || fallbackRunSec);
  const subCount = Math.max(0, Number(cyc?.subCount) || 0);
  const maxZone = Math.max(0, Number(cyc?.maxZone) || 0);
  const perHr = base.pending > 0 ? base.pending / Math.max(10 / 3600, cycleSec / 3600) : 0;
  const peakPerHr = Math.max(Number(cyc?.peakPerHr) || 0, perHr);
  return {
    layer: meta.key,
    label: meta.label,
    shortLabel: meta.shortLabel,
    subLabel: meta.subLabel,
    subSingular: meta.subSingular,
    stepMetricLabel: meta.stepMetricLabel,
    tierIndex: meta.tierIndex,
    isLayer1: meta.tierIndex === 0,
    pending: base.pending,
    cycleSec,
    subCount,
    maxZone,
    perHr,
    peakPerHr,
    currentCycle: cyc,
    pastCycles,
  };
}

export function getXpCycleMetric(state) {
  const u = state?.universe === 4 ? 4 : state?.universe === 3 ? 3 : state?.universe === 2 ? 2 : 1;
  const meta = getXpLayerMeta(u);
  if (!meta) return null;
  const cyc = state?.telemetry?.currentCycles?.[meta.key] || null;
  const pastCycles = Array.isArray(state?.telemetry?.pastCycles?.[meta.key])
    ? state.telemetry.pastCycles[meta.key]
    : [];
  const fallbackRunSec =
    u === 4 ? state?.u4?.runTime || 0 : u === 3 ? state?.u3?.runTime || 0 : state?.u2?.runTime || 0;
  const cycleSec = Math.max(0, Number(cyc?.cycleSec) || fallbackRunSec);
  const subCount = Math.max(0, Number(cyc?.subCount) || 0);
  const maxZone = Math.max(0, Number(cyc?.maxZone) || 0);
  const runXp =
    u === 4
      ? Math.max(0, Number(state?.u4?.warden?.runXp) || 0)
      : u === 3
      ? Math.max(0, Number(state?.u3?.warden?.runXp) || 0)
      : Math.max(0, Number(state?.u2?.sentinel?.runXp) || 0);
  const perHr = runXp > 0 ? runXp / Math.max(10 / 3600, cycleSec / 3600) : 0;
  const peakPerHr = Math.max(Number(cyc?.peakPerHr) || 0, perHr);
  return {
    layer: meta.key,
    label: meta.label,
    shortLabel: meta.shortLabel,
    subLabel: meta.subLabel,
    subSingular: meta.subSingular,
    stepMetricLabel: meta.stepMetricLabel,
    tierIndex: 0,
    isLayer1: true,
    pending: runXp,
    cycleSec,
    subCount,
    maxZone,
    perHr,
    peakPerHr,
    currentCycle: cyc,
    pastCycles,
  };
}

export function getActivePrestigeMetric(state) {
  if (!state) return { layer: 'shards', label: 'Singularity Shards', pending: 0, perHr: 0 };
  if (state.universe === 2 && state.u2) {
    const u2 = state.u2;
    const runHrs = Math.max(10 / 3600, (u2.runTime || 0) / 3600);
    const pearls = getReckoningReward(state);
    if (pearls > 0) {
      return { layer: 'pearls', label: 'Entropy Pearls', pending: pearls, perHr: pearls / runHrs };
    }
    const prisms = getAstralFractureReward(state);
    if (prisms > 0) {
      return { layer: 'prisms', label: 'Astral Prisms', pending: prisms, perHr: prisms / runHrs };
    }
    const vShards = getVoidCollapseReward(state);
    if (vShards > 0) {
      return { layer: 'void_shards', label: 'Void Shards', pending: vShards, perHr: vShards / runHrs };
    }
    const z = u2.rift?.maxZoneAll || 0;
    if ((u2.reckoning?.count || 0) > 0 || z >= 110) {
      return { layer: 'pearls', label: 'Entropy Pearls', pending: 0, perHr: 0 };
    }
    if ((u2.fracture?.count || 0) > 0 || z >= 45) {
      return { layer: 'prisms', label: 'Astral Prisms', pending: 0, perHr: 0 };
    }
    return { layer: 'void_shards', label: 'Void Shards', pending: 0, perHr: 0 };
  }

  const runHrs = Math.max(10 / 3600, (state.runTime || 0) / 3600);
  const cores = getTranscendenceReward(state);
  if (cores > 0) {
    return { layer: 'cores', label: 'Cosmic Cores', pending: cores, perHr: cores / runHrs };
  }
  const essence = getEternityReward(state);
  if (essence > 0) {
    return { layer: 'essence', label: 'Eternity Essence', pending: essence, perHr: essence / runHrs };
  }
  const chronons = getConvergenceReward(state);
  if (chronons > 0) {
    return { layer: 'chronons', label: 'Chronons', pending: chronons, perHr: chronons / runHrs };
  }
  const shards = getCollapseReward(state);
  if (shards > 0) {
    return { layer: 'shards', label: 'Singularity Shards', pending: shards, perHr: shards / runHrs };
  }
  const z = state.rift?.maxZoneAll || 0;
  if ((state.transcendence?.count || 0) > 0 || z >= 100) {
    return { layer: 'cores', label: 'Cosmic Cores', pending: 0, perHr: 0 };
  }
  if ((state.eternity?.count || 0) > 0 || z >= 68) {
    return { layer: 'essence', label: 'Eternity Essence', pending: 0, perHr: 0 };
  }
  if ((state.convergence?.count || 0) > 0 || z >= 25) {
    return { layer: 'chronons', label: 'Chronons', pending: 0, perHr: 0 };
  }
  return { layer: 'shards', label: 'Singularity Shards', pending: 0, perHr: 0 };
}

export function getCurrentPhase(state) {
  if (state?.universe === 2) return getU2Phase(state);
  return getU1CurrentPhase(state);
}

export {
  getGridDimension,
  getMaxCopiesPerNode,
  encodeGridBlueprint,
  importGridBlueprint,
  isIncubatorUnlocked,
  getIncubatorTierCost,
  getIncubatorMaturity,
  getIncubatorYield,
  getIncubatorEffects,
  harvestIncubator,
  harvestAllReadyIncubators,
  upgradeIncubatorTier,
  computeMultipliers,
  isTierUnlocked,
  getTierCost,
  getTierBulkCost,
  getTierProduction,
  getClickAether,
  getMaxFocus,
  getAllocatedFocusTotal,
  getUnassignedFocus,
  getFocusChannelCost,
  getStance,
  getConstructCost,
  getConstructStats,
  getEnemyStats,
  getRelicDropBreakdown,
  getRelicUpgradeCost,
  getSector,
  setSector,
  setAutoNebulaZone,
  buildConstructs,
  setStance,
  buyRelicUpgrade,
  addLog,
  getPerkCost,
  getMetaUpgradeCost,
  getEternityUpgradeCost,
  getTranscendenceUpgradeCost,
  hasEternityMilestone,
  hasTranscendenceMilestone,
  getCurrentPhase as getU1CurrentPhase,
  canCollapse,
  getCollapseReward,
  canConverge,
  getConvergenceReward,
  canEternity,
  getEternityReward,
  canTranscend,
  getTranscendenceReward,
  doCollapse,
  buyPerk,
  startChallenge,
  abandonChallenge,
  doConverge,
  buyMetaUpgrade,
  doEternity,
  buyEternityUpgrade,
  doTranscend,
  buyTranscendenceUpgrade,
  // Universe II re-exports
  getU2GridDimension,
  getU2NodeMaxCopies,
  countPlacedU2Node,
  placeU2GridNode,
  swapU2GridCells,
  clearU2Grid,
  saveU2GridLoadout,
  loadU2GridLoadout,
  remapU2GridCells,
  remapU2StateGrid,
  evaluateU2Grid,
  encodeU2GridBlueprint,
  importU2GridBlueprint,
  createInitialU2State,
  canEnterUniverse2,
  enterUniverse2,
  getU2Phase,
  hasU2VoidMilestone,
  hasU2PrismMilestone,
  hasU2PearlMilestone,
  getU2TotalArmamentLevels,
  getU2ChassisEvolution,
  getU2SentinelXpRequired,
  hasU2SentinelMilestone,
  getU2SentinelEffects,
  getU2SentinelBossXp,
  getU2MaxFocus,
  getU2AllocatedFocusTotal,
  getU2UnassignedFocus,
  computeU2Multipliers,
  isU2TierUnlocked,
  getU2TierCost,
  getU2TierBulkCost,
  getU2TierProduction,
  getU2ClickAether,
  clickU2Aether,
  buyU2Tier,
  buyMaxU2Tiers,
  getU2ArmamentCost,
  buyU2Armament,
  isU2ModulatorsUnlocked,
  getU2ModulatorCost,
  buyU2Modulator,
  allocateU2Focus,
  clearAllU2Focus,
  balanceAllU2Focus,
  getU2ConstructCost,
  getU2BossArchetype,
  setU2SentinelStance,
  setU2AutoArmamentMode,
  getU2ConstructStats,
  getU2EnemyStats,
  getU2DropBreakdown,
  buildU2Constructs,
  setU2Stance,
  setU2Sector,
  setU2AutoNebulaZone,
  getU2RelicUpgradeCost,
  buyU2RelicUpgrade,
  getU2VoidUpgradeCost,
  getU2PrismUpgradeCost,
  getU2PearlUpgradeCost,
  canVoidCollapse,
  getVoidCollapseReward,
  canAstralFracture,
  getAstralFractureReward,
  canReckoning,
  getReckoningReward,
  doVoidCollapse,
  buyU2VoidUpgrade,
  doAstralFracture,
  buyU2PrismUpgrade,
  doReckoning,
  buyU2PearlUpgrade,
  setU2AutoVoidMaxPct,
  setU2AutoPrismMaxPct,
  setU2AutoPearlMaxPct,
  startU2Challenge,
  abandonU2Challenge,
  toggleU2Overdrive,
  tickU2,
  applyU2OfflineProgress,
  // Telemetry & Dynamic-Scale Graph re-exports
  TELEMETRY_MAX_CYCLE_POINTS,
  TELEMETRY_MAX_PAST_CYCLES,
  TELEMETRY_LAYERS,
  getLayerIndex,
  getLayerMeta,
  createInitialTelemetry,
  mergeTelemetryWithDefaults,
  resetRunTelemetry,
  tickTelemetryCycles,
  recordZoneClear,
  recordPrestigeRun,
  extractCycleSeries,
  chooseAxisScale,
};

function checkUnlocks(state) {
  if (!state.milestones.focusUnlocked && state.totalAetherRun >= BALANCE.focusUnlockAether) {
    state.milestones.focusUnlocked = true;
    addLog(state, 'Focus Pool awakened! Allocate Focus across Resonance Channels.');
  }
  if (!state.milestones.riftUnlocked && state.totalAetherRun >= BALANCE.riftUnlockAether) {
    state.milestones.riftUnlocked = true;
    addLog(state, 'Rift Expeditions unlocked! Build Constructs to breach Zone 1.');
  }
  if (!state.milestones.gridUnlocked && state.rift.maxZoneAll >= BALANCE.gridUnlockZone) {
    state.milestones.gridUnlocked = true;
    addLog(state, '3×3 Resonance Grid unlocked! Place Nodes for adjacency synergies.');
  }
  if (!state.milestones.collapseUnlocked && canCollapse(state)) {
    state.milestones.collapseUnlocked = true;
    addLog(state, 'Singularity Collapse available! Reset for Singularity Shards & Perks.');
  }
  if (!state.milestones.incubatorsUnlocked && state.rift.maxZoneAll >= BALANCE.incubatorUnlockZone) {
    state.milestones.incubatorsUnlocked = true;
    addLog(state, 'Temporal Incubators unlocked! Grow permanent multipliers over hours & overnight.');
  }
  if (!state.milestones.convergenceUnlocked && canConverge(state)) {
    state.milestones.convergenceUnlocked = true;
    addLog(state, 'Convergence threshold reached! Ascend for Chronons.');
  }
  if (!state.milestones.eternityUnlocked && canEternity(state)) {
    state.milestones.eternityUnlocked = true;
    addLog(state, 'Eternity Horizon unlocked! Transcend for Eternity Essence & Milestones.');
  }
  if (!state.milestones.transcendenceUnlocked && canTranscend(state)) {
    state.milestones.transcendenceUnlocked = true;
    addLog(state, 'Transcendence unlocked! Ascend beyond the Spire for Cosmic Cores & 6×6 Matrix.');
  }

  for (const node of Object.values(GRID_NODES)) {
    if (state.rift.maxZoneAll >= node.unlockZone && !state.grid.unlockedNodes.includes(node.id)) {
      state.grid.unlockedNodes.push(node.id);
      addLog(state, `Discovered Resonance Node: ${node.name} (Zone ${node.unlockZone}).`);
    }
  }
}

function stepAutomation(state, mults = null) {
  const perks = state.collapse.perks;
  const auto = state.collapse.autoEnabled;
  const focusLocked =
    state.challenges.active === 'silent_forge' ||
    state.challenges.active === 'singularity_debt' ||
    state.challenges.active === 'omega_gauntlet';

  if (perks.auto_focus > 0 && auto.focus && state.milestones.focusUnlocked && !focusLocked) {
    const free = getUnassignedFocus(state);
    if (free > 0) {
      for (let i = 0; i < free; i++) {
        let minCh = FOCUS_CHANNELS[0].id;
        let minVal = state.focus.allocated[minCh];
        for (const ch of FOCUS_CHANNELS) {
          if (state.focus.allocated[ch.id] < minVal) {
            minVal = state.focus.allocated[ch.id];
            minCh = ch.id;
          }
        }
        state.focus.allocated[minCh] += 1;
      }
    }
  }

  if (perks.auto_forge > 0 && auto.forge) {
    buyMaxTiers(state, mults);
  }

  if (perks.auto_construct > 0 && auto.construct && state.milestones.riftUnlocked) {
    let guard = 0;
    while (guard < 5 && getConstructCost(state) <= state.aether * 0.35) {
      buildConstructs(state, 1);
      guard++;
    }
  }

  // Transcendence Milestone 1: Auto-Relic Upgrades
  if (hasTranscendenceMilestone(state, 'auto_relics') && auto.relics !== false && state.milestones.riftUnlocked) {
    let rGuard = 0;
    while (rGuard < 10) {
      rGuard++;
      const costs = [
        { type: 'combat', cost: getRelicUpgradeCost(state.rift.relicCombatLvl) },
        { type: 'forge', cost: getRelicUpgradeCost(state.rift.relicForgeLvl) },
        { type: 'focus', cost: getRelicUpgradeCost(state.rift.relicFocusLvl) },
      ].sort((a, b) => a.cost - b.cost);
      if (state.rift.relicShards >= costs[0].cost) {
        buyRelicUpgrade(state, costs[0].type);
      } else {
        break;
      }
    }
  }

  // Convergence Automation: Auto-Perks (buys cheapest non-automation Collapse Perks <= configured % of Shards)
  if (
    (state.convergence?.upgrades?.auto_perks || 0) > 0 &&
    auto.perks !== false &&
    state.collapse.shards > 0
  ) {
    const maxRatio = Math.min(100, Math.max(1, Number(state.collapse.autoPerkMaxPct) || 25)) / 100;
    for (let pGuard = 0; pGuard < 5; pGuard++) {
      const budget = state.collapse.shards * maxRatio;
      let bestId = null;
      let bestCost = Infinity;
      for (const p of COLLAPSE_PERKS) {
        if (p.isAutomation) continue;
        const lvl = state.collapse.perks[p.id] || 0;
        if (lvl >= p.maxLevel) continue;
        const cost = getPerkCost(p.id, lvl);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = p.id;
        }
      }
      if (bestId) {
        buyPerk(state, bestId);
      } else {
        break;
      }
    }
  }

  // Eternity Automation: Auto-Convergence (buys cheapest non-automation Convergence Meta-Upgrades <= configured % of Chronons)
  if (
    (state.eternity?.upgrades?.auto_convergence || 0) > 0 &&
    auto.convergence !== false &&
    state.convergence.chronons > 0
  ) {
    const maxRatio =
      Math.min(100, Math.max(1, Number(state.convergence.autoConvergenceMaxPct) || 100)) / 100;
    for (let cGuard = 0; cGuard < 5; cGuard++) {
      const budget = state.convergence.chronons * maxRatio;
      let bestId = null;
      let bestCost = Infinity;
      for (const u of CONVERGENCE_UPGRADES) {
        if (u.isAutomation) continue;
        const lvl = state.convergence.upgrades[u.id] || 0;
        if (lvl >= u.maxLevel) continue;
        const cost = getMetaUpgradeCost(u.id, lvl);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = u.id;
        }
      }
      if (bestId) {
        buyMetaUpgrade(state, bestId);
      } else {
        break;
      }
    }
  }

  // Transcendence Automation: Auto-Eternity (buys cheapest non-automation Eternity Upgrades <= configured % of Essence)
  if (
    (state.transcendence?.upgrades?.auto_eternity || 0) > 0 &&
    auto.eternity !== false &&
    state.eternity.essence > 0
  ) {
    const maxRatio =
      Math.min(100, Math.max(1, Number(state.eternity.autoEternityMaxPct) || 100)) / 100;
    for (let eGuard = 0; eGuard < 5; eGuard++) {
      const budget = state.eternity.essence * maxRatio;
      let bestId = null;
      let bestCost = Infinity;
      for (const u of ETERNITY_UPGRADES) {
        if (u.isAutomation) continue;
        const lvl = state.eternity.upgrades[u.id] || 0;
        if (lvl >= u.maxLevel) continue;
        const cost = getEternityUpgradeCost(u.id, lvl);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = u.id;
        }
      }
      if (bestId) {
        buyEternityUpgrade(state, bestId);
      } else {
        break;
      }
    }
  }
}

export function setAutoPerkMaxPct(state, pct) {
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 25;
  state.collapse.autoPerkMaxPct = clamped;
  return clamped;
}

export function setAutoConvergenceMaxPct(state, pct) {
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 100;
  state.convergence.autoConvergenceMaxPct = clamped;
  return clamped;
}

export function setAutoEternityMaxPct(state, pct) {
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 100;
  state.eternity.autoEternityMaxPct = clamped;
  return clamped;
}

function tickSingleStep(state, rawDt) {
  if (rawDt <= 0) return;

  const mults = computeMultipliers(state);

  // Overdrive time dilation (disabled during Shattered Time & Void Eclipse challenges)
  let effectiveDt = rawDt;
  const overdriveAllowed =
    state.challenges.active !== 'shattered_time' && state.challenges.active !== 'void_eclipse';
  if (overdriveAllowed && state.overdrive.active && state.overdrive.bankSeconds > 0) {
    const used = Math.min(rawDt, state.overdrive.bankSeconds);
    state.overdrive.bankSeconds = Math.max(0, state.overdrive.bankSeconds - used);
    effectiveDt = used * BALANCE.overdriveMult + (rawDt - used);
    if (state.overdrive.bankSeconds <= 0) {
      state.overdrive.active = false;
    }
  } else {
    state.overdrive.bankSeconds = Math.min(
      mults.overdriveCap,
      state.overdrive.bankSeconds + rawDt * mults.overdriveGenPerSec
    );
  }

  state.totalPlayTime += rawDt;
  state.runTime += rawDt;
  tickTelemetryCycles(state, rawDt);

  // 1. Cascading Forge Tiers (top-down)
  for (let i = FORGE_TIERS.length - 1; i >= 1; i--) {
    const prod = getTierProduction(state, i, mults);
    if (prod > 0) {
      state.tiers[i - 1].amount += prod * effectiveDt;
    }
  }
  const aetherProd = getTierProduction(state, 0, mults);
  if (aetherProd > 0) {
    const gain = aetherProd * effectiveDt;
    state.aether += gain;
    state.totalAetherRun += gain;
    state.totalAetherAll += gain;
    if (state.totalAetherRun > state.bestAetherRun) {
      state.bestAetherRun = state.totalAetherRun;
    }
  }

  // 2. Focus Channels
  const focusLocked =
    state.challenges.active === 'silent_forge' ||
    state.challenges.active === 'singularity_debt' ||
    state.challenges.active === 'omega_gauntlet';
  if (state.milestones.focusUnlocked && !focusLocked) {
    const imprintBonus = 4 + (state.collapse.perks.echo_imprint || 0) * 2;
    for (const ch of FOCUS_CHANNELS) {
      const alloc = state.focus.allocated[ch.id] || 0;
      if (alloc <= 0) continue;

      let remainingTime = effectiveDt;
      let safety = 0;
      while (remainingTime > 0 && safety < 30) {
        safety++;
        const lvl = state.focus.levels[ch.id] || 0;
        const best = state.focus.bestLevels[ch.id] || 0;
        const echoMult = lvl < best ? imprintBonus : 1;
        const rate = alloc * mults.focusSpeedMult * echoMult;
        const needed = getFocusChannelCost(ch, lvl) - state.focus.progress[ch.id];
        const timeToLevel = needed / rate;

        if (remainingTime >= timeToLevel) {
          remainingTime -= timeToLevel;
          state.focus.levels[ch.id] = lvl + 1;
          state.focus.progress[ch.id] = 0;
          if (lvl + 1 > best) {
            state.focus.bestLevels[ch.id] = lvl + 1;
          }
        } else {
          state.focus.progress[ch.id] += rate * remainingTime;
          remainingTime = 0;
        }
      }
    }
  }

  // 3. Temporal Incubators (real/offline time growth) & Thermal Flux Transmutation
  stepIncubators(state, rawDt, mults);
  if (state.milestones.gridUnlocked && mults.grid.isOverheated) {
    state.grid.thermalFlux = (state.grid.thermalFlux || 0) + mults.grid.overheat * 0.5 * rawDt;
  }

  // 4. Eternity Milestone 3: Passive Singularity Stream (5%/min of pending Shards & Chronons)
  if (hasEternityMilestone(state, 'passive_prestige')) {
    const frac = (rawDt / 60) * 0.05;
    const pendingShards = getCollapseReward(state, mults);
    if (pendingShards > 0) {
      const addS = pendingShards * frac;
      state.collapse.shards += addS;
      state.collapse.totalShards += addS;
    }
    const pendingChronons = getConvergenceReward(state, mults);
    if (pendingChronons > 0) {
      const addC = pendingChronons * frac;
      state.convergence.chronons += addC;
      state.convergence.totalChronons += addC;
    }
  }

  // 4b. Transcendence Milestone 3: Passive Eternity Stream (5%/min of pending Eternity Essence)
  if (hasTranscendenceMilestone(state, 'passive_eternity')) {
    const frac = (rawDt / 60) * 0.05;
    const pendingEssence = getEternityReward(state, mults);
    if (pendingEssence > 0) {
      const addE = pendingEssence * frac;
      state.eternity.essence += addE;
      state.eternity.totalEssence += addE;
    }
  }

  // 5. Rift Expeditions combat
  stepRiftCombat(state, effectiveDt, mults, {
    onZoneCleared: (clearedZone) => {
      checkUnlocks(state);
      const metric = getActivePrestigeMetric(state);
      recordZoneClear(state, clearedZone, {
        universe: 1,
        layer: metric.layer,
        runSec: state.runTime || 0,
        pendingByLayer: [
          getCollapseReward(state, mults),
          getConvergenceReward(state, mults),
          getEternityReward(state, mults),
          getTranscendenceReward(state, mults),
        ],
        aether: state.aether || 0,
        dustOrRelics: state.rift.relicShards || 0,
      });
    },
    onChallengeCompleted: (ch) =>
      addLog(state, `Challenge completed: ${ch.name}! Permanent reward unlocked.`),
    onSpireCleared: (z) =>
      addLog(state, `VICTORY! Cleared Zone ${z} — The Singularity Spire is complete! Transcendence awaits.`),
    onOmegaCleared: (z) =>
      addLog(state, `OMEGA VICTORY! Cleared Zone ${z} — The Omega Horizon is conquered! Endless Omega Mode unlocked.`),
  });

  // 6. Unlocks & Automation
  checkUnlocks(state);
  stepAutomation(state, mults);
}

/**
 * Freely switches the active Continuum between 1 (First Continuum), 2 (Shattered Continuum),
 * and 3 (The Sovereign Expanse) with zero cross-part gates or resets.
 * Only the active Continuum ticks & receives offline progress; the other two remain 100% frozen.
 * Lazy-initializes target Continuum state if missing, and cleanly restores fresh U1 defaults
 * if switching back to U1 from an older compacted U2/U3 save without touching u2/u3.
 */
export function switchContinuum(state, targetUniverse) {
  if (!state) return false;
  const target =
    targetUniverse === 4
      ? 4
      : targetUniverse === 3
      ? 3
      : targetUniverse === 2
      ? 2
      : targetUniverse === 1
      ? 1
      : 0;
  if (!target) return false;

  if (target === 2) {
    if (!state.u2 || typeof state.u2 !== 'object') {
      state.u2 = createInitialU2State();
    }
  } else if (target === 3) {
    if (!state.u3 || typeof state.u3 !== 'object') {
      state.u3 = createInitialU3State();
    }
  } else if (target === 4) {
    if (!state.u4 || typeof state.u4 !== 'object') {
      state.u4 = createInitialU4State();
    }
  } else if (target === 1) {
    const needsU1Init =
      !Array.isArray(state.tiers) ||
      state.tiers.length === 0 ||
      !state.rift ||
      !state.collapse ||
      !state.focus;
    if (needsU1Init) {
      const fresh = createInitialState(state.createdAt || Date.now());
      const u1Keys = [
        'runTime',
        'aether',
        'totalAetherRun',
        'totalAetherAll',
        'bestAetherRun',
        'clickCount',
        'tiers',
        'focus',
        'rift',
        'grid',
        'incubators',
        'overdrive',
        'collapse',
        'challenges',
        'convergence',
        'eternity',
        'transcendence',
        'milestones',
      ];
      for (const k of u1Keys) state[k] = fresh[k];
    }
  }

  state.universe = target;
  return true;
}

/**
 * Advances game state by dtSeconds deterministically.
 * Large intervals (e.g., 8-hour sleep offline catch-up) are sub-stepped for accuracy.
 */
export function tick(state, dtSeconds) {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  if (state?.universe === 4) {
    tickU4(state, dtSeconds);
    return;
  }
  if (state?.universe === 3) {
    tickU3(state, dtSeconds);
    return;
  }
  if (state?.universe === 2) {
    tickU2(state, dtSeconds);
    return;
  }

  if (dtSeconds <= 5.0) {
    tickSingleStep(state, dtSeconds);
    return;
  }

  const maxSteps = dtSeconds <= 1800 ? 5 : dtSeconds <= 3600 ? 10 : 50;
  const stepSize = Math.max(5.0, dtSeconds / maxSteps);
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(stepSize, remaining);
    tickSingleStep(state, dt);
    remaining -= dt;
  }
}

export function applyOfflineProgress(state, now = Date.now()) {
  if (state?.universe === 4) {
    return applyU4OfflineProgress(state, now);
  }
  if (state?.universe === 3) {
    return applyU3OfflineProgress(state, now);
  }
  if (state?.universe === 2) {
    return applyU2OfflineProgress(state, now);
  }
  const elapsedSec = Math.max(0, (now - (state.lastTickAt || now)) / 1000);
  state.lastTickAt = now;
  if (elapsedSec < 2) {
    return { elapsedSec: 0, aetherGained: 0, zonesGained: 0, overdriveGained: 0 };
  }

  // Support up to 7 days of continuous offline progress for long-form idle play!
  const capped = Math.min(elapsedSec, 86400 * 7);
  const beforeAether = state.aether;
  const beforeZone = state.rift.maxZoneRun;
  const beforeBank = state.overdrive.bankSeconds;

  const wasOverdrive = state.overdrive.active;
  state.overdrive.active = false;

  tick(state, capped);

  const mults = computeMultipliers(state);
  state.overdrive.bankSeconds = Math.min(
    mults.overdriveCap,
    state.overdrive.bankSeconds + capped * 0.05
  );
  state.overdrive.active = wasOverdrive && state.overdrive.bankSeconds > 0;

  return {
    elapsedSec: capped,
    aetherGained: Math.max(0, state.aether - beforeAether),
    zonesGained: Math.max(0, state.rift.maxZoneRun - beforeZone),
    overdriveGained: Math.max(0, state.overdrive.bankSeconds - beforeBank),
  };
}

// --- Forge, Focus, Grid & Overdrive Actions ---

export function clickAether(state) {
  const gain = getClickAether(state);
  state.aether += gain;
  state.totalAetherRun += gain;
  state.totalAetherAll += gain;
  if (state.totalAetherRun > state.bestAetherRun) {
    state.bestAetherRun = state.totalAetherRun;
  }
  checkUnlocks(state);
  return gain;
}

export function buyTier(state, tierId, count = 1, precomputedMults = null) {
  if (!isTierUnlocked(state, tierId)) return 0;
  const mults = precomputedMults || computeMultipliers(state);

  let boughtNow = 0;
  if (count === 'max') {
    while (boughtNow < 100) {
      const cost = getTierCost(state, tierId, mults);
      if (state.aether < cost) break;
      state.aether -= cost;
      state.tiers[tierId].amount += 1;
      state.tiers[tierId].bought += 1;
      boughtNow++;
    }
  } else {
    const n = Math.max(1, Number(count) || 1);
    const totalCost = getTierBulkCost(state, tierId, n, mults);
    if (state.aether >= totalCost) {
      state.aether -= totalCost;
      state.tiers[tierId].amount += n;
      state.tiers[tierId].bought += n;
      boughtNow = n;
    }
  }

  return boughtNow;
}

export function buyMaxTiers(state, precomputedMults = null) {
  const mults = precomputedMults || computeMultipliers(state);
  let totalBought = 0;
  for (let i = FORGE_TIERS.length - 1; i >= 0; i--) {
    if (isTierUnlocked(state, i)) {
      totalBought += buyTier(state, i, 'max', mults);
    }
  }
  return totalBought;
}

export function allocateFocus(state, channelId, delta) {
  if (!state.milestones.focusUnlocked) return false;
  if (!(channelId in state.focus.allocated)) return false;

  const current = state.focus.allocated[channelId];
  if (delta > 0) {
    const free = getUnassignedFocus(state);
    const add = Math.min(delta, free);
    if (add <= 0) return false;
    state.focus.allocated[channelId] = current + add;
    return true;
  } else if (delta < 0) {
    const sub = Math.min(-delta, current);
    if (sub <= 0) return false;
    state.focus.allocated[channelId] = current - sub;
    return true;
  }
  return false;
}

export function clearAllFocus(state) {
  for (const ch of FOCUS_CHANNELS) {
    state.focus.allocated[ch.id] = 0;
  }
}

export function balanceAllFocus(state) {
  if (!state.milestones.focusUnlocked) return;
  clearAllFocus(state);
  const total = getMaxFocus(state);
  const base = Math.floor(total / FOCUS_CHANNELS.length);
  let rem = total % FOCUS_CHANNELS.length;
  for (const ch of FOCUS_CHANNELS) {
    state.focus.allocated[ch.id] = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem--;
  }
}

export function placeGridNode(state, cellIndex, nodeId) {
  if (!state.milestones.gridUnlocked) return false;
  const maxCells = getGridDimension(state) ** 2;
  if (cellIndex < 0 || cellIndex >= maxCells) return false;

  if (nodeId === null) {
    state.grid.cells[cellIndex] = null;
    return true;
  }

  if (!GRID_NODES[nodeId] || !state.grid.unlockedNodes.includes(nodeId)) return false;
  if (state.grid.cells[cellIndex] === nodeId) return true;

  const placed = countPlacedNode(state, nodeId);
  if (placed >= getMaxCopiesPerNode(state)) return false;

  state.grid.cells[cellIndex] = nodeId;
  return true;
}

export function clearGrid(state) {
  state.grid.cells = Array(36).fill(null);
}

export function swapGridCells(state, fromIdx, toIdx) {
  if (!state.milestones.gridUnlocked) return false;
  const maxCells = getGridDimension(state) ** 2;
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
  const tmp = state.grid.cells[fromIdx];
  state.grid.cells[fromIdx] = state.grid.cells[toIdx];
  state.grid.cells[toIdx] = tmp;
  return true;
}

export function saveGridLoadout(state, name) {
  if (!state.grid.loadouts || !(name in state.grid.loadouts)) return false;
  state.grid.loadouts[name] = state.grid.cells.slice(0, 36);
  state.grid.activeLoadout = name;
  return true;
}

export function loadGridLoadout(state, name) {
  if (!state.grid.loadouts || !Array.isArray(state.grid.loadouts[name])) return false;
  const saved = state.grid.loadouts[name];
  const activeDim = getGridDimension(state);
  const savedSide = Math.round(Math.sqrt(saved.length));
  if (
    savedSide * savedSide === saved.length &&
    [3, 4, 5].includes(savedSide) &&
    savedSide < activeDim
  ) {
    state.grid.cells = remapGridCells(saved, savedSide, activeDim);
  } else {
    const out = Array(36).fill(null);
    for (let i = 0; i < Math.min(36, saved.length); i++) out[i] = saved[i];
    state.grid.cells = out;
  }
  state.grid.activeLoadout = name;
  return true;
}

export function toggleOverdrive(state) {
  if (state.challenges.active === 'shattered_time' || state.challenges.active === 'void_eclipse') {
    state.overdrive.active = false;
    return false;
  }
  if (state.overdrive.active) {
    state.overdrive.active = false;
    return false;
  }
  if (state.overdrive.bankSeconds >= 1) {
    state.overdrive.active = true;
    return true;
  }
  return false;
}
