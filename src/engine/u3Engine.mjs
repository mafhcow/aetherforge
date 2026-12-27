/**
 * The Sovereign Expanse (Phases XIX–XXVI, Zones 1–300) Core Deterministic Engine.
 * Pure, DOM-free ES module: Entry, Multipliers with exact .breakdown, Per-Zone Banked Echoes,
 * Overkill & Multi-Zone Overkill, 6 Boss Archetypes + 12 Super-Bosses, Sovereign Ascension,
 * Progressive Perk Visibility, Armaments, Chassis, Warden Disciplines & Traits, Trials,
 * Timely Automation, Live Tick & Offline Progress.
 */

import { RIFT_STANCES, RIFT_SECTORS } from './config.mjs';
import { addLog } from './prestige.mjs';
import { recordZoneClear, recordPrestigeRun, resetRunTelemetry, tickTelemetryCycles } from './telemetry.mjs';
import {
  BN_ZERO,
  BN_ONE,
  BN_INF,
  isBn,
  bn,
  bnAdd,
  bnSub,
  bnMul,
  bnDiv,
  bnPow,
  bnPow10,
  bnGte,
  bnLt,
  bnMax,
  bnDeserialize,
  bnCalcMaxAffordable,
} from './bignum.mjs';
import {
  U3_PHASES,
  U3_BALANCE,
  U3_TIERS,
  U3_BOSS_ARCHETYPES,
  U3_SUPER_BOSSES,
  U3_GRID_NODES,
  U3_ARMAMENTS,
  U3_AUTO_ARMAMENT_MODES,
  U3_CHASSIS,
  U3_WARDEN_DISCIPLINES,
  U3_WARDEN_TRAITS,
  U3_PERKS,
  U3_TRIALS,
  U3_CONDUIT_CORES,
  U3_ASTROLABE_CROWNS,
} from './u3Config.mjs';
import {
  U3_MAX_GRID_CELLS,
  getU3GridDimension,
  remapU3GridCells,
  evaluateU3Grid,
  loadU3GridLoadout,
} from './u3Grid.mjs';
import {
  U3_CONDUIT_MAX_CELLS,
  isU3ConduitUnlocked,
  getU3ConduitDimensions,
  remapU3ConduitCells,
  evaluateU3Conduit,
  stepU3Conduit,
  getU3ConduitCoreCost,
  getU3ConduitCoreEffects,
  buyU3ConduitCore,
} from './u3Conduit.mjs';
import {
  U3_ASTROLABE_MAX_RINGS,
  isU3AstrolabeUnlocked,
  evaluateU3Astrolabe,
  stepU3Astrolabe,
  getU3AstrolabeCrownCost,
  getU3AstrolabeCrownEffects,
  buyU3AstrolabeCrown,
} from './u3Astrolabe.mjs';

// ============================================================================
// 1. STATE CREATION & DEFAULT MERGING
// ============================================================================

export function createInitialU3State() {
  const armaments = {};
  for (const a of U3_ARMAMENTS) armaments[a.id] = 0;

  const perks = {};
  for (const p of U3_PERKS) perks[p.id] = 0;

  const trialsCompleted = {};
  for (const t of U3_TRIALS) trialsCompleted[t.id] = false;

  const superBossesCleared = {};
  for (const sb of U3_SUPER_BOSSES) superBossesCleared[sb.id] = false;

  const conduitCores = {};
  for (const c of U3_CONDUIT_CORES) conduitCores[c.id] = 0;

  const astrolabeCrowns = {};
  for (const c of U3_ASTROLABE_CROWNS) astrolabeCrowns[c.id] = 0;

  const defaultRings = Array.from({ length: U3_ASTROLABE_MAX_RINGS }, (_, i) => ({
    body: i === 0 ? 'solar_core' : i === 1 ? 'gravity_well' : i === 2 ? 'pendulum' : null,
    gear: i === 0 ? 'g1' : i === 1 ? 'g2' : 'g3',
    startSlot: (i * 4) % 12,
  }));

  const defaultConduitCells = Array(U3_CONDUIT_MAX_CELLS).fill(null);
  const defaultConduitLevels = Array(U3_CONDUIT_MAX_CELLS).fill(0);
  defaultConduitCells[0] = 'extractor';
  defaultConduitLevels[0] = 1;

  return {
    playTime: 0,
    runTime: 0,
    aether: BN_ZERO,
    totalAetherRun: BN_ZERO,
    totalAetherAll: BN_ZERO,
    dust: 0,
    totalDustRun: 0,

    tiers: U3_TIERS.map(() => ({ amount: BN_ZERO, bought: 0 })),
    armaments,
    chassisTier: 1,
    autoArmamentMode: 'balanced',

    rift: {
      zone: 1,
      cell: 1,
      maxZoneRun: 0,
      maxZoneAll: 1,
      lastEchoZone: 0,
      constructs: 0,
      constructHp: 0,
      enemyHp: U3_BALANCE.enemyHpBase,
      enemyMaxHp: U3_BALANCE.enemyHpBase,
      stance: 'balanced',
      sector: 'core',
      pendingSector: null,
      autoNebulaZone: 0,
      respawnTimer: 0,
      kills: 0,
      attackAccumulator: 0,
      bossHitStreak: 0,
      bossClearedZonesRun: {},
    },

    grid: {
      cells: Array(U3_MAX_GRID_CELLS).fill(null),
      unlockedNodes: ['cryo_core', 'pyro_furnace'],
      activeLoadout: 'push',
      loadouts: {
        push: Array(U3_MAX_GRID_CELLS).fill(null),
        farm: Array(U3_MAX_GRID_CELLS).fill(null),
        harvest: Array(U3_MAX_GRID_CELLS).fill(null),
      },
      autoLoadout: {
        enabled: false,
        farmUntilZone: 0,
        harvestAtZone: 0,
      },
    },

    warden: {
      level: 0,
      xp: 0,
      totalXp: 0,
      runXp: 0,
      discipline: 'executioner',
    },

    overdrive: {
      bankSeconds: 0,
      active: false,
    },

    ascension: {
      count: 0,
      echoes: 0,
      totalEchoes: 0,
      bankedEchoes: 0,
      sovereignCleared: false,
    },

    perks,
    superBossesCleared,

    trials: {
      active: null,
      completed: trialsCompleted,
    },

    conduit: {
      lumens: 0,
      totalLumens: 0,
      cells: defaultConduitCells,
      levels: defaultConduitLevels,
      cores: conduitCores,
    },

    astrolabe: {
      harmonics: 0,
      totalHarmonics: 0,
      rings: defaultRings,
      crowns: astrolabeCrowns,
    },

    automation: {
      autoForge: true,
      autoDeploy: true,
      autoArmaments: true,
      autoChassis: true,
      autoPerks: true,
      autoPerkMaxPct: 100,
      autoConduit: true,
      autoAstrolabe: true,
    },
  };
}

export function mergeU3WithDefaults(raw) {
  const base = createInitialU3State();
  if (!raw || typeof raw !== 'object') return base;

  const normGrid = (arr, fallback) => {
    const out = fallback.slice(0, U3_MAX_GRID_CELLS);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(U3_MAX_GRID_CELLS, arr.length); i++) out[i] = arr[i] || null;
    }
    return out;
  };

  const normConduitCells = (arr, fallback) => {
    const out = fallback.slice(0, U3_CONDUIT_MAX_CELLS);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(U3_CONDUIT_MAX_CELLS, arr.length); i++) out[i] = arr[i] || null;
    }
    return out;
  };

  const normConduitLevels = (arr, fallback) => {
    const out = fallback.slice(0, U3_CONDUIT_MAX_CELLS);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(U3_CONDUIT_MAX_CELLS, arr.length); i++) out[i] = Math.max(0, Math.floor(Number(arr[i]) || 0));
    }
    return out;
  };

  const rings = Array.from({ length: U3_ASTROLABE_MAX_RINGS }, (_, i) => {
    const rr = raw.astrolabe?.rings?.[i];
    return rr && typeof rr === 'object'
      ? { body: rr.body || null, gear: rr.gear || 'g1', startSlot: Number(rr.startSlot) || 0 }
      : base.astrolabe.rings[i];
  });

  return {
    ...base,
    ...raw,
    aether: bnDeserialize(raw.aether),
    totalAetherRun: bnDeserialize(raw.totalAetherRun),
    totalAetherAll: bnDeserialize(raw.totalAetherAll),
    tiers: U3_TIERS.map((_, i) => ({
      amount: bnDeserialize(raw.tiers?.[i]?.amount),
      bought: Math.max(0, Math.floor(Number(raw.tiers?.[i]?.bought) || 0)),
    })),
    armaments: { ...base.armaments, ...(raw.armaments || {}) },
    rift: {
      ...base.rift,
      ...(raw.rift || {}),
      bossClearedZonesRun: { ...(raw.rift?.bossClearedZonesRun || {}) },
    },
    grid: {
      ...base.grid,
      ...(raw.grid || {}),
      cells: normGrid(raw.grid?.cells, base.grid.cells),
      unlockedNodes: Array.isArray(raw.grid?.unlockedNodes)
        ? [...new Set([...base.grid.unlockedNodes, ...raw.grid.unlockedNodes])]
        : base.grid.unlockedNodes,
      loadouts: {
        push: normGrid(raw.grid?.loadouts?.push, base.grid.loadouts.push),
        farm: normGrid(raw.grid?.loadouts?.farm, base.grid.loadouts.farm),
        harvest: normGrid(raw.grid?.loadouts?.harvest, base.grid.loadouts.harvest),
      },
      autoLoadout: { ...base.grid.autoLoadout, ...(raw.grid?.autoLoadout || {}) },
    },
    warden: { ...base.warden, ...(raw.warden || {}) },
    overdrive: { ...base.overdrive, ...(raw.overdrive || {}) },
    ascension: { ...base.ascension, ...(raw.ascension || {}) },
    perks: { ...base.perks, ...(raw.perks || {}) },
    superBossesCleared: { ...base.superBossesCleared, ...(raw.superBossesCleared || {}) },
    trials: {
      active: raw.trials?.active || null,
      completed: { ...base.trials.completed, ...(raw.trials?.completed || {}) },
    },
    conduit: {
      ...base.conduit,
      ...(raw.conduit || {}),
      cells: normConduitCells(raw.conduit?.cells, base.conduit.cells),
      levels: normConduitLevels(raw.conduit?.levels, base.conduit.levels),
      cores: { ...base.conduit.cores, ...(raw.conduit?.cores || {}) },
    },
    astrolabe: {
      ...base.astrolabe,
      ...(raw.astrolabe || {}),
      rings,
      crowns: { ...base.astrolabe.crowns, ...(raw.astrolabe?.crowns || {}) },
    },
    automation: {
      ...base.automation,
      ...(raw.automation || {}),
      autoDeploy: raw.automation?.autoDeploy ?? true,
      autoPerkMaxPct: Math.min(100, Math.max(1, Math.round(Number(raw.automation?.autoPerkMaxPct) || 100))),
    },
  };
}

