/**
 * Universe II ("The Astral Shatter") core engine:
 *  - One-way U1 -> U2 transition (after U1 Zone 200 omegaCleared)
 *  - 8 Astral Forge Tiers, 4 Focus Channels, 4 Void Armaments, 5 Chassis Evolutions (Mk.I-Mk.V)
 *  - Tactical Zone Mastery, Void Dust & Rift Expeditions (Boss Armor Shred, Reactive Barrier, Overcharge Salvo)
 *  - 3 Void Crucibles (strict >= 25% cycle time floor via stasis_lens <= 4.0x)
 *  - 3 Prestige Layers: Void Collapse (Z15), Astral Fracture (Z55), Singularity Reckoning (Z125 -> Z200)
 *  - 8 U2 Challenges, Milestones, Automation & Offline Progress
 */

import { FOCUS_CHANNELS, RIFT_STANCES, RIFT_SECTORS } from './config.mjs';
import {
  U2_PHASES,
  U2_BALANCE,
  U2_FORGE_TIERS,
  U2_ARMAMENTS,
  U2_AUTO_ARMAMENT_MODES,
  U2_MODULATORS,
  U2_CHASSIS_EVOLUTIONS,
  U2_GRID_NODES,
  U2_BOSS_ARCHETYPES,
  U2_SENTINEL_STANCES,
  U2_SENTINEL_MILESTONES,
  U2_VOID_UPGRADES,
  U2_VOID_MILESTONES,
  U2_PRISM_UPGRADES,
  U2_PRISM_MILESTONES,
  U2_PEARL_UPGRADES,
  U2_PEARL_MILESTONES,
  U2_CHALLENGES,
} from './u2Config.mjs';
import {
  evaluateU2Grid,
  getU2GridDimension,
  remapU2StateGrid,
} from './u2Grid.mjs';
import { addLog } from './prestige.mjs';
import {
  tickTelemetryCycles,
  recordZoneClear,
  recordPrestigeRun,
  resetRunTelemetry,
} from './telemetry.mjs';

// ============================================================================
// 1. INITIALIZATION & TRANSITION (U1 -> U2)
// ============================================================================

export function createInitialU2State(u1Legacy = null) {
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

  const armaments = {};
  for (const a of U2_ARMAMENTS) armaments[a.id] = 0;

  const modulators = {};
  for (const m of U2_MODULATORS) modulators[m.id] = 0;

  const voidUpgrades = {};
  for (const u of U2_VOID_UPGRADES) voidUpgrades[u.id] = 0;

  const prismUpgrades = {};
  for (const u of U2_PRISM_UPGRADES) prismUpgrades[u.id] = 0;

  const pearlUpgrades = {};
  for (const u of U2_PEARL_UPGRADES) pearlUpgrades[u.id] = 0;

  const completedChallenges = {};
  for (const c of U2_CHALLENGES) completedChallenges[c.id] = false;

  return {
    playTime: 0,
    runTime: 0,
    aether: 10,
    totalAetherRun: 10,
    totalAetherAll: 10,
    bestAetherRun: 10,
    voidDust: 0,
    totalDustAll: 0,

    tiers: U2_FORGE_TIERS.map(() => ({ amount: 0, bought: 0 })),

    focus: {
      allocated: focusAllocated,
      levels: focusLevels,
      progress: focusProgress,
      bestLevels: focusBestLevels,
    },

    armaments,
    modulators,

    rift: {
      zone: 1,
      cell: 1,
      maxZoneRun: 0,
      maxZoneAll: 0,
      constructs: 0,
      constructHp: 0,
      enemyHp: U2_BALANCE.enemyHpBase,
      enemyMaxHp: U2_BALANCE.enemyHpBase,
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
      attackCount: 0,
      bossHitStreak: 0,
    },

    grid: {
      cells: Array(49).fill(null),
      unlockedNodes: ['astral_conduit', 'void_blade_node'],
      activeLoadout: 'push',
      loadouts: {
        push: Array(49).fill(null),
        idle: Array(49).fill(null),
        harvest: Array(49).fill(null),
      },
    },

    sentinel: {
      level: 0,
      xp: 0,
      totalXp: 0,
      runXp: 0,
      stance: 'balanced',
    },

    overdrive: {
      bankSeconds: 0,
      active: false,
    },

    void: {
      count: 0,
      shards: 0,
      totalShards: 0,
      autoVoidMaxPct: 50,
      upgrades: voidUpgrades,
    },

    fracture: {
      count: 0,
      prisms: 0,
      totalPrisms: 0,
      autoPrismMaxPct: 100,
      upgrades: prismUpgrades,
    },

    reckoning: {
      count: 0,
      pearls: 0,
      totalPearls: 0,
      autoPearlMaxPct: 100,
      upgrades: pearlUpgrades,
      trueOmegaCleared: false,
    },

    challenges: {
      active: null,
      completed: completedChallenges,
    },

    autoArmamentMode: 'balanced',

    // Core First Continuum QoL automations carried over from start of The Shattered Continuum!
    autoEnabled: {
      forge: true,
      construct: true,
      focus: true,
      relics: true,
      armaments: true,
      modulators: true,
      voidUpgrades: true,
      prismUpgrades: true,
      pearlUpgrades: true,
    },

    u1Legacy: u1Legacy || null,
  };
}

export function mergeU2WithDefaults(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = createInitialU2State(raw.u1Legacy || null);

  const normalize49 = (arr, fallback) => {
    const out = fallback.slice();
    if (!Array.isArray(arr)) return out;
    for (let i = 0; i < Math.min(49, arr.length); i++) out[i] = arr[i];
    return out;
  };

  return {
    ...base,
    ...raw,
    tiers: U2_FORGE_TIERS.map((_, i) => ({
      amount: Number(raw.tiers?.[i]?.amount) || 0,
      bought: Number(raw.tiers?.[i]?.bought) || 0,
    })),
    focus: {
      allocated: { ...base.focus.allocated, ...(raw.focus?.allocated || {}) },
      levels: { ...base.focus.levels, ...(raw.focus?.levels || {}) },
      progress: { ...base.focus.progress, ...(raw.focus?.progress || {}) },
      bestLevels: { ...base.focus.bestLevels, ...(raw.focus?.bestLevels || {}) },
    },
    armaments: { ...base.armaments, ...(raw.armaments || {}) },
    modulators: { ...base.modulators, ...(raw.modulators || {}) },
    rift: { ...base.rift, ...(raw.rift || {}) },
    grid: {
      cells: normalize49(raw.grid?.cells, base.grid.cells),
      unlockedNodes: Array.isArray(raw.grid?.unlockedNodes)
        ? [...new Set(['astral_conduit', 'void_blade_node', ...raw.grid.unlockedNodes])]
        : base.grid.unlockedNodes.slice(),
      activeLoadout: raw.grid?.activeLoadout || 'push',
      loadouts: {
        push: normalize49(raw.grid?.loadouts?.push, base.grid.loadouts.push),
        idle: normalize49(raw.grid?.loadouts?.idle, base.grid.loadouts.idle),
        harvest: normalize49(raw.grid?.loadouts?.harvest, base.grid.loadouts.harvest),
      },
    },
    sentinel: { ...base.sentinel, ...(raw.sentinel || {}), stance: raw.sentinel?.stance || 'balanced' },
    overdrive: { ...base.overdrive, ...(raw.overdrive || {}) },
    void: {
      ...base.void,
      ...(raw.void || {}),
      autoVoidMaxPct: Math.min(100, Math.max(1, Math.round(Number(raw.void?.autoVoidMaxPct) || 50))),
      upgrades: { ...base.void.upgrades, ...(raw.void?.upgrades || {}) },
    },
    fracture: {
      ...base.fracture,
      ...(raw.fracture || {}),
      autoPrismMaxPct: Math.min(100, Math.max(1, Math.round(Number(raw.fracture?.autoPrismMaxPct) || 100))),
      upgrades: { ...base.fracture.upgrades, ...(raw.fracture?.upgrades || {}) },
    },
    reckoning: {
      ...base.reckoning,
      ...(raw.reckoning || {}),
      autoPearlMaxPct: Math.min(100, Math.max(1, Math.round(Number(raw.reckoning?.autoPearlMaxPct) || 100))),
      upgrades: { ...base.reckoning.upgrades, ...(raw.reckoning?.upgrades || {}) },
    },
    challenges: {
      active: raw.challenges?.active || null,
      completed: { ...base.challenges.completed, ...(raw.challenges?.completed || {}) },
    },
    autoArmamentMode: ['balanced', 'offense', 'defense'].includes(raw.autoArmamentMode)
      ? raw.autoArmamentMode
      : 'balanced',
    autoEnabled: { ...base.autoEnabled, ...(raw.autoEnabled || {}) },
  };
}

export function canEnterUniverse2(state) {
  return (state?.universe || 1) === 1 && Boolean(state?.transcendence?.omegaCleared);
}

export function enterUniverse2(state) {
  if (!canEnterUniverse2(state)) return false;
  const legacy = {
    maxZone: state.rift?.maxZoneAll || 200,
    playTime: state.totalPlayTime || 0,
    totalAetherAll: state.totalAetherAll || 0,
    completedAt: Date.now(),
  };
  state.universe = 2;
  state.u1Legacy = legacy;
  state.u2 = createInitialU2State(legacy);

  // Compact dead First Continuum bloat in-memory while keeping mergeWithDefaults safe
  state.tiers = [];
  state.grid = {
    cells: [],
    unlockedNodes: [],
    activeLoadout: 'push',
    thermalFlux: 0,
    loadouts: { push: [], idle: [], harvest: [] },
  };
  state.incubators = {};
  state.collapse = { count: 0, shards: 0, totalShards: 0, autoPerkMaxPct: 50, perks: {} };
  state.convergence = { count: 0, chronons: 0, totalChronons: 0, autoConvergenceMaxPct: 100, upgrades: {} };
  state.eternity = { count: 0, essence: 0, totalEssence: 0, autoEternityMaxPct: 100, upgrades: {}, spireCleared: true };
  state.transcendence = { count: 0, cores: 0, totalCores: 0, upgrades: {}, omegaCleared: true };
  state.challenges = { active: null, completed: {} };
  state.log = [];
  resetRunTelemetry(state);

  addLog(
    state,
    'REALITY SHATTERED! Entered The Shattered Continuum. Veteran\'s Echo (1.25×) & Core Automations active!'
  );
  return true;
}

export function getU2Phase(state) {
  const u2 = state?.u2;
  if (!u2) return 11;
  const z = u2.rift?.maxZoneAll || 0;
  if (z >= 185 || u2.reckoning?.trueOmegaCleared) return 18;
  if (z >= 165) return 17;
  if (z >= 140) return 16;
  if (z >= U2_BALANCE.reckoningZone || (u2.reckoning?.count || 0) > 0) return 15;
  if (z >= U2_BALANCE.modulatorsUnlockZone) return 14;
  if (z >= U2_BALANCE.astralFractureZone || (u2.fracture?.count || 0) > 0) return 13;
  if (z >= U2_BALANCE.voidCollapseZone || (u2.void?.count || 0) > 0) return 12;
  return 11;
}

