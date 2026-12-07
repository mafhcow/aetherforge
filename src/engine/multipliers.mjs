/**
 * Pure read-only derivation of all active game multipliers, capacities, and Forge math.
 * Contains zero state mutation so UI telemetry and simulation ticks always agree 100%.
 */

import { BALANCE, FORGE_TIERS, FOCUS_CHANNELS, RIFT_STANCES, RIFT_SECTORS } from './config.mjs';
import { evaluateGrid } from './grid.mjs';
import { getIncubatorEffects } from './incubators.mjs';

export function getStance(stanceId) {
  return RIFT_STANCES.find((s) => s.id === stanceId) || RIFT_STANCES[0];
}

export function getMaxFocus(state) {
  const perks = state.collapse.perks;
  const silentBonus = state.challenges.completed.silent_forge ? 15 : 0;
  const incBonus = getIncubatorEffects(state).bonusMaxFocus;
  return (
    BALANCE.baseMaxFocus +
    state.rift.relicFocusLvl * BALANCE.focusPerRelicLevel +
    (perks.focus_reservoir || 0) * 8 +
    silentBonus +
    incBonus
  );
}

export function getAllocatedFocusTotal(state) {
  let sum = 0;
  for (const ch of FOCUS_CHANNELS) {
    sum += state.focus.allocated[ch.id] || 0;
  }
  return sum;
}

export function getUnassignedFocus(state) {
  return Math.max(0, getMaxFocus(state) - getAllocatedFocusTotal(state));
}

export function getFocusChannelCost(ch, level) {
  return ch.baseCost * Math.pow(ch.costGrowth, level);
}