// ============================================================================
// 2. ENTRY, PHASES, WARDEN & PROGRESSIVE PERK VISIBILITY
// ============================================================================

export function canEnterUniverse3(state) {
  if (!state || state.universe === 3) return false;
  return (
    state.universe === 2 &&
    ((state.u2?.rift?.maxZoneAll || 0) >= U3_BALANCE.entryZone ||
      Boolean(state.u2?.reckoning?.trueOmegaCleared))
  );
}

export function enterUniverse3(state) {
  if (!canEnterUniverse3(state)) return false;
  state.u2Legacy = {
    maxZoneAll: state.u2?.rift?.maxZoneAll || 200,
    totalPearls: state.u2?.reckoning?.totalPearls || 0,
    reckonings: state.u2?.reckoning?.count || 0,
    sentinelLevel: state.u2?.sentinel?.level || 0,
    enteredAt: Date.now(),
  };
  state.universe = 3;
  state.u3 = createInitialU3State();
  resetRunTelemetry(state);
  addLog(state, 'ASCENDED TO THE SOVEREIGN EXPANSE! A new 300-Zone horizon awaits.');
  return true;
}

export function getU3CurrentPhase(u3) {
  const z = Math.max(1, u3?.rift?.maxZoneAll || 1);
  for (let i = U3_PHASES.length - 1; i >= 0; i--) {
    if (z >= U3_PHASES[i].minZone) return U3_PHASES[i];
  }
  return U3_PHASES[0];
}

export function getU3WardenXpRequired(level) {
  return Math.floor(U3_BALANCE.wardenLevelBaseXp * Math.pow(U3_BALANCE.wardenLevelXpScale, Math.max(0, level)));
}

export function getU3WardenBossXp(state, zone, mults = null) {
  const m = mults || computeU3Multipliers(state);
  const arch = getU3BossArchetype(zone);
  return (
    U3_BALANCE.wardenXpBase *
    Math.pow(U3_BALANCE.wardenXpZoneGrowth, Math.max(0, zone - 1)) *
    (arch?.xpMult || 1.0) *
    (m?.wardenXpMult || 1.0)
  );
}

function awardU3WardenXp(state, xpGain) {
  const u3 = state?.u3;
  if (!u3 || !Number.isFinite(xpGain) || xpGain <= 0) return;
  u3.warden.xp += xpGain;
  u3.warden.totalXp += xpGain;
  u3.warden.runXp = (u3.warden.runXp || 0) + xpGain;
  let guard = 0;
  while (guard < 50) {
    const needed = getU3WardenXpRequired(u3.warden.level);
    if (u3.warden.xp < needed) break;
    u3.warden.xp -= needed;
    u3.warden.level += 1;
    guard++;
    const trait = U3_WARDEN_TRAITS.find((t) => t.level === u3.warden.level);
    if (trait) addLog(state, `Sovereign Warden reached Lv.${u3.warden.level}! Unlocked ${trait.title}: ${trait.desc}`);
  }
}

export function isU3PerkUnlocked(state, perkOrId) {
  const u3 = state?.u3;
  if (!u3) return false;
  const perk = typeof perkOrId === 'string' ? U3_PERKS.find((p) => p.id === perkOrId) : perkOrId;
  if (!perk) return false;
  if ((u3.perks[perk.id] || 0) > 0) return true;
  const req = perk.unlockReq || { type: 'always' };
  switch (req.type) {
    case 'always':
      return true;
    case 'zone':
      return (u3.rift.maxZoneAll || 1) >= req.value;
    case 'superBoss':
      return Boolean(u3.superBossesCleared?.[req.value]);
    case 'trial':
      return Boolean(u3.trials?.completed?.[req.value]);
    case 'conduitTier':
      return isU3ConduitUnlocked(state) && getU3ConduitCoreEffects(u3).totalCoreLevels >= req.value;
    case 'astrolabeCrown':
      return isU3AstrolabeUnlocked(state) && getU3AstrolabeCrownEffects(u3).totalCrownLevels >= req.value;
    case 'ascensions':
      return (u3.ascension.count || 0) >= req.value;
    default:
      return true;
  }
}

export function getVisibleU3Perks(state) {
  return U3_PERKS.filter((p) => isU3PerkUnlocked(state, p));
}

export function getU3PerkCost(perkId, currentLevel) {
  const p = U3_PERKS.find((x) => x.id === perkId);
  if (!p || currentLevel >= p.maxLevel) return Infinity;
  return Math.floor(p.baseCost * Math.pow(p.costScale, currentLevel));
}

export function buyU3Perk(state, perkId) {
  const u3 = state?.u3;
  if (!u3 || !isU3PerkUnlocked(state, perkId)) return false;
  const p = U3_PERKS.find((x) => x.id === perkId);
  if (!p) return false;
  const lv = u3.perks[perkId] || 0;
  if (lv >= p.maxLevel) return false;
  const cost = getU3PerkCost(perkId, lv);
  if (u3.ascension.echoes < cost) return false;
  const oldDim = getU3GridDimension(u3);
  u3.ascension.echoes -= cost;
  u3.perks[perkId] = lv + 1;
  const newDim = getU3GridDimension(u3);
  if (newDim > oldDim && u3.grid) {
    u3.grid.cells = remapU3GridCells(u3.grid.cells, oldDim, newDim);
    if (u3.grid.loadouts) {
      for (const name of ['push', 'farm', 'harvest']) {
        if (Array.isArray(u3.grid.loadouts[name])) {
          u3.grid.loadouts[name] = remapU3GridCells(u3.grid.loadouts[name], oldDim, newDim);
        }
      }
    }
  }
  return true;
}

// ============================================================================
// 3. MULTIPLIERS WITH EXACT .breakdown (ZERO DUPLICATED UI MATH)
// ============================================================================