// ============================================================================
// 2. MILESTONES, ARMAMENTS, CHASSIS EVOLUTIONS & CRUCIBLES
// ============================================================================

export function hasU2VoidMilestone(state, milestoneId) {
  const u2 = state?.u2;
  const m = U2_VOID_MILESTONES.find((x) => x.id === milestoneId);
  if (!u2 || !m) return false;
  return (u2.void?.count || 0) >= m.count || (u2.fracture?.count || 0) > 0 || (u2.reckoning?.count || 0) > 0;
}

export function hasU2PrismMilestone(state, milestoneId) {
  const u2 = state?.u2;
  const m = U2_PRISM_MILESTONES.find((x) => x.id === milestoneId);
  if (!u2 || !m) return false;
  return (u2.fracture?.count || 0) >= m.count || (u2.reckoning?.count || 0) >= 1;
}

export function hasU2PearlMilestone(state, milestoneId) {
  const u2 = state?.u2;
  const m = U2_PEARL_MILESTONES.find((x) => x.id === milestoneId);
  if (!u2 || !m) return false;
  return (u2.reckoning?.count || 0) >= m.count;
}

export function getU2TotalArmamentLevels(state) {
  const arm = state?.u2?.armaments;
  if (!arm) return 0;
  return (
    (arm.astral_edge || 0) +
    (arm.obsidian_aegis || 0) +
    (arm.chrono_thrusters || 0) +
    (arm.entropy_siphon || 0)
  );
}

export function getU2ChassisEvolution(state) {
  const u2 = state?.u2;
  if (!u2 || u2.challenges?.active === 'static_chassis') return U2_CHASSIS_EVOLUTIONS[0];
  const z = u2.rift?.maxZoneRun || 0;
  const armTotal = getU2TotalArmamentLevels(state);
  let active = U2_CHASSIS_EVOLUTIONS[0];
  for (const ev of U2_CHASSIS_EVOLUTIONS) {
    if (z >= ev.reqZone && armTotal >= ev.reqArmaments) {
      active = ev;
    }
  }
  return active;
}

export function getU2SentinelXpRequired(level) {
  return Math.floor(U2_BALANCE.sentinelLevelBaseXp * Math.pow(U2_BALANCE.sentinelLevelXpScale, Math.max(0, level)));
}

export function hasU2SentinelMilestone(state, milestoneId) {
  const lvl = state?.u2?.sentinel?.level || 0;
  const m = U2_SENTINEL_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) return false;
  return lvl >= m.level;
}

export function getU2SentinelEffects(state) {
  const lvl = state?.u2?.sentinel?.level || 0;
  return {
    level: lvl,
    powerMult: Math.pow(U2_BALANCE.sentinelPowerPerLevel, lvl),
    dustMult: lvl >= 1 ? 1.40 : 1.0,
    shardMult: lvl >= 3 ? 1.25 : 1.0,
    bonusGridCopies: lvl >= 5 ? 1 : 0,
    xpMult: lvl >= 7 ? 2.0 : 1.0,
    prismMult: lvl >= 7 ? 1.30 : 1.0,
    armamentMult: lvl >= 10 ? 2.0 : 1.0,
    pearlMult: lvl >= 10 ? 1.35 : 1.0,
    combatLv12Mult: lvl >= 12 ? 3.0 : 1.0,
    extraOverkillCells: lvl >= 12 ? 2 : 0,
  };
}

export function getU2SentinelBossXp(state, zone, mults = null) {
  const m = mults || computeU2Multipliers(state);
  return (
    Math.pow(U2_BALANCE.sentinelXpZoneGrowth, Math.max(0, zone - U2_BALANCE.sentinelXpZoneBase)) *
    U2_BALANCE.sentinelXpBase *
    (m?.sentinelXpMult || 1.0)
  );
}

function awardU2SentinelXp(state, xpGain) {
  const u2 = state?.u2;
  if (!u2 || !Number.isFinite(xpGain) || xpGain <= 0) return;
  u2.sentinel.xp += xpGain;
  u2.sentinel.totalXp += xpGain;
  u2.sentinel.runXp = (u2.sentinel.runXp || 0) + xpGain;
  let guard = 0;
  while (guard < 50) {
    const needed = getU2SentinelXpRequired(u2.sentinel.level);
    if (u2.sentinel.xp < needed) break;
    u2.sentinel.xp -= needed;
    u2.sentinel.level += 1;
    guard++;
    const ms = U2_SENTINEL_MILESTONES.find((x) => x.level === u2.sentinel.level);
    addLog(
      state,
      ms
        ? `Astral Sentinel reached Lv.${u2.sentinel.level}! Unlocked ${ms.title}: ${ms.desc}`
        : `Astral Sentinel reached Lv.${u2.sentinel.level}! (${Math.pow(U2_BALANCE.sentinelPowerPerLevel, u2.sentinel.level).toFixed(2)}× Forge & Construct Power)`
    );
  }
}

// ============================================================================
// 3. MULTIPLIERS & FORGE / FOCUS / ARMAMENT MATH
// ============================================================================

export function getU2MaxFocus(state) {
  const u2 = state?.u2;
  if (!u2) return U2_BALANCE.baseMaxFocus;
  const soloBonus = u2.challenges.completed.solo_channel ? 40 : 0;
  return (
    U2_BALANCE.baseMaxFocus +
    (u2.rift.relicFocusLvl || 0) * U2_BALANCE.focusPerRelicLevel +
    soloBonus
  );
}

export function getU2AllocatedFocusTotal(state) {
  const u2 = state?.u2;
  if (!u2) return 0;
  let sum = 0;
  for (const ch of FOCUS_CHANNELS) sum += u2.focus.allocated[ch.id] || 0;
  return sum;
}

export function getU2UnassignedFocus(state) {
  return Math.max(0, getU2MaxFocus(state) - getU2AllocatedFocusTotal(state));
}

export function computeU2Multipliers(state) {
  const u2 = state?.u2;
  if (!u2) return null;

  const c = u2.challenges.completed;
  const active = u2.challenges.active;
  const vu = u2.void.upgrades;
  const pu = u2.fracture.upgrades;
  const ru = u2.reckoning.upgrades;
  const mod = u2.modulators || {};

  const focusEffects = {};
  for (const ch of FOCUS_CHANNELS) {
    const lvl = u2.focus.levels[ch.id] || 0;
    focusEffects[ch.id] = ch.effectPerLevel(lvl);
  }

  const globalGridMult =
    (1 + (focusEffects.harmonizing - 1) * 0.20) *
    (c.thermal_inversion ? 1.30 : 1.0) *
    (1 + (mod.resonant_mod || 0) * 0.15);
  const grid = evaluateU2Grid(u2, globalGridMult);
  const sentinel = getU2SentinelEffects(state);

  // Void Armaments (disabled in 'unarmed')
  const armExp = c.unarmed ? 1.35 : 1.0;
  const edgeLv = active === 'unarmed' ? 0 : u2.armaments.astral_edge || 0;
  const aegisLv = active === 'unarmed' ? 0 : u2.armaments.obsidian_aegis || 0;
  const thrustLv = active === 'unarmed' ? 0 : u2.armaments.chrono_thrusters || 0;
  const siphonLv = active === 'unarmed' ? 0 : u2.armaments.entropy_siphon || 0;

  const armAtk = Math.pow((1 + 0.18 * edgeLv) * Math.pow(1.065, edgeLv), armExp) * sentinel.armamentMult;
  const armHp = Math.pow((1 + 0.20 * aegisLv) * Math.pow(1.072, aegisLv), armExp) * sentinel.armamentMult;
  const armDmgMitigation = 1 - Math.min(0.40, (0.04 * aegisLv) / (1 + 0.04 * aegisLv));
  const armAtkSpeed = 1 + 1.5 * (1 - Math.exp(-0.08 * thrustLv));
  const critChance = Math.min(0.50, thrustLv * 0.025);
  const critAvgMult = 1 + critChance * 1.5; // 2.5x crits
  const armDustMult = Math.pow(1.09, siphonLv);

  // Phase XIV Astral Modulators (Void Dust + Prisms, reset on Reckoning)
  const modAtk = Math.pow(1.18, mod.strike_mod || 0);
  const modHp = Math.pow(1.18, mod.bulwark_mod || 0);
  const modForgeDust = Math.pow(1.16, mod.flux_mod || 0);

  // Chassis Evolutions (boosted 1.5x by static_chassis challenge!)
  const chassisBoost = c.static_chassis ? 1.5 : 1.0;
  const chassis = getU2ChassisEvolution(state);
  const mark = chassis.mark;
  const mk2Atk = mark >= 2 ? 1 + Math.min(3.0, (u2.rift.maxZoneRun || 0) * 0.15) * chassisBoost : 1.0;
  const mk3Hp = mark >= 3 && active !== 'brittle_chassis' ? 1 + 1.2 * chassisBoost : 1.0;
  const mk3RegenPct = mark >= 3 && active !== 'brittle_chassis' ? 0.04 : 0;
  const mk4SalvoMult = mark >= 4 ? 1 + 3.0 * chassisBoost : 1.0; // Every 5th hit deals 4x (or 5.5x boosted)
  const mk5Both = mark >= 5 ? Math.pow(1 + 0.02 * chassisBoost, getU2TotalArmamentLevels(state)) : 1.0;

  // Tactical Zone Mastery (organic mid-run depth ramp)
  const masteryBase = (ru.singularity_mastery || 0) > 0 ? 1.10 : 1.06;
  const zoneMastery = Math.pow(masteryBase, (u2.rift.maxZoneRun || 0) / 5);

  // Relic run upgrades
  const relicForgeMult = 1 + (u2.rift.relicForgeLvl || 0) * 0.55;
  const relicCombatMult = 1 + (u2.rift.relicCombatLvl || 0) * 0.65;
  const relicFocusMult = 1 + (u2.rift.relicFocusLvl || 0) * 0.15;

  // Prestige Upgrades
  const voidForge = Math.pow(2.25, vu.void_forge || 0);
  const voidCombat = Math.pow(2.35, vu.void_combat || 0);
  const voidDust = Math.pow(1.65, vu.void_dust || 0);
  const armCostDiv =
    (Math.pow(1.40, vu.armament_discount || 0) * grid.armCostDiv) /
    (active === 'astral_gauntlet' ? 5 : 1);
  const voidShardUp = Math.pow(1.75, vu.void_shard_mult || 0);

  const prismForge = Math.pow(2.50, pu.prism_ascendance || 0);
  const prismCombat =
    Math.pow(2.45, pu.prism_ascendance || 0) * Math.pow(2.35, pu.void_wall_breaker || 0);
  const prismVoidShard = Math.pow(2.10, pu.void_shard_surge || 0);
  const sentinelXpMult =
    grid.sentinelXpMult *
    (1 + (pu.void_shard_surge || 0) * 0.40) *
    (1 + (mod.resonant_mod || 0) * 0.15) *
    (hasU2PrismMilestone(state, 'sentinel_resonance') ? 2.0 : 1.0) *
    sentinel.xpMult;

  const pearlForge = Math.pow(2.90, ru.entropy_ascendance || 0);
  const pearlCombat =
    Math.pow(2.85, ru.entropy_ascendance || 0) * Math.pow(2.75, ru.astral_wall_breaker || 0);
  const pearlPrismMult = Math.pow(2.20, ru.prism_surge || 0);
  const pearlSelfMult = Math.pow(1.42, ru.prism_surge || 0);

  // Challenge Rewards
  const chalForge = c.astral_gauntlet ? 6.0 : 1.0;
  const chalCombat = (c.entropy_siege ? 4.0 : 1.0) * (c.astral_gauntlet ? 6.0 : 1.0);
  const chalHp = (c.brittle_chassis ? 2.0 : 1.0) * (active === 'brittle_chassis' ? 0.5 : 1.0);
  const chalDust = (c.dust_drought ? 2.5 : 1.0) * (active === 'dust_drought' ? 0.2 : 1.0);
  const chalFocus = c.solo_channel ? 2.2 : 1.0;
  const chalShard = c.brittle_chassis ? 1.15 : 1.0;
  const chalPrism = c.dust_drought ? 1.8 : 1.0;
  const chalPearl = (c.entropy_siege ? 2.0 : 1.0) * (c.astral_gauntlet ? 2.5 : 1.0);

  const stance = RIFT_STANCES.find((s) => s.id === u2.rift.stance) || RIFT_STANCES[0];
  const sector = RIFT_SECTORS.find((s) => s.id === u2.rift.sector) || RIFT_SECTORS[0];

  const forgeMult =
    U2_BALANCE.veteranEchoMult *
    focusEffects.overclock *
    grid.forgeMult *
    sentinel.powerMult *
    relicForgeMult *
    modForgeDust *
    voidForge *
    prismForge *
    pearlForge *
    chalForge;

  const atkMult =
    U2_BALANCE.veteranEchoMult *
    focusEffects.refining *
    grid.atkMult *
    sentinel.powerMult *
    sentinel.combatLv12Mult *
    relicCombatMult *
    armAtk *
    modAtk *
    critAvgMult *
    mk2Atk *
    mk5Both *
    zoneMastery *
    voidCombat *
    prismCombat *
    pearlCombat *
    chalCombat;

  const hpMult =
    U2_BALANCE.veteranEchoMult *
    focusEffects.refining *
    grid.hpMult *
    sentinel.powerMult *
    sentinel.combatLv12Mult *
    relicCombatMult *
    armHp *
    modHp *
    mk3Hp *
    mk5Both *
    zoneMastery *
    voidCombat *
    prismCombat *
    pearlCombat *
    chalCombat *
    chalHp;

  const focusSpeedMult = grid.focusMult * relicFocusMult * chalFocus;
  const costDivisor = focusEffects.harmonizing;
  const attackSpeed = armAtkSpeed * Math.min(2.0, focusEffects.probing);
  const dustMult =
    grid.dustMult * armDustMult * modForgeDust * voidDust * chalDust * sentinel.dustMult * stance.lootMult * sector.lootMult;
  const lootMult = focusEffects.probing * grid.dustMult * stance.lootMult * sector.lootMult;

  const voidShardMult = voidShardUp * prismVoidShard * grid.prestigeMult * sentinel.shardMult * chalShard;
  const prismMult = pearlPrismMult * grid.prestigeMult * sentinel.prismMult * chalPrism;
  const pearlMult = pearlSelfMult * grid.prestigeMult * sentinel.pearlMult * chalPearl;

  const overdriveCap = U2_BALANCE.baseOverdriveCap + (c.static_chassis ? 600 : 0);
  const overdriveGenPerSec = U2_BALANCE.baseOverdriveGenPerSec * sector.odMult;

  const breakdown = {
    veteranEcho: U2_BALANCE.veteranEchoMult,
    focusCombat: focusEffects.refining,
    relicCombat: relicCombatMult,
    gridAtk: grid.atkMult,
    gridHp: grid.hpMult,
    thermalHpMult: grid.thermalHpMult,
    sentinelPower: sentinel.powerMult,
    sentinelLv12: sentinel.combatLv12Mult,
    armAtk,
    armHp,
    critMult: critAvgMult,
    modAtk,
    modHp,
    chassisAtk: mk2Atk * mk5Both,
    chassisHp: mk3Hp * mk5Both,
    zoneMastery,
    voidCombat,
    prismCombat,
    pearlCombat,
    chalCombat,
    chalHp,
  };

  return {
    focusEffects,
    grid,
    sentinel,
    chassis,
    mark,
    forgeMult,
    atkMult,
    hpMult,
    breakdown,
    armDmgMitigation,
    armAtkSpeed,
    critChance,
    critAvgMult,
    siphonLv,
    mk3RegenPct,
    mk4SalvoMult,
    zoneMastery,
    focusSpeedMult,
    costDivisor,
    attackSpeed,
    dustMult,
    lootMult,
    armCostDiv,
    voidShardMult,
    prismMult,
    pearlMult,
    sentinelXpMult,
    overdriveCap,
    overdriveGenPerSec,
  };
}

