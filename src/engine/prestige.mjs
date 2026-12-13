/**
 * Multi-layer Prestige systems:
 * - Layer 1: Singularity Collapse (Shards, Perks, Challenges)
 * - Layer 2: Temporal Convergence (Chronons, 4x4 Grid, Meta-Upgrades)
 * - Layer 3: Eternity Horizon (Eternity Essence, Milestones, 5x5 Grid, Spire Breaker)
 * - Layer 4: Transcendence (Cosmic Cores, Milestones, 6x6 Grid, Parallel Timeline III, Omega Horizon)
 */

import {
  BALANCE,
  FORGE_TIERS,
  FOCUS_CHANNELS,
  COLLAPSE_PERKS,
  CHALLENGES,
  CONVERGENCE_UPGRADES,
  ETERNITY_UPGRADES,
  ETERNITY_MILESTONES,
  TRANSCENDENCE_UPGRADES,
  TRANSCENDENCE_MILESTONES,
} from './config.mjs';
import { computeMultipliers } from './multipliers.mjs';
import { getEnemyStats } from './rift.mjs';
import { getGridDimension, remapStateGrid } from './grid.mjs';
import { recordPrestigeRun } from './telemetry.mjs';

export function addLog(state, text) {
  state.log.unshift({ t: Math.floor(state.totalPlayTime), text });
  if (state.log.length > 25) state.log.length = 25;
}

export function getPerkCost(perkId, currentLevel) {
  const perk = COLLAPSE_PERKS.find((p) => p.id === perkId);
  if (!perk || currentLevel >= perk.maxLevel) return Infinity;
  return Math.floor(perk.baseCost * Math.pow(perk.costScale, currentLevel));
}

export function getMetaUpgradeCost(upgradeId, currentLevel) {
  const up = CONVERGENCE_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function getEternityUpgradeCost(upgradeId, currentLevel) {
  const up = ETERNITY_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function getTranscendenceUpgradeCost(upgradeId, currentLevel) {
  const up = TRANSCENDENCE_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function hasTranscendenceMilestone(state, milestoneId) {
  const m = TRANSCENDENCE_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) return false;
  return (state.transcendence?.count || 0) >= m.count;
}

export function hasEternityMilestone(state, milestoneId) {
  const m = ETERNITY_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) return false;
  return (state.eternity?.count || 0) >= m.count || hasTranscendenceMilestone(state, 'keep_eternity');
}

export function getCurrentPhase(state) {
  const z = state.rift?.maxZoneAll || 0;
  if (z >= 166 || state.transcendence?.omegaCleared) return 10;
  if (z >= 135 || (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0) return 9;
  if ((state.transcendence?.count || 0) > 0 || state.milestones?.transcendenceUnlocked) return 8;
  if (z >= 95 || state.eternity?.spireCleared) return 7;
  if ((state.eternity?.count || 0) > 0 || state.milestones?.eternityUnlocked) return 6;
  if (z >= 60) return 5;
  if ((state.convergence?.count || 0) > 0 || state.milestones?.convergenceUnlocked) return 4;
  if ((state.collapse?.count || 0) > 0) return 3;
  if (state.milestones?.gridUnlocked || z >= BALANCE.gridUnlockZone) return 2;
  return 1;
}

export function canCollapse(state) {
  return state.rift.maxZoneRun >= BALANCE.collapseUnlockZone;
}

export function getCollapseReward(state, mults = null) {
  if (!canCollapse(state)) return 0;
  const m = mults || computeMultipliers(state);
  const zoneScore =
    state.rift.maxZoneRun >= BALANCE.collapseUnlockZone
      ? Math.pow(BALANCE.collapseZoneWeight, state.rift.maxZoneRun - BALANCE.collapseBaseZone) * 2.2
      : 0;
  const aetherScore = Math.max(0, Math.log10(Math.max(1, state.totalAetherRun)) - 4.5) * 0.9;
  const raw = Math.max(1, zoneScore + aetherScore);
  return Math.max(1, Math.floor(raw * m.shardMult));
}

export function canConverge(state) {
  return (
    state.rift.maxZoneRun >= BALANCE.convergenceUnlockZone &&
    state.totalAetherRun >= BALANCE.convergenceUnlockAether
  );
}

export function getConvergenceReward(state, mults = null) {
  if (!canConverge(state)) return 0;
  const m = mults || computeMultipliers(state);
  const zonePart = Math.pow(1.15, Math.max(0, state.rift.maxZoneRun - BALANCE.convergenceBaseZone));
  const aetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 13);
  return Math.max(1, Math.floor(zonePart * (aetherPart * 0.30) * m.chrononMult));
}

export function canEternity(state) {
  return (
    state.rift.maxZoneRun >= BALANCE.eternityUnlockZone &&
    state.totalAetherRun >= BALANCE.eternityUnlockAether
  );
}

export function getEternityReward(state, mults = null) {
  if (!canEternity(state)) return 0;
  const m = mults || computeMultipliers(state);
  const zonePart = Math.pow(1.18, Math.max(0, state.rift.maxZoneRun - BALANCE.eternityBaseZone));
  const aetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 38);
  return Math.max(1, Math.floor(zonePart * (aetherPart * 0.25) * (m.essenceMult || 1)));
}