export function computeU3Multipliers(state) {
  const u3 = state?.u3;
  if (!u3) return null;

  const p = u3.perks || {};
  const t = u3.trials?.completed || {};
  const activeTrial = u3.trials?.active || null;
  const sb = u3.superBossesCleared || {};
  const grid = evaluateU3Grid(u3);
  const conduit = isU3ConduitUnlocked(state) ? evaluateU3Conduit(u3) : { lumensPerHr: 0 };
  const conduitFx = isU3ConduitUnlocked(state) ? getU3ConduitCoreEffects(u3) : { forgeMult: 1, combatMult: 1, echoMult: 1, dustMult: 1 };
  const astrolabe = isU3AstrolabeUnlocked(state) ? evaluateU3Astrolabe(u3) : { harmonicsPerHr: 0 };
  const astrolabeFx = isU3AstrolabeUnlocked(state) ? getU3AstrolabeCrownEffects(u3) : { forgeMult: 1, combatMult: 1, echoMult: 1, wardenXpMult: 1 };

  const wardenLv = u3.warden?.level || 0;
  const wardenPowerBase = Math.pow(U3_BALANCE.wardenPowerPerLevel, wardenLv);
  const wardenTrialMult = t.t_minimal_chassis ? 2.0 : 1.0;
  const wardenTraitCombat = (wardenLv >= 25 ? 2.0 : 1.0) * (wardenLv >= 35 ? 3.0 : 1.0) * (wardenLv >= 40 ? 4.0 : 1.0);
  const wardenTraitForge = wardenLv >= 35 ? 3.0 : 1.0;
  const wardenTraitEcho = (wardenLv >= 15 ? 1.40 : 1.0) * (wardenLv >= 30 ? 2.0 : 1.0) * (wardenLv >= 40 ? 2.5 : 1.0);
  const wardenTraitDust = wardenLv >= 5 ? 1.35 : 1.0;
  const wardenTraitXp = wardenLv >= 15 ? 1.50 : 1.0;

  const rawChassis = U3_CHASSIS.find((c) => c.tier === (u3.chassisTier || 1)) || U3_CHASSIS[0];
  const chassis = activeTrial === 't_minimal_chassis' ? U3_CHASSIS[0] : rawChassis;
  const chassisScale = t.t_minimal_chassis ? 2.0 : 1.0;
  const chassisAtkMult = chassis.tier > 1 ? chassis.atkMult * chassisScale : 1.0;
  const chassisHpMult = chassis.tier > 1 ? chassis.hpMult * chassisScale : 1.0;

  const rawDisc = U3_WARDEN_DISCIPLINES.find((d) => d.id === u3.warden?.discipline) || U3_WARDEN_DISCIPLINES[0];
  const discipline = activeTrial === 't_minimal_chassis' ? { id: 'disabled', atkMult: 1, hpMult: 1, echoMult: 1, dustMult: 1, overkillBonus: 0 } : rawDisc;

  // Armaments
  const armDisabled = activeTrial === 't_unarmed_expanse';
  const armExp = t.t_unarmed_expanse ? 1.35 : 1.0;
  const edgeLv = armDisabled ? 0 : (u3.armaments?.edge || 0);
  const aegisLv = armDisabled ? 0 : (u3.armaments?.aegis || 0);
  const thrLv = armDisabled ? 0 : (u3.armaments?.thrusters || 0);
  const siphLv = armDisabled ? 0 : (u3.armaments?.siphon || 0);
  const capLv = armDisabled ? 0 : (u3.armaments?.capacitor || 0);

  const armAtkMult = edgeLv > 0 ? Math.pow((1 + 0.22 * edgeLv) * Math.pow(1.07, edgeLv), armExp) : 1.0;
  const armHpMult = aegisLv > 0 ? Math.pow((1 + 0.24 * aegisLv) * Math.pow(1.075, aegisLv), armExp) : 1.0;
  const armDustMult = siphLv > 0 ? Math.pow(1.10, siphLv) : 1.0;
  const armEchoMult = capLv > 0 ? Math.pow(1.035, capLv) : 1.0;

  const attackSpeed = (1 + 1.80 * (1 - Math.exp(-thrLv / 18))) * (grid.attackSpeedMult || 1.0);
  const superBossDmgMult = grid.superBossDmgMult || 1.0;
  const critChance = Math.min(0.60, thrLv * 0.02);
  const critMult = chassis.tier >= 5 ? 3.5 : 2.5;
  const mitigation = Math.min(0.55, (aegisLv / (aegisLv + 25)) * 0.45 + (wardenLv >= 35 ? 0.10 : 0));
  const armorShredPerHit = siphLv > 0 ? 0.04 : 0;
  const armorShredCap = (siphLv > 0 ? 0.48 : 0) + (chassis.tier >= 4 ? 0.15 : 0);

  // Perks
  const perkForgeMult =
    Math.pow(2.25, p.forge_power || 0) *
    Math.pow(1.50, p.syzygy_amp || 0) *
    Math.pow(2.80, p.crown_harmony || 0) *
    Math.pow(3.50, p.sovereign_apotheosis || 0);

  const perkCombatMult =
    Math.pow(2.20, p.combat_power || 0) *
    Math.pow(1.85, p.wall_breaker_1 || 0) *
    Math.pow(2.10, p.wall_breaker_2 || 0) *
    Math.pow(2.40, p.wall_breaker_3 || 0) *
    Math.pow(2.85, p.wall_breaker_4 || 0) *
    Math.pow(1.45, p.armament_mastery || 0) *
    Math.pow(2.60, p.crown_harmony || 0) *
    Math.pow(3.50, p.sovereign_apotheosis || 0) *
    Math.pow(5.00, p.eternal_crown || 0);

  const perkEchoMult =
    Math.pow(1.38, p.echo_amplifier || 0) *
    Math.pow(1.55, p.echo_singularity || 0) *
    Math.pow(1.80, p.zenith_echo || 0) *
    Math.pow(2.25, p.eternal_crown || 0);

  const perkDustMult = Math.pow(1.75, p.dust_harvester || 0);

  // Super-Boss & Trial permanent rewards
  const sbForgeMult = sb.sb_150 ? 2.0 : 1.0;
  const sbCombatMult = (sb.sb_075 ? 1.5 : 1.0) * (sb.sb_150 ? 2.0 : 1.0) * (sb.sb_250 ? 3.0 : 1.0);
  const sbEchoMult = (sb.sb_025 ? 1.2 : 1.0) * (sb.sb_125 ? 1.35 : 1.0) * (sb.sb_225 ? 2.5 : 1.0) * (sb.sb_275 ? 3.0 : 1.0);

  const trialForgeMult = t.t_apex_ascetic ? 6.0 : 1.0;
  const trialCombatMult = (t.t_boss_rush ? 2.5 : 1.0) * (t.t_sovereign_gauntlet ? 4.0 : 1.0) * (t.t_apex_ascetic ? 6.0 : 1.0);
  const trialEchoMult = (t.t_boss_rush ? 1.25 : 1.0) * (t.t_apex_ascetic ? 3.0 : 1.0);

  // Overdrive
  const overdriveActive = u3.overdrive?.active && activeTrial !== 't_prism_trial';
  const overdriveMult = overdriveActive ? U3_BALANCE.overdriveMult : 1.0;

  // Build exact breakdown arrays (product === final multiplier!)
  const forgeFactors = [
    { label: 'Sovereign Circuit', value: grid.forgeMult },
    { label: 'Sovereign Perks', value: perkForgeMult },
    { label: 'Sovereign Warden', value: wardenPowerBase * wardenTrialMult * wardenTraitForge },
    { label: 'Prism Conduit Cores', value: conduitFx.forgeMult },
    { label: 'Astrolabe Crowns', value: astrolabeFx.forgeMult },
    { label: 'Super-Bosses & Trials', value: sbForgeMult * trialForgeMult },
    { label: 'Overdrive', value: overdriveMult },
  ];

  const atkFactors = [
    { label: 'Sovereign Circuit', value: grid.atkMult },
    { label: 'Sovereign Armaments', value: armAtkMult },
    { label: 'Chassis Evolution', value: chassisAtkMult },
    { label: 'Sovereign Perks', value: perkCombatMult },
    { label: 'Sovereign Warden', value: wardenPowerBase * wardenTrialMult * wardenTraitCombat * discipline.atkMult },
    { label: 'Prism Conduit Cores', value: conduitFx.combatMult },
    { label: 'Astrolabe Crowns', value: astrolabeFx.combatMult },
    { label: 'Super-Bosses & Trials', value: sbCombatMult * trialCombatMult },
    { label: 'Overdrive', value: overdriveMult },
  ];

  const hpFactors = [
    { label: 'Sovereign Circuit', value: grid.hpMult },
    { label: 'Sovereign Armaments', value: armHpMult },
    { label: 'Chassis Evolution', value: chassisHpMult },
    { label: 'Sovereign Perks', value: perkCombatMult },
    { label: 'Sovereign Warden', value: wardenPowerBase * wardenTrialMult * wardenTraitCombat * discipline.hpMult },
    { label: 'Prism Conduit Cores', value: conduitFx.combatMult },
    { label: 'Astrolabe Crowns', value: astrolabeFx.combatMult },
    { label: 'Super-Bosses & Trials', value: sbCombatMult * trialCombatMult },
  ];

  const dustFactors = [
    { label: 'Sovereign Circuit', value: grid.dustMult },
    { label: 'Dust Siphon', value: armDustMult },
    { label: 'Sovereign Perks', value: perkDustMult },
    { label: 'Sovereign Warden', value: wardenTraitDust * discipline.dustMult },
    { label: 'Prism Conduit Cores', value: conduitFx.dustMult },
  ];

  const echoFactors = [
    { label: 'Sovereign Circuit', value: grid.echoMult },
    { label: 'Echo Capacitor', value: armEchoMult },
    { label: 'Chassis Evolution', value: chassis.echoMult },
    { label: 'Sovereign Perks', value: perkEchoMult },
    { label: 'Sovereign Warden', value: wardenTraitEcho * discipline.echoMult },
    { label: 'Prism Conduit Cores', value: conduitFx.echoMult },
    { label: 'Astrolabe Crowns', value: astrolabeFx.echoMult },
    { label: 'Super-Bosses & Trials', value: sbEchoMult * trialEchoMult },
  ];

  const prod = (arr) => arr.reduce((acc, f) => acc * f.value, 1.0);

  const forgeMult = prod(forgeFactors);
  const atkMult = prod(atkFactors);
  const hpMult = prod(hpFactors);
  const dustMult = prod(dustFactors);
  const echoMult = prod(echoFactors);

  const wardenXpMult =
    grid.wardenXpMult *
    (1 + (p.warden_xp_boost || 0) * 0.45) *
    Math.pow(2.0, p.zenith_echo || 0) *
    wardenTraitXp *
    astrolabeFx.wardenXpMult;

  const overkillDisabled = activeTrial === 't_apex_ascetic';
  const overkillCells = overkillDisabled
    ? 0
    : Math.min(
        U3_BALANCE.overkillMaxCells,
        U3_BALANCE.overkillBaseCells +
          (p.overkill_surge || 0) +
          (chassis.overkillBonus || 0) +
          (discipline.overkillBonus || 0) +
          (wardenLv >= 5 ? 1 : 0) +
          (grid.overkillBonus || 0)
      );
  const overkillCarry = overkillDisabled ? 0 : Math.min(0.95, 0.50 + (p.overkill_surge || 0) * 0.08 + capLv * 0.01);

  const multiZoneOverkillCap = overkillDisabled
    ? 0
    : Math.min(
        U3_BALANCE.multiZoneOverkillMax,
        (sb.sb_100 ? 1 : 0) +
          (p.multi_overkill || 0) +
          (sb.sb_250 ? 2 : 0) +
          (wardenLv >= 30 ? 2 : 0)
      );

  const zoneSkipBonus = p.zone_skip_1 || 0;

  return {
    forgeMult,
    atkMult,
    hpMult,
    dustMult,
    echoMult,
    wardenXpMult,
    attackSpeed,
    superBossDmgMult,
    critChance,
    critMult,
    mitigation,
    armorShredPerHit,
    armorShredCap,
    overkillCells,
    overkillCarry,
    multiZoneOverkillCap,
    zoneSkipBonus,
    grid,
    conduit,
    astrolabe,
    warden: { level: wardenLv, powerBase: wardenPowerBase },
    chassis,
    discipline,
    breakdown: {
      forge: forgeFactors,
      atk: atkFactors,
      hp: hpFactors,
      dust: dustFactors,
      echo: echoFactors,
    },
  };
}