export function isU2TierUnlocked(state, tierId) {
  const u2 = state?.u2;
  const tier = U2_FORGE_TIERS[tierId];
  if (!u2 || !tier) return false;
  if (tierId === 0) return true;
  if (u2.tiers[tierId].bought > 0 || u2.tiers[tierId].amount > 0) return true;
  return (u2.rift.maxZoneAll || 0) >= tier.unlockZone;
}

export function getU2TierCost(state, tierId, mults = null) {
  const u2 = state?.u2;
  const tier = U2_FORGE_TIERS[tierId];
  const m = mults || computeU2Multipliers(state);
  return (tier.baseCost * Math.pow(tier.costScale, u2.tiers[tierId].bought)) / m.costDivisor;
}

export function getU2TierBulkCost(state, tierId, count, mults = null) {
  const tier = U2_FORGE_TIERS[tierId];
  const m = mults || computeU2Multipliers(state);
  const first = getU2TierCost(state, tierId, m);
  if (count <= 1) return first;
  const r = tier.costScale;
  return first * ((Math.pow(r, count) - 1) / (r - 1));
}

export function getU2TierProduction(state, tierId, mults = null) {
  const u2 = state?.u2;
  const tier = U2_FORGE_TIERS[tierId];
  const m = mults || computeU2Multipliers(state);
  const entry = u2.tiers[tierId];
  if (!entry || entry.amount <= 0) return 0;
  const ms = Math.floor(entry.bought / tier.milestoneStep);
  const msBonus =
    ms <= 10
      ? Math.pow(tier.milestoneMult, ms)
      : Math.pow(tier.milestoneMult, 10) * Math.pow(1 + (ms - 10) * 0.4, 2);
  const mult = tierId === 0 ? m.forgeMult : Math.pow(m.forgeMult, 0.06);
  return entry.amount * tier.baseProd * msBonus * mult;
}

export function getU2ClickAether(state, mults = null) {
  const m = mults || computeU2Multipliers(state);
  const t0Prod = getU2TierProduction(state, 0, m);
  return Math.max(U2_BALANCE.baseClickAether * Math.sqrt(m.forgeMult), t0Prod * 0.35 + U2_BALANCE.baseClickAether);
}

export function clickU2Aether(state) {
  const u2 = state?.u2;
  if (!u2) return 0;
  const gain = getU2ClickAether(state);
  u2.aether += gain;
  u2.totalAetherRun += gain;
  u2.totalAetherAll += gain;
  if (u2.totalAetherRun > u2.bestAetherRun) u2.bestAetherRun = u2.totalAetherRun;
  return gain;
}

export function buyU2Tier(state, tierId, count = 1, precomputedMults = null) {
  const u2 = state?.u2;
  if (!u2 || !isU2TierUnlocked(state, tierId)) return 0;
  const mults = precomputedMults || computeU2Multipliers(state);
  let boughtNow = 0;
  if (count === 'max') {
    while (boughtNow < 100) {
      const cost = getU2TierCost(state, tierId, mults);
      if (u2.aether < cost) break;
      u2.aether -= cost;
      u2.tiers[tierId].amount += 1;
      u2.tiers[tierId].bought += 1;
      boughtNow++;
    }
  } else {
    const n = Math.max(1, Number(count) || 1);
    const totalCost = getU2TierBulkCost(state, tierId, n, mults);
    if (u2.aether >= totalCost) {
      u2.aether -= totalCost;
      u2.tiers[tierId].amount += n;
      u2.tiers[tierId].bought += n;
      boughtNow = n;
    }
  }
  return boughtNow;
}

export function buyMaxU2Tiers(state, precomputedMults = null) {
  const mults = precomputedMults || computeU2Multipliers(state);
  let total = 0;
  for (let i = U2_FORGE_TIERS.length - 1; i >= 0; i--) {
    if (isU2TierUnlocked(state, i)) total += buyU2Tier(state, i, 'max', mults);
  }
  return total;
}

export function getU2ArmamentCost(state, armId, mults = null) {
  const u2 = state?.u2;
  const cfg = U2_ARMAMENTS.find((a) => a.id === armId);
  if (!u2 || !cfg) return { aether: Infinity, dust: Infinity };
  const lv = u2.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return { aether: Infinity, dust: Infinity };
  const m = mults || computeU2Multipliers(state);
  const scaleReduce =
    ((u2.fracture?.upgrades?.auto_void_perks || 0) > 0 ? 0.058 : 0) +
    ((u2.reckoning?.upgrades?.singularity_mastery || 0) > 0 ? 0.032 : 0) +
    ((u2.reckoning?.upgrades?.grid_expand_7 || 0) > 0 ? 0.025 : 0);
  const effAetherScale = Math.max(1.16, cfg.aetherScale - scaleReduce);
  const effDustScale = Math.max(1.14, cfg.dustScale - scaleReduce);
  return {
    aether: (cfg.baseAether * Math.pow(effAetherScale, lv)) / m.armCostDiv,
    dust: Math.max(1, Math.floor((cfg.baseDust * Math.pow(effDustScale, lv)) / m.armCostDiv)),
  };
}

export function buyU2Armament(state, armId, precomputedMults = null) {
  const u2 = state?.u2;
  if (!u2 || u2.challenges.active === 'unarmed') return false;
  const cfg = U2_ARMAMENTS.find((a) => a.id === armId);
  if (!cfg) return false;
  const lv = u2.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU2ArmamentCost(state, armId, precomputedMults);
  if (u2.aether < cost.aether || u2.voidDust < cost.dust) return false;
  u2.aether -= cost.aether;
  u2.voidDust -= cost.dust;
  u2.armaments[armId] = lv + 1;
  return true;
}

export function isU2ModulatorsUnlocked(state) {
  const u2 = state?.u2;
  if (!u2) return false;
  return (u2.rift?.maxZoneAll || 0) >= U2_BALANCE.modulatorsUnlockZone;
}