export function computeMultipliers(state) {
  const perks = state.collapse.perks;
  const meta = state.convergence.upgrades;
  const eter = state.eternity?.upgrades || {};
  const trans = state.transcendence?.upgrades || {};
  const completed = state.challenges.completed;

  const focusEffects = {};
  for (const ch of FOCUS_CHANNELS) {
    const lvl = state.focus.levels[ch.id] || 0;
    focusEffects[ch.id] = ch.effectPerLevel(lvl);
  }

  const globalGridMult =
    (1 + (focusEffects.harmonizing - 1) * 0.25) *
    (completed.entropy_surge ? 1.25 : 1.0) *
    (completed.hollow_circuit ? 1.50 : 1.0) *
    (completed.void_eclipse ? 2.0 : 1.0) *
    (1 + (meta.grid_overcharge || 0) * 0.55) *
    (1 + (trans.omega_resonance || 0) * 0.75);

  const grid = evaluateGrid(state, globalGridMult);
  const inc = getIncubatorEffects(state);

  // Collapse Perks
  const sparkLvl = perks.spark_memory || 0;
  const sparkMult = (1 + 0.75 * sparkLvl) * Math.pow(1.15, sparkLvl);

  const constructPerkLvl = perks.iron_constructs || 0;
  const constructPerkMult = (1 + 0.85 * constructPerkLvl) * Math.pow(1.18, constructPerkLvl);

  const shardPerkMult = 1 + (perks.shard_harvest || 0) * 0.45;
  const costPerkDiv = Math.pow(1.35, perks.cost_attunement || 0);

  // Convergence Meta-Upgrades
  const chronoLvl = meta.chrono_mastery || 0;
  const metaForgeMult = Math.pow(2.0, chronoLvl);
  const metaFocusMult = Math.pow(1.6, chronoLvl);
  const metaCombatMult = Math.pow(1.75, chronoLvl);
  const metaShardMult = Math.pow(2.5, meta.eternal_perks || 0);
  const piercerLvl = meta.rift_piercer || 0;
  const piercerDmgMult = Math.pow(1.85, piercerLvl);

  // Eternity Upgrades
  const eterAscLvl = eter.eternal_ascendance || 0;
  const eterForgeMult = Math.pow(3.2, eterAscLvl);
  const eterCombatMult = Math.pow(4.25, eterAscLvl) * Math.pow(6.8, eter.spire_breaker || 0);
  const eterChrononMult = Math.pow(2.5, eter.chronon_cascade || 0);
  const eterIncYieldMult = 1 + (eter.chronon_cascade || 0) * 0.5;

  // Transcendence Upgrades (Layer 4)
  const transAscLvl = trans.cosmic_ascendance || 0;
  const transForgeMult = Math.pow(4.5, transAscLvl);
  const transCombatMult = Math.pow(3.5, transAscLvl) * Math.pow(3.6, trans.horizon_breaker || 0);
  const transEssenceMult = Math.pow(2.5, trans.essence_cascade || 0);
  const transIncYieldMult = 1 + (trans.essence_cascade || 0) * 0.75;
  const transCoreMult = Math.pow(1.45, trans.omega_resonance || 0);

  // Relic run upgrades
  const relicForgeMult = 1 + state.rift.relicForgeLvl * 0.55;
  const relicCombatMult = 1 + state.rift.relicCombatLvl * 0.65;
  const relicFocusMult = 1 + state.rift.relicFocusLvl * 0.15;

  // Completed Challenge bonuses (Tier 1, Tier 2 & Tier 3)
  const chalFocusMult = completed.silent_forge ? 1.8 : 1.0;
  const chalForgeMult =
    (completed.entropy_surge ? 2.5 : 1.0) *
    (completed.singularity_debt ? 6.0 : 1.0) *
    (completed.cosmic_entropy ? 8.0 : 1.0) *
    (completed.omega_gauntlet ? 10.0 : 1.0);
  const chalCombatMult =
    (completed.iron_rift ? 2.8 : 1.0) *
    (completed.shattered_time ? 4.0 : 1.0) *
    (completed.void_eclipse ? 5.0 : 1.0) *
    (completed.omega_gauntlet ? 17.0 : 1.0);
  const chalShardMult = completed.iron_rift ? 1.5 : 1.0;
  const chalChrononMult = completed.singularity_debt ? 2.5 : 1.0;
  const chalEssenceMult = completed.cosmic_entropy ? 3.0 : 1.0;
  const chalCoreMult = completed.omega_gauntlet ? 3.0 : 1.0;
  const chalIncSpeedMult = completed.shattered_time ? 2.0 : 1.0;

  // Totals
  const forgeMult =
    focusEffects.overclock *
    grid.forgeMult *
    inc.forgeMult *
    relicForgeMult *
    sparkMult *
    chalForgeMult *
    metaForgeMult *
    eterForgeMult *
    transForgeMult;

  const combatMult =
    focusEffects.refining *
    grid.combatMult *
    inc.combatMult *
    relicCombatMult *
    constructPerkMult *
    chalCombatMult *
    metaCombatMult *
    eterCombatMult *
    transCombatMult;

  const focusSpeedMult =
    (1 + (perks.focus_reservoir || 0) * 0.25) *
    grid.focusSpeedMult *
    inc.focusMult *
    relicFocusMult *
    chalFocusMult *
    metaFocusMult;

  const sector = RIFT_SECTORS.find((s) => s.id === state.rift.sector) || RIFT_SECTORS[0];
  const costDivisor = focusEffects.harmonizing * grid.costDivisor * costPerkDiv;
  const lootMult = focusEffects.probing * grid.lootMult * getStance(state.rift.stance).lootMult * sector.lootMult;
  const attackSpeed = focusEffects.probing;

  const shardMult = shardPerkMult * grid.shardMult * inc.prestigeMult * chalShardMult * metaShardMult;
  const chrononMult = grid.chrononMult * inc.prestigeMult * chalChrononMult * eterChrononMult;
  const essenceMult = (grid.essenceMult || 1) * chalEssenceMult * transEssenceMult;
  const coreMult = (grid.coreMult || 1) * chalCoreMult * transCoreMult;

  const incubatorSpeedMult =
    grid.incubatorSpeedMult *
    (1 + (meta.temporal_reservoir || 0) * 0.35) *
    chalIncSpeedMult;

  const overdriveCap = BALANCE.baseOverdriveCap + (meta.temporal_reservoir || 0) * 300;
  const overdriveGenPerSec =
    (BALANCE.baseOverdriveGenPerSec +
      grid.chronoGen +
      (meta.temporal_reservoir || 0) * 0.25) *
    sector.odMult;

  return {
    focusEffects,
    grid,
    inc,
    forgeMult,
    combatMult,
    focusSpeedMult,
    costDivisor,
    lootMult,
    attackSpeed,
    shardMult,
    chrononMult,
    essenceMult,
    coreMult,
    incubatorSpeedMult,
    incubatorYieldMult: eterIncYieldMult * transIncYieldMult,
    piercerLvl,
    piercerDmgMult,
    spireBreakerLvl: eter.spire_breaker || 0,
    horizonBreakerLvl: trans.horizon_breaker || 0,
    overdriveCap,
    overdriveGenPerSec,
  };
}