// ============================================================================
// 4. FORGE TIERS, ARMAMENTS, CHASSIS & CONSTRUCTS
// ============================================================================

export function isU3TierUnlocked(state, tierId) {
  const cfg = U3_TIERS[tierId];
  if (!cfg) return false;
  return (state?.u3?.rift?.maxZoneAll || 1) >= cfg.unlockZone;
}

export function getU3TierCost(state, tierId) {
  const cfg = U3_TIERS[tierId];
  if (!cfg) return BN_INF;
  const bought = state?.u3?.tiers?.[tierId]?.bought || 0;
  return bnMul(cfg.baseCost, bnPow(cfg.costScale, bought));
}

export function getU3TierBulkCost(state, tierId, count = 1) {
  const cfg = U3_TIERS[tierId];
  const n = Math.floor(Number(count) || 0);
  if (!cfg || n <= 0) return BN_ZERO;
  const c0 = getU3TierCost(state, tierId);
  if (n === 1) return c0;
  const r = cfg.costScale;
  if (r <= 1) return bnMul(c0, n);
  return bnDiv(bnMul(c0, bnSub(bnPow(r, n), BN_ONE)), r - 1);
}

export function getU3TierProduction(state, tierId, mults = null) {
  const u3 = state?.u3;
  const cfg = U3_TIERS[tierId];
  if (!u3 || !cfg) return BN_ZERO;
  const t = u3.tiers?.[tierId];
  const amt = bn(t?.amount || 0);
  if (amt.m <= 0) return BN_ZERO;
  const m = mults || computeU3Multipliers(state);
  const ms = bnPow(cfg.milestoneMult, Math.floor((t?.bought || 0) / cfg.milestoneStep));
  const tierForgeMult = tierId === 0 ? m.forgeMult : Math.pow(Math.max(1, m.forgeMult), 0.15);
  return bnMul(bnMul(amt, ms), cfg.baseProd * tierForgeMult);
}

export function getU3AetherPerSec(state, mults = null) {
  return getU3TierProduction(state, 0, mults);
}

export function buyU3Tier(state, tierId, count = 'max') {
  const u3 = state?.u3;
  if (!u3 || !isU3TierUnlocked(state, tierId)) return 0;
  const cfg = U3_TIERS[tierId];
  const t = u3.tiers[tierId];
  const maxTry = count === 'max' ? 100 : Math.max(1, Math.floor(Number(count) || 1));
  const curAether = bn(u3.aether);
  const { count: boughtNow, totalCost } = bnCalcMaxAffordable(
    curAether,
    t.bought,
    Infinity,
    cfg.baseCost,
    cfg.costScale,
    maxTry
  );
  if (boughtNow <= 0) return 0;
  u3.aether = bnMax(BN_ZERO, bnSub(curAether, totalCost));
  t.amount = bnAdd(t.amount, boughtNow);
  t.bought += boughtNow;
  return boughtNow;
}

export function buyMaxU3Tiers(state) {
  let total = 0;
  for (let i = U3_TIERS.length - 1; i >= 0; i--) {
    if (isU3TierUnlocked(state, i)) total += buyU3Tier(state, i, 'max');
  }
  return total;
}

export function getU3ConstructCost(state) {
  const n = state?.u3?.rift?.constructs || 0;
  return bnMul(U3_BALANCE.constructBaseCostAether, bnPow(U3_BALANCE.constructCostScale, n));
}

export function buildU3Constructs(state, count = 'max') {
  const u3 = state?.u3;
  if (!u3) return 0;
  const maxTry = count === 'max' ? 50 : Math.max(1, Math.floor(Number(count) || 1));
  const curAether = bn(u3.aether);
  const { count: built, totalCost } = bnCalcMaxAffordable(
    curAether,
    u3.rift.constructs || 0,
    Infinity,
    U3_BALANCE.constructBaseCostAether,
    U3_BALANCE.constructCostScale,
    maxTry
  );
  if (built > 0) {
    u3.aether = bnMax(BN_ZERO, bnSub(curAether, totalCost));
    u3.rift.constructs += built;
    const stats = getU3ConstructStats(state);
    if (u3.rift.constructHp <= 0 && u3.rift.respawnTimer <= 0) u3.rift.constructHp = stats.maxHp;
    else if (u3.rift.constructHp > 0) u3.rift.constructHp = Math.min(stats.maxHp, u3.rift.constructHp + stats.maxHp * 0.25);
  }
  return built;
}

export function getU3ArmamentCost(state, armId) {
  const u3 = state?.u3;
  const cfg = U3_ARMAMENTS.find((a) => a.id === armId);
  if (!u3 || !cfg) return { aether: BN_INF, dust: Infinity };
  const lv = u3.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return { aether: BN_INF, dust: Infinity };
  const mastery = u3.perks?.armament_mastery || 0;
  const scaleReduce = Math.min(0.06, mastery * 0.005);
  const trialCostMult = u3.trials?.active === 't_sovereign_gauntlet' ? 5.0 : 1.0;
  return {
    aether: bnMul(cfg.baseAether * trialCostMult, bnPow(Math.max(1.14, cfg.aetherScale - scaleReduce), lv)),
    dust: Math.max(1, Math.floor(cfg.baseDust * Math.pow(Math.max(1.12, cfg.dustScale - scaleReduce), lv) * trialCostMult)),
  };
}

export function buyU3Armament(state, armId) {
  const u3 = state?.u3;
  if (!u3 || u3.trials?.active === 't_unarmed_expanse') return false;
  const cfg = U3_ARMAMENTS.find((a) => a.id === armId);
  if (!cfg) return false;
  const lv = u3.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU3ArmamentCost(state, armId);
  const curAether = bn(u3.aether);
  if (bnLt(curAether, cost.aether) || u3.dust < cost.dust) return false;
  u3.aether = bnMax(BN_ZERO, bnSub(curAether, cost.aether));
  u3.dust -= cost.dust;
  u3.armaments[armId] = lv + 1;
  return true;
}

export function buyU3ArmamentMax(state, armId, maxBuys = 100) {
  let bought = 0;
  for (let i = 0; i < maxBuys; i++) {
    if (!buyU3Armament(state, armId)) break;
    bought++;
  }
  return bought;
}

export function buyAllU3ArmamentsMax(state, maxBuys = 100) {
  const u3 = state?.u3;
  if (!u3 || u3.trials?.active === 't_unarmed_expanse') return 0;
  const mode = U3_AUTO_ARMAMENT_MODES[u3.autoArmamentMode] || U3_AUTO_ARMAMENT_MODES.balanced;
  let total = 0;
  for (let g = 0; g < maxBuys; g++) {
    let picked = null;
    const curAether = bn(u3.aether);
    if (mode.strategy === 'cheapest') {
      let bestDust = Infinity;
      for (const id of mode.armamentIds) {
        const c = getU3ArmamentCost(state, id);
        if (bnGte(curAether, c.aether) && u3.dust >= c.dust && c.dust < bestDust) {
          bestDust = c.dust;
          picked = id;
        }
      }
    } else {
      for (const id of mode.armamentIds) {
        const c = getU3ArmamentCost(state, id);
        if (bnGte(curAether, c.aether) && u3.dust >= c.dust) {
          picked = id;
          break;
        }
      }
    }
    if (!picked || !buyU3Armament(state, picked)) break;
    total++;
  }
  return total;
}