export function getU2ModulatorCost(state, modId) {
  const u2 = state?.u2;
  const cfg = U2_MODULATORS.find((m) => m.id === modId);
  if (!u2 || !cfg) return { dust: Infinity, prisms: Infinity };
  const lv = u2.modulators?.[modId] || 0;
  if (lv >= cfg.maxLevel) return { dust: Infinity, prisms: Infinity };
  return {
    dust: Math.floor(cfg.baseDust * Math.pow(cfg.dustScale, lv)),
    prisms: Math.floor(cfg.basePrisms * Math.pow(cfg.prismScale, lv)),
  };
}

export function buyU2Modulator(state, modId) {
  const u2 = state?.u2;
  if (!u2 || !isU2ModulatorsUnlocked(state)) return false;
  const cfg = U2_MODULATORS.find((m) => m.id === modId);
  if (!cfg) return false;
  if (!u2.modulators) u2.modulators = {};
  const lv = u2.modulators[modId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU2ModulatorCost(state, modId);
  if (u2.voidDust < cost.dust || (u2.fracture?.prisms || 0) < cost.prisms) return false;
  u2.voidDust -= cost.dust;
  u2.fracture.prisms -= cost.prisms;
  u2.modulators[modId] = lv + 1;
  return true;
}

export function allocateU2Focus(state, channelId, delta) {
  const u2 = state?.u2;
  if (!u2 || !(channelId in u2.focus.allocated)) return false;

  if (delta > 0) {
    // Enforce solo_channel challenge: only 1 Focus Channel can be allocated at a time
    if (u2.challenges.active === 'solo_channel') {
      const otherAllocated = FOCUS_CHANNELS.some(
        (ch) => ch.id !== channelId && (u2.focus.allocated[ch.id] || 0) > 0
      );
      if (otherAllocated) return false;
    }
    const free = getU2UnassignedFocus(state);
    const add = Math.min(delta, free);
    if (add <= 0) return false;
    u2.focus.allocated[channelId] += add;
    return true;
  } else if (delta < 0) {
    const sub = Math.min(-delta, u2.focus.allocated[channelId]);
    if (sub <= 0) return false;
    u2.focus.allocated[channelId] -= sub;
    return true;
  }
  return false;
}

export function clearAllU2Focus(state) {
  const u2 = state?.u2;
  if (!u2) return;
  for (const ch of FOCUS_CHANNELS) u2.focus.allocated[ch.id] = 0;
}

export function balanceAllU2Focus(state) {
  const u2 = state?.u2;
  if (!u2) return;
  clearAllU2Focus(state);
  const total = getU2MaxFocus(state);
  if (u2.challenges.active === 'solo_channel') {
    u2.focus.allocated[FOCUS_CHANNELS[0].id] = total;
    return;
  }
  const base = Math.floor(total / FOCUS_CHANNELS.length);
  let rem = total % FOCUS_CHANNELS.length;
  for (const ch of FOCUS_CHANNELS) {
    u2.focus.allocated[ch.id] = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem--;
  }
}

// ============================================================================
// 4. U2 RIFT COMBAT (Void Dust, Armaments, Chassis Evolutions, Boss Shred)
// ============================================================================

export function getU2ConstructCost(state) {
  const n = state?.u2?.rift?.constructs || 0;
  return U2_BALANCE.constructBaseCostAether * Math.pow(U2_BALANCE.constructCostScale, n);
}

export function getU2BossArchetype(zone) {
  const mod = ((Math.floor(zone) % 4) + 4) % 4;
  return U2_BOSS_ARCHETYPES.find((a) => a.zoneMod === mod) || U2_BOSS_ARCHETYPES[0];
}

export function setU2SentinelStance(state, stanceId) {
  const u2 = state?.u2;
  if (!u2 || !U2_SENTINEL_STANCES.some((s) => s.id === stanceId)) return false;
  u2.sentinel.stance = stanceId;
  const stats = getU2ConstructStats(state);
  u2.rift.constructHp = Math.min(u2.rift.constructHp, stats.maxHp);
  return true;
}

export function setU2AutoArmamentMode(state, mode) {
  const u2 = state?.u2;
  if (!u2 || !U2_AUTO_ARMAMENT_MODES[mode]) return false;
  u2.autoArmamentMode = mode;
  return true;
}

export function getU2ConstructStats(state, mults = null) {
  const u2 = state?.u2;
  const m = mults || computeU2Multipliers(state);
  const stance = RIFT_STANCES.find((s) => s.id === u2.rift.stance) || RIFT_STANCES[0];
  const sStance =
    U2_SENTINEL_STANCES.find((s) => s.id === (u2.sentinel?.stance || 'balanced')) || U2_SENTINEL_STANCES[0];
  const n = u2.rift.constructs || 0;
  const countFactor =
    n *
    (1 + U2_BALANCE.constructSynergyPerUnit * n) *
    Math.pow(U2_BALANCE.constructLateScale, Math.max(0, n - U2_BALANCE.constructLateStart));
  const attack = countFactor * U2_BALANCE.constructBaseAtk * m.atkMult * stance.atkMult * sStance.atkMult;
  const maxHp = countFactor * U2_BALANCE.constructBaseHp * m.hpMult * stance.defMult * sStance.hpMult;
  return { attack, maxHp };
}

export function getU2EnemyStats(state, zone = null, cell = null) {
  const u2 = state?.u2;
  const z = zone !== null ? zone : u2.rift.zone;
  const c = cell !== null ? cell : u2.rift.cell;
  const isBoss = c === U2_BALANCE.cellsPerZone;
  const archetype = isBoss ? getU2BossArchetype(z) : null;
  const wb1 = u2.fracture?.upgrades?.void_wall_breaker || 0;
  const wb2 = u2.reckoning?.upgrades?.astral_wall_breaker || 0;
  const modBreak = Math.floor(((u2.modulators?.strike_mod || 0) + (u2.modulators?.bulwark_mod || 0)) / 2);
  const active = u2.challenges?.active || null;
  const sector = RIFT_SECTORS.find((s) => s.id === u2.rift.sector) || RIFT_SECTORS[0];

  const earlyArmor = Math.pow(U2_BALANCE.earlyArmorBase, Math.min(U2_BALANCE.earlyArmorCapZone, Math.max(0, z - 1)));
  const band = (start, width) => Math.min(width, Math.max(0, z - start));
  const w1 = Math.pow(U2_BALANCE.wall1Extra, band(U2_BALANCE.wall1Start, U2_BALANCE.wall1Width));
  const w2Base = Math.max(U2_BALANCE.wall2Floor, U2_BALANCE.wall2Extra - wb1 * U2_BALANCE.wall2BreakStep);
  const w2 = Math.pow(w2Base, band(U2_BALANCE.wall2Start, U2_BALANCE.wall2Width));
  const w3Base = Math.max(U2_BALANCE.wall3Floor, U2_BALANCE.wall3Extra - modBreak * U2_BALANCE.wall3BreakStep);
  const w3 = Math.pow(w3Base, band(U2_BALANCE.wall3Start, U2_BALANCE.wall3Width));
  const w4Base = Math.max(U2_BALANCE.wall4Floor, U2_BALANCE.wall4Extra - wb2 * U2_BALANCE.wall4BreakStep);
  const w4 = Math.pow(w4Base, band(U2_BALANCE.wall4Start, U2_BALANCE.wall4Width));
  const w5Base = Math.max(U2_BALANCE.wall5Floor, U2_BALANCE.wall5Extra - Math.max(0, wb2 - U2_BALANCE.wall5WbMin) * U2_BALANCE.wall5BreakStep);
  const w5 = Math.pow(w5Base, band(U2_BALANCE.wall5Start, U2_BALANCE.wall5Width));
  const w6Base = Math.max(U2_BALANCE.wall6Floor, U2_BALANCE.wall6Extra - Math.max(0, wb2 - U2_BALANCE.wall6WbMin) * U2_BALANCE.wall6BreakStep);
  const w6 = Math.pow(w6Base, band(U2_BALANCE.wall6Start, U2_BALANCE.wall6Width));
  const w7Base = Math.max(U2_BALANCE.wall7Floor, U2_BALANCE.wall7Extra - Math.max(0, wb2 - U2_BALANCE.wall7WbMin) * U2_BALANCE.wall7BreakStep);
  const w7 = Math.pow(w7Base, band(U2_BALANCE.wall7Start, U2_BALANCE.wall7Width));

  const hpMult = (isBoss || active === 'entropy_siege' ? U2_BALANCE.bossHpMult : 1.0) * (archetype ? archetype.hpMult : 1.0);
  const atkMult =
    (isBoss ? U2_BALANCE.bossAtkMult : 1.0) *
    (archetype ? archetype.atkMult : 1.0) *
    (active === 'astral_gauntlet' ? 2.5 : 1.0);

  const baseZoneHp = U2_BALANCE.enemyHpBase * Math.pow(U2_BALANCE.enemyHpZoneGrowth, z - 1);

  const maxHp =
    baseZoneHp *
    earlyArmor *
    w1 *
    w2 *
    w3 *
    w4 *
    w5 *
    w6 *
    w7 *
    (1 + (c - 1) * 0.05) *
    hpMult *
    sector.hpMult;

  const lateAtkRamp =
    (z >= U2_BALANCE.enemyAtkLateRampZone1 ? U2_BALANCE.enemyAtkLateRampMult1 : 1) *
    (z >= U2_BALANCE.enemyAtkLateRampZone2 ? U2_BALANCE.enemyAtkLateRampMult2 : 1);

  const attack =
    baseZoneHp *
    U2_BALANCE.enemyAtkHpRatio *
    lateAtkRamp *
    earlyArmor *
    w1 *
    w2 *
    w3 *
    w4 *
    w5 *
    w6 *
    w7 *
    atkMult *
    sector.atkMult;

  return {
    maxHp,
    attack,
    isBoss,
    archetype,
    walls: {
      earlyArmor,
      w1,
      w2,
      w3,
      w4,
      w5,
      w6,
      w7,
      lateAtkRamp,
      baseZoneHp,
    },
  };
}

export function getU2DropBreakdown(state, mults = null) {
  const u2 = state?.u2;
  if (!u2) return null;
  const m = mults || computeU2Multipliers(state);
  const z = u2.rift.zone || 1;
  const eStats = getU2EnemyStats(state);
  const arch = getU2BossArchetype(z);

  const baseDust = 1.5 + Math.pow(z, 1.45) * 0.40;
  const highZoneMult = Math.pow(1.075, Math.max(0, z - 40));
  const bossLootBonus = eStats.isBoss ? 3.5 * (eStats.archetype?.lootMult || 1.0) : 1.0;
  const dustRows = [
    { label: `Zone ${z} Base`, value: baseDust, detail: `1.5 + ${z}^1.45 × 0.40` },
  ];
  if (z > 40) {
    dustRows.push({ label: `Deep Zone Ramp (Z${z})`, value: highZoneMult, detail: `1.075^${z - 40}` });
  }
  if (eStats.isBoss) {
    dustRows.push({
      label: `Boss Loot (${eStats.archetype?.name || 'Boss'})`,
      value: bossLootBonus,
      detail: eStats.archetype?.lootMult > 1 ? `3.5× × ${eStats.archetype.lootMult}×` : '×3.5',
    });
  }
  dustRows.push({ label: 'Void Dust Multiplier', value: m.dustMult, detail: 'Grid · Armaments · Modulators · Sector · Stance' });
  const dustTotal = baseDust * highZoneMult * bossLootBonus * m.dustMult;

  const baseXp =
    Math.pow(U2_BALANCE.sentinelXpZoneGrowth, Math.max(0, z - U2_BALANCE.sentinelXpZoneBase)) *
    U2_BALANCE.sentinelXpBase;
  const archXpMult = arch?.xpMult || 1.0;
  const xpMult = m.sentinelXpMult || 1.0;
  const xpRows = [
    { label: `Zone ${z} Base XP`, value: baseXp, detail: `${U2_BALANCE.sentinelXpBase} × ${U2_BALANCE.sentinelXpZoneGrowth}^${Math.max(0, z - U2_BALANCE.sentinelXpZoneBase)}` },
  ];
  if (archXpMult !== 1.0) {
    xpRows.push({ label: `${arch.name} XP Bonus`, value: archXpMult, detail: `×${archXpMult}` });
  }
  if (xpMult !== 1.0) {
    xpRows.push({ label: 'Sentinel XP Multiplier', value: xpMult, detail: 'Perks · Modulators · Upgrades' });
  }
  const xpTotal = getU2SentinelBossXp(state, z, m) * archXpMult;

  const mitigationPct = Math.max(0, Math.min(100, (1 - (m.armDmgMitigation || 1)) * 100));
  return {
    zone: z,
    isBoss: eStats.isBoss,
    dust: { rows: dustRows, total: dustTotal },
    sentinelXp: {
      rows: xpRows,
      total: xpTotal,
      firstClearAvailable: z > (u2.rift.maxZoneRun || 0),
    },
    bossTraits: {
      name: arch?.name || 'Boss',
      desc: arch?.desc || '',
      hpMult: arch?.hpMult || 1,
      atkMult: arch?.atkMult || 1,
      regenPct: arch?.regenPct || 0,
      lootMult: arch?.lootMult || 1,
      xpMult: arch?.xpMult || 1,
      mitigationPct,
    },
  };
}

export function buildU2Constructs(state, count = 1) {
  const u2 = state?.u2;
  if (!u2) return 0;
  let built = 0;
  const maxTry = count === 'max' ? 50 : Math.max(1, Number(count) || 1);
  for (let i = 0; i < maxTry; i++) {
    const cost = getU2ConstructCost(state);
    if (u2.aether < cost) break;
    u2.aether -= cost;
    u2.rift.constructs += 1;
    built++;
  }
  if (built > 0) {
    const stats = getU2ConstructStats(state);
    if (u2.rift.constructHp <= 0 && u2.rift.respawnTimer <= 0) {
      u2.rift.constructHp = stats.maxHp;
    } else if (u2.rift.constructHp > 0) {
      u2.rift.constructHp = Math.min(stats.maxHp, u2.rift.constructHp + stats.maxHp * 0.25);
    }
  }
  return built;
}

export function setU2Stance(state, stanceId) {
  const u2 = state?.u2;
  if (!u2 || !RIFT_STANCES.some((s) => s.id === stanceId)) return false;
  u2.rift.stance = stanceId;
  const stats = getU2ConstructStats(state);
  u2.rift.constructHp = Math.min(u2.rift.constructHp, stats.maxHp);
  return true;
}

export function setU2Sector(state, sectorId) {
  const u2 = state?.u2;
  if (!u2 || !RIFT_SECTORS.some((s) => s.id === sectorId)) return false;
  if (u2.rift.sector === sectorId) {
    u2.rift.pendingSector = null;
    return 'applied';
  }
  const canSwitchNow =
    sectorId === 'nebula' ||
    u2.rift.sector === 'nebula' ||
    u2.rift.constructs <= 0 ||
    u2.rift.respawnTimer > 0 ||
    (u2.rift.cell === 1 && u2.rift.enemyHp >= u2.rift.enemyMaxHp - 1e-6);
  if (canSwitchNow) {
    const leavingNebula = u2.rift.sector === 'nebula' && sectorId !== 'nebula';
    u2.rift.sector = sectorId;
    u2.rift.pendingSector = null;
    u2.rift.bossHitStreak = 0;
    if (leavingNebula) u2.rift.cell = 1;
    const eStats = getU2EnemyStats(state);
    u2.rift.enemyMaxHp = eStats.maxHp;
    u2.rift.enemyHp = eStats.maxHp;
    return 'applied';
  }
  u2.rift.pendingSector = sectorId;
  return 'queued';
}

export function setU2AutoNebulaZone(state, zone) {
  const u2 = state?.u2;
  if (!u2) return 0;
  const num = Math.floor(Number(zone) || 0);
  const val = Number.isFinite(num) && num >= 1 ? num : 0;
  u2.rift.autoNebulaZone = val;
  if (val > 0 && u2.rift.zone >= val && u2.rift.sector !== 'nebula') {
    setU2Sector(state, 'nebula');
  }
  return val;
}

export function getU2RelicUpgradeCost(level) {
  return Math.floor(U2_BALANCE.relicUpgradeBaseCost * Math.pow(U2_BALANCE.relicUpgradeCostScale, level));
}

export function buyU2RelicUpgrade(state, type) {
  const u2 = state?.u2;
  if (!u2) return false;
  const map = { forge: 'relicForgeLvl', combat: 'relicCombatLvl', focus: 'relicFocusLvl' };
  const key = map[type];
  if (!key) return false;
  const cost = getU2RelicUpgradeCost(u2.rift[key] || 0);
  if (u2.rift.relicShards < cost) return false;
  u2.rift.relicShards -= cost;
  u2.rift[key] = (u2.rift[key] || 0) + 1;
  return true;
}

function checkU2NodeUnlocks(state) {
  const u2 = state?.u2;
  if (!u2) return;
  for (const node of Object.values(U2_GRID_NODES)) {
    if (u2.rift.maxZoneAll >= node.unlockZone && !u2.grid.unlockedNodes.includes(node.id)) {
      u2.grid.unlockedNodes.push(node.id);
      addLog(state, `Discovered Astral Node: ${node.name} (Zone ${node.unlockZone}).`);
    }
  }
}

export function stepU2Rift(state, dt, mults) {
  const u2 = state?.u2;
  if (!u2 || u2.rift.constructs <= 0) return;

  const cStats = getU2ConstructStats(state, mults);
  if (u2.rift.constructHp <= 0 && u2.rift.respawnTimer <= 0) {
    u2.rift.constructHp = cStats.maxHp;
  }
  if (u2.rift.constructHp > cStats.maxHp) {
    u2.rift.constructHp = cStats.maxHp;
  }

  if (u2.rift.respawnTimer > 0) {
    if (dt < u2.rift.respawnTimer) {
      u2.rift.respawnTimer -= dt;
      return;
    }
    dt -= u2.rift.respawnTimer;
    u2.rift.respawnTimer = 0;
    if (u2.rift.pendingSector) {
      u2.rift.sector = u2.rift.pendingSector;
      u2.rift.pendingSector = null;
    }
    u2.rift.constructHp = cStats.maxHp;
    u2.rift.bossHitStreak = 0;
    const resetE = getU2EnemyStats(state);
    u2.rift.enemyMaxHp = resetE.maxHp;
    u2.rift.enemyHp = resetE.maxHp;
    if (dt <= 0) return;
  }

  // Mk.III Dreadnought Reactive Barrier: 4% Max HP/s passive regen during combat
  if (mults.mk3RegenPct > 0 && u2.rift.constructHp > 0) {
    u2.rift.constructHp = Math.min(cStats.maxHp, u2.rift.constructHp + cStats.maxHp * mults.mk3RegenPct * dt);
  }

  u2.rift.attackAccumulator += dt * mults.attackSpeed;

  // O(1) fast-forward for Relic Nebula when player comfortably clears full 25-cell cycles offline/high-dt
  if (u2.rift.sector === 'nebula' && u2.rift.attackAccumulator >= 100) {
    const mobStats = getU2EnemyStats(state, u2.rift.zone, 1);
    const bossStats = getU2EnemyStats(state, u2.rift.zone, U2_BALANCE.cellsPerZone);
    const mobSwings = Math.max(1, Math.ceil(mobStats.maxHp / Math.max(1e-9, cStats.attack)));
    const bossSwings = Math.max(1, Math.ceil(bossStats.maxHp / Math.max(1e-9, cStats.attack)));
    const swingsPerCycle = mobSwings * (U2_BALANCE.cellsPerZone - 1) + bossSwings;
    const bossDmgPerCycle = bossStats.attack * mults.armDmgMitigation * Math.max(0, bossSwings - 1);
    if (swingsPerCycle <= 100 && bossDmgPerCycle < cStats.maxHp * 0.85) {
      const fullCycles = Math.floor(u2.rift.attackAccumulator / swingsPerCycle);
      if (fullCycles > 0) {
        u2.rift.attackAccumulator -= fullCycles * swingsPerCycle;
        u2.rift.attackCount = (u2.rift.attackCount || 0) + fullCycles * swingsPerCycle;
        u2.rift.kills += fullCycles * U2_BALANCE.cellsPerZone;

        const baseDust =
          (1.5 + Math.pow(u2.rift.zone, 1.45) * 0.40) *
          Math.pow(1.075, Math.max(0, u2.rift.zone - 40)) *
          mults.dustMult;
        const bossLootBonus = 3.5 * (bossStats.archetype?.lootMult || 1.0);
        const cycleDust = baseDust * ((U2_BALANCE.cellsPerZone - 1) + bossLootBonus);
        const cycleRelic =
          (1 + u2.rift.zone * 0.7) * mults.lootMult * ((U2_BALANCE.cellsPerZone - 1) + 3.5);

        u2.voidDust += cycleDust * fullCycles;
        u2.totalDustAll += cycleDust * fullCycles;
        u2.rift.relicShards += cycleRelic * fullCycles;
      }
    }
  }

  const maxSwings = Math.min(100000, Math.max(25, Math.ceil(u2.rift.attackAccumulator) + 5));
  let swings = 0;
  let eStats = getU2EnemyStats(state);
  if (u2.rift.enemyMaxHp !== eStats.maxHp) {
    const ratio = u2.rift.enemyMaxHp > 0 ? u2.rift.enemyHp / u2.rift.enemyMaxHp : 1;
    u2.rift.enemyMaxHp = eStats.maxHp;
    u2.rift.enemyHp = Math.min(eStats.maxHp, eStats.maxHp * ratio);
  }

  // Entropy Leech Boss regeneration (1.5% Max HP/sec during combat)
  if (eStats.archetype?.regenPct > 0 && u2.rift.enemyHp > 0 && u2.rift.enemyHp < u2.rift.enemyMaxHp) {
    u2.rift.enemyHp = Math.min(
      u2.rift.enemyMaxHp,
      u2.rift.enemyHp + u2.rift.enemyMaxHp * eStats.archetype.regenPct * dt
    );
  }

  const enemyMitigatedAtk = eStats.attack * mults.armDmgMitigation;

  while (u2.rift.attackAccumulator >= 1.0 && swings < maxSwings) {
    u2.rift.attackAccumulator -= 1.0;
    swings++;
    u2.rift.attackCount = (u2.rift.attackCount || 0) + 1;

    // Mk.IV Overcharge Salvo: every 5th attack deals 4x (or 5.5x boosted) damage & splashes overkill
    const isSalvo = mults.mark >= 4 && u2.rift.attackCount % 5 === 0;
    const salvoMult = isSalvo ? mults.mk4SalvoMult : 1.0;

    // Entropy Siphon Boss Armor Shred: +4% damage per consecutive hit on the same Boss (up to 10 hits = +40%)
    let shredMult = 1.0;
    if (eStats.isBoss && mults.siphonLv > 0) {
      u2.rift.bossHitStreak = Math.min(10, (u2.rift.bossHitStreak || 0) + 1);
      shredMult = 1 + u2.rift.bossHitStreak * 0.04;
    } else {
      u2.rift.bossHitStreak = 0;
    }

    const dmg = cStats.attack * salvoMult * shredMult;
    u2.rift.enemyHp -= dmg;

    if (u2.rift.enemyHp <= 0) {
      const overkillSplash = isSalvo ? Math.max(0, -u2.rift.enemyHp) : 0;
      u2.rift.kills++;
      u2.rift.bossHitStreak = 0;

      const bossLootBonus = eStats.isBoss ? 3.5 * (eStats.archetype?.lootMult || 1.0) : 1.0;
      const dustDrop =
        (1.5 + Math.pow(u2.rift.zone, 1.45) * 0.40) *
        Math.pow(1.075, Math.max(0, u2.rift.zone - 40)) *
        bossLootBonus *
        mults.dustMult;
      const relicDrop = (1 + u2.rift.zone * 0.7) * (eStats.isBoss ? 3.5 : 1.0) * mults.lootMult;
      u2.voidDust += dustDrop;
      u2.totalDustAll += dustDrop;
      u2.rift.relicShards += relicDrop;

      const extraSplash = mults.sentinel?.extraOverkillCells || 0;
      const cellAdvance = isSalvo && !eStats.isBoss && overkillSplash >= eStats.maxHp ? 2 + extraSplash : 1;

      if (eStats.isBoss || u2.rift.cell + cellAdvance > U2_BALANCE.cellsPerZone) {
        const sector = RIFT_SECTORS.find((s) => s.id === u2.rift.sector) || RIFT_SECTORS[0];
        const clearedZone = u2.rift.zone;
        // Grant Astral Sentinel XP ONLY on first Boss clear of each Zone per run (2x for Astral Warden!)
        if (eStats.isBoss && clearedZone > u2.rift.maxZoneRun) {
          const xpMult = eStats.archetype?.xpMult || 1.0;
          awardU2SentinelXp(state, getU2SentinelBossXp(state, clearedZone, mults) * xpMult);
        }
        const stayForNebula = u2.rift.pendingSector === 'nebula';
        let advance = stayForNebula ? 0 : sector.zoneSkip;
        if (advance > 1) {
          for (let z = clearedZone + 1; z < clearedZone + advance; z++) {
            if (z % 5 === 0) {
              advance = z - clearedZone;
              break;
            }
          }
        }
        const highestCleared = advance > 1 ? clearedZone + advance - 1 : clearedZone;
        if (highestCleared > u2.rift.maxZoneRun) {
          u2.rift.maxZoneRun = highestCleared;
          const pShards = getVoidCollapseReward(state, mults);
          const pPrisms = getAstralFractureReward(state, mults);
          const pPearls = getReckoningReward(state, mults);
          const layer =
            pPearls > 0 || (u2.reckoning?.count || 0) > 0 || u2.rift.maxZoneAll >= 110
              ? 'pearls'
              : pPrisms > 0 || (u2.fracture?.count || 0) > 0 || u2.rift.maxZoneAll >= 45
              ? 'prisms'
              : 'void_shards';
          recordZoneClear(state, highestCleared, {
            universe: 2,
            layer,
            runSec: u2.runTime || 0,
            pendingByLayer: [pShards, pPrisms, pPearls],
            aether: u2.aether || 0,
            dustOrRelics: u2.voidDust || 0,
            runXp: u2.sentinel.runXp || 0,
          });
        }
        if (highestCleared > u2.rift.maxZoneAll) u2.rift.maxZoneAll = highestCleared;

        if (highestCleared >= U2_BALANCE.omegaVictoryZone && !u2.reckoning.trueOmegaCleared) {
          u2.reckoning.trueOmegaCleared = true;
          addLog(state, `TRUE OMEGA VICTORY! Conquered Zone ${highestCleared} — The Shattered Continuum is complete!`);
        }

        if (u2.challenges.active) {
          const ch = U2_CHALLENGES.find((x) => x.id === u2.challenges.active);
          if (ch && highestCleared >= ch.goalZone && !u2.challenges.completed[ch.id]) {
            u2.challenges.completed[ch.id] = true;
            u2.challenges.active = null;
            addLog(state, `Trial completed: ${ch.name}! Permanent reward unlocked.`);
          }
        }

        if (stayForNebula) {
          u2.rift.sector = 'nebula';
          u2.rift.pendingSector = null;
          u2.rift.cell = 1;
        } else {
          u2.rift.zone += advance;
          u2.rift.cell = 1;
          if (u2.rift.pendingSector) {
            u2.rift.sector = u2.rift.pendingSector;
            u2.rift.pendingSector = null;
          }
          if (u2.rift.autoNebulaZone > 0 && u2.rift.zone >= u2.rift.autoNebulaZone && u2.rift.sector !== 'nebula') {
            u2.rift.sector = 'nebula';
            u2.rift.pendingSector = null;
          }
        }
        u2.rift.constructHp = Math.min(cStats.maxHp, u2.rift.constructHp + cStats.maxHp * 0.4);
        checkU2NodeUnlocks(state);
      } else {
        u2.rift.cell += cellAdvance;
      }

      eStats = getU2EnemyStats(state);
      u2.rift.enemyMaxHp = eStats.maxHp;
      u2.rift.enemyHp = Math.max(1, eStats.maxHp - overkillSplash * 0.5);
      continue;
    }

    u2.rift.constructHp -= enemyMitigatedAtk;
    if (u2.rift.constructHp <= 0) {
      u2.rift.constructHp = 0;
      u2.rift.bossHitStreak = 0;
      u2.rift.respawnTimer = Math.max(1.0, 2.5 / Math.sqrt(mults.attackSpeed));
      u2.rift.attackAccumulator = 0;
      break;
    }
  }
}

// ============================================================================
// 5. U2 PRESTIGE LAYERS (Void Collapse, Astral Fracture, Singularity Reckoning)
// ============================================================================

export function getU2VoidUpgradeCost(upgradeId, currentLevel) {
  const up = U2_VOID_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function getU2PrismUpgradeCost(upgradeId, currentLevel) {
  const up = U2_PRISM_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function getU2PearlUpgradeCost(upgradeId, currentLevel) {
  const up = U2_PEARL_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return Infinity;
  return Math.floor(up.baseCost * Math.pow(up.costScale, currentLevel));
}

export function canVoidCollapse(state) {
  return (state?.u2?.rift?.maxZoneRun || 0) >= U2_BALANCE.voidCollapseZone;
}

export function getVoidCollapseReward(state, mults = null) {
  if (!canVoidCollapse(state)) return 0;
  const u2 = state.u2;
  const m = mults || computeU2Multipliers(state);
  const zonePart = Math.pow(U2_BALANCE.voidCollapseZoneGrowth, u2.rift.maxZoneRun - U2_BALANCE.voidCollapseBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, u2.totalAetherRun)) - 4);
  const aetherPart = Math.pow(logA, 1.0) * 0.35;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.voidShardMult));
}