export function isTierUnlocked(state, tierId) {
  const tier = FORGE_TIERS[tierId];
  if (!tier) return false;
  if (tierId === 0) return true;
  if (state.tiers[tierId].bought > 0 || state.tiers[tierId].amount > 0) return true;
  return state.rift.maxZoneAll >= tier.unlockZone && state.totalAetherRun >= tier.unlockAether * 0.5;
}

export function getTierCost(state, tierId, mults = null) {
  const tier = FORGE_TIERS[tierId];
  const m = mults || computeMultipliers(state);
  const extraScale =
    state.challenges.active === 'entropy_surge'
      ? 0.05
      : state.challenges.active === 'singularity_debt'
      ? 0.08
      : state.challenges.active === 'cosmic_entropy'
      ? 0.12
      : 0;
  const scale = tier.costScale + extraScale;
  const bought = state.tiers[tierId].bought;
  return (tier.baseCost * Math.pow(scale, bought)) / m.costDivisor;
}

export function getTierBulkCost(state, tierId, count, mults = null) {
  const tier = FORGE_TIERS[tierId];
  const m = mults || computeMultipliers(state);
  const extraScale =
    state.challenges.active === 'entropy_surge'
      ? 0.05
      : state.challenges.active === 'singularity_debt'
      ? 0.08
      : state.challenges.active === 'cosmic_entropy'
      ? 0.12
      : 0;
  const r = tier.costScale + extraScale;
  const first = getTierCost(state, tierId, m);
  if (count <= 1) return first;
  return first * ((Math.pow(r, count) - 1) / (r - 1));
}

export function getTierProduction(state, tierId, mults = null) {
  const tier = FORGE_TIERS[tierId];
  const m = mults || computeMultipliers(state);
  const entry = state.tiers[tierId];
  if (entry.amount <= 0) return 0;
  const milestones = Math.floor(entry.bought / tier.milestoneStep);
  // Softcap milestone exponent past 10 milestones (100 bought) to prevent float64 Infinity in deep endgame
  const milestoneBonus =
    milestones <= 10
      ? Math.pow(tier.milestoneMult, milestones)
      : Math.pow(tier.milestoneMult, 10) * Math.pow(1 + (milestones - 10) * 0.5, 2);
  // Tier 0 gets full forgeMult; higher cascading tiers scale with forgeMult^0.05 to keep 14 tiers bounded across 100-day play
  const mult = tierId === 0 ? m.forgeMult : Math.pow(m.forgeMult, 0.05);
  return entry.amount * tier.baseProd * milestoneBonus * mult;
}

export function getClickAether(state, mults = null) {
  const m = mults || computeMultipliers(state);
  const t0Prod = getTierProduction(state, 0, m);
  return Math.max(BALANCE.baseClickAether * Math.sqrt(m.forgeMult), t0Prod * 0.35 + BALANCE.baseClickAether);
}
