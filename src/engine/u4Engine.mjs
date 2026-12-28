/**
 * The Axiom Citadel (Phases XXVII–XXXIV, Zones 1–240) Core Deterministic Engine.
 * Pure, DOM-free ES module:
 *  - Strict Linear Economy across 12 independent multiplicative buckets
 *  - Square 6x6 (36-cell) & Super-Boss 8x8 (64-cell) Zone Grids with deterministic Row-Clear Rewards
 *  - 6 Lethal Boss Archetypes + 12 Named Super-Bosses (combining 2–3 lethal mechanics)
 *  - Attack Speed 1.0..1.6/s hard cap, Overkill Ceiling floor(min(0.50, 0.05*SB)*highestZone),
 *    Overkill Cells from Challenges ONLY (0..5, within current zone, never skipping row rewards)
 *  - Axiom Realignment prestige, 36 progressive linear Perks, 10 linear Armaments, 6 linear Chassis,
 *    Axiom Warden, Flux Manifold (13x13), Tessellation Vault (polyominoes), Live Tick & Offline Progress.
 */

import { RIFT_STANCES, RIFT_SECTORS } from './config.mjs';
import { addLog } from './prestige.mjs';
import { recordZoneClear, recordPrestigeRun, tickTelemetryCycles } from './telemetry.mjs';
import {
  U4_PHASES,
  U4_BALANCE,
  U4_TIERS,
  U4_BOSS_ARCHETYPES,
  U4_SUPER_BOSSES,
  U4_GRID_NODES,
  U4_ARMAMENTS,
  U4_AUTO_ARMAMENT_MODES,
  U4_CHASSIS,
  U4_WARDEN_DISCIPLINES,
  U4_WARDEN_TRAITS,
  U4_PERKS,
  U4_CHALLENGES,
  U4_VAULT_STAGES,
  U4_VAULT_BLESSINGS,
} from './u4Config.mjs';
import {
  U4_MAX_GRID_CELLS,
  getU4GridDimension,
  remapU4GridCells,
  evaluateU4Grid,
  loadU4GridLoadout,
} from './u4Grid.mjs';
import { U4_MANIFOLD_CELLS, evaluateU4Manifold } from './u4Manifold.mjs';
import {
  isU4VaultUnlocked,
  evaluateU4Vault,
  stepU4Vault,
  getU4VaultBlessingCap,
  getU4VaultBlessingCost,
  getU4VaultBlessingEffects,
  buyU4VaultBlessing,
} from './u4Vault.mjs';

// ============================================================================
// 1. STATE CREATION & DEFAULT MERGING
// ============================================================================