export function canAstralFracture(state) {
  const u2 = state?.u2;
  if (!u2) return false;
  return (
    u2.rift.maxZoneRun >= U2_BALANCE.astralFractureZone &&
    u2.totalAetherRun >= U2_BALANCE.astralFractureAether
  );
}

export function getAstralFractureReward(state, mults = null) {
  if (!canAstralFracture(state)) return 0;
  const u2 = state.u2;
  const m = mults || computeU2Multipliers(state);
  const zonePart = Math.pow(U2_BALANCE.astralFractureZoneGrowth, u2.rift.maxZoneRun - U2_BALANCE.astralFractureBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, u2.totalAetherRun)) - 15);
  const aetherPart = Math.pow(logA, 2.2) * 0.05;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.prismMult));
}

export function canReckoning(state) {
  const u2 = state?.u2;
  if (!u2) return false;
  return (
    u2.rift.maxZoneRun >= U2_BALANCE.reckoningZone &&
    u2.totalAetherRun >= U2_BALANCE.reckoningAether
  );
}

export function getReckoningReward(state, mults = null) {
  if (!canReckoning(state)) return 0;
  const u2 = state.u2;
  const m = mults || computeU2Multipliers(state);
  const zonePart = Math.pow(U2_BALANCE.reckoningZoneGrowth, u2.rift.maxZoneRun - U2_BALANCE.reckoningBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, u2.totalAetherRun)) - 55);
  const aetherPart = Math.pow(logA, 1.5) * 0.005;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.pearlMult));
}