export function upgradeU3Chassis(state) {
  const u3 = state?.u3;
  if (!u3 || u3.trials?.active === 't_minimal_chassis') return false;
  const next = U3_CHASSIS.find((c) => c.tier === (u3.chassisTier || 1) + 1);
  if (!next) return false;
  const curAether = bn(u3.aether);
  if ((u3.rift.maxZoneAll || 1) < next.unlockZone || bnLt(curAether, next.costAether)) return false;
  u3.aether = bnMax(BN_ZERO, bnSub(curAether, next.costAether));
  u3.chassisTier = next.tier;
  return true;
}

export function setU3WardenDiscipline(state, disciplineId) {
  const u3 = state?.u3;
  if (!u3 || !U3_WARDEN_DISCIPLINES.some((d) => d.id === disciplineId)) return false;
  u3.warden.discipline = disciplineId;
  const cStats = getU3ConstructStats(state);
  if (u3.rift.constructHp > cStats.maxHp) u3.rift.constructHp = cStats.maxHp;
  return true;
}

export function setU3Stance(state, stanceId) {
  const u3 = state?.u3;
  if (!u3 || !RIFT_STANCES.some((s) => s.id === stanceId)) return false;
  u3.rift.stance = stanceId;
  const cStats = getU3ConstructStats(state);
  if (u3.rift.constructHp > cStats.maxHp) u3.rift.constructHp = cStats.maxHp;
  return true;
}

export function setU3Sector(state, sectorId) {
  const u3 = state?.u3;
  if (!u3 || !RIFT_SECTORS.some((s) => s.id === sectorId)) return false;
  if (u3.rift.sector === sectorId) {
    u3.rift.pendingSector = null;
    return 'applied';
  }
  const canSwitchNow =
    sectorId === 'nebula' ||
    u3.rift.sector === 'nebula' ||
    u3.rift.constructs <= 0 ||
    u3.rift.respawnTimer > 0 ||
    (u3.rift.cell === 1 && u3.rift.enemyHp >= u3.rift.enemyMaxHp - 1e-6);
  if (canSwitchNow) {
    const leavingNebula = u3.rift.sector === 'nebula' && sectorId !== 'nebula';
    u3.rift.sector = sectorId;
    u3.rift.pendingSector = null;
    u3.rift.bossHitStreak = 0;
    if (leavingNebula) u3.rift.cell = 1;
    const eStats = getU3EnemyStats(state);
    u3.rift.enemyMaxHp = eStats.maxHp;
    u3.rift.enemyHp = eStats.maxHp;
    return 'applied';
  }
  u3.rift.pendingSector = sectorId;
  return 'queued';
}

export function setU3AutoNebulaZone(state, zone) {
  const u3 = state?.u3;
  if (!u3) return 0;
  const num = Math.floor(Number(zone) || 0);
  const val = Number.isFinite(num) && num >= 1 ? num : 0;
  u3.rift.autoNebulaZone = val;
  if (val > 0 && u3.rift.zone >= val && u3.rift.sector !== 'nebula') {
    setU3Sector(state, 'nebula');
  }
  return val;
}

export function setU3AutoArmamentMode(state, mode) {
  if (!state?.u3 || !U3_AUTO_ARMAMENT_MODES[mode]) return false;
  state.u3.autoArmamentMode = mode;
  return true;
}

export function setU3AutoPerkMaxPct(state, pct) {
  if (!state?.u3) return false;
  state.u3.automation.autoPerkMaxPct = Math.min(100, Math.max(1, Math.round(Number(pct) || 100)));
  return true;
}

export function toggleU3Overdrive(state) {
  const u3 = state?.u3;
  if (!u3 || u3.trials?.active === 't_prism_trial') {
    if (u3) u3.overdrive.active = false;
    return false;
  }
  if (u3.overdrive.active) {
    u3.overdrive.active = false;
    return false;
  }
  if (u3.overdrive.bankSeconds >= 1) {
    u3.overdrive.active = true;
    return true;
  }
  return false;
}

// ============================================================================
// 5. COMBAT, BOSSES, SUPER-BOSSES, OVERKILL & PER-ZONE BANKED ECHOES
// ============================================================================

export function getU3BossArchetype(zone) {
  const mod = ((Math.floor(zone) % 6) + 6) % 6;
  return U3_BOSS_ARCHETYPES.find((a) => a.zoneMod === mod) || U3_BOSS_ARCHETYPES[0];
}

export function getU3SuperBoss(zone) {
  return U3_SUPER_BOSSES.find((s) => s.zone === zone) || null;
}

export function getU3ConstructStats(state, mults = null) {
  const u3 = state?.u3;
  const m = mults || computeU3Multipliers(state);
  const stance = RIFT_STANCES.find((s) => s.id === u3.rift.stance) || RIFT_STANCES[0];
  const n = u3.rift.constructs || 0;
  const countFactor =
    n *
    (1 + U3_BALANCE.constructSynergyPerUnit * n) *
    Math.pow(U3_BALANCE.constructLateScale, Math.max(0, n - U3_BALANCE.constructLateStart));
  return {
    attack: countFactor * U3_BALANCE.constructBaseAtk * m.atkMult * stance.atkMult,
    maxHp: countFactor * U3_BALANCE.constructBaseHp * m.hpMult * stance.defMult,
  };
}

export function getU3EnemyStats(state, zone = null, cell = null) {
  const u3 = state?.u3;
  const z = zone !== null ? zone : u3.rift.zone;
  const c = cell !== null ? cell : u3.rift.cell;
  const isBoss = c === U3_BALANCE.cellsPerZone;
  const superBoss = isBoss ? getU3SuperBoss(z) : null;
  const archetype = isBoss ? getU3BossArchetype(z) : null;
  const activeTrial = u3.trials?.active || null;
  const sector = RIFT_SECTORS.find((s) => s.id === u3.rift.sector) || RIFT_SECTORS[0];

  let wallMult = 1.0;
  for (const w of U3_BALANCE.walls) {
    const band = Math.min(w.width, Math.max(0, z - (w.start - 1)));
    if (band <= 0) continue;
    const breakerLv = u3.perks?.[w.perkId] || 0;
    const effBase = Math.max(w.floor, w.extra - breakerLv * w.breakStep);
    wallMult *= Math.pow(effBase, band);
  }

  const baseZoneHp = U3_BALANCE.enemyHpBase * Math.pow(U3_BALANCE.enemyHpZoneGrowth, Math.max(0, z - 1));
  const bossHpFactor =
    superBoss
      ? U3_BALANCE.superBossHpMult * superBoss.hpMult
      : isBoss || activeTrial === 't_boss_rush' || activeTrial === 't_apex_ascetic'
      ? U3_BALANCE.bossHpMult
      : 1.0;
  const bossAtkFactor =
    superBoss
      ? U3_BALANCE.superBossAtkMult * superBoss.atkMult
      : isBoss
      ? U3_BALANCE.bossAtkMult
      : 1.0;

  const archHp = archetype ? archetype.hpMult : 1.0;
  const archAtk = archetype ? archetype.atkMult : 1.0;
  const trialAtk =
    (activeTrial === 't_eclipse_run' ? 2.2 : 1.0) *
    (activeTrial === 't_sovereign_gauntlet' ? 2.5 : 1.0);

  const maxHp = baseZoneHp * wallMult * (1 + (c - 1) * 0.04) * bossHpFactor * archHp * sector.hpMult;
  const attack = baseZoneHp * U3_BALANCE.enemyAtkHpRatio * wallMult * bossAtkFactor * archAtk * trialAtk * sector.atkMult;

  const regenPct =
    (archetype?.regenPct || 0) +
    (superBoss?.regenPct || 0) +
    (isBoss && activeTrial === 't_eclipse_run' ? 0.05 : 0);
  const shieldPct = Math.min(0.60, (archetype?.shieldPct || 0) + (superBoss?.shieldPct || 0));
  const thornsPct = (archetype?.thornsPct || 0) + (superBoss?.thornsPct || 0);
  const enragePerHit = archetype?.enragePerHit || 0;

  return { maxHp, attack, isBoss, superBoss, archetype, regenPct, shieldPct, thornsPct, enragePerHit };
}

/**
 * Per-zone banked Sovereign Echoes: banked IMMEDIATELY on each Zone Boss clear (z >= 15)
 * using live echoMult at the moment of clear — eliminates last-zone Harvest swapping!
 */
export function getU3ZoneEchoReward(state, zone, mults = null) {
  if (zone < U3_BALANCE.echoStartZone) return 0;
  const m = mults || computeU3Multipliers(state);
  return Math.max(
    1,
    Math.floor(
      U3_BALANCE.echoBase *
        Math.pow(U3_BALANCE.echoZoneGrowth, zone - U3_BALANCE.echoStartZone) *
        (m?.echoMult || 1.0)
    )
  );
}