export function createInitialU4State() {
  const armaments = {};
  for (const a of U4_ARMAMENTS) armaments[a.id] = 0;

  const perks = {};
  for (const p of U4_PERKS) perks[p.id] = 0;

  const challengesCompleted = {};
  for (const c of U4_CHALLENGES) challengesCompleted[c.id] = false;

  const superBossesCleared = {};
  for (const sb of U4_SUPER_BOSSES) superBossesCleared[sb.id] = false;

  const vaultBlessings = {};
  for (const b of U4_VAULT_BLESSINGS) vaultBlessings[b.id] = 0;

  return {
    playTime: 0,
    runTime: 0,
    aether: 0,
    totalAetherRun: 0,
    totalAetherAll: 0,
    dust: 0,
    totalDustRun: 0,

    tiers: U4_TIERS.map(() => ({ amount: 0, bought: 0 })),
    armaments,
    chassisTier: 1,
    autoArmamentMode: 'balanced',

    rowUpgrades: {
      forge: 0,
      atk: 0,
      hp: 0,
      grid: 0,
      sink: 0,
      dust: 0,
    },

    rift: {
      zone: 1,
      cell: 1,
      maxZoneRun: 0,
      maxZoneAll: 1,
      lastShardZone: 0,
      constructs: 0,
      constructHp: 0,
      enemyHp: U4_BALANCE.enemyHpBase,
      enemyMaxHp: U4_BALANCE.enemyHpBase,
      enemyBarrier: 0,
      stance: 'balanced',
      sector: 'core', // Only 'core' or 'nebula' (NO Anomaly Breach in Part 4!)
      pendingSector: null,
      autoNebulaZone: 0,
      respawnTimer: 0,
      kills: 0,
      attackAccumulator: 0,
      bossHitStreak: 0,
      bossClearedZonesRun: {},
      clearedRowsRun: {},
    },

    grid: {
      cells: Array(U4_MAX_GRID_CELLS).fill(null),
      unlockedNodes: ['axiom_forge', 'war_spire', 'bastion_core', 'cryo_siphon', 'pyro_igniter'],
      activeLoadout: 'push',
      loadouts: {
        push: Array(U4_MAX_GRID_CELLS).fill(null),
        farm: Array(U4_MAX_GRID_CELLS).fill(null),
        harvest: Array(U4_MAX_GRID_CELLS).fill(null),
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
      discipline: 'vanguard_marshal',
    },

    overdrive: {
      bankSeconds: 0,
      active: false,
    },

    realignment: {
      count: 0,
      shards: 0,
      totalShards: 0,
      bankedShards: 0,
      citadelCleared: false,
    },

    perks,
    superBossesCleared,

    challenges: {
      active: null,
      completed: challengesCompleted,
    },

    manifold: {
      cells: Array(U4_MANIFOLD_CELLS).fill(null),
      blueprints: [null, null, null],
    },

    vault: {
      stage: 1,
      essence: 0,
      totalEssence: 0,
      placements: [],
      blessings: vaultBlessings,
      blueprints: [null, null, null],
    },

    automation: {
      autoForge: true,
      autoDeploy: true,
      autoArmaments: true,
      autoChassis: true,
      autoPerks: true,
      autoPerkMaxPct: 100,
      autoVault: true,
    },
  };
}

export function mergeU4WithDefaults(raw) {
  const base = createInitialU4State();
  if (!raw || typeof raw !== 'object') return base;

  const normGrid = (arr, fallback) => {
    const out = fallback.slice(0, U4_MAX_GRID_CELLS);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(U4_MAX_GRID_CELLS, arr.length); i++) out[i] = arr[i] || null;
    }
    return out;
  };

  const normManifold = (arr) => {
    const out = Array(U4_MANIFOLD_CELLS).fill(null);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(U4_MANIFOLD_CELLS, arr.length); i++) {
        const c = arr[i];
        out[i] = c && typeof c === 'object' && c.id ? { id: String(c.id), rot: ((Math.floor(Number(c.rot) || 0) % 4) + 4) % 4 } : null;
      }
    }
    return out;
  };

  return {
    ...base,
    ...raw,
    aether: Math.max(0, Number(raw.aether) || 0),
    totalAetherRun: Math.max(0, Number(raw.totalAetherRun) || 0),
    totalAetherAll: Math.max(0, Number(raw.totalAetherAll) || 0),
    dust: Math.max(0, Number(raw.dust) || 0),
    totalDustRun: Math.max(0, Number(raw.totalDustRun) || 0),
    tiers: U4_TIERS.map((_, i) => ({
      amount: Math.max(0, Number(raw.tiers?.[i]?.amount) || 0),
      bought: Math.max(0, Math.floor(Number(raw.tiers?.[i]?.bought) || 0)),
    })),
    armaments: { ...base.armaments, ...(raw.armaments || {}) },
    rowUpgrades: { ...base.rowUpgrades, ...(raw.rowUpgrades || {}) },
    rift: {
      ...base.rift,
      ...(raw.rift || {}),
      sector: raw.rift?.sector === 'nebula' ? 'nebula' : 'core',
      bossClearedZonesRun: { ...(raw.rift?.bossClearedZonesRun || {}) },
      clearedRowsRun: { ...(raw.rift?.clearedRowsRun || {}) },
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
    realignment: { ...base.realignment, ...(raw.realignment || {}) },
    perks: { ...base.perks, ...(raw.perks || {}) },
    superBossesCleared: { ...base.superBossesCleared, ...(raw.superBossesCleared || {}) },
    challenges: {
      active: raw.challenges?.active || null,
      completed: { ...base.challenges.completed, ...(raw.challenges?.completed || {}) },
    },
    manifold: {
      cells: normManifold(raw.manifold?.cells),
      blueprints: Array.isArray(raw.manifold?.blueprints)
        ? [raw.manifold.blueprints[0] || null, raw.manifold.blueprints[1] || null, raw.manifold.blueprints[2] || null]
        : [null, null, null],
    },
    vault: {
      ...base.vault,
      ...(raw.vault || {}),
      stage: Math.max(1, Math.min(4, Math.floor(Number(raw.vault?.stage) || 1))),
      essence: Math.max(0, Number(raw.vault?.essence) || 0),
      totalEssence: Math.max(0, Number(raw.vault?.totalEssence) || 0),
      placements: Array.isArray(raw.vault?.placements) ? raw.vault.placements.slice() : [],
      blessings: { ...base.vault.blessings, ...(raw.vault?.blessings || {}) },
      blueprints: Array.isArray(raw.vault?.blueprints)
        ? [raw.vault.blueprints[0] || null, raw.vault.blueprints[1] || null, raw.vault.blueprints[2] || null]
        : [null, null, null],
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
// 2. PHASES, SQUARE ZONE GRIDS, ROW-CLEAR REWARDS & OVERKILL CAPS
// ============================================================================

export function getU4CurrentPhase(u4) {
  const z = Math.max(1, u4?.rift?.maxZoneAll || 1);
  for (let i = U4_PHASES.length - 1; i >= 0; i--) {
    if (z >= U4_PHASES[i].minZone) return U4_PHASES[i];
  }
  return U4_PHASES[0];
}

export function getU4SuperBoss(zone) {
  return U4_SUPER_BOSSES.find((s) => s.zone === zone) || null;
}

export function getU4BossArchetype(zone) {
  const mod = (((Math.floor(zone) - 1) % 6) + 6) % 6;
  return U4_BOSS_ARCHETYPES.find((a) => a.zoneMod === mod) || U4_BOSS_ARCHETYPES[0];
}

export function getU4ZoneGridSize(zone) {
  return getU4SuperBoss(zone) ? U4_BALANCE.gridSizeSuperBoss : U4_BALANCE.gridSizeNormal;
}

export function getU4ZoneCellCount(zone) {
  const sz = getU4ZoneGridSize(zone);
  return sz * sz;
}

export function getU4SuperBossCount(u4) {
  const sb = u4?.superBossesCleared || {};
  let n = 0;
  for (const s of U4_SUPER_BOSSES) if (sb[s.id]) n++;
  return n;
}

export function getU4OverkillMaxZone(u4) {
  const sbCount = getU4SuperBossCount(u4);
  const highest = Math.max(1, u4?.rift?.maxZoneAll || 1);
  const pct = Math.min(U4_BALANCE.overkillCeilCap, U4_BALANCE.overkillCeilPerSuperBoss * sbCount);
  return Math.floor(pct * highest);
}

export function getU4OverkillCells(u4) {
  const comp = u4?.challenges?.completed || {};
  let n = 0;
  for (const c of U4_CHALLENGES) if (comp[c.id]) n++;
  return Math.min(U4_BALANCE.maxOverkillCells, n);
}

/**
 * Deterministic per-(zone, row) Row-Clear Reward (ZERO RNG, identical every reset!).
 */
export function getU4RowReward(zone, row) {
  const size = getU4ZoneGridSize(zone);
  const isSB = size === U4_BALANCE.gridSizeSuperBoss;
  // Coprime row stride (gcd(4, 9) = 1): every 6x6 zone hits 6 distinct rewards (8 distinct on 8x8)
  // across all rows including the Boss row, so Axiom Caches & upgrades rotate naturally per zone.
  const code = (zone * 7 + row * 4) % 9;
  switch (code) {
    case 0:
      return { type: 'aether_cache', label: 'Aether Cache', seconds: 15, desc: 'Instant +15s of Axiom Forge Aether output (scaled by Row-Clear Cache mult; min 10).' };
    case 1:
      return { type: 'dust_cache', label: 'Dust Cache', pct: 0.35, desc: 'Instant +210% of single-cell Zone Dust (6 × 35% × Dust & Row-Clear Cache mults, excl. Sector/Stance).' };
    case 2:
      return { type: 'upg_forge', label: '+4% Forge', delta: 0.04, desc: 'In-run +4% Aether Forge output (fixed; not scaled by Row-Clear mult).' };
    case 3:
      return { type: 'upg_atk', label: '+4% ATK', delta: 0.04, desc: 'In-run +4% Construct ATK (fixed; not scaled by Row-Clear mult).' };
    case 4:
      return { type: 'upg_hp', label: '+4% HP', delta: 0.04, desc: 'In-run +4% Construct HP (fixed; not scaled by Row-Clear mult).' };
    case 5:
      return { type: 'upg_grid', label: '+0.5% Circuit', delta: 0.02, desc: 'In-run +0.5% Axiom Circuit Grid power (fixed; not scaled by Row-Clear mult).' };
    case 6:
      return { type: 'upg_sink', label: '+0.75% Sink Effect', delta: 0.03, desc: 'In-run +0.75% Flux Manifold Sink Effect (amplifies Sink output, not flow; fixed).' };
    case 7:
      return { type: 'upg_dust', label: '+4% Dust', delta: 0.04, desc: 'In-run +4% Void Dust drops (fixed; not scaled by Row-Clear mult).' };
    default:
      return zone >= U4_BALANCE.shardStartZone
        ? {
            type: 'axiom_cache',
            label: 'Axiom Cache',
            pct: isSB ? 0.25 : 0.20,
            desc: `Instant +${isSB ? 25 : 20}% of Zone ${zone} Axiom Shards (scaled by Row-Clear Cache mult, capped at 4×).`,
          }
        : { type: 'aether_cache', label: 'Aether Cache', seconds: 15, desc: 'Instant +15s of Axiom Forge Aether output (scaled by Row-Clear Cache mult; min 10).' };
  }
}

export function getU4WardenXpRequired(level) {
  return Math.floor(U4_BALANCE.wardenLevelBaseXp * Math.pow(U4_BALANCE.wardenLevelXpScale, Math.max(0, level)));
}

export function getU4WardenBossXp(state, zone, mults = null) {
  const m = mults || computeU4Multipliers(state);
  const sbMult = getU4SuperBoss(zone) ? 2.5 : 1.0;
  return U4_BALANCE.wardenXpBase * Math.pow(U4_BALANCE.wardenXpZoneGrowth, Math.max(0, zone - 1)) * sbMult * (m?.wardenXpMult || 1.0);
}

function awardU4WardenXp(state, xpGain) {
  const u4 = state?.u4;
  if (!u4 || !Number.isFinite(xpGain) || xpGain <= 0) return;
  u4.warden.xp += xpGain;
  u4.warden.totalXp += xpGain;
  u4.warden.runXp = (u4.warden.runXp || 0) + xpGain;
  let guard = 0;
  while (guard < 50) {
    const needed = getU4WardenXpRequired(u4.warden.level);
    if (u4.warden.xp < needed) break;
    u4.warden.xp -= needed;
    u4.warden.level += 1;
    guard++;
    const trait = U4_WARDEN_TRAITS.find((t) => t.level === u4.warden.level);
    if (trait) addLog(state, `Axiom Warden reached Lv.${u4.warden.level}! Unlocked ${trait.title}: ${trait.desc}`);
  }
}

// ============================================================================
// 3. PROGRESSIVE PERKS & STRICT LINEAR MULTIPLIERS (.breakdown)
// ============================================================================

export function isU4PerkUnlocked(state, perkOrId) {
  const u4 = state?.u4;
  if (!u4) return false;
  const perk = typeof perkOrId === 'string' ? U4_PERKS.find((p) => p.id === perkOrId) : perkOrId;
  if (!perk) return false;
  if ((u4.perks[perk.id] || 0) > 0) return true;
  const req = perk.unlockReq || { type: 'always' };
  switch (req.type) {
    case 'always': return true;
    case 'zone': return (u4.rift.maxZoneAll || 1) >= req.value;
    case 'superBoss': return Boolean(u4.superBossesCleared?.[req.value]);
    default: return true;
  }
}

export function getVisibleU4Perks(state) {
  return U4_PERKS.filter((p) => isU4PerkUnlocked(state, p));
}

export function getU4PerkCost(perkId, currentLevel) {
  const p = U4_PERKS.find((x) => x.id === perkId);
  if (!p || currentLevel >= p.maxLevel) return Infinity;
  return Math.floor(p.baseCost * Math.pow(p.costScale, currentLevel));
}

export function buyU4Perk(state, perkId) {
  const u4 = state?.u4;
  if (!u4 || !isU4PerkUnlocked(state, perkId)) return false;
  const p = U4_PERKS.find((x) => x.id === perkId);
  if (!p) return false;
  const lv = u4.perks[perkId] || 0;
  if (lv >= p.maxLevel) return false;
  const cost = getU4PerkCost(perkId, lv);
  if (u4.realignment.shards < cost) return false;

  const oldDim = getU4GridDimension(u4);
  u4.realignment.shards -= cost;
  u4.perks[perkId] = lv + 1;
  const newDim = getU4GridDimension(u4);
  if (newDim > oldDim && u4.grid) {
    u4.grid.cells = remapU4GridCells(u4.grid.cells, oldDim, newDim);
    if (u4.grid.loadouts) {
      for (const name of ['push', 'farm', 'harvest']) {
        if (Array.isArray(u4.grid.loadouts[name])) {
          u4.grid.loadouts[name] = remapU4GridCells(u4.grid.loadouts[name], oldDim, newDim);
        }
      }
    }
  }
  return true;
}

export function computeU4Multipliers(state) {
  const u4 = state?.u4;
  if (!u4) return null;

  const p = u4.perks || {};
  const chComp = u4.challenges?.completed || {};
  const activeCh = u4.challenges?.active || null;
  const rowUpg = u4.rowUpgrades || {};

  // 1. Flux Manifold (amplified ONLY by linear Sink Effect upgrades — NEVER extra flow!)
  const wardenLv = u4.warden?.level || 0;
  const sinkEffectMult =
    (1 + (p.manifold_tuning || 0) * 0.06) *
    (1 + (p.axiom_conduit_amp || 0) * 0.05) *
    (1 + (rowUpg.sink || 0) * 0.25) *
    (wardenLv >= 30 ? 1.25 : 1.0);
  const manifold = evaluateU4Manifold(u4, sinkEffectMult);

  // 2. Tessellation Vault (passive Essence/hr + linear Blessings)
  const vaultRateMult =
    manifold.vaultMult *
    (1 + (p.vault_attunement || 0) * 0.20) *
    (1 + (p.vault_mastery || 0) * 0.22) *
    (wardenLv >= 40 ? 1.40 : 1.0);
  const vault = isU4VaultUnlocked(state)
    ? evaluateU4Vault(u4, vaultRateMult)
    : { stage: 1, dim: 5, totalCells: 21, filledCells: 0, density: 0, plateCount: 0, totalScore: 0, essencePerHr: 0, plateScores: {}, links: [], validPlacements: [] };
  const vaultFx = getU4VaultBlessingEffects(u4, 1 + (p.vault_mastery || 0) * 0.22);

  // 3. Axiom Circuit Grid (linear power boosted by Circuit Sink, Perk & Row Upgrades)
  const rawGrid = evaluateU4Grid(u4, {
    manifoldSinkSum: manifold.baseSinkBonusSum,
    vaultScore: vault.totalScore,
  });
  const circuitAmp =
    manifold.circuitMult *
    (1 + (p.circuit_harmony || 0) * 0.04) *
    (1 + (rowUpg.grid || 0) * 0.25);
  const scaleGrid = (v) => (v >= 1 ? 1 + (v - 1) * circuitAmp : v);
  const gridForge = scaleGrid(rawGrid.forgeMult);
  const gridAtk = scaleGrid(rawGrid.atkMult);
  const gridHp = scaleGrid(rawGrid.hpMult);
  const gridDust = scaleGrid(rawGrid.dustMult);
  const gridShards = scaleGrid(rawGrid.shardMult);
  const gridRow = scaleGrid(rawGrid.rowRewardMult);

  // 4. Armaments (100% linear!)
  const armDisabled = activeCh === 'c_iron_axiom';
  const armEff = manifold.armamentMult * (1 + (p.armament_craft || 0) * 0.20);
  const lv = (id) => (armDisabled ? 0 : u4.armaments?.[id] || 0);

  const armAtkMult = 1 + lv('kinetic_edge') * 0.22 * armEff;
  const armHpMult = 1 + lv('titan_plate') * 0.24 * armEff;
  const armDustMult = 1 + lv('dust_siphon') * 0.18;
  const armShardMult = 1 + lv('shard_prism') * 0.12;
  const armRowMult = 1 + lv('row_amplifier') * 0.06;
  const armBossMult = 1 + lv('boss_lance') * 0.20;

  const critChance = Math.min(0.60, lv('precision_lens') * 0.02);
  const critMult = 1.8 + lv('precision_lens') * 0.05;

  // Hard-capped Attack Speed: base 1.0/s, cap 1.60/s
  const attackSpeed = Math.min(
    U4_BALANCE.attackSpeedCap,
    U4_BALANCE.attackSpeedBase + lv('chrono_servo') * 0.02 + (p.kinetic_tempo || 0) * 0.02
  );

  // 5. Chassis (linear table)
  const rawChassis = U4_CHASSIS.find((c) => c.tier === (u4.chassisTier || 1)) || U4_CHASSIS[0];
  const chassis = activeCh === 'c_apex_citadel' ? U4_CHASSIS[0] : rawChassis;
  const chassisAtkMult = chassis.atkMult;
  const chassisHpMult = chassis.hpMult;

  // 6. Warden (linear!)
  const disc = U4_WARDEN_DISCIPLINES.find((d) => d.id === u4.warden?.discipline) || U4_WARDEN_DISCIPLINES[0];
  const wardenBase = 1 + wardenLv * 0.30;
  const wardenCombatTrait = (wardenLv >= 10 ? 1.50 : 1.0) * (wardenLv >= 30 ? 1.60 : 1.0) * (wardenLv >= 50 ? 2.00 : 1.0);
  const wardenForgeTrait = wardenLv >= 50 ? 2.00 : 1.0;
  const wardenShardTrait = (wardenLv >= 15 ? 1.35 : 1.0) * (wardenLv >= 40 ? 1.50 : 1.0);
  const wardenDustTrait = wardenLv >= 5 ? 1.40 : 1.0;
  const wardenRowTrait = wardenLv >= 5 ? 1.25 : 1.0;
  const wardenXpMult = (1 + (p.warden_mentorship || 0) * 0.25) * (wardenLv >= 15 ? 1.40 : 1.0);

  // Mitigation & Reflect/Drain Ward (linear, capped)
  const mitigation = Math.min(
    0.70,
    lv('aegis_weave') * 0.012 + manifold.aegisMitBonus + (wardenLv >= 50 ? 0.10 : 0)
  );
  const reflectWard = Math.min(
    0.85,
    lv('ward_mirror') * 0.02 + (p.ward_discipline || 0) * 0.015 + manifold.aegisWardBonus + (disc.wardBonus || 0)
  );

  // 7. Independent Linear Axiom Perk Buckets (ZERO exponentials!)
  const perkForgeMult =
    (1 + (p.axiom_forge_amp || 0) * 0.35) *
    (1 + (p.forge_theorem || 0) * 0.40) *
    (1 + (p.sovereign_theorem || 0) * 0.65) *
    (1 + (p.axiom_apotheosis || 0) * 0.75);

  const perkAtkMult =
    (1 + (p.war_doctrine || 0) * 0.40) *
    (1 + (p.siege_craft || 0) * 0.45) *
    (1 + (p.citadel_might || 0) * 0.55) *
    (1 + (p.sovereign_theorem || 0) * 0.65) *
    (1 + (p.crown_resonance || 0) * 0.45) *
    (1 + (p.axiom_apotheosis || 0) * 0.75);

  const perkHpMult =
    (1 + (p.citadel_fortitude || 0) * 0.45) *
    (1 + (p.bastion_masonry || 0) * 0.50) *
    (1 + (p.citadel_might || 0) * 0.55) *
    (1 + (p.sovereign_theorem || 0) * 0.65) *
    (1 + (p.crown_resonance || 0) * 0.45) *
    (1 + (p.axiom_apotheosis || 0) * 0.75);

  const perkShardMult =
    (1 + (p.shard_resonance || 0) * 0.12) *
    (1 + (p.shard_catalyst || 0) * 0.12) *
    (1 + (p.crown_resonance || 0) * 0.15) *
    (1 + (p.axiom_apotheosis || 0) * 0.12);

  const perkDustMult = 1 + (p.dust_extraction || 0) * 0.25;
  const perkRowMult = (1 + (p.row_mastery || 0) * 0.08) * (1 + (p.row_bounty_amp || 0) * 0.10);
  const bossDmgMult = armBossMult * (1 + (p.boss_tactics || 0) * 0.30);
  const barrierDmgMult = 1 + (p.barrier_breaker || 0) * 0.30;

  // 8. Challenges (linear!) & Rare Unique Super-Boss Trophies (1.08^sbCount, max 2.52x)
  let chCount = 0;
  for (const c of U4_CHALLENGES) if (chComp[c.id]) chCount++;
  const chCombatMult = 1 + chCount * 0.40 + (chComp.c_apex_citadel ? 0.10 : 0);
  const chShardMult = chComp.c_apex_citadel ? 1.50 : 1.0;

  const sbCount = getU4SuperBossCount(u4);
  const trophyMult = Math.pow(U4_BALANCE.superBossTrophyBase, sbCount);

  // 9. In-Run Row-Clear Linear Upgrades
  const rowForgeMult = 1 + (rowUpg.forge || 0);
  const rowAtkMult = 1 + (rowUpg.atk || 0);
  const rowHpMult = 1 + (rowUpg.hp || 0);
  const rowDustMult = 1 + (rowUpg.dust || 0);

  // 10. Overdrive
  const overdriveActive = u4.overdrive?.active && activeCh !== 'c_narrow_matrix';
  const overdriveMult = overdriveActive ? U4_BALANCE.overdriveMult : 1.0;

  // Build exact .breakdown arrays (product === final multiplier!)
  const forgeFactors = [
    { label: 'Axiom Circuit Grid', value: gridForge },
    { label: 'Axiom Perks', value: perkForgeMult },
    { label: 'Flux Manifold Sinks', value: manifold.forgeMult },
    { label: 'Vault Blessings', value: vaultFx.forgeMult },
    { label: 'Axiom Warden', value: wardenBase * wardenForgeTrait },
    { label: 'Row-Clear Upgrades', value: rowForgeMult },
    { label: 'Super-Boss Trophies', value: trophyMult },
    { label: 'Overdrive', value: overdriveMult },
  ];

  const atkFactors = [
    { label: 'Axiom Circuit Grid', value: gridAtk },
    { label: 'Axiom Armaments', value: armAtkMult },
    { label: 'Chassis Evolution', value: chassisAtkMult },
    { label: 'Axiom Perks', value: perkAtkMult },
    { label: 'Flux Manifold Sinks', value: manifold.combatMult },
    { label: 'Vault Blessings', value: vaultFx.atkMult },
    { label: 'Axiom Warden', value: wardenBase * wardenCombatTrait * disc.atkMult },
    { label: 'Row-Clear Upgrades', value: rowAtkMult },
    { label: 'Challenges & Trophies', value: chCombatMult * trophyMult },
    { label: 'Overdrive', value: overdriveMult },
  ];

  const hpFactors = [
    { label: 'Axiom Circuit Grid', value: gridHp },
    { label: 'Axiom Armaments', value: armHpMult },
    { label: 'Chassis Evolution', value: chassisHpMult },
    { label: 'Axiom Perks', value: perkHpMult },
    { label: 'Flux Manifold Sinks', value: manifold.combatMult },
    { label: 'Vault Blessings', value: vaultFx.hpMult },
    { label: 'Axiom Warden', value: wardenBase * wardenCombatTrait * disc.hpMult },
    { label: 'Row-Clear Upgrades', value: rowHpMult },
    { label: 'Challenges & Trophies', value: chCombatMult * trophyMult },
  ];

  const dustFactors = [
    { label: 'Axiom Circuit Grid', value: gridDust },
    { label: 'Dust Siphon', value: armDustMult },
    { label: 'Axiom Perks', value: perkDustMult },
    { label: 'Flux Manifold Sinks', value: manifold.dustMult },
    { label: 'Vault Blessings', value: vaultFx.dustMult },
    { label: 'Axiom Warden', value: wardenDustTrait * disc.dustMult },
    { label: 'Row-Clear Upgrades', value: rowDustMult },
  ];

  const shardFactors = [
    { label: 'Axiom Circuit Grid', value: gridShards },
    { label: 'Shard Prism', value: armShardMult },
    { label: 'Chassis Evolution', value: chassis.shardMult },
    { label: 'Axiom Perks', value: perkShardMult },
    { label: 'Flux Manifold Sinks', value: manifold.shardMult },
    { label: 'Vault Blessings', value: vaultFx.shardMult },
    { label: 'Axiom Warden', value: wardenShardTrait * disc.shardMult },
    { label: 'Challenges & Trophies', value: chShardMult * trophyMult },
  ];

  const rowFactors = [
    { label: 'Axiom Circuit Grid', value: gridRow },
    { label: 'Row Amplifier', value: armRowMult },
    { label: 'Axiom Perks', value: perkRowMult },
    { label: 'Bounty Sink', value: manifold.rowMult },
    { label: 'Vault Blessings', value: vaultFx.rowMult },
    { label: 'Axiom Warden', value: wardenRowTrait },
  ];

  const prod = (arr) => arr.reduce((acc, f) => acc * f.value, 1.0);

  return {
    forgeMult: prod(forgeFactors),
    atkMult: prod(atkFactors),
    hpMult: prod(hpFactors),
    dustMult: prod(dustFactors),
    shardMult: prod(shardFactors),
    rowRewardMult: prod(rowFactors),
    bossDmgMult,
    barrierDmgMult,
    wardenXpMult,
    attackSpeed,
    critChance,
    critMult,
    mitigation,
    reflectWard,
    sinkEffectMult,
    vaultRateMult,
    overkillMaxZone: getU4OverkillMaxZone(u4),
    overkillCells: getU4OverkillCells(u4),
    grid: rawGrid,
    manifold,
    vault,
    chassis,
    discipline: disc,
    warden: { level: wardenLv, base: wardenBase },
    breakdown: {
      forge: forgeFactors,
      atk: atkFactors,
      hp: hpFactors,
      dust: dustFactors,
      shards: shardFactors,
      rowReward: rowFactors,
    },
  };
}

// ============================================================================
// 4. FORGE TIERS, CONSTRUCTS, ARMAMENTS, CHASSIS & STANCES
// ============================================================================

export function isU4TierUnlocked(state, tierId) {
  const cfg = U4_TIERS[tierId];
  if (!cfg) return false;
  return (state?.u4?.rift?.maxZoneAll || 1) >= cfg.unlockZone;
}

export function getU4TierCost(state, tierId) {
  const cfg = U4_TIERS[tierId];
  if (!cfg) return Infinity;
  const bought = state?.u4?.tiers?.[tierId]?.bought || 0;
  return cfg.baseCost * Math.pow(cfg.costScale, bought);
}

export function getU4TierProduction(state, tierId, mults = null) {
  const u4 = state?.u4;
  const cfg = U4_TIERS[tierId];
  if (!u4 || !cfg) return 0;
  const t = u4.tiers?.[tierId];
  if (!t || t.amount <= 0) return 0;
  const m = mults || computeU4Multipliers(state);
  const ms = Math.pow(cfg.milestoneMult, Math.floor(t.bought / cfg.milestoneStep));
  // Strict linear Forge: ONLY Tier 0 receives forgeMult (zero upper-tier cascade explosion!)
  const tierMult = tierId === 0 ? m.forgeMult : 1.0;
  return t.amount * cfg.baseProd * ms * tierMult;
}

export function getU4AetherPerSec(state, mults = null) {
  return getU4TierProduction(state, 0, mults);
}

export function buyU4Tier(state, tierId, count = 'max') {
  const u4 = state?.u4;
  if (!u4 || !isU4TierUnlocked(state, tierId)) return 0;
  const cfg = U4_TIERS[tierId];
  const t = u4.tiers[tierId];
  const maxTry = count === 'max' ? 100 : Math.max(1, Math.floor(Number(count) || 1));
  let boughtNow = 0;
  for (let i = 0; i < maxTry; i++) {
    const cost = cfg.baseCost * Math.pow(cfg.costScale, t.bought);
    if (!Number.isFinite(cost) || u4.aether < cost) break;
    u4.aether -= cost;
    t.amount += 1;
    t.bought += 1;
    boughtNow++;
  }
  return boughtNow;
}

export function buyMaxU4Tiers(state) {
  let total = 0;
  for (let i = U4_TIERS.length - 1; i >= 0; i--) {
    if (isU4TierUnlocked(state, i)) total += buyU4Tier(state, i, 'max');
  }
  return total;
}

export function getU4ConstructCost(state) {
  const n = state?.u4?.rift?.constructs || 0;
  return U4_BALANCE.constructBaseCostAether * Math.pow(U4_BALANCE.constructCostScale, n);
}

export function buildU4Constructs(state, count = 'max') {
  const u4 = state?.u4;
  if (!u4) return 0;
  const maxTry = count === 'max' ? 50 : Math.max(1, Math.floor(Number(count) || 1));
  let built = 0;
  for (let i = 0; i < maxTry; i++) {
    const cost = getU4ConstructCost(state);
    if (!Number.isFinite(cost) || u4.aether < cost) break;
    u4.aether -= cost;
    u4.rift.constructs += 1;
    built++;
  }
  if (built > 0) {
    const stats = getU4ConstructStats(state);
    if (u4.rift.constructHp <= 0 && u4.rift.respawnTimer <= 0) u4.rift.constructHp = stats.maxHp;
    else if (u4.rift.constructHp > 0) u4.rift.constructHp = Math.min(stats.maxHp, u4.rift.constructHp + stats.maxHp * 0.25);
  }
  return built;
}

export function getU4ArmamentCost(state, armId) {
  const u4 = state?.u4;
  const cfg = U4_ARMAMENTS.find((a) => a.id === armId);
  if (!u4 || !cfg) return { aether: Infinity, dust: Infinity };
  const lv = u4.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return { aether: Infinity, dust: Infinity };
  return {
    aether: cfg.baseAether * Math.pow(cfg.aetherScale, lv),
    dust: Math.max(1, Math.floor(cfg.baseDust * Math.pow(cfg.dustScale, lv))),
  };
}

export function buyU4Armament(state, armId) {
  const u4 = state?.u4;
  if (!u4 || u4.challenges?.active === 'c_iron_axiom') return false;
  const cfg = U4_ARMAMENTS.find((a) => a.id === armId);
  if (!cfg) return false;
  const lv = u4.armaments[armId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU4ArmamentCost(state, armId);
  if (!Number.isFinite(cost.aether) || !Number.isFinite(cost.dust) || u4.aether < cost.aether || u4.dust < cost.dust) return false;
  u4.aether -= cost.aether;
  u4.dust -= cost.dust;
  u4.armaments[armId] = lv + 1;
  return true;
}

export function buyAllU4ArmamentsMax(state, maxBuys = 100) {
  const u4 = state?.u4;
  if (!u4 || u4.challenges?.active === 'c_iron_axiom') return 0;
  const mode = U4_AUTO_ARMAMENT_MODES[u4.autoArmamentMode] || U4_AUTO_ARMAMENT_MODES.balanced;
  let total = 0;
  for (let g = 0; g < maxBuys; g++) {
    let picked = null;
    if (mode.strategy === 'cheapest') {
      let bestDust = Infinity;
      for (const id of mode.armamentIds) {
        const c = getU4ArmamentCost(state, id);
        if (u4.aether >= c.aether && u4.dust >= c.dust && c.dust < bestDust) {
          bestDust = c.dust;
          picked = id;
        }
      }
    } else {
      for (const id of mode.armamentIds) {
        const c = getU4ArmamentCost(state, id);
        if (u4.aether >= c.aether && u4.dust >= c.dust) {
          picked = id;
          break;
        }
      }
    }
    if (!picked || !buyU4Armament(state, picked)) break;
    total++;
  }
  return total;
}

export function upgradeU4Chassis(state) {
  const u4 = state?.u4;
  if (!u4 || u4.challenges?.active === 'c_apex_citadel') return false;
  const next = U4_CHASSIS.find((c) => c.tier === (u4.chassisTier || 1) + 1);
  if (!next) return false;
  if ((u4.rift.maxZoneAll || 1) < next.unlockZone || u4.aether < next.costAether) return false;
  u4.aether -= next.costAether;
  u4.chassisTier = next.tier;
  return true;
}

export function setU4WardenDiscipline(state, disciplineId) {
  const u4 = state?.u4;
  if (!u4 || !U4_WARDEN_DISCIPLINES.some((d) => d.id === disciplineId)) return false;
  u4.warden.discipline = disciplineId;
  const cStats = getU4ConstructStats(state);
  if (u4.rift.constructHp > cStats.maxHp) u4.rift.constructHp = cStats.maxHp;
  return true;
}

export function setU4Stance(state, stanceId) {
  const u4 = state?.u4;
  if (!u4 || !RIFT_STANCES.some((s) => s.id === stanceId)) return false;
  u4.rift.stance = stanceId;
  const cStats = getU4ConstructStats(state);
  if (u4.rift.constructHp > cStats.maxHp) u4.rift.constructHp = cStats.maxHp;
  return true;
}

export function setU4Sector(state, sectorId) {
  const u4 = state?.u4;
  // Part 4 strictly forbids Anomaly Breach — only 'core' and 'nebula' exist!
  if (!u4 || (sectorId !== 'core' && sectorId !== 'nebula')) return false;
  if (u4.rift.sector === sectorId) {
    u4.rift.pendingSector = null;
    return 'applied';
  }
  const canSwitchNow =
    sectorId === 'nebula' ||
    u4.rift.sector === 'nebula' ||
    u4.rift.constructs <= 0 ||
    u4.rift.respawnTimer > 0 ||
    (u4.rift.cell === 1 && u4.rift.enemyHp >= u4.rift.enemyMaxHp - 1e-6);
  if (canSwitchNow) {
    const leavingNebula = u4.rift.sector === 'nebula' && sectorId !== 'nebula';
    u4.rift.sector = sectorId;
    u4.rift.pendingSector = null;
    u4.rift.bossHitStreak = 0;
    u4.rift.enemyBarrier = 0;
    if (leavingNebula) {
      u4.rift.cell = 1;
      u4.rift.overkilledCells = [];
    }
    const eStats = getU4EnemyStats(state);
    u4.rift.enemyMaxHp = eStats.maxHp;
    u4.rift.enemyHp = eStats.maxHp;
    return 'applied';
  }
  u4.rift.pendingSector = sectorId;
  return 'queued';
}

export function setU4AutoNebulaZone(state, zone) {
  const u4 = state?.u4;
  if (!u4) return 0;
  const num = Math.floor(Number(zone) || 0);
  const val = Number.isFinite(num) && num >= 1 ? num : 0;
  u4.rift.autoNebulaZone = val;
  if (val > 0 && u4.rift.zone >= val && u4.rift.sector !== 'nebula') {
    setU4Sector(state, 'nebula');
  }
  return val;
}

export function toggleU4Overdrive(state) {
  const u4 = state?.u4;
  if (!u4 || u4.challenges?.active === 'c_narrow_matrix') {
    if (u4) u4.overdrive.active = false;
    return false;
  }
  if (u4.overdrive.active) {
    u4.overdrive.active = false;
    return false;
  }
  if (u4.overdrive.bankSeconds >= 1) {
    u4.overdrive.active = true;
    return true;
  }
  return false;
}

// ============================================================================
// 5. COMBAT STATS, 6 LETHAL BOSS ARCHETYPES & ROW-CLEAR REWARDS
// ============================================================================

export function getU4ConstructStats(state, mults = null) {
  const u4 = state?.u4;
  const m = mults || computeU4Multipliers(state);
  const stance = RIFT_STANCES.find((s) => s.id === u4.rift.stance) || RIFT_STANCES[0];
  const n = u4.rift.constructs || 0;
  const countFactor = n * (1 + U4_BALANCE.constructSynergyPerUnit * n);
  return {
    attack: countFactor * U4_BALANCE.constructBaseAtk * m.atkMult * stance.atkMult,
    maxHp: countFactor * U4_BALANCE.constructBaseHp * m.hpMult * stance.defMult,
  };
}

export function getU4EnemyStats(state, zone = null, cell = null) {
  const u4 = state?.u4;
  const z = zone !== null ? zone : u4.rift.zone;
  const cellCount = getU4ZoneCellCount(z);
  const c = cell !== null ? cell : u4.rift.cell;
  const isBoss = c === cellCount;
  const superBoss = isBoss ? getU4SuperBoss(z) : null;
  const archetype = isBoss ? getU4BossArchetype(z) : null;
  const activeCh = u4.challenges?.active || null;
  const sector = RIFT_SECTORS.find((s) => s.id === u4.rift.sector) || RIFT_SECTORS[0];

  const zIntro = Math.min(24, Math.max(0, z - 1));
  const zEarly = Math.min(75, Math.max(0, z - 25));
  const zMid = Math.min(20, Math.max(0, z - 100));
  const zPost120 = Math.min(35, Math.max(0, z - 120));
  const zPost155 = Math.min(35, Math.max(0, z - 155));
  const zPost190 = Math.min(30, Math.max(0, z - 190));
  const zLate = Math.max(0, z - 220);
  const baseHp =
    U4_BALANCE.enemyHpBase *
    Math.pow(U4_BALANCE.enemyHpGrowthIntro, zIntro) *
    Math.pow(U4_BALANCE.enemyHpZoneGrowth, zEarly) *
    Math.pow(U4_BALANCE.enemyHpGrowthMid, zMid) *
    Math.pow(U4_BALANCE.enemyHpGrowthPost120, zPost120) *
    Math.pow(U4_BALANCE.enemyHpGrowthPost155, zPost155) *
    Math.pow(U4_BALANCE.enemyHpGrowthPost190, zPost190) *
    Math.pow(U4_BALANCE.enemyHpGrowthLate, zLate);
  const baseAtk =
    U4_BALANCE.enemyAtkBase *
    Math.pow(U4_BALANCE.enemyAtkGrowthIntro, zIntro) *
    Math.pow(U4_BALANCE.enemyAtkZoneGrowth, zEarly) *
    Math.pow(U4_BALANCE.enemyAtkGrowthMid, zMid) *
    Math.pow(U4_BALANCE.enemyAtkGrowthPost120, zPost120) *
    Math.pow(U4_BALANCE.enemyAtkGrowthPost155, zPost155) *
    Math.pow(U4_BALANCE.enemyAtkGrowthPost190, zPost190) *
    Math.pow(U4_BALANCE.enemyAtkGrowthLate, zLate);

  // Combine archetype(s) for Super-Bosses (2–3 lethal mechanics) or single Boss
  const activeArchs = superBoss
    ? superBoss.archetypes.map((id) => U4_BOSS_ARCHETYPES.find((a) => a.id === id)).filter(Boolean)
    : archetype
    ? [archetype]
    : [];

  let reflectPct = 0;
  let rampPerHit = 0;
  let gravityDrainPct = 0;
  let armorMeltPerHit = 0;
  let barrierPeriod = 0;
  let barrierPct = 0;
  let burstPeriod = 0;
  let burstMult = 1.0;

  for (const a of activeArchs) {
    reflectPct = Math.max(reflectPct, a.reflectPct);
    rampPerHit = Math.max(rampPerHit, a.rampPerHit);
    gravityDrainPct = Math.max(gravityDrainPct, a.gravityDrainPct);
    armorMeltPerHit = Math.max(armorMeltPerHit, a.armorMeltPerHit);
    if (a.barrierPeriod > 0) {
      barrierPeriod = a.barrierPeriod;
      barrierPct = Math.max(barrierPct, a.barrierPct);
    }
    if (a.burstPeriod > 0) {
      burstPeriod = a.burstPeriod;
      burstMult = Math.max(burstMult, a.burstMult);
    }
  }
  if (isBoss && activeCh === 'c_mirror_gauntlet') {
    reflectPct = Math.max(reflectPct, 0.18);
  }

  const bossZoneScale = Math.pow(U4_BALANCE.bossHpZoneGrowth || 1.0, Math.max(0, z - 25));
  const superBossZoneScale = Math.pow(U4_BALANCE.superBossHpZoneGrowth || 1.0, Math.max(0, z - 40));
  const bossBaseHpMult = superBoss ? U4_BALANCE.superBossHpMult : isBoss ? U4_BALANCE.bossHpMult : 1.0;
  const bossArchHpMult = superBoss ? superBoss.hpMult : isBoss ? (archetype?.hpMult || 1.0) : 1.0;
  const bossZoneHpScale = superBoss ? superBossZoneScale : isBoss ? bossZoneScale : 1.0;
  const bossHpFactor = bossBaseHpMult * bossArchHpMult * bossZoneHpScale;

  const bossBaseAtkMult = superBoss ? U4_BALANCE.superBossAtkMult : isBoss ? U4_BALANCE.bossAtkMult : 1.0;
  const bossArchAtkMult = superBoss ? superBoss.atkMult : isBoss ? (archetype?.atkMult || 1.0) : 1.0;
  const bossAtkFactor = bossBaseAtkMult * bossArchAtkMult;
  const chAtkMult = activeCh === 'c_apex_citadel' ? 1.8 : 1.0;
  const cellMult = 1 + (c - 1) * 0.025;

  const maxHp = baseHp * cellMult * bossHpFactor * sector.hpMult;
  const attack = baseAtk * bossAtkFactor * chAtkMult * sector.atkMult;

  return {
    maxHp,
    attack,
    isBoss,
    superBoss,
    archetype,
    activeArchs,
    reflectPct,
    rampPerHit,
    gravityDrainPct,
    armorMeltPerHit,
    barrierPeriod,
    barrierPct,
    burstPeriod,
    burstMult,
    scaling: {
      zone: z,
      cell: c,
      cellCount,
      baseHp,
      baseAtk,
      cellMult,
      bossBaseHpMult,
      bossArchHpMult,
      bossZoneHpScale,
      bossHpFactor,
      bossBaseAtkMult,
      bossArchAtkMult,
      bossAtkFactor,
      sectorName: sector.name,
      sectorHpMult: sector.hpMult,
      sectorAtkMult: sector.atkMult,
      chAtkMult,
    },
  };
}

export function getU4ZoneShardReward(state, zone, mults = null) {
  if (zone < U4_BALANCE.shardStartZone) return 0;
  const m = mults || computeU4Multipliers(state);
  return Math.max(
    1,
    Math.floor(
      U4_BALANCE.shardBase *
        Math.pow(U4_BALANCE.shardZoneGrowth, zone - U4_BALANCE.shardStartZone) *
        (m?.shardMult || 1.0)
    )
  );
}

export function getU4DropBreakdown(state, mults = null) {
  const u4 = state?.u4;
  if (!u4) return null;
  const m = mults || computeU4Multipliers(state);
  const z = u4.rift.zone || 1;
  const sector = RIFT_SECTORS.find((s) => s.id === u4.rift.sector) || RIFT_SECTORS[0];
  const stance = RIFT_STANCES.find((st) => st.id === u4.rift.stance) || RIFT_STANCES[0];
  const baseDust = U4_BALANCE.dustBase * Math.pow(U4_BALANCE.dustZoneGrowth, Math.max(0, z - 1));
  const dustTotal = Math.max(1, Math.floor(baseDust * m.dustMult * (sector.lootMult || 1) * (stance.lootMult || 1)));
  const baseShards =
    z >= U4_BALANCE.shardStartZone
      ? U4_BALANCE.shardBase * Math.pow(U4_BALANCE.shardZoneGrowth, z - U4_BALANCE.shardStartZone)
      : 0;
  const shardTotal = getU4ZoneShardReward(state, z, m);
  const bossStats = getU4EnemyStats(state, z, getU4ZoneCellCount(z));

  return {
    zone: z,
    gridSize: getU4ZoneGridSize(z),
    baseDust,
    dustTotal,
    baseShards,
    shardTotal,
    wardenXpTotal: getU4WardenBossXp(state, z, m),
    bossTraits: {
      name: bossStats.superBoss ? bossStats.superBoss.name : bossStats.archetype?.name || 'Boss',
      archetypes: bossStats.activeArchs.map((a) => a.name),
      reflectPct: bossStats.reflectPct,
      rampPerHit: bossStats.rampPerHit,
      gravityDrainPct: bossStats.gravityDrainPct,
      armorMeltPerHit: bossStats.armorMeltPerHit,
      barrierPeriod: bossStats.barrierPeriod,
      barrierPct: bossStats.barrierPct,
      burstPeriod: bossStats.burstPeriod,
      burstMult: bossStats.burstMult,
      mitigationPct: (m.mitigation || 0) * 100,
      reflectWardPct: (m.reflectWard || 0) * 100,
      overkillMaxZone: m.overkillMaxZone,
      overkillCells: m.overkillCells,
    },
  };
}

function grantU4RowReward(state, zone, row, mults) {
  const u4 = state.u4;
  const key = `${zone}:${row}`;
  if (u4.rift.clearedRowsRun[key]) return;
  u4.rift.clearedRowsRun[key] = true;

  const rw = getU4RowReward(zone, row);
  const rm = mults.rowRewardMult || 1.0;

  switch (rw.type) {
    case 'aether_cache': {
      const gain = Math.max(10, getU4AetherPerSec(state, mults) * rw.seconds * rm);
      u4.aether += gain;
      u4.totalAetherRun += gain;
      u4.totalAetherAll += gain;
      break;
    }
    case 'dust_cache': {
      const baseDust = U4_BALANCE.dustBase * Math.pow(U4_BALANCE.dustZoneGrowth, Math.max(0, zone - 1));
      const gain = Math.max(1, Math.floor(baseDust * mults.dustMult * rw.pct * rm * 6));
      u4.dust += gain;
      u4.totalDustRun += gain;
      break;
    }
    case 'axiom_cache': {
      const zShards = getU4ZoneShardReward(state, zone, mults);
      const gain = Math.max(1, Math.floor(zShards * rw.pct * Math.min(4.0, rm)));
      u4.realignment.bankedShards += gain;
      break;
    }
    case 'upg_forge':
      u4.rowUpgrades.forge += rw.delta;
      break;
    case 'upg_atk':
      u4.rowUpgrades.atk += rw.delta;
      break;
    case 'upg_hp':
      u4.rowUpgrades.hp += rw.delta;
      break;
    case 'upg_grid':
      u4.rowUpgrades.grid += rw.delta;
      break;
    case 'upg_sink':
      u4.rowUpgrades.sink += rw.delta;
      break;
    case 'upg_dust':
      u4.rowUpgrades.dust += rw.delta;
      break;
    default:
      break;
  }
}

function checkU4NodeUnlocks(state) {
  const u4 = state?.u4;
  if (!u4) return;
  const z = u4.rift.maxZoneAll || 1;
  for (const [id, def] of Object.entries(U4_GRID_NODES)) {
    if (z >= def.unlockZone && !u4.grid.unlockedNodes.includes(id)) {
      u4.grid.unlockedNodes.push(id);
    }
  }
}

function creditU4ZoneClear(state, clearedZone, mults) {
  const u4 = state.u4;
  if (clearedZone > u4.rift.maxZoneRun) u4.rift.maxZoneRun = clearedZone;
  if (clearedZone > u4.rift.maxZoneAll) u4.rift.maxZoneAll = clearedZone;

  if (clearedZone >= U4_BALANCE.shardStartZone && clearedZone > (u4.rift.lastShardZone || 0)) {
    const delta = getU4ZoneShardReward(state, clearedZone, mults);
    u4.realignment.bankedShards += delta;
    u4.rift.lastShardZone = clearedZone;
  }

  if (!u4.rift.bossClearedZonesRun[clearedZone]) {
    u4.rift.bossClearedZonesRun[clearedZone] = true;
    awardU4WardenXp(state, getU4WardenBossXp(state, clearedZone, mults));
  }

  const sb = getU4SuperBoss(clearedZone);
  if (sb && !u4.superBossesCleared[sb.id]) {
    u4.superBossesCleared[sb.id] = true;
    addLog(state, `SUPER-BOSS VANQUISHED! ${sb.name} (Zone ${sb.zone}): ${sb.rewardDesc}`);
    if (sb.id === 'sb_240') {
      u4.realignment.citadelCleared = true;
    }
  }

  if (u4.challenges.active) {
    const ch = U4_CHALLENGES.find((x) => x.id === u4.challenges.active);
    if (ch && clearedZone >= ch.goalZone) {
      u4.challenges.completed[ch.id] = true;
      u4.challenges.active = null;
      addLog(state, `Axiom Challenge completed: ${ch.name}! ${ch.rewardDesc}`);
    }
  }

  checkU4NodeUnlocks(state);
  recordZoneClear(state, clearedZone, {
    universe: 4,
    layer: 'axiom_shards',
    runSec: u4.runTime || 0,
    pendingByLayer: [u4.realignment.bankedShards || 0],
    aether: u4.aether || 0,
    dustOrRelics: u4.dust || 0,
    runXp: u4.warden.runXp || 0,
  });
}

function stepU4Combat(state, dt, mults) {
  const u4 = state.u4;
  if (u4.rift.constructs <= 0) return;

  const cStats = getU4ConstructStats(state, mults);
  if (u4.rift.respawnTimer > 0) {
    u4.rift.respawnTimer = Math.max(0, u4.rift.respawnTimer - dt);
    if (u4.rift.respawnTimer <= 0) {
      u4.rift.constructHp = cStats.maxHp;
      if (u4.rift.pendingSector) {
        u4.rift.sector = u4.rift.pendingSector;
        u4.rift.pendingSector = null;
      }
      const es = getU4EnemyStats(state);
      u4.rift.enemyMaxHp = es.maxHp;
      u4.rift.enemyHp = es.maxHp;
      u4.rift.enemyBarrier = 0;
    }
    return;
  }

  if (u4.rift.constructHp <= 0) u4.rift.constructHp = cStats.maxHp;
  if (u4.rift.constructHp > cStats.maxHp) u4.rift.constructHp = cStats.maxHp;
  if (u4.rift.enemyMaxHp <= 0) {
    const es = getU4EnemyStats(state);
    u4.rift.enemyMaxHp = es.maxHp;
    u4.rift.enemyHp = es.maxHp;
  }

  if (mults.chassis.regenPct > 0) {
    u4.rift.constructHp = Math.min(cStats.maxHp, u4.rift.constructHp + cStats.maxHp * mults.chassis.regenPct * dt);
  }

  const sector = RIFT_SECTORS.find((s) => s.id === u4.rift.sector) || RIFT_SECTORS[0];
  u4.rift.attackAccumulator += dt * mults.attackSpeed;
  const swings = Math.min(400, Math.floor(u4.rift.attackAccumulator));
  u4.rift.attackAccumulator -= swings;

  const expectedCritFactor = 1 + mults.critChance * (mults.critMult - 1);

  for (let s = 0; s < swings; s++) {
    const z = u4.rift.zone;
    const gridSize = getU4ZoneGridSize(z);
    const cellCount = gridSize * gridSize;
    const eStats = getU4EnemyStats(state);
    if (eStats.maxHp !== u4.rift.enemyMaxHp) {
      u4.rift.enemyMaxHp = eStats.maxHp;
      u4.rift.enemyHp = Math.min(u4.rift.enemyHp, eStats.maxHp);
    }

    // Phase Bulwark: periodic 25% Max HP barrier every 6 strikes
    if (eStats.barrierPeriod > 0 && u4.rift.bossHitStreak > 0 && u4.rift.bossHitStreak % eStats.barrierPeriod === 0) {
      u4.rift.enemyBarrier = Math.min(eStats.maxHp * 0.50, (u4.rift.enemyBarrier || 0) + eStats.maxHp * eStats.barrierPct);
    }

    const bossFactor = eStats.isBoss ? mults.bossDmgMult : 1.0;
    const barrierFactor = (u4.rift.enemyBarrier > 0 || eStats.superBoss) ? mults.barrierDmgMult : 1.0;
    const hitDamage = cStats.attack * expectedCritFactor * bossFactor * barrierFactor;

    // Apply damage to barrier first, then enemy HP
    let remDmg = hitDamage;
    if (u4.rift.enemyBarrier > 0) {
      const absorbed = Math.min(u4.rift.enemyBarrier, remDmg);
      u4.rift.enemyBarrier -= absorbed;
      remDmg -= absorbed;
    }
    u4.rift.enemyHp -= remDmg;
    u4.rift.bossHitStreak += 1;

    // Mirror Warden: reflects 18% of Construct ATK per hit (reduced by Reflect Ward)
    if (eStats.reflectPct > 0) {
      const reflected = cStats.attack * eStats.reflectPct * (1 - mults.reflectWard);
      u4.rift.constructHp -= reflected;
    }

    if (u4.rift.enemyHp <= 0) {
      const excess = -u4.rift.enemyHp;
      const stance = RIFT_STANCES.find((st) => st.id === u4.rift.stance) || RIFT_STANCES[0];
      const baseDust = U4_BALANCE.dustBase * Math.pow(U4_BALANCE.dustZoneGrowth, Math.max(0, z - 1));
      const dustDrop = Math.max(1, Math.floor(baseDust * mults.dustMult * (sector.lootMult || 1) * (stance.lootMult || 1)));
      u4.dust += dustDrop;
      u4.totalDustRun += dustDrop;
      u4.rift.kills += 1;
      u4.rift.bossHitStreak = 0;
      u4.rift.enemyBarrier = 0;

      // Overkill Cells: ONLY when z <= overkillMaxZone & Challenges completed (0..5), strictly within current zone!
      let cellAdvances = 1;
      if (mults.overkillCells > 0 && z <= mults.overkillMaxZone && excess > 0) {
        const carry = excess * U4_BALANCE.overkillCarry;
        const extra = Math.min(mults.overkillCells, Math.floor(carry / Math.max(1, eStats.maxHp)));
        cellAdvances += extra;
      }

      if (!Array.isArray(u4.rift.overkilledCells)) u4.rift.overkilledCells = [];
      if (u4.rift.sector === 'nebula') {
        const oldCell = u4.rift.cell;
        const nextCell = oldCell + cellAdvances;
        if (nextCell > cellCount && u4.rift.pendingSector) {
          u4.rift.sector = u4.rift.pendingSector;
          u4.rift.pendingSector = null;
          u4.rift.cell = 1;
          u4.rift.overkilledCells = [];
        } else {
          if (nextCell > cellCount) u4.rift.overkilledCells = [];
          for (let step = 1; step < cellAdvances; step++) {
            const okCell = ((oldCell - 1 + step) % cellCount) + 1;
            if (!u4.rift.overkilledCells.includes(okCell)) u4.rift.overkilledCells.push(okCell);
          }
          u4.rift.cell = ((oldCell - 1 + cellAdvances) % cellCount) + 1;
        }
      } else {
        const oldCell = u4.rift.cell;
        // Clamp within current zone (NO multi-zone overkill, NO zone skipping!)
        const clearedUpTo = Math.min(cellCount, oldCell + cellAdvances - 1);

        // Credit EVERY deterministic Row-Clear Reward whose rightmost cell falls in [oldCell..clearedUpTo]!
        for (let row = 0; row < gridSize; row++) {
          const rowEndCell = (row + 1) * gridSize;
          if (rowEndCell >= oldCell && rowEndCell <= clearedUpTo) {
            grantU4RowReward(state, z, row, mults);
          }
        }

        if (clearedUpTo >= cellCount) {
          creditU4ZoneClear(state, z, mults);
          u4.rift.zone = Math.min(U4_BALANCE.maxZone + 20, z + 1);
          u4.rift.cell = 1;
          u4.rift.overkilledCells = [];
          u4.rift.constructHp = Math.min(cStats.maxHp, u4.rift.constructHp + cStats.maxHp * 0.45);
          if (u4.rift.pendingSector) {
            u4.rift.sector = u4.rift.pendingSector;
            u4.rift.pendingSector = null;
          }
          if (u4.rift.autoNebulaZone > 0 && u4.rift.zone >= u4.rift.autoNebulaZone && u4.rift.sector !== 'nebula') {
            u4.rift.sector = 'nebula';
            u4.rift.pendingSector = null;
          }
        } else {
          for (let okCell = oldCell + 1; okCell <= clearedUpTo; okCell++) {
            if (!u4.rift.overkilledCells.includes(okCell)) u4.rift.overkilledCells.push(okCell);
          }
          u4.rift.cell = clearedUpTo + 1;
        }
      }

      const nextEs = getU4EnemyStats(state);
      u4.rift.enemyMaxHp = nextEs.maxHp;
      u4.rift.enemyHp = nextEs.maxHp;
      u4.rift.enemyBarrier = 0;
      continue;
    }

    // Enemy counter-attack with all lethal archetype mechanics!
    const rampMult = 1 + u4.rift.bossHitStreak * eStats.rampPerHit;
    const burstFactor = eStats.burstPeriod > 0 && u4.rift.bossHitStreak % eStats.burstPeriod === 0 ? eStats.burstMult : 1.0;
    const meltedMit = Math.max(0, mults.mitigation - Math.min(0.60, u4.rift.bossHitStreak * eStats.armorMeltPerHit));
    let dmgTaken = eStats.attack * rampMult * burstFactor * (1 - meltedMit);

    // Gravity Reaper: 8% of Construct Max HP drain per hit (reduced by Reflect/Drain Ward)
    if (eStats.gravityDrainPct > 0) {
      dmgTaken += cStats.maxHp * eStats.gravityDrainPct * (1 - mults.reflectWard);
    }

    u4.rift.constructHp -= dmgTaken;
    if (u4.rift.constructHp <= 0) {
      u4.rift.constructHp = 0;
      u4.rift.bossHitStreak = 0;
      u4.rift.enemyBarrier = 0;
      u4.rift.respawnTimer = Math.max(1.2, 2.4 / Math.sqrt(mults.attackSpeed));
      u4.rift.attackAccumulator = 0;
      break;
    }
  }
}

// ============================================================================
// 6. AXIOM REALIGNMENT PRESTIGE & CHALLENGES
// ============================================================================

export function canAxiomRealign(state) {
  return (state?.u4?.realignment?.bankedShards || 0) > 0;
}

export function resetU4RunState(state) {
  const u4 = state?.u4;
  if (!u4) return;
  const seedLv = u4.perks?.starting_aether || 0;
  const startAether = seedLv > 0 ? 100 * Math.pow(10, seedLv) : 10;

  u4.runTime = 0;
  u4.aether = startAether;
  u4.totalAetherRun = startAether;
  u4.dust = 0;
  u4.totalDustRun = 0;
  u4.tiers = U4_TIERS.map(() => ({ amount: 0, bought: 0 }));
  for (const a of U4_ARMAMENTS) u4.armaments[a.id] = 0;
  u4.chassisTier = 1;
  u4.rowUpgrades = { forge: 0, atk: 0, hp: 0, grid: 0, sink: 0, dust: 0 };
  u4.realignment.bankedShards = 0;

  u4.rift.zone = 1;
  u4.rift.cell = 1;
  u4.rift.maxZoneRun = 0;
  u4.rift.lastShardZone = 0;
  u4.rift.pendingSector = null;
  u4.rift.constructs = 0;
  u4.rift.constructHp = 0;
  u4.rift.respawnTimer = 0;
  u4.rift.kills = 0;
  u4.rift.attackAccumulator = 0;
  u4.rift.bossHitStreak = 0;
  u4.rift.enemyBarrier = 0;
  u4.rift.bossClearedZonesRun = {};
  u4.rift.clearedRowsRun = {};
  u4.rift.overkilledCells = [];
  if (u4.warden) u4.warden.runXp = 0;
  const es = getU4EnemyStats(state);
  u4.rift.enemyMaxHp = es.maxHp;
  u4.rift.enemyHp = es.maxHp;
}

export function doAxiomRealignment(state) {
  const u4 = state?.u4;
  if (!u4 || !canAxiomRealign(state)) return 0;
  const gained = u4.realignment.bankedShards;
  recordPrestigeRun(state, {
    universe: 4,
    layer: 'axiom_shards',
    runSec: u4.runTime || 0,
    reward: gained,
    maxZone: u4.rift.maxZoneRun || 0,
    pendingByLayer: [gained],
    aether: u4.aether || 0,
    dustOrRelics: u4.dust || 0,
    runXp: u4.warden.runXp || 0,
  });
  u4.realignment.shards += gained;
  u4.realignment.totalShards += gained;
  u4.realignment.count += 1;
  u4.challenges.active = null;
  resetU4RunState(state);
  addLog(state, `Axiom Realignment #${u4.realignment.count}: Claimed +${gained} Axiom Shards!`);
  return gained;
}

export function startU4Challenge(state, challengeId) {
  const u4 = state?.u4;
  if (!u4) return false;
  const ch = U4_CHALLENGES.find((x) => x.id === challengeId);
  if (!ch || (u4.rift.maxZoneAll || 1) < ch.unlockZone) return false;
  if (u4.realignment.bankedShards > 0) doAxiomRealignment(state);
  else resetU4RunState(state);
  u4.challenges.active = challengeId;
  addLog(state, `Entered ${ch.name}: ${ch.desc}`);
  return true;
}

export function abandonU4Challenge(state) {
  const u4 = state?.u4;
  if (!u4 || !u4.challenges.active) return false;
  u4.challenges.active = null;
  resetU4RunState(state);
  return true;
}

// ============================================================================
// 7. AUTOMATION, LIVE TICK & OFFLINE PROGRESS
// ============================================================================

function stepU4Automation(state) {
  const u4 = state.u4;
  const p = u4.perks || {};
  const auto = u4.automation || {};

  if ((p.auto_forge_u4 || 0) > 0 && auto.autoForge) buyMaxU4Tiers(state);
  if ((p.auto_forge_u4 || 0) > 0 && auto.autoDeploy) buildU4Constructs(state, 'max');
  if ((p.auto_chassis_u4 || 0) > 0 && auto.autoChassis) {
    while (upgradeU4Chassis(state)) { /* upgrade to highest affordable */ }
  }
  if ((p.auto_armaments_u4 || 0) > 0 && auto.autoArmaments && u4.challenges.active !== 'c_iron_axiom') {
    buyAllU4ArmamentsMax(state, 15);
  }
  if ((p.auto_loadout_u4 || 0) > 0 && u4.grid.autoLoadout?.enabled) {
    const z = u4.rift.zone;
    const al = u4.grid.autoLoadout;
    let target = 'push';
    if (al.harvestAtZone > 0 && z >= al.harvestAtZone) target = 'harvest';
    else if (al.farmUntilZone > 0 && z <= al.farmUntilZone) target = 'farm';
    if (u4.grid.activeLoadout !== target) loadU4GridLoadout(state, target);
  }
  if ((p.auto_perks_u4 || 0) > 0 && auto.autoPerks) {
    for (let g = 0; g < 10; g++) {
      const cap = u4.realignment.shards * ((auto.autoPerkMaxPct || 100) / 100);
      const rec = getU4SmartPerkRecommendation(state, null, { actionIntervalMin: 30, includeAutoVault: true });
      if (!rec.buyId) break;
      const lv = u4.perks[rec.buyId] || 0;
      const cost = getU4PerkCost(rec.buyId, lv);
      if (cost > cap || !buyU4Perk(state, rec.buyId)) break;
    }
  }
  if ((p.auto_vault_u4 || 0) > 0 && auto.autoVault && isU4VaultUnlocked(state)) {
    for (let g = 0; g < 10; g++) {
      const rec = getU4SmartVaultRecommendation(state);
      if (!rec.buyId || !buyU4VaultBlessing(state, rec.buyId)) break;
    }
  }
}

function tickU4SingleStep(state, rawDt) {
  const u4 = state.u4;
  u4.playTime += rawDt;
  u4.runTime += rawDt;
  state.totalPlayTime = (state.totalPlayTime || 0) + rawDt;
  tickTelemetryCycles(state, rawDt);

  if (u4.overdrive.active) {
    u4.overdrive.bankSeconds = Math.max(0, u4.overdrive.bankSeconds - rawDt);
    if (u4.overdrive.bankSeconds <= 0) u4.overdrive.active = false;
  } else {
    u4.overdrive.bankSeconds = Math.min(
      U4_BALANCE.baseOverdriveCap,
      u4.overdrive.bankSeconds + U4_BALANCE.baseOverdriveGenPerSec * rawDt
    );
  }

  const mults = computeU4Multipliers(state);

  // 1. Cascading 10 Axiom Forge Tiers (strict linear Forge, 1.08x per 25 tiers)
  for (let i = U4_TIERS.length - 1; i >= 0; i--) {
    const t = u4.tiers[i];
    if (t.amount <= 0) continue;
    const prod = getU4TierProduction(state, i, mults) * rawDt;
    if (i === 0) {
      u4.aether += prod;
      u4.totalAetherRun += prod;
      u4.totalAetherAll += prod;
    } else {
      u4.tiers[i - 1].amount += prod;
    }
  }

  // 2. Tessellation Vault passive Essence/hr (100% O(1) live-vs-offline parity)
  stepU4Vault(state, rawDt, mults.vaultRateMult);

  // 3. Citadel Rift Combat (6x6 / 8x8 grids, Row-Clear Rewards, 6 Lethal Boss Archetypes)
  stepU4Combat(state, rawDt, mults);

  // 4. Timely Automation
  stepU4Automation(state);
}

export function tickU4(state, dtSeconds) {
  if (!state?.u4 || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  if (dtSeconds <= 5.0) {
    tickU4SingleStep(state, dtSeconds);
    return;
  }
  const maxSteps = dtSeconds <= 1800 ? 10 : dtSeconds <= 3600 ? 20 : 60;
  const stepSize = Math.max(5.0, dtSeconds / maxSteps);
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(stepSize, remaining);
    tickU4SingleStep(state, dt);
    remaining -= dt;
  }
}

export function applyU4OfflineProgress(state, now = Date.now()) {
  if (!state?.u4) return { elapsed: 0 };
  const last = state.lastTickAt || now;
  const elapsed = Math.max(0, Math.min(86400 * 7, (now - last) / 1000));
  state.lastTickAt = now;
  if (elapsed < 1) return { elapsed: 0 };

  const aetherBefore = state.u4.aether;
  const dustBefore = state.u4.dust;
  const essenceBefore = state.u4.vault.essence;
  const zoneBefore = state.u4.rift.zone;
  const shardsBefore = state.u4.realignment.bankedShards;

  tickU4(state, elapsed);

  return {
    elapsed,
    aetherGained: Math.max(0, state.u4.aether - aetherBefore),
    dustGained: Math.max(0, state.u4.dust - dustBefore),
    essenceGained: Math.max(0, state.u4.vault.essence - essenceBefore),
    zonesGained: Math.max(0, state.u4.rift.zone - zoneBefore),
    shardsBanked: Math.max(0, state.u4.realignment.bankedShards - shardsBefore),
  };
}

// ============================================================================
// 8. SMART AXIOM PERK ROI EVALUATOR & LOOKAHEAD-SAVING RECOMMENDER
//    (Shared single source of truth for both in-game Smart Hints & sim/u4_sim.mjs)
// ============================================================================

export const U4_SMART_PERK_WEIGHTS = {
  atk: 1.00,
  hp: 0.85,
  shard: 3.50,
  dust: 0.55,
  forge: 0.30,
  boss: 0.55,
  barrier: 0.45,
  xpPre50: 0.50,
  xpPost50: 0.12,
  gridShare: 0.85,
  armShare: 0.80,
  vaultRate: 0.45,
  saveHorizon: 4.5,
  saveRatio: 1.10,
  saveTrivialPct: 0.05,
};

export function evalU4PerkMarginalValue(state, pk, lv, mults, opts = {}) {
  const u4 = state?.u4;
  if (!u4 || !pk) return 0;
  const w = opts.weights ? { ...U4_SMART_PERK_WEIGHTS, ...opts.weights } : U4_SMART_PERK_WEIGHTS;
  const actionIntervalMin = Number(opts.actionIntervalMin) || 30;
  const dLog = (curLv, r) => Math.log(1 + r / (1 + curLv * r));

  const W_ATK = w.atk;
  const W_HP = w.hp;
  const W_SHARD = w.shard;
  const W_DUST = w.dust;
  const W_FORGE = w.forge;
  const W_BOSS = w.boss;
  const W_BARRIER = w.barrier;
  const W_XP = (u4.warden?.level || 0) < 50 ? w.xpPre50 : w.xpPost50;
  const gridAmpWeight = (W_ATK + W_HP + W_SHARD) * w.gridShare + (W_DUST + W_FORGE) * (w.gridShare * 0.78);
  const armAmpWeight = (W_ATK + W_HP) * w.armShare;
  const rowW = (mults.rowRewardMult || 1) < 4.0 ? 0.38 : 0.14;
  const idleAutoFactor = Math.min(2.5, Math.max(0.10, (actionIntervalMin - 5) / 25));

  const manifoldSinkEffectGain = (eps) => {
    const sk = mults.manifold?.sinks || {};
    const dSink = (bonus) => (bonus > 0 ? Math.log(1 + (eps * bonus) / (1 + bonus)) : 0);
    const asc = sk.ascendant_sink?.bonus || 0;
    const direct =
      (W_ATK + W_HP) * dSink((sk.vanguard_sink?.bonus || 0) + asc) +
      W_SHARD * dSink((sk.axiom_sink?.bonus || 0) + asc) +
      W_DUST * dSink((sk.dust_sink?.bonus || 0) + asc) +
      W_FORGE * dSink((sk.forge_sink?.bonus || 0) + asc) +
      rowW * dSink(sk.bounty_sink?.bonus || 0);
    const compound =
      gridAmpWeight * dSink(sk.circuit_sink?.bonus || 0) +
      armAmpWeight * dSink(sk.armament_sink?.bonus || 0) +
      w.vaultRate * dSink(sk.vault_sink?.bonus || 0);
    return direct + compound;
  };

  switch (pk.id) {
    case 'war_doctrine':      return W_ATK * dLog(lv, 0.40);
    case 'siege_craft':       return W_ATK * dLog(lv, 0.45);
    case 'citadel_fortitude': return W_HP * dLog(lv, 0.45);
    case 'bastion_masonry':   return W_HP * dLog(lv, 0.50);
    case 'citadel_might':     return (W_ATK + W_HP) * dLog(lv, 0.55);
    case 'sovereign_theorem': return (W_ATK + W_HP + W_FORGE) * dLog(lv, 0.65);
    case 'crown_resonance':   return W_SHARD * dLog(lv, 0.15) + (W_ATK + W_HP) * dLog(lv, 0.45);
    case 'axiom_apotheosis':  return (W_ATK + W_HP + W_FORGE) * dLog(lv, 0.75) + W_SHARD * dLog(lv, 0.12);
    case 'axiom_forge_amp':   return W_FORGE * dLog(lv, 0.35);
    case 'forge_theorem':     return W_FORGE * dLog(lv, 0.40);
    case 'shard_resonance':   return W_SHARD * dLog(lv, 0.12);
    case 'shard_catalyst':    return W_SHARD * dLog(lv, 0.12);
    case 'dust_extraction':   return W_DUST * dLog(lv, 0.25);
    case 'boss_tactics':      return W_BOSS * dLog(lv, 0.30);
    case 'barrier_breaker':   return W_BARRIER * dLog(lv, 0.30);
    case 'armament_craft':    return armAmpWeight * dLog(lv, 0.20);

    case 'manifold_tuning':   return manifoldSinkEffectGain(0.06 / (1 + lv * 0.06));
    case 'axiom_conduit_amp': return manifoldSinkEffectGain(0.05 / (1 + lv * 0.05));
    case 'circuit_harmony':   return gridAmpWeight * dLog(lv, 0.04);
    case 'vault_mastery':     return (gridAmpWeight * 0.65 + w.vaultRate) * dLog(lv, 0.22);
    case 'vault_attunement':  return w.vaultRate * dLog(lv, 0.20);
    case 'warden_mentorship': return W_XP * dLog(lv, 0.25);
    case 'row_mastery':       return rowW * dLog(lv, 0.08);
    case 'row_bounty_amp':    return rowW * dLog(lv, 0.10);

    case 'ward_discipline': {
      const cur = mults.reflectWard || 0;
      if (cur >= 0.849) return 0;
      const rem = Math.max(0.15, 1 - cur);
      const nextRem = Math.max(0.15, 1 - Math.min(0.85, cur + 0.015));
      return 0.50 * Math.log(rem / nextRem);
    }
    case 'kinetic_tempo': {
      const cur = mults.attackSpeed || 1.0;
      if (cur >= 1.599) return 0;
      const next = Math.min(1.60, cur + 0.02);
      return (W_ATK * 1.15) * Math.log(next / cur);
    }

    case 'grid_expand_5_u4':  return 2.60;
    case 'grid_expand_6_u4':  return 2.40;
    case 'grid_expand_7_u4':  return 2.20;

    case 'auto_forge_u4':     return 0.90 * idleAutoFactor;
    case 'auto_armaments_u4': return 0.75 * idleAutoFactor;
    case 'auto_chassis_u4':   return 0.65 * idleAutoFactor;
    case 'auto_vault_u4':     return opts.includeAutoVault ? 0.55 * idleAutoFactor : 0.01;
    case 'auto_loadout_u4':   return 0.01;
    case 'auto_perks_u4':     return 0.01;
    case 'starting_aether':   return 0.02;
    default:                  return 0.10 * dLog(lv, pk.perLv || 0.1);
  }
}

export function getU4SmartPerkRecommendation(state, mults = null, opts = {}) {
  const u4 = state?.u4;
  if (!u4) return { buyId: null, saveId: null, bestAff: null, saveTarget: null, saving: false, trivialBuy: false };
  const w = opts.weights ? { ...U4_SMART_PERK_WEIGHTS, ...opts.weights } : U4_SMART_PERK_WEIGHTS;
  const m = mults || computeU4Multipliers(state);
  const shards = u4.realignment.shards || 0;
  const banked = u4.realignment.bankedShards || 0;

  let recentRunShards = Number(opts.recentRunShards) || 0;
  if (recentRunShards <= 0) {
    const runs = state.telemetry?.u4?.axiom_shards?.runs || [];
    const lastRunReward = runs.length > 0 ? (runs[runs.length - 1]?.reward || 0) : 0;
    recentRunShards = Math.max(banked, lastRunReward);
  }

  const maxSaveCost = Math.max(
    shards * (w.saveHorizon + 0.5),
    recentRunShards * w.saveHorizon,
    banked * w.saveHorizon,
    2500
  );

  const visible = getVisibleU4Perks(state);
  const topN = Math.max(1, Number(opts.topN) || 5);
  let bestAff = null;
  let bestTarget = null;
  const candidates = [];

  for (const pk of visible) {
    const lv = u4.perks[pk.id] || 0;
    if (lv >= pk.maxLevel) continue;
    const cost = getU4PerkCost(pk.id, lv);
    const val = evalU4PerkMarginalValue(state, pk, lv, m, opts);
    if (val <= 0) continue;
    const roi = val / cost;
    const affordable = cost <= shards;

    if (affordable) {
      const entry = { id: pk.id, cost, val, roi, affordable: true };
      candidates.push(entry);
      if (!bestAff || roi > bestAff.roi) bestAff = entry;
    } else if (w.saveHorizon > 0 && cost <= maxSaveCost) {
      const entry = { id: pk.id, cost, val, roi, affordable: false };
      candidates.push(entry);
      if (!bestTarget || roi > bestTarget.roi) bestTarget = entry;
    }
  }

  candidates.sort((a, b) => b.roi - a.roi);
  const ranked = candidates.slice(0, topN).map((c, idx) => ({ ...c, rank: idx + 1 }));

  const saving = Boolean(bestTarget && (!bestAff || bestTarget.roi > bestAff.roi * w.saveRatio));
  const trivialBuy = Boolean(saving && bestAff && bestAff.cost <= bestTarget.cost * w.saveTrivialPct);
  const buyId = (!saving || trivialBuy) && bestAff ? bestAff.id : null;
  const saveId = saving && bestTarget ? bestTarget.id : null;

  return { buyId, saveId, bestAff, saveTarget: bestTarget, saving, trivialBuy, ranked };
}

export function getU4SmartVaultRecommendation(state, mults = null, opts = {}) {
  const u4 = state?.u4;
  if (!u4 || !isU4VaultUnlocked(state)) {
    return { buyId: null, saveId: null, savingForStage: false, bestAff: null, saveTarget: null, saving: false };
  }
  const w = opts.weights ? { ...U4_SMART_PERK_WEIGHTS, ...opts.weights } : U4_SMART_PERK_WEIGHTS;
  const m = mults || computeU4Multipliers(state);
  const essence = u4.vault.essence || 0;
  const essencePerHr = m.vault?.essencePerHr || 0;
  const rowW = (m.rowRewardMult || 1) < 4.0 ? 0.38 : 0.14;
  const capLv = getU4VaultBlessingCap(u4);
  const masteryMult = 1 + (u4.perks?.vault_mastery || 0) * 0.22;
  const dLog = (curLv, r) => Math.log(1 + r / (1 + curLv * r));

  const nextStage = U4_VAULT_STAGES.find((s) => s.stage === (u4.vault.stage || 1) + 1);
  const savingForStage = Boolean(
    nextStage &&
    (u4.rift.maxZoneAll || 1) >= nextStage.unlockZone &&
    essence < nextStage.costEssence
  );

  const maxSaveEssence = Math.max(essence * (w.saveHorizon + 0.5), essencePerHr * 6.0, 200);
  let bestAff = null;
  let bestTarget = null;

  for (const b of U4_VAULT_BLESSINGS) {
    const lv = u4.vault.blessings[b.id] || 0;
    if (lv >= capLv) continue;
    const cost = getU4VaultBlessingCost(b.id, lv);
    const rEff = b.perLv * masteryMult;
    const dl = dLog(lv, rEff);
    let val = 0;
    if (b.id === 'vb_atk') val = w.atk * dl;
    else if (b.id === 'vb_hp') val = w.hp * dl;
    else if (b.id === 'vb_forge') val = w.forge * dl;
    else if (b.id === 'vb_shards') val = w.shard * dl;
    else if (b.id === 'vb_dust') val = w.dust * dl;
    else if (b.id === 'vb_row') val = rowW * dl;
    if (val <= 0) continue;

    const roi = val / cost;
    if (cost <= essence) {
      if (!bestAff || roi > bestAff.roi) bestAff = { id: b.id, cost, val, roi };
    } else if (w.saveHorizon > 0 && cost <= maxSaveEssence) {
      if (!bestTarget || roi > bestTarget.roi) bestTarget = { id: b.id, cost, val, roi };
    }
  }

  if (!bestAff) {
    return {
      buyId: null,
      saveId: bestTarget ? bestTarget.id : null,
      savingForStage,
      bestAff: null,
      saveTarget: bestTarget,
      saving: Boolean(savingForStage || bestTarget),
    };
  }

  if (savingForStage && bestAff.cost > nextStage.costEssence * w.saveTrivialPct) {
    return { buyId: null, saveId: null, savingForStage: true, bestAff, saveTarget: bestTarget, saving: true };
  }

  const savingForBlessing = Boolean(bestTarget && bestTarget.roi > bestAff.roi * w.saveRatio);
  const trivialBuy = Boolean(savingForBlessing && bestAff.cost <= bestTarget.cost * w.saveTrivialPct);
  const buyId = (!savingForBlessing || trivialBuy) ? bestAff.id : null;
  const saveId = savingForBlessing && bestTarget ? bestTarget.id : null;

  return { buyId, saveId, savingForStage, bestAff, saveTarget: bestTarget, saving: savingForBlessing };
}