export function resetU2RunState(state) {
  const u2 = state?.u2;
  if (!u2) return;
  u2.runTime = 0;
  if (u2.sentinel) u2.sentinel.runXp = 0;
  let startAether = 10;
  if (hasU2PearlMilestone(state, 'reckoning_start')) startAether = 1e12;
  else if (hasU2PrismMilestone(state, 'prism_start_boost')) startAether = 1e6;
  else if (hasU2VoidMilestone(state, 'void_start_aether')) startAether = 500;

  u2.aether = startAether;
  u2.totalAetherRun = startAether;
  u2.voidDust = 0;
  u2.tiers = U2_FORGE_TIERS.map(() => ({ amount: 0, bought: 0 }));

  for (const ch of FOCUS_CHANNELS) {
    u2.focus.levels[ch.id] = 0;
    u2.focus.progress[ch.id] = 0;
    u2.focus.allocated[ch.id] = 0;
  }
  for (const a of U2_ARMAMENTS) u2.armaments[a.id] = 0;

  u2.rift.zone = 1;
  u2.rift.cell = 1;
  u2.rift.maxZoneRun = 0;
  u2.rift.pendingSector = null;
  u2.rift.constructs = 0;
  u2.rift.constructHp = 0;
  u2.rift.relicShards = 0;
  u2.rift.relicForgeLvl = 0;
  u2.rift.relicCombatLvl = 0;
  u2.rift.relicFocusLvl = 0;
  u2.rift.respawnTimer = 0;
  u2.rift.attackAccumulator = 0;
  u2.rift.attackCount = 0;
  u2.rift.bossHitStreak = 0;

  const e0 = getU2EnemyStats(state, 1, 1);
  u2.rift.enemyMaxHp = e0.maxHp;
  u2.rift.enemyHp = e0.maxHp;
}