export function canTranscend(state) {
  return (
    state.rift.maxZoneRun >= BALANCE.transcendenceUnlockZone &&
    state.totalAetherRun >= BALANCE.transcendenceUnlockAether
  );
}

export function getTranscendenceReward(state, mults = null) {
  if (!canTranscend(state)) return 0;
  const m = mults || computeMultipliers(state);
  const zonePart = Math.pow(1.131, Math.max(0, state.rift.maxZoneRun - BALANCE.transcendenceBaseZone));
  const aetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 62);
  return Math.max(1, Math.floor(zonePart * (aetherPart * 0.25) * (m.coreMult || 1)));
}

export function resetRunState(state) {
  state.runTime = 0;
  state.aether = 0;
  state.totalAetherRun = 0;
  state.tiers = FORGE_TIERS.map(() => ({ amount: 0, bought: 0 }));

  for (const ch of FOCUS_CHANNELS) {
    state.focus.levels[ch.id] = 0;
    state.focus.progress[ch.id] = 0;
    state.focus.allocated[ch.id] = 0;
  }

  state.rift.zone = 1;
  state.rift.cell = 1;
  state.rift.maxZoneRun = 0;
  state.rift.pendingSector = null;
  state.rift.constructs = 0;
  state.rift.constructHp = 0;
  state.rift.relicShards = 0;
  state.rift.relicForgeLvl = 0;
  state.rift.relicCombatLvl = 0;
  state.rift.relicFocusLvl = 0;
  state.rift.respawnTimer = 0;
  state.rift.attackAccumulator = 0;
  state.grid.thermalFlux = 0;

  const e0 = getEnemyStats(state, 1, 1);
  state.rift.enemyMaxHp = e0.maxHp;
  state.rift.enemyHp = e0.maxHp;

  if (hasTranscendenceMilestone(state, 'omega_surge')) {
    state.aether = 1e18;
  } else if (hasEternityMilestone(state, 'spire_surge')) {
    state.aether = 1e6;
  } else if ((state.transcendence?.count || 0) > 0) {
    state.aether = 1e9;
  } else if (state.eternity.count > 0) {
    state.aether = 1000;
  } else if (state.convergence.count > 0) {
    state.aether = 100;
  } else if (state.collapse.count > 0) {
    state.aether = 25;
  }
}

export function doCollapse(state) {
  if (!canCollapse(state)) return 0;
  const reward = getCollapseReward(state);
  recordPrestigeRun(state, {
    universe: 1,
    layer: 'shards',
    runSec: state.runTime || 0,
    maxZone: state.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [
      reward,
      getConvergenceReward(state),
      getEternityReward(state),
      getTranscendenceReward(state),
    ],
    aether: state.aether || 0,
    dustOrRelics: state.rift?.relicShards || 0,
  });
  state.collapse.count += 1;
  state.collapse.shards += reward;
  state.collapse.totalShards += reward;
  state.challenges.active = null;

  resetRunState(state);
  addLog(state, `Collapse #${state.collapse.count} complete! Gained ${reward} Singularity Shards.`);
  return reward;
}