export function getU3DropBreakdown(state, mults = null) {
  const u3 = state?.u3;
  if (!u3) return null;
  const m = mults || computeU3Multipliers(state);
  const z = u3.rift.zone || 1;
  const eStats = getU3EnemyStats(state);
  const sector = RIFT_SECTORS.find((s) => s.id === u3.rift.sector) || RIFT_SECTORS[0];
  const stance = RIFT_STANCES.find((st) => st.id === u3.rift.stance) || RIFT_STANCES[0];
  const arch = getU3BossArchetype(z);
  const sb = getU3SuperBoss(z);

  const baseDust = Math.pow(1.22, z - 1) * 12;
  const sectorLoot = sector.lootMult || 1;
  const stanceLoot = stance.lootMult || 1;
  const dustRows = [
    { label: `Zone ${z} Base Dust`, value: baseDust, detail: `12 × 1.22^${z - 1}` },
    { label: 'Sovereign Dust Mult', value: m.dustMult, detail: 'Grid · Armaments · Perks · Cores' },
  ];
  if (sectorLoot !== 1) dustRows.push({ label: `Sector (${sector.name})`, value: sectorLoot, detail: `×${sectorLoot}` });
  if (stanceLoot !== 1) dustRows.push({ label: `Stance (${stance.name})`, value: stanceLoot, detail: `×${stanceLoot}` });
  const dustTotal = Math.max(1, Math.floor(baseDust * m.dustMult * sectorLoot * stanceLoot));

  const echoEligible = z >= U3_BALANCE.echoStartZone;
  const echoBase = echoEligible ? U3_BALANCE.echoBase * Math.pow(U3_BALANCE.echoZoneGrowth, z - U3_BALANCE.echoStartZone) : 0;
  const echoTotal = getU3ZoneEchoReward(state, z, m);
  const echoRows = echoEligible
    ? [
        { label: `Zone ${z} Base Echoes`, value: echoBase, detail: `${U3_BALANCE.echoBase} × ${U3_BALANCE.echoZoneGrowth}^${z - U3_BALANCE.echoStartZone}` },
        { label: 'Echo Multiplier', value: m.echoMult, detail: 'Grid · Perks · Cores · Crowns · Warden' },
      ]
    : [];

  const baseXp = U3_BALANCE.wardenXpBase * Math.pow(U3_BALANCE.wardenXpZoneGrowth, Math.max(0, z - 1));
  const archXp = arch?.xpMult || 1.0;
  const xpRows = [
    { label: `Zone ${z} Base XP`, value: baseXp, detail: `${U3_BALANCE.wardenXpBase} × ${U3_BALANCE.wardenXpZoneGrowth}^${Math.max(0, z - 1)}` },
  ];
  if (archXp !== 1.0) xpRows.push({ label: `${arch.name} XP Bonus`, value: archXp, detail: `×${archXp}` });
  if (m.wardenXpMult !== 1.0) xpRows.push({ label: 'Warden XP Mult', value: m.wardenXpMult, detail: 'Grid · Perks · Crowns · Discipline' });
  const xpTotal = getU3WardenBossXp(state, z, m);

  const bossEnemy = getU3EnemyStats(state, z, U3_BALANCE.cellsPerZone);
  return {
    zone: z,
    isBoss: eStats.isBoss,
    dust: { rows: dustRows, total: dustTotal },
    echoes: {
      rows: echoRows,
      total: echoTotal,
      eligible: echoEligible,
      alreadyBanked: z <= (u3.rift.lastEchoZone || 0),
    },
    wardenXp: {
      rows: xpRows,
      total: xpTotal,
      firstClearAvailable: !u3.rift.bossClearedZonesRun?.[z],
    },
    bossTraits: {
      name: arch?.name || 'Boss',
      desc: arch?.desc || '',
      superBossName: sb ? sb.name : null,
      superBossDesc: sb ? sb.desc : null,
      regenPct: bossEnemy.regenPct,
      shieldPct: bossEnemy.shieldPct,
      thornsPct: bossEnemy.thornsPct,
      enragePerHit: bossEnemy.enragePerHit,
      mitigationPct: (m.mitigation || 0) * 100,
      overkillCells: m.overkillCells || 0,
      overkillCarryPct: (m.overkillCarry || 0) * 100,
      multiZoneOverkillCap: m.multiZoneOverkillCap || 0,
    },
  };
}

function checkU3NodeUnlocks(state) {
  const u3 = state?.u3;
  if (!u3) return;
  const z = u3.rift.maxZoneAll || 1;
  for (const [id, def] of Object.entries(U3_GRID_NODES)) {
    if (z >= def.unlockZone && !u3.grid.unlockedNodes.includes(id)) {
      u3.grid.unlockedNodes.push(id);
    }
  }
}

function creditU3ZoneClear(state, clearedZone, mults) {
  const u3 = state.u3;
  if (clearedZone > u3.rift.maxZoneRun) u3.rift.maxZoneRun = clearedZone;
  if (clearedZone > u3.rift.maxZoneAll) u3.rift.maxZoneAll = clearedZone;

  // Per-zone banked Sovereign Echoes (first clear of this zone in the current Ascension)
  if (clearedZone >= U3_BALANCE.echoStartZone && clearedZone > (u3.rift.lastEchoZone || 0)) {
    const deltaEcho = getU3ZoneEchoReward(state, clearedZone, mults);
    u3.ascension.bankedEchoes += deltaEcho;
    u3.rift.lastEchoZone = clearedZone;
  }

  // First Boss clear of this zone this run awards Sovereign Warden XP
  if (!u3.rift.bossClearedZonesRun[clearedZone]) {
    u3.rift.bossClearedZonesRun[clearedZone] = true;
    awardU3WardenXp(state, getU3WardenBossXp(state, clearedZone, mults));
  }

  // Super-Boss first-clear milestone
  const sb = getU3SuperBoss(clearedZone);
  if (sb && !u3.superBossesCleared[sb.id]) {
    const { cols: oldCols, rows: oldRows } = getU3ConduitDimensions(u3);
    u3.superBossesCleared[sb.id] = true;
    const { cols: newCols, rows: newRows } = getU3ConduitDimensions(u3);
    if (newCols !== oldCols || newRows !== oldRows) {
      remapU3ConduitCells(u3, oldCols, oldRows, newCols, newRows);
    }
    addLog(state, `SUPER-BOSS VANQUISHED! ${sb.name} (Zone ${sb.zone}): ${sb.rewardDesc}`);
    if (sb.id === 'sb_300') {
      u3.ascension.sovereignCleared = true;
    }
  }

  // Trial completion check
  if (u3.trials.active) {
    const tr = U3_TRIALS.find((x) => x.id === u3.trials.active);
    if (tr && clearedZone >= tr.goalZone) {
      u3.trials.completed[tr.id] = true;
      u3.trials.active = null;
      addLog(state, `Sovereign Trial completed: ${tr.name}! ${tr.rewardDesc}`);
    }
  }

  checkU3NodeUnlocks(state);
  recordZoneClear(state, clearedZone, {
    universe: 3,
    layer: 'echoes',
    runSec: u3.runTime || 0,
    pendingByLayer: [u3.ascension.bankedEchoes || 0],
    aether: u3.aether || 0,
    dustOrRelics: u3.dust || 0,
    runXp: u3.warden.runXp || 0,
  });
}