export function doVoidCollapse(state) {
  if (!canVoidCollapse(state)) return 0;
  const u2 = state.u2;
  const reward = getVoidCollapseReward(state);
  recordPrestigeRun(state, {
    universe: 2,
    layer: 'void_shards',
    runSec: u2.runTime || 0,
    maxZone: u2.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [reward, getAstralFractureReward(state), getReckoningReward(state)],
    aether: u2.aether || 0,
    dustOrRelics: u2.voidDust || 0,
    runXp: u2.sentinel.runXp || 0,
  });
  u2.void.count += 1;
  u2.void.shards += reward;
  u2.void.totalShards += reward;
  u2.challenges.active = null;
  resetU2RunState(state);
  addLog(state, `Void Collapse #${u2.void.count} complete! Gained ${reward} Void Shards.`);
  return reward;
}

export function buyU2VoidUpgrade(state, upgradeId) {
  const u2 = state?.u2;
  const up = U2_VOID_UPGRADES.find((u) => u.id === upgradeId);
  if (!u2 || !up) return false;
  const lvl = u2.void.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getU2VoidUpgradeCost(upgradeId, lvl);
  if (u2.void.shards < cost) return false;

  const oldDim = getU2GridDimension(u2);
  u2.void.shards -= cost;
  u2.void.upgrades[upgradeId] = lvl + 1;
  const newDim = getU2GridDimension(u2);
  if (newDim > oldDim) remapU2StateGrid(u2, oldDim, newDim);
  return true;
}

export function doAstralFracture(state) {
  if (!canAstralFracture(state)) return 0;
  const u2 = state.u2;
  const reward = getAstralFractureReward(state);
  recordPrestigeRun(state, {
    universe: 2,
    layer: 'prisms',
    runSec: u2.runTime || 0,
    maxZone: u2.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [getVoidCollapseReward(state), reward, getReckoningReward(state)],
    aether: u2.aether || 0,
    dustOrRelics: u2.voidDust || 0,
    runXp: u2.sentinel.runXp || 0,
  });
  u2.fracture.count += 1;
  u2.fracture.prisms += reward;
  u2.fracture.totalPrisms += reward;

  // Reset Void Collapse (keep grid_expand_4, auto_armaments, U2 Challenges)
  const keepG4 = u2.void.upgrades.grid_expand_4 || 0;
  const keepAutoArm = u2.void.upgrades.auto_armaments || 0;
  u2.void.count = 0;
  u2.void.shards = hasU2PrismMilestone(state, 'prism_start_boost') ? 100 : 0;
  for (const u of U2_VOID_UPGRADES) {
    if (u.id === 'grid_expand_4') u2.void.upgrades[u.id] = keepG4;
    else if (u.id === 'auto_armaments' || u.isAutomation) u2.void.upgrades[u.id] = keepAutoArm;
    else u2.void.upgrades[u.id] = 0;
  }

  u2.challenges.active = null;
  resetU2RunState(state);
  addLog(state, `Astral Fracture #${u2.fracture.count} achieved! Gained ${reward} Astral Prisms.`);
  return reward;
}

export function buyU2PrismUpgrade(state, upgradeId) {
  const u2 = state?.u2;
  const up = U2_PRISM_UPGRADES.find((u) => u.id === upgradeId);
  if (!u2 || !up) return false;
  const lvl = u2.fracture.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getU2PrismUpgradeCost(upgradeId, lvl);
  if (u2.fracture.prisms < cost) return false;

  const oldDim = getU2GridDimension(u2);
  u2.fracture.prisms -= cost;
  u2.fracture.upgrades[upgradeId] = lvl + 1;
  const newDim = getU2GridDimension(u2);
  if (newDim > oldDim) remapU2StateGrid(u2, oldDim, newDim);
  return true;
}

export function doReckoning(state) {
  if (!canReckoning(state)) return 0;
  const u2 = state.u2;
  const reward = getReckoningReward(state);
  recordPrestigeRun(state, {
    universe: 2,
    layer: 'pearls',
    runSec: u2.runTime || 0,
    maxZone: u2.rift?.maxZoneRun || 0,
    reward,
    pendingByLayer: [getVoidCollapseReward(state), getAstralFractureReward(state), reward],
    aether: u2.aether || 0,
    dustOrRelics: u2.voidDust || 0,
    runXp: u2.sentinel.runXp || 0,
  });
  u2.reckoning.count += 1;
  u2.reckoning.pearls += reward;
  u2.reckoning.totalPearls += reward;

  // Reset Astral Fracture & Void Collapse (keep Grid expansions, Automation, Crucibles, U2 Challenges)
  const keepG5 = u2.fracture.upgrades.grid_expand_5 || 0;
  const keepAutoV = u2.fracture.upgrades.auto_void_perks || 0;
  u2.fracture.count = 0;
  u2.fracture.prisms = 0;
  for (const u of U2_PRISM_UPGRADES) {
    if (u.id === 'grid_expand_5') u2.fracture.upgrades[u.id] = keepG5;
    else if (u.id === 'auto_void_perks' || u.isAutomation) u2.fracture.upgrades[u.id] = keepAutoV;
    else u2.fracture.upgrades[u.id] = 0;
  }

  const keepG4 = u2.void.upgrades.grid_expand_4 || 0;
  const keepAutoArm = u2.void.upgrades.auto_armaments || 0;
  u2.void.count = 0;
  u2.void.shards = 0;
  for (const u of U2_VOID_UPGRADES) {
    if (u.id === 'grid_expand_4') u2.void.upgrades[u.id] = keepG4;
    else if (u.id === 'auto_armaments' || u.isAutomation) u2.void.upgrades[u.id] = keepAutoArm;
    else u2.void.upgrades[u.id] = 0;
  }

  // Reset Astral Modulators on Singularity Reckoning
  if (u2.modulators) {
    for (const m of U2_MODULATORS) u2.modulators[m.id] = 0;
  }

  u2.challenges.active = null;
  resetU2RunState(state);
  addLog(state, `Singularity Reckoning #${u2.reckoning.count} achieved! Gained ${reward} Entropy Pearls.`);
  return reward;
}

export function buyU2PearlUpgrade(state, upgradeId) {
  const u2 = state?.u2;
  const up = U2_PEARL_UPGRADES.find((u) => u.id === upgradeId);
  if (!u2 || !up) return false;
  const lvl = u2.reckoning.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getU2PearlUpgradeCost(upgradeId, lvl);
  if (u2.reckoning.pearls < cost) return false;

  const oldDim = getU2GridDimension(u2);
  u2.reckoning.pearls -= cost;
  u2.reckoning.upgrades[upgradeId] = lvl + 1;
  const newDim = getU2GridDimension(u2);
  if (newDim > oldDim) remapU2StateGrid(u2, oldDim, newDim);
  return true;
}

export function setU2AutoVoidMaxPct(state, pct) {
  const u2 = state?.u2;
  if (!u2) return 50;
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 50;
  u2.void.autoVoidMaxPct = clamped;
  return clamped;
}

export function setU2AutoPrismMaxPct(state, pct) {
  const u2 = state?.u2;
  if (!u2) return 100;
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 100;
  u2.fracture.autoPrismMaxPct = clamped;
  return clamped;
}

export function setU2AutoPearlMaxPct(state, pct) {
  const u2 = state?.u2;
  if (!u2) return 100;
  const num = Math.round(Number(pct));
  const clamped = Number.isFinite(num) ? Math.min(100, Math.max(1, num)) : 100;
  u2.reckoning.autoPearlMaxPct = clamped;
  return clamped;
}

export function startU2Challenge(state, challengeId) {
  const u2 = state?.u2;
  if (!u2) return false;
  if (u2.void.count < 1 && u2.fracture.count < 1 && u2.reckoning.count < 1) return false;
  const ch = U2_CHALLENGES.find((c) => c.id === challengeId);
  if (!ch) return false;
  if (ch.unlockZone && u2.rift.maxZoneAll < ch.unlockZone) return false;

  if (canVoidCollapse(state)) {
    const reward = getVoidCollapseReward(state);
    u2.void.count += 1;
    u2.void.shards += reward;
    u2.void.totalShards += reward;
  }

  u2.challenges.active = challengeId;
  if (challengeId === 'static_chassis') {
    u2.overdrive.active = false;
  }
  resetU2RunState(state);
  addLog(state, `Entered Trial: ${ch.name} (Goal: Clear Zone ${ch.goalZone}).`);
  return true;
}

export function abandonU2Challenge(state) {
  const u2 = state?.u2;
  if (!u2 || !u2.challenges.active) return false;
  const name = U2_CHALLENGES.find((c) => c.id === u2.challenges.active)?.name || u2.challenges.active;
  u2.challenges.active = null;
  resetU2RunState(state);
  addLog(state, `Abandoned Trial: ${name}.`);
  return true;
}

export function toggleU2Overdrive(state) {
  const u2 = state?.u2;
  if (!u2) return false;
  if (u2.challenges.active === 'static_chassis') {
    u2.overdrive.active = false;
    return false;
  }
  if (u2.overdrive.active) {
    u2.overdrive.active = false;
    return false;
  }
  if (u2.overdrive.bankSeconds >= 1) {
    u2.overdrive.active = true;
    return true;
  }
  return false;
}

// ============================================================================
// 6. U2 AUTOMATION & DETERMINISTIC TICK LOOP
// ============================================================================