export function buyPerk(state, perkId) {
  const perk = COLLAPSE_PERKS.find((p) => p.id === perkId);
  if (!perk) return false;
  const lvl = state.collapse.perks[perkId] || 0;
  if (lvl >= perk.maxLevel) return false;
  const cost = getPerkCost(perkId, lvl);
  if (state.collapse.shards < cost) return false;

  state.collapse.shards -= cost;
  state.collapse.perks[perkId] = lvl + 1;
  return true;
}

export function startChallenge(state, challengeId) {
  if (
    state.collapse.count < 1 &&
    state.convergence.count < 1 &&
    state.eternity.count < 1 &&
    (state.transcendence?.count || 0) < 1
  ) {
    return false;
  }
  const ch = CHALLENGES.find((c) => c.id === challengeId);
  if (!ch) return false;
  if (ch.unlockZone && state.rift.maxZoneAll < ch.unlockZone) return false;

  if (canCollapse(state)) {
    const reward = getCollapseReward(state);
    state.collapse.count += 1;
    state.collapse.shards += reward;
    state.collapse.totalShards += reward;
  }

  state.challenges.active = challengeId;
  if (challengeId === 'shattered_time' || challengeId === 'void_eclipse') {
    state.overdrive.active = false;
  }
  resetRunState(state);
  addLog(state, `Entered Challenge: ${ch.name} (Goal: Clear Zone ${ch.goalZone}).`);
  return true;
}

export function abandonChallenge(state) {
  if (!state.challenges.active) return false;
  const name = CHALLENGES.find((c) => c.id === state.challenges.active)?.name || state.challenges.active;
  state.challenges.active = null;
  resetRunState(state);
  addLog(state, `Abandoned Challenge: ${name}.`);
  return true;
}

export function doConverge(state) {
  if (!canConverge(state)) return 0;
  const reward = getConvergenceReward(state);
  recordPrestigeRun(state, {
    universe: 1,
    layer: 'chronons',
    runSec: state.runTime || 0,
    maxZone: state.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [
      getCollapseReward(state),
      reward,
      getEternityReward(state),
      getTranscendenceReward(state),
    ],
    aether: state.aether || 0,
    dustOrRelics: state.rift?.relicShards || 0,
  });
  state.convergence.count += 1;
  state.convergence.chronons += reward;
  state.convergence.totalChronons += reward;

  const keepHalfPerks = hasEternityMilestone(state, 'keep_perks');
  state.collapse.shards = keepHalfPerks ? 100 : 0;
  state.collapse.count = 0;

  for (const p of COLLAPSE_PERKS) {
    if (p.isAutomation) continue;
    const prev = state.collapse.perks[p.id] || 0;
    state.collapse.perks[p.id] = keepHalfPerks ? Math.floor(prev * 0.5) : 0;
  }

  state.challenges.active = null;
  resetRunState(state);
  addLog(state, `Convergence #${state.convergence.count} achieved! Gained ${reward} Chronons.`);
  return reward;
}

export function buyMetaUpgrade(state, upgradeId) {
  const up = CONVERGENCE_UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return false;
  const lvl = state.convergence.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getMetaUpgradeCost(upgradeId, lvl);
  if (state.convergence.chronons < cost) return false;

  const oldDim = getGridDimension(state);
  state.convergence.chronons -= cost;
  state.convergence.upgrades[upgradeId] = lvl + 1;
  const newDim = getGridDimension(state);
  if (newDim > oldDim) remapStateGrid(state, oldDim, newDim);
  return true;
}

export function doEternity(state) {
  if (!canEternity(state)) return 0;
  const reward = getEternityReward(state);
  recordPrestigeRun(state, {
    universe: 1,
    layer: 'essence',
    runSec: state.runTime || 0,
    maxZone: state.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [
      getCollapseReward(state),
      getConvergenceReward(state),
      reward,
      getTranscendenceReward(state),
    ],
    aether: state.aether || 0,
    dustOrRelics: state.rift?.relicShards || 0,
  });
  state.eternity.count += 1;
  state.eternity.essence += reward;
  state.eternity.totalEssence += reward;

  // Reset Collapse & Convergence layers (keep Automation, Challenges, Incubator points, Grid expansions!)
  const keepGrid4 = state.convergence.upgrades.grid_expand_4 || 0;
  const keepAutoPerks = state.convergence.upgrades.auto_perks || 0;
  state.convergence.chronons = 0;
  state.convergence.count = 0;
  for (const u of CONVERGENCE_UPGRADES) {
    if (u.id === 'grid_expand_4') state.convergence.upgrades[u.id] = keepGrid4;
    else if (u.id === 'auto_perks' || u.isAutomation) state.convergence.upgrades[u.id] = keepAutoPerks;
    else state.convergence.upgrades[u.id] = 0;
  }

  state.collapse.shards = hasEternityMilestone(state, 'keep_perks') ? 100 : 0;
  state.collapse.count = 0;
  for (const p of COLLAPSE_PERKS) {
    if (!p.isAutomation) state.collapse.perks[p.id] = 0;
  }

  state.challenges.active = null;
  resetRunState(state);
  addLog(state, `Eternity #${state.eternity.count} transcended! Gained ${reward} Eternity Essence.`);
  return reward;
}