function stepU3Combat(state, dt, mults) {
  const u3 = state.u3;
  if (u3.rift.constructs <= 0) return;

  const cStats = getU3ConstructStats(state, mults);
  if (u3.rift.respawnTimer > 0) {
    u3.rift.respawnTimer = Math.max(0, u3.rift.respawnTimer - dt);
    if (u3.rift.respawnTimer <= 0) {
      u3.rift.constructHp = cStats.maxHp;
      if (u3.rift.pendingSector) {
        u3.rift.sector = u3.rift.pendingSector;
        u3.rift.pendingSector = null;
      }
      const es = getU3EnemyStats(state);
      u3.rift.enemyMaxHp = es.maxHp;
      u3.rift.enemyHp = es.maxHp;
    }
    return;
  }

  if (u3.rift.constructHp <= 0) u3.rift.constructHp = cStats.maxHp;
  if (u3.rift.constructHp > cStats.maxHp) u3.rift.constructHp = cStats.maxHp;
  if (u3.rift.enemyMaxHp <= 0) {
    const es = getU3EnemyStats(state);
    u3.rift.enemyMaxHp = es.maxHp;
    u3.rift.enemyHp = es.maxHp;
  }

  // Mk.III+ Chassis HP regen
  if (mults.chassis.tier >= 3) {
    u3.rift.constructHp = Math.min(cStats.maxHp, u3.rift.constructHp + cStats.maxHp * 0.02 * dt);
  }

  const sector = RIFT_SECTORS.find((s) => s.id === u3.rift.sector) || RIFT_SECTORS[0];
  u3.rift.attackAccumulator += dt * mults.attackSpeed;
  const swings = Math.min(400, Math.floor(u3.rift.attackAccumulator));
  u3.rift.attackAccumulator -= swings;

  const expectedCritFactor = 1 + mults.critChance * (mults.critMult - 1);

  for (let s = 0; s < swings; s++) {
    let eStats = getU3EnemyStats(state);
    if (eStats.maxHp !== u3.rift.enemyMaxHp) {
      u3.rift.enemyMaxHp = eStats.maxHp;
      u3.rift.enemyHp = Math.min(u3.rift.enemyHp, eStats.maxHp);
    }

    // Enemy regen per swing interval
    if (eStats.regenPct > 0) {
      u3.rift.enemyHp = Math.min(eStats.maxHp, u3.rift.enemyHp + eStats.maxHp * (eStats.regenPct / Math.max(1, mults.attackSpeed)));
    }

    const shredMult = 1 + Math.min(mults.armorShredCap, u3.rift.bossHitStreak * mults.armorShredPerHit);
    const shieldFactor = 1 - eStats.shieldPct;
    const sbDmgFactor = eStats.superBoss ? (mults.superBossDmgMult || 1.0) : 1.0;
    const hitDamage = cStats.attack * expectedCritFactor * shredMult * shieldFactor * sbDmgFactor;

    u3.rift.enemyHp -= hitDamage;
    u3.rift.bossHitStreak += 1;

    if (eStats.thornsPct > 0) {
      u3.rift.constructHp -= hitDamage * eStats.thornsPct * (1 - mults.mitigation);
    }

    if (u3.rift.enemyHp <= 0) {
      const excess = -u3.rift.enemyHp;
      const stance = RIFT_STANCES.find((st) => st.id === u3.rift.stance) || RIFT_STANCES[0];
      const dustDrop = Math.max(1, Math.floor(Math.pow(1.22, u3.rift.zone - 1) * 12 * mults.dustMult * (sector.lootMult || 1) * (stance.lootMult || 1)));
      u3.dust += dustDrop;
      u3.totalDustRun += dustDrop;
      u3.rift.kills += 1;
      u3.rift.bossHitStreak = 0;

      // Overkill cell & multi-zone cascade
      let remainingExcess = excess * mults.overkillCarry;
      let cellAdvances = 1;
      if (mults.overkillCells > 0 && remainingExcess > 0) {
        const nextCellHp = Math.max(1, eStats.maxHp);
        const extraCells = Math.min(mults.overkillCells, Math.floor(remainingExcess / nextCellHp));
        cellAdvances += extraCells;
        remainingExcess = Math.max(0, remainingExcess - extraCells * nextCellHp);
      }

      if (u3.rift.sector === 'nebula') {
        const nextCell = u3.rift.cell + cellAdvances;
        if (nextCell > U3_BALANCE.cellsPerZone && u3.rift.pendingSector) {
          u3.rift.sector = u3.rift.pendingSector;
          u3.rift.pendingSector = null;
          u3.rift.cell = 1;
        } else {
          u3.rift.cell = ((u3.rift.cell - 1 + cellAdvances) % U3_BALANCE.cellsPerZone) + 1;
        }
      } else {
        let newCell = u3.rift.cell + cellAdvances;
        let zonesClearedThisHit = 0;
        const maxZonesThisHit = 1 + mults.multiZoneOverkillCap;

        while (newCell > U3_BALANCE.cellsPerZone && zonesClearedThisHit < maxZonesThisHit) {
          const clearedZone = u3.rift.zone;
          creditU3ZoneClear(state, clearedZone, mults);
          zonesClearedThisHit++;

          // Zone skip (Anomaly Breach + Momentum Leap capped at 50% of Highest Zone)
          let zoneStep = 1;
          if (u3.rift.sector === 'breach' && !getU3SuperBoss(clearedZone + 1)) {
            zoneStep += 1;
          }
          const leapCapZone = Math.floor((u3.rift.maxZoneAll || 0) / 2);
          if (
            mults.zoneSkipBonus > 0 &&
            clearedZone < leapCapZone &&
            hitDamage >= eStats.maxHp * 2 &&
            !getU3SuperBoss(clearedZone + zoneStep)
          ) {
            const maxLeapStep = Math.max(1, leapCapZone - clearedZone);
            zoneStep = Math.min(maxLeapStep, zoneStep + mults.zoneSkipBonus);
          }
          // Never skip past an uncleared Super-Boss
          for (let k = 1; k < zoneStep; k++) {
            const checkSb = getU3SuperBoss(clearedZone + k);
            if (checkSb && !u3.superBossesCleared[checkSb.id]) {
              zoneStep = k;
              break;
            }
          }
          // Never skip past configured Auto-Nebula target zone
          if (
            u3.rift.autoNebulaZone > 0 &&
            clearedZone < u3.rift.autoNebulaZone &&
            clearedZone + zoneStep > u3.rift.autoNebulaZone
          ) {
            zoneStep = u3.rift.autoNebulaZone - clearedZone;
          }

          u3.rift.zone = Math.min(U3_BALANCE.maxZone + 50, clearedZone + zoneStep);
          u3.rift.constructHp = Math.min(cStats.maxHp, u3.rift.constructHp + cStats.maxHp * 0.40);

          // Apply queued sector swap on zone boundary
          if (u3.rift.pendingSector) {
            u3.rift.sector = u3.rift.pendingSector;
            u3.rift.pendingSector = null;
          }
          if (
            u3.rift.autoNebulaZone > 0 &&
            u3.rift.zone >= u3.rift.autoNebulaZone &&
            u3.rift.sector !== 'nebula'
          ) {
            u3.rift.sector = 'nebula';
            u3.rift.pendingSector = null;
            newCell = 1;
            break;
          }

          // Stop multi-zone cascade at Zone 300 ceiling, uncleared Super-Boss, or cap
          if (clearedZone >= U3_BALANCE.maxZone || zonesClearedThisHit >= maxZonesThisHit) {
            newCell = 1;
            break;
          }
          const nextZoneStats = getU3EnemyStats(state, u3.rift.zone, U3_BALANCE.cellsPerZone);
          if (nextZoneStats.superBoss && !u3.superBossesCleared[nextZoneStats.superBoss.id]) {
            newCell = 1;
            break;
          }

          remainingExcess *= mults.overkillCarry;
          if (remainingExcess < nextZoneStats.maxHp) {
            const nextCell1Hp = Math.max(1, getU3EnemyStats(state, u3.rift.zone, 1).maxHp);
            const spillCells =
              mults.overkillCells > 0
                ? Math.min(mults.overkillCells, U3_BALANCE.cellsPerZone - 1, Math.floor(remainingExcess / nextCell1Hp))
                : 0;
            newCell = 1 + spillCells;
            break;
          }
          remainingExcess = Math.max(0, remainingExcess - nextZoneStats.maxHp);
          newCell = U3_BALANCE.cellsPerZone + 1;
        }
        u3.rift.cell = Math.min(U3_BALANCE.cellsPerZone, Math.max(1, newCell));
      }

      const nextEs = getU3EnemyStats(state);
      u3.rift.enemyMaxHp = nextEs.maxHp;
      u3.rift.enemyHp = nextEs.maxHp;
      continue;
    }

    // Enemy counter-attack
    const enrageMult = 1 + u3.rift.bossHitStreak * eStats.enragePerHit;
    const dmgTaken = eStats.attack * enrageMult * (1 - mults.mitigation);
    u3.rift.constructHp -= dmgTaken;
    if (u3.rift.constructHp <= 0) {
      u3.rift.constructHp = 0;
      u3.rift.bossHitStreak = 0;
      u3.rift.respawnTimer = Math.max(0.8, 2.2 / Math.sqrt(mults.attackSpeed));
      u3.rift.attackAccumulator = 0;
      break;
    }
  }
}

// ============================================================================
// 6. SOVEREIGN ASCENSION & TRIALS
// ============================================================================

export function canSovereignAscend(state) {
  return (state?.u3?.ascension?.bankedEchoes || 0) > 0;
}

export function resetU3RunState(state) {
  const u3 = state?.u3;
  if (!u3) return;
  const startLv = u3.perks?.start_aether || 0;
  const startAether = startLv > 0 ? bnPow10(4 + 2 * startLv) : bn(10);

  u3.runTime = 0;
  u3.aether = startAether;
  u3.totalAetherRun = startAether;
  u3.dust = 0;
  u3.totalDustRun = 0;
  u3.tiers = U3_TIERS.map(() => ({ amount: BN_ZERO, bought: 0 }));
  for (const a of U3_ARMAMENTS) u3.armaments[a.id] = 0;
  u3.chassisTier = 1;
  u3.ascension.bankedEchoes = 0;

  u3.rift.zone = 1;
  u3.rift.cell = 1;
  u3.rift.maxZoneRun = 0;
  u3.rift.lastEchoZone = 0;
  u3.rift.pendingSector = null;
  u3.rift.constructs = 0;
  u3.rift.constructHp = 0;
  u3.rift.respawnTimer = 0;
  u3.rift.kills = 0;
  u3.rift.attackAccumulator = 0;
  u3.rift.bossHitStreak = 0;
  u3.rift.bossClearedZonesRun = {};
  if (u3.warden) u3.warden.runXp = 0;
  const es = getU3EnemyStats(state);
  u3.rift.enemyMaxHp = es.maxHp;
  u3.rift.enemyHp = es.maxHp;
}

export function doSovereignAscension(state) {
  const u3 = state?.u3;
  if (!u3 || !canSovereignAscend(state)) return 0;
  const gained = u3.ascension.bankedEchoes;
  recordPrestigeRun(state, {
    universe: 3,
    layer: 'echoes',
    runSec: u3.runTime || 0,
    reward: gained,
    maxZone: u3.rift.maxZoneRun || 0,
    pendingByLayer: [gained],
    aether: u3.aether || 0,
    dustOrRelics: u3.dust || 0,
    runXp: u3.warden.runXp || 0,
  });
  u3.ascension.echoes += gained;
  u3.ascension.totalEchoes += gained;
  u3.ascension.count += 1;
  u3.trials.active = null;
  resetU3RunState(state);
  addLog(state, `Sovereign Ascension #${u3.ascension.count}: Claimed +${gained} Sovereign Echoes!`);
  return gained;
}

