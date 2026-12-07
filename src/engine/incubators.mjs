/**
 * Temporal Incubators — NGU Yggdrasil-inspired multi-hour/overnight idle growth chambers.
 * Matures continuously over real and offline time, storing over-ripening up to 300%
 * so long sleep/work intervals are always rewarding.
 */

import { INCUBATORS } from './config.mjs';

export const MAX_OVERCHARGE_RATIO = 3.0;

export function isIncubatorUnlocked(state, inc) {
  return (
    state.rift.maxZoneAll >= inc.unlockZone ||
    state.convergence.count > 0 ||
    state.eternity.count > 0 ||
    (state.transcendence?.count || 0) > 0
  );
}

export function getIncubatorTierCost(inc, currentTier) {
  if (currentTier >= inc.maxTier) return Infinity;
  return Math.floor(inc.baseTierCostShards * Math.pow(inc.tierCostScale, currentTier - 1));
}

export function getIncubatorMaturity(state, inc) {
  const entry = state.incubators[inc.id];
  if (!entry) return 0;
  return Math.min(MAX_OVERCHARGE_RATIO, entry.progressSec / inc.cycleSeconds);
}

export function getIncubatorYield(state, inc, yieldMult = 1.0) {
  const entry = state.incubators[inc.id];
  if (!entry) return 0;
  const mat = getIncubatorMaturity(state, inc);
  if (mat < 0.25) return 0; // must be at least 25% mature to harvest
  // Full 100% maturity = 1.0x; over-ripening up to 300% grants diminishing bonus up to 2.1x
  const matFactor = mat <= 1.0 ? Math.pow(mat, 1.35) : 1.0 + (mat - 1.0) * 0.55;
  const tierFactor = Math.pow(1.65, entry.tier - 1) * entry.tier;
  return tierFactor * matFactor * yieldMult;
}

export function getIncubatorEffects(state) {
  const byId = {};
  for (const inc of INCUBATORS) {
    const pts = state.incubators?.[inc.id]?.harvestedPoints || 0;
    byId[inc.id] = inc.effectFromPoints(pts);
  }
  const focusPts = state.incubators?.focus_seed?.harvestedPoints || 0;
  return {
    forgeMult: byId.forge_seed || 1,
    combatMult: byId.combat_seed || 1,
    focusMult: byId.focus_seed || 1,
    prestigeMult: byId.prestige_seed || 1,
    bonusMaxFocus: Math.floor(Math.pow(focusPts, 0.45) * 4),
    byId,
  };
}

export function harvestIncubator(state, incId, yieldMult = 1.0) {
  const inc = INCUBATORS.find((i) => i.id === incId);
  if (!inc || !isIncubatorUnlocked(state, inc)) return 0;
  const gained = getIncubatorYield(state, inc, yieldMult);
  if (gained <= 0) return 0;
  const entry = state.incubators[inc.id];
  entry.harvestedPoints += gained;
  entry.harvestCount += 1;
  entry.progressSec = 0;
  return gained;
}

export function harvestAllReadyIncubators(state, minMaturity = 1.0, yieldMult = 1.0) {
  let total = 0;
  for (const inc of INCUBATORS) {
    if (!isIncubatorUnlocked(state, inc)) continue;
    if (getIncubatorMaturity(state, inc) >= minMaturity) {
      total += harvestIncubator(state, inc.id, yieldMult);
    }
  }
  return total;
}

export function upgradeIncubatorTier(state, incId) {
  const inc = INCUBATORS.find((i) => i.id === incId);
  if (!inc || !isIncubatorUnlocked(state, inc)) return false;
  const entry = state.incubators[inc.id];
  if (entry.tier >= inc.maxTier) return false;
  const cost = getIncubatorTierCost(inc, entry.tier);
  if (state.collapse.shards < cost) return false;
  state.collapse.shards -= cost;
  entry.tier += 1;
  return true;
}

export function stepIncubators(state, rawDt, mults) {
  if (!state.milestones.incubatorsUnlocked) return;
  const autoHarvest = state.eternity.count >= 1 || (state.transcendence?.count || 0) >= 2;
  const speed = mults.incubatorSpeedMult || 1.0;
  const yieldMult = mults.incubatorYieldMult || 1.0;

  for (const inc of INCUBATORS) {
    if (!isIncubatorUnlocked(state, inc)) continue;
    const entry = state.incubators[inc.id];
    const maxSec = inc.cycleSeconds * MAX_OVERCHARGE_RATIO;
    entry.progressSec = Math.min(maxSec, entry.progressSec + rawDt * speed);

    if (autoHarvest && entry.progressSec >= inc.cycleSeconds) {
      // Handle multiple full cycles cleanly during long offline/sleep ticks
      const cycles = Math.floor(entry.progressSec / inc.cycleSeconds);
      const tierFactor = Math.pow(1.65, entry.tier - 1) * entry.tier;
      entry.harvestedPoints += cycles * tierFactor * yieldMult;
      entry.harvestCount += cycles;
      entry.progressSec -= cycles * inc.cycleSeconds;
    }
  }
}