export function buyEternityUpgrade(state, upgradeId) {
  const up = ETERNITY_UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return false;
  const lvl = state.eternity.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getEternityUpgradeCost(upgradeId, lvl);
  if (state.eternity.essence < cost) return false;

  const oldDim = getGridDimension(state);
  state.eternity.essence -= cost;
  state.eternity.upgrades[upgradeId] = lvl + 1;
  const newDim = getGridDimension(state);
  if (newDim > oldDim) remapStateGrid(state, oldDim, newDim);
  return true;
}

export function doTranscend(state) {
  if (!canTranscend(state)) return 0;
  const reward = getTranscendenceReward(state);
  recordPrestigeRun(state, {
    universe: 1,
    layer: 'cores',
    runSec: state.runTime || 0,
    maxZone: state.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [
      getCollapseReward(state),
      getConvergenceReward(state),
      getEternityReward(state),
      reward,
    ],
    aether: state.aether || 0,
    dustOrRelics: state.rift?.relicShards || 0,
  });
  state.transcendence.count += 1;
  state.transcendence.cores += reward;
  state.transcendence.totalCores += reward;

  const keepEternity = hasTranscendenceMilestone(state, 'keep_eternity');

  // Reset Eternity, Convergence, and Collapse (preserve Automation, Challenges, Incubators, Grid expansions!)
  const keepGrid5 = state.eternity.upgrades.grid_expand_5 || 0;
  const keepAutoConv = state.eternity.upgrades.auto_convergence || 0;
  state.eternity.essence = keepEternity ? 50 : 0;
  state.eternity.count = 0;
  for (const u of ETERNITY_UPGRADES) {
    if (u.id === 'grid_expand_5') state.eternity.upgrades[u.id] = keepGrid5;
    else if (u.id === 'auto_convergence' || u.isAutomation) state.eternity.upgrades[u.id] = keepAutoConv;
    else state.eternity.upgrades[u.id] = 0;
  }

  const keepGrid4 = state.convergence.upgrades.grid_expand_4 || 0;
  const keepAutoPerks = state.convergence.upgrades.auto_perks || 0;
  state.convergence.chronons = keepEternity ? 500 : 0;
  state.convergence.count = 0;
  for (const u of CONVERGENCE_UPGRADES) {
    if (u.id === 'grid_expand_4') state.convergence.upgrades[u.id] = keepGrid4;
    else if (u.id === 'auto_perks' || u.isAutomation) state.convergence.upgrades[u.id] = keepAutoPerks;
    else state.convergence.upgrades[u.id] = 0;
  }

  state.collapse.shards = keepEternity ? 1000 : 0;
  state.collapse.count = 0;
  for (const p of COLLAPSE_PERKS) {
    if (!p.isAutomation) state.collapse.perks[p.id] = 0;
  }

  state.challenges.active = null;
  resetRunState(state);
  addLog(state, `Transcendence #${state.transcendence.count} achieved! Gained ${reward} Cosmic Cores.`);
  return reward;
}

export function buyTranscendenceUpgrade(state, upgradeId) {
  const up = TRANSCENDENCE_UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return false;
  const lvl = state.transcendence.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getTranscendenceUpgradeCost(upgradeId, lvl);
  if (state.transcendence.cores < cost) return false;

  const oldDim = getGridDimension(state);
  state.transcendence.cores -= cost;
  state.transcendence.upgrades[upgradeId] = lvl + 1;
  const newDim = getGridDimension(state);
  if (newDim > oldDim) remapStateGrid(state, oldDim, newDim);
  return true;
}