function stepU2Automation(state, mults) {
  const u2 = state.u2;
  const auto = u2.autoEnabled;

  // Smart Focus (carried over from U1!)
  if (auto.focus) {
    const free = getU2UnassignedFocus(state);
    if (free > 0) {
      if (u2.challenges.active === 'solo_channel') {
        const activeCh =
          FOCUS_CHANNELS.find((ch) => (u2.focus.allocated[ch.id] || 0) > 0)?.id || FOCUS_CHANNELS[0].id;
        u2.focus.allocated[activeCh] += free;
      } else {
        for (let i = 0; i < free; i++) {
          let minCh = FOCUS_CHANNELS[0].id;
          let minVal = u2.focus.allocated[minCh];
          for (const ch of FOCUS_CHANNELS) {
            if (u2.focus.allocated[ch.id] < minVal) {
              minVal = u2.focus.allocated[ch.id];
              minCh = ch.id;
            }
          }
          u2.focus.allocated[minCh] += 1;
        }
      }
    }
  }

  // Auto-Forge (carried over from U1!)
  if (auto.forge) {
    buyMaxU2Tiers(state, mults);
  }

  // Auto-Deploy Constructs (carried over from U1!)
  if (auto.construct) {
    let guard = 0;
    while (guard < 5 && getU2ConstructCost(state) <= u2.aether * 0.35) {
      buildU2Constructs(state, 1);
      guard++;
    }
  }

  // Auto-Relics (carried over from U1!)
  if (auto.relics) {
    let rGuard = 0;
    while (rGuard < 10) {
      rGuard++;
      const costs = [
        { type: 'combat', cost: getU2RelicUpgradeCost(u2.rift.relicCombatLvl || 0) },
        { type: 'forge', cost: getU2RelicUpgradeCost(u2.rift.relicForgeLvl || 0) },
        { type: 'focus', cost: getU2RelicUpgradeCost(u2.rift.relicFocusLvl || 0) },
      ].sort((a, b) => a.cost - b.cost);
      if (u2.rift.relicShards >= costs[0].cost) buyU2RelicUpgrade(state, costs[0].type);
      else break;
    }
  }

  // Auto-Armaments (starts LOCKED until purchased in Void Collapse; respects autoArmamentMode!)
  if ((u2.void.upgrades.auto_armaments || 0) > 0 && auto.armaments && u2.challenges.active !== 'unarmed') {
    const modeDef = U2_AUTO_ARMAMENT_MODES[u2.autoArmamentMode] || U2_AUTO_ARMAMENT_MODES.balanced;
    if (modeDef.strategy === 'priority') {
      for (const id of modeDef.armamentIds) {
        let aGuard = 0;
        while (aGuard < 5 && buyU2Armament(state, id, mults)) aGuard++;
      }
    } else {
      // 'balanced': buy cheapest affordable Armament (by Void Dust cost)
      for (let g = 0; g < 10; g++) {
        let bestId = null;
        let bestDust = Infinity;
        for (const id of modeDef.armamentIds) {
          const cost = getU2ArmamentCost(state, id, mults);
          if (u2.aether >= cost.aether && u2.voidDust >= cost.dust && cost.dust < bestDust) {
            bestDust = cost.dust;
            bestId = id;
          }
        }
        if (bestId) buyU2Armament(state, bestId, mults);
        else break;
      }
    }
  }

  // Auto-Void Upgrades (unlocked in U2 Layer 2 Astral Fracture)
  if ((u2.fracture.upgrades.auto_void_perks || 0) > 0 && auto.voidUpgrades && u2.void.shards > 0) {
    const ratio = Math.min(100, Math.max(1, Number(u2.void.autoVoidMaxPct) || 50)) / 100;
    for (let g = 0; g < 5; g++) {
      const budget = u2.void.shards * ratio;
      let bestId = null;
      let bestCost = Infinity;
      for (const u of U2_VOID_UPGRADES) {
        if (u.isAutomation) continue;
        const lv = u2.void.upgrades[u.id] || 0;
        if (lv >= u.maxLevel) continue;
        const cost = getU2VoidUpgradeCost(u.id, lv);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = u.id;
        }
      }
      if (bestId) buyU2VoidUpgrade(state, bestId);
      else break;
    }
  }

  // Auto-Prisms (unlocked in Phase XV Singularity Reckoning)
  if ((u2.reckoning.upgrades.auto_prisms || 0) > 0 && auto.prismUpgrades && u2.fracture.prisms > 0) {
    const ratio = Math.min(100, Math.max(1, Number(u2.fracture.autoPrismMaxPct) || 100)) / 100;
    for (let g = 0; g < 5; g++) {
      const budget = u2.fracture.prisms * ratio;
      let bestId = null;
      let bestCost = Infinity;
      for (const u of U2_PRISM_UPGRADES) {
        if (u.isAutomation) continue;
        const lv = u2.fracture.upgrades[u.id] || 0;
        if (lv >= u.maxLevel) continue;
        const cost = getU2PrismUpgradeCost(u.id, lv);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = u.id;
        }
      }
      if (bestId) buyU2PrismUpgrade(state, bestId);
      else break;
    }
  }

  // Auto-Modulators (unlocked via Parallel Astral Circuits II in Phase XVI; spends up to 25% of Prisms)
  if (
    (u2.reckoning.upgrades.parallel_circuits_2 || 0) > 0 &&
    auto.modulators &&
    isU2ModulatorsUnlocked(state) &&
    u2.fracture.prisms > 0
  ) {
    for (let g = 0; g < 5; g++) {
      const prismBudget = u2.fracture.prisms * 0.25;
      let bestId = null;
      let bestDust = Infinity;
      for (const mod of U2_MODULATORS) {
        const cost = getU2ModulatorCost(state, mod.id);
        if (u2.voidDust >= cost.dust && cost.prisms <= prismBudget && cost.dust < bestDust) {
          bestDust = cost.dust;
          bestId = mod.id;
        }
      }
      if (bestId) buyU2Modulator(state, bestId);
      else break;
    }
  }

  // Auto-Pearls (unlocked in Phase XVII Singularity Reckoning)
  if ((u2.reckoning.upgrades.auto_pearls || 0) > 0 && auto.pearlUpgrades && u2.reckoning.pearls > 0) {
    const ratio = Math.min(100, Math.max(1, Number(u2.reckoning.autoPearlMaxPct) || 100)) / 100;
    for (let g = 0; g < 5; g++) {
      const budget = u2.reckoning.pearls * ratio;
      let bestId = null;
      let bestCost = Infinity;
      for (const u of U2_PEARL_UPGRADES) {
        if (u.isAutomation) continue;
        const lv = u2.reckoning.upgrades[u.id] || 0;
        if (lv >= u.maxLevel) continue;
        const cost = getU2PearlUpgradeCost(u.id, lv);
        if (cost <= budget && cost < bestCost) {
          bestCost = cost;
          bestId = u.id;
        }
      }
      if (bestId) buyU2PearlUpgrade(state, bestId);
      else break;
    }
  }
}

function tickU2SingleStep(state, rawDt) {
  const u2 = state?.u2;
  if (!u2 || rawDt <= 0) return;

  const mults = computeU2Multipliers(state);

  // Overdrive (disabled during static_chassis challenge)
  let effectiveDt = rawDt;
  const odAllowed = u2.challenges.active !== 'static_chassis';
  if (odAllowed && u2.overdrive.active && u2.overdrive.bankSeconds > 0) {
    const used = Math.min(rawDt, u2.overdrive.bankSeconds);
    u2.overdrive.bankSeconds = Math.max(0, u2.overdrive.bankSeconds - used);
    effectiveDt = used * U2_BALANCE.overdriveMult + (rawDt - used);
    if (u2.overdrive.bankSeconds <= 0) u2.overdrive.active = false;
  } else {
    u2.overdrive.bankSeconds = Math.min(
      mults.overdriveCap,
      u2.overdrive.bankSeconds + rawDt * mults.overdriveGenPerSec
    );
  }

  state.totalPlayTime += rawDt;
  u2.playTime += rawDt;
  u2.runTime += rawDt;
  tickTelemetryCycles(state, rawDt);

  // 1. Cascading U2 Forge Tiers
  for (let i = U2_FORGE_TIERS.length - 1; i >= 1; i--) {
    const prod = getU2TierProduction(state, i, mults);
    if (prod > 0) u2.tiers[i - 1].amount += prod * effectiveDt;
  }
  const aetherProd = getU2TierProduction(state, 0, mults);
  if (aetherProd > 0) {
    const gain = aetherProd * effectiveDt;
    u2.aether += gain;
    u2.totalAetherRun += gain;
    u2.totalAetherAll += gain;
    if (u2.totalAetherRun > u2.bestAetherRun) u2.bestAetherRun = u2.totalAetherRun;
  }

  // 2. Focus Channels
  const echoMultBase = hasU2VoidMilestone(state, 'void_echo_focus') ? 6 : 4;
  for (const ch of FOCUS_CHANNELS) {
    const alloc = u2.focus.allocated[ch.id] || 0;
    if (alloc <= 0) continue;
    let remainingTime = effectiveDt;
    let safety = 0;
    while (remainingTime > 0 && safety < 30) {
      safety++;
      const lvl = u2.focus.levels[ch.id] || 0;
      const best = u2.focus.bestLevels[ch.id] || 0;
      const echoMult = lvl < best ? echoMultBase : 1;
      const rate = alloc * mults.focusSpeedMult * echoMult;
      const needed = ch.baseCost * Math.pow(ch.costGrowth, lvl) - (u2.focus.progress[ch.id] || 0);
      const timeToLevel = needed / rate;
      if (remainingTime >= timeToLevel) {
        remainingTime -= timeToLevel;
        u2.focus.levels[ch.id] = lvl + 1;
        u2.focus.progress[ch.id] = 0;
        if (lvl + 1 > best) u2.focus.bestLevels[ch.id] = lvl + 1;
      } else {
        u2.focus.progress[ch.id] = (u2.focus.progress[ch.id] || 0) + rate * remainingTime;
        remainingTime = 0;
      }
    }
  }

  // 3. Reckoning Milestone 2: Passive Fracture Stream (5%/min pending Void Shards & Astral Prisms)
  if (hasU2PearlMilestone(state, 'passive_fracture')) {
    const frac = (rawDt / 60) * 0.05;
    const pShards = getVoidCollapseReward(state, mults);
    if (pShards > 0) {
      u2.void.shards += pShards * frac;
      u2.void.totalShards += pShards * frac;
    }
    const pPrisms = getAstralFractureReward(state, mults);
    if (pPrisms > 0) {
      u2.fracture.prisms += pPrisms * frac;
      u2.fracture.totalPrisms += pPrisms * frac;
    }
  }

  // 5. U2 Rift Combat
  stepU2Rift(state, effectiveDt, mults);

  // 6. Unlocks & Automation
  checkU2NodeUnlocks(state);
  stepU2Automation(state, mults);
}

export function tickU2(state, dtSeconds) {
  if (!state?.u2 || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  if (dtSeconds <= 5.0) {
    tickU2SingleStep(state, dtSeconds);
    return;
  }
  const maxSteps = dtSeconds <= 1800 ? 8 : dtSeconds <= 28800 ? 32 : 64;
  const stepSize = Math.max(5.0, dtSeconds / maxSteps);
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(stepSize, remaining);
    tickU2SingleStep(state, dt);
    remaining -= dt;
  }
}

export function applyU2OfflineProgress(state, now = Date.now()) {
  const u2 = state?.u2;
  const elapsedSec = Math.max(0, (now - (state.lastTickAt || now)) / 1000);
  state.lastTickAt = now;
  if (!u2 || elapsedSec < 2) {
    return { elapsedSec: 0, aetherGained: 0, zonesGained: 0, overdriveGained: 0 };
  }

  const capped = Math.min(elapsedSec, 86400 * 7);
  const beforeAether = u2.aether;
  const beforeZone = u2.rift.maxZoneRun;
  const beforeBank = u2.overdrive.bankSeconds;

  const wasOverdrive = u2.overdrive.active;
  u2.overdrive.active = false;

  tickU2(state, capped);

  const mults = computeU2Multipliers(state);
  u2.overdrive.bankSeconds = Math.min(mults.overdriveCap, u2.overdrive.bankSeconds + capped * 0.05);
  u2.overdrive.active = wasOverdrive && u2.overdrive.bankSeconds > 0;

  return {
    elapsedSec: capped,
    aetherGained: Math.max(0, u2.aether - beforeAether),
    zonesGained: Math.max(0, u2.rift.maxZoneRun - beforeZone),
    overdriveGained: Math.max(0, u2.overdrive.bankSeconds - beforeBank),
  };
}