export function startU3Trial(state, trialId) {
  const u3 = state?.u3;
  if (!u3) return false;
  const tr = U3_TRIALS.find((x) => x.id === trialId);
  if (!tr || (u3.rift.maxZoneAll || 1) < tr.unlockZone) return false;
  if (u3.ascension.bankedEchoes > 0) doSovereignAscension(state);
  else resetU3RunState(state);
  u3.trials.active = trialId;
  addLog(state, `Entered ${tr.name}: ${tr.desc}`);
  return true;
}

export function abandonU3Trial(state) {
  const u3 = state?.u3;
  if (!u3 || !u3.trials.active) return false;
  u3.trials.active = null;
  resetU3RunState(state);
  return true;
}

// ============================================================================
// 7. AUTOMATION, LIVE TICK & OFFLINE PROGRESS (100% O(1) MINIGAME PARITY)
// ============================================================================

function stepU3Automation(state) {
  const u3 = state.u3;
  const p = u3.perks || {};
  const auto = u3.automation || {};

  if ((p.auto_forge || 0) > 0 && auto.autoForge) {
    buyMaxU3Tiers(state);
  }
  if ((p.auto_forge || 0) > 0 && auto.autoDeploy) {
    buildU3Constructs(state, 'max');
  }

  if ((p.auto_chassis || 0) > 0 && auto.autoChassis) {
    while (upgradeU3Chassis(state)) { /* upgrade to highest affordable */ }
  }

  if ((p.auto_armaments || 0) > 0 && auto.autoArmaments && u3.trials.active !== 't_unarmed_expanse') {
    const mode = U3_AUTO_ARMAMENT_MODES[u3.autoArmamentMode] || U3_AUTO_ARMAMENT_MODES.balanced;
    for (let g = 0; g < 15; g++) {
      let picked = null;
      const curAether = bn(u3.aether);
      if (mode.strategy === 'cheapest') {
        let bestDust = Infinity;
        for (const id of mode.armamentIds) {
          const c = getU3ArmamentCost(state, id);
          if (bnGte(curAether, c.aether) && u3.dust >= c.dust && c.dust < bestDust) {
            bestDust = c.dust;
            picked = id;
          }
        }
      } else {
        for (const id of mode.armamentIds) {
          const c = getU3ArmamentCost(state, id);
          if (bnGte(curAether, c.aether) && u3.dust >= c.dust) {
            picked = id;
            break;
          }
        }
      }
      if (!picked || !buyU3Armament(state, picked)) break;
    }
  }

  if ((p.auto_loadout || 0) > 0 && u3.grid.autoLoadout?.enabled) {
    const z = u3.rift.zone;
    const al = u3.grid.autoLoadout;
    let target = 'push';
    if (al.harvestAtZone > 0 && z >= al.harvestAtZone) target = 'harvest';
    else if (al.farmUntilZone > 0 && z <= al.farmUntilZone) target = 'farm';
    if (u3.grid.activeLoadout !== target) loadU3GridLoadout(state, target);
  }

  if ((p.auto_perks || 0) > 0 && auto.autoPerks) {
    const cap = u3.ascension.echoes * ((auto.autoPerkMaxPct || 100) / 100);
    const visible = getVisibleU3Perks(state);
    for (let g = 0; g < 10; g++) {
      let bestId = null;
      let bestCost = Infinity;
      for (const pk of visible) {
        const lv = u3.perks[pk.id] || 0;
        if (lv >= pk.maxLevel) continue;
        const cost = getU3PerkCost(pk.id, lv);
        if (cost <= cap && cost <= u3.ascension.echoes && cost < bestCost) {
          bestCost = cost;
          bestId = pk.id;
        }
      }
      if (!bestId || !buyU3Perk(state, bestId)) break;
    }
  }

  if ((p.auto_conduit || 0) > 0 && auto.autoConduit && isU3ConduitUnlocked(state)) {
    for (let g = 0; g < 10; g++) {
      let bestId = null;
      let bestCost = Infinity;
      for (const c of U3_CONDUIT_CORES) {
        const lv = u3.conduit.cores[c.id] || 0;
        if (lv >= c.maxLevel) continue;
        const cost = getU3ConduitCoreCost(c.id, lv);
        if (u3.conduit.lumens >= cost && cost < bestCost) {
          bestCost = cost;
          bestId = c.id;
        }
      }
      if (!bestId || !buyU3ConduitCore(state, bestId)) break;
    }
  }

  if ((p.auto_astrolabe || 0) > 0 && auto.autoAstrolabe && isU3AstrolabeUnlocked(state)) {
    for (let g = 0; g < 10; g++) {
      let bestId = null;
      let bestCost = Infinity;
      for (const c of U3_ASTROLABE_CROWNS) {
        const lv = u3.astrolabe.crowns[c.id] || 0;
        if (lv >= c.maxLevel) continue;
        const cost = getU3AstrolabeCrownCost(c.id, lv);
        if (u3.astrolabe.harmonics >= cost && cost < bestCost) {
          bestCost = cost;
          bestId = c.id;
        }
      }
      if (!bestId || !buyU3AstrolabeCrown(state, bestId)) break;
    }
  }
}

function tickU3SingleStep(state, rawDt) {
  const u3 = state.u3;
  u3.playTime += rawDt;
  u3.runTime += rawDt;
  state.totalPlayTime = (state.totalPlayTime || 0) + rawDt;
  tickTelemetryCycles(state, rawDt);

  // Overdrive charge/drain
  if (u3.overdrive.active) {
    u3.overdrive.bankSeconds = Math.max(0, u3.overdrive.bankSeconds - rawDt);
    if (u3.overdrive.bankSeconds <= 0) u3.overdrive.active = false;
  } else {
    u3.overdrive.bankSeconds = Math.min(
      U3_BALANCE.baseOverdriveCap,
      u3.overdrive.bankSeconds + U3_BALANCE.baseOverdriveGenPerSec * rawDt
    );
  }

  const mults = computeU3Multipliers(state);

  // 1. Cascading 14 Sovereign Forge Tiers (uncapped BigNum — zero 1e300 ceiling!)
  const forgeMult = mults.forgeMult;
  const upperForgeMult = Math.pow(Math.max(1, forgeMult), 0.15);
  for (let i = U3_TIERS.length - 1; i >= 0; i--) {
    const t = u3.tiers[i];
    const amt = isBn(t.amount) ? t.amount : bn(t.amount);
    if (amt.m <= 0) continue;
    const cfg = U3_TIERS[i];
    const ms = bnPow(cfg.milestoneMult, Math.floor(t.bought / cfg.milestoneStep));
    const tierForgeMult = i === 0 ? forgeMult : upperForgeMult;
    const prod = bnMul(bnMul(amt, ms), cfg.baseProd * tierForgeMult * rawDt);
    if (i === 0) {
      u3.aether = bnAdd(u3.aether, prod);
      u3.totalAetherRun = bnAdd(u3.totalAetherRun, prod);
      u3.totalAetherAll = bnAdd(u3.totalAetherAll, prod);
    } else {
      u3.tiers[i - 1].amount = bnAdd(u3.tiers[i - 1].amount, prod);
    }
  }

  // 2. O(1) Minigames (100% live-vs-offline parity!)
  stepU3Conduit(state, rawDt);
  stepU3Astrolabe(state, rawDt);

  // 3. Sovereign Rift Combat
  stepU3Combat(state, rawDt, mults);

  // 4. Timely Automation
  stepU3Automation(state);
}

export function tickU3(state, dtSeconds) {
  if (!state?.u3 || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  if (dtSeconds <= 5.0) {
    tickU3SingleStep(state, dtSeconds);
    return;
  }
  const maxSteps = dtSeconds <= 1800 ? 10 : dtSeconds <= 3600 ? 20 : 60;
  const stepSize = Math.max(5.0, dtSeconds / maxSteps);
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(stepSize, remaining);
    tickU3SingleStep(state, dt);
    remaining -= dt;
  }
}

export function applyU3OfflineProgress(state, now = Date.now()) {
  if (!state?.u3) return { elapsed: 0 };
  const last = state.lastTickAt || now;
  const elapsed = Math.max(0, Math.min(86400 * 7, (now - last) / 1000));
  state.lastTickAt = now;
  if (elapsed < 1) return { elapsed: 0 };

  const aetherBefore = bn(state.u3.aether);
  const dustBefore = state.u3.dust;
  const lumensBefore = state.u3.conduit.lumens;
  const harmonicsBefore = state.u3.astrolabe.harmonics;
  const zoneBefore = state.u3.rift.zone;
  const echoesBefore = state.u3.ascension.bankedEchoes;

  tickU3(state, elapsed);

  return {
    elapsed,
    aetherGained: bnMax(BN_ZERO, bnSub(state.u3.aether, aetherBefore)),
    dustGained: Math.max(0, state.u3.dust - dustBefore),
    lumensGained: Math.max(0, state.u3.conduit.lumens - lumensBefore),
    harmonicsGained: Math.max(0, state.u3.astrolabe.harmonics - harmonicsBefore),
    zonesGained: Math.max(0, state.u3.rift.zone - zoneBefore),
    echoesBanked: Math.max(0, state.u3.ascension.bankedEchoes - echoesBefore),
  };
}
