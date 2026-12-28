/**
 * The Axiom Citadel (Phases XXVII–XXXIV, Zones 1–240) Single-Source Balance & Content Config.
 * Pure, DOM-free ES module.
 *
 * Design pillars:
 *  - Strict Linear Scaling (`1 + k * lv`) across Perks, Armaments, Chassis, Circuit Grid,
 *    Flux Manifold Sinks, Vault Blessings, Warden Traits, Row-Clear Upgrades, and Challenges.
 *  - Only rare low-base exponential exceptions: 1.08x per 25 Forge Tiers & 1.08x per unique Super-Boss Trophy.
 *  - No Anomaly Breach, no Zone Skipping, no wall-base-reduction perks.
 *  - Attack Speed base 1.0/s, hard cap 1.6/s.
 *  - Overkill Zone Ceiling: floor(min(0.50, 0.05 * superBossesKilled) * highestZone).
 *  - Overkill Cells: Challenges ONLY (+1 per Challenge, max 5, within current zone).
 */

// ============================================================================
// 1. 8 PHASES (XXVII–XXXIV, ZONES 1–240)
// ============================================================================

export const U4_PHASES = [
  { phase: 27, roman: 'XXVII',   name: 'The Axiom Threshold',    minZone: 1,   maxZone: 25,  summary: 'Square 6x6 Zone Grids, Row-Clear Rewards, 5x5 -> 7x7 Flux Manifold, Tessellation Vault (Z10), & First Trial (Z25).' },
  { phase: 28, roman: 'XXVIII',  name: 'The Tessellation Vault', minZone: 26,  maxZone: 55,  summary: 'Pack Polyomino Plates into Stage 2 Vault (Z50), evolve to Mk.II Chassis, & conquer Trial II (Z45).' },
  { phase: 29, roman: 'XXIX',    name: 'Harmonic Conduits',      minZone: 56,  maxZone: 85,  summary: '9x9 Flux Manifold with Merge Condensers (Z60), 6x6 Axiom Circuit Grid (Z80), & Trial III (Z80).' },
  { phase: 30, roman: 'XXX',     name: 'The Lethal Bastion',     minZone: 86,  maxZone: 120, summary: 'Stage 3 Vault (Z110), Resonance Nodes (Z100), 11x11 Flux Manifold (Z120), & Mk.IV Chassis (Z120).' },
  { phase: 31, roman: 'XXXI',    name: 'Manifold Nexus',         minZone: 121, maxZone: 155, summary: 'Diagonal Harmonizer pipes (Z140), Tier-3 Axiom Perks, & Trial IV (Z120).' },
  { phase: 32, roman: 'XXXII',   name: 'Grand Tessellation',     minZone: 156, maxZone: 190, summary: 'Stage 4 Vault (Z170), 13x13 Flux Manifold (Z180), 7x7 Axiom Circuit Grid (Z160), & Mk.V Chassis (Z165).' },
  { phase: 33, roman: 'XXXIII',  name: 'Citadel Ascendant',      minZone: 191, maxZone: 220, summary: '50% Overkill Ceiling cap & Mk.VI Chassis (Z200), Crown Perks, & Eternal Theorem (Z220).' },
  { phase: 34, roman: 'XXXIV',   name: 'The Axiom Crown',        minZone: 221, maxZone: 240, summary: 'Conquer the final Super-Boss at Zone 240 to claim the Axiom Crown.' },
];

// ============================================================================
// 2. CORE BALANCE CONSTANTS (STRICT LINEAR ECONOMY)
// ============================================================================

export const U4_BALANCE = {
  maxZone: 240,
  baseClickAether: 5,
  gridSizeNormal: 6,           // 6x6 = 36 cells
  cellsNormal: 36,
  gridSizeSuperBoss: 8,        // 8x8 = 64 cells on Z20, Z40, ..., Z240
  cellsSuperBoss: 64,

  // Gentle fixed piecewise exponential zone scaling (zero base-reduction perks!)
  // Soft Z1-25 intro ramp (60 HP / 5.0 ATK -> exact match at Z25), then Z26-100, Z101-120, Z121-155, Z156-190, Z191-220, & Z221-240
  enemyHpBase: 60,
  enemyHpGrowthIntro: 1.4457,  // Z1-25 intro ramp (exact Z25 parity)
  enemyHpZoneGrowth: 1.220,    // Z26-100 fixed band
  enemyHpGrowthMid: 1.175,     // Z101-120 fixed band
  enemyHpGrowthPost120: 1.38,  // Z121-155 fixed band (Phase XXXI)
  enemyHpGrowthPost155: 1.38,  // Z156-190 fixed band (Phase XXXII)
  enemyHpGrowthPost190: 1.38,  // Z191-220 fixed band (Phase XXXIII)
  enemyHpGrowthLate: 1.205,    // Z221-240 fixed band (Phase XXXIV)
  enemyAtkBase: 5.0,
  enemyAtkGrowthIntro: 1.3593, // Z1-25 intro ramp (exact Z25 parity)
  enemyAtkZoneGrowth: 1.190,   // Z26-100 fixed band
  enemyAtkGrowthMid: 1.15,     // Z101-120 fixed band
  enemyAtkGrowthPost120: 1.32, // Z121-155 fixed band (Phase XXXI)
  enemyAtkGrowthPost155: 1.32, // Z156-190 fixed band (Phase XXXII)
  enemyAtkGrowthPost190: 1.32, // Z191-220 fixed band (Phase XXXIII)
  enemyAtkGrowthLate: 1.165,   // Z221-240 fixed band (Phase XXXIV)
  bossHpMult: 5.5,
  bossHpZoneGrowth: 1.0185,      // Smooth Z26-240 Boss HP ramp (~5.5x at Z1-25 -> ~283x at Z240)
  bossAtkMult: 1.90,
  superBossHpMult: 12.0,
  superBossHpZoneGrowth: 1.0312, // Smooth Z41-240 Super-Boss HP ramp (~13.2x at Z20 -> ~8,408x at Z240)
  superBossAtkMult: 2.60,

  // Per-zone banked Axiom Shards (gentle fixed base, prevents last-zone swap)
  shardStartZone: 10,
  shardBase: 1,
  shardZoneGrowth: 1.022,      // 1.022^230 ≈ 149 (clean integer Shards per zone)

  // Dust drops per cell kill
  dustBase: 5,
  dustZoneGrowth: 1.12,

  // Constructs (linear + mild quadratic synergy)
  constructBaseCostAether: 35,
  constructCostScale: 1.75,
  constructBaseAtk: 2.5,
  constructBaseHp: 32,
  constructSynergyPerUnit: 0.04,

  // Combat pacing & hard caps
  attackSpeedBase: 1.0,
  attackSpeedCap: 1.6,
  overkillCeilPerSuperBoss: 0.05, // +5% per Super-Boss killed
  overkillCeilCap: 0.50,           // 50% cap at Super-Boss #10
  maxOverkillCells: 5,             // Challenges ONLY (+1 each)
  overkillCarry: 0.75,             // Excess damage carry within current zone

  // Rare low-base exponential trophy exception (1.08^12 = 2.52x max)
  superBossTrophyBase: 1.08,

  // Overdrive
  overdriveMult: 2.0,
  baseOverdriveCap: 180,
  baseOverdriveGenPerSec: 0.05,

  // Warden XP
  wardenXpBase: 12,
  wardenXpZoneGrowth: 1.07,
  wardenLevelBaseXp: 140,
  wardenLevelXpScale: 1.46,

  // 3-Regime Thermal Polarity (Axiom Circuit Grid)
  thermalMin: -18,
  thermalMax: 18,
  meltdownBase: 19,
  meltdownWardenBonus: 3,      // Warden Lv.20 raises Meltdown threshold +19 -> +22
  meltdownPenalty: 0.25,
};

// ============================================================================
// 3. 10 AXIOM FORGE TIERS (1.08x PER 25 TIERS — ZERO CASCADE BLOWUP)
// ============================================================================

export const U4_TIERS = [
  { id: 0, name: 'Axiom Emitter',     short: 'X1',  baseCost: 10,     costScale: 1.38, baseProd: 1.0,  unlockZone: 1,   milestoneStep: 25, milestoneMult: 1.08, desc: 'Synthesizes raw Axiom Aether.' },
  { id: 1, name: 'Logic Conduit',     short: 'X2',  baseCost: 1200,   costScale: 1.46, baseProd: 0.18, unlockZone: 1,   milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X1 · Axiom Emitters.' },
  { id: 2, name: 'Theorem Loom',      short: 'X3',  baseCost: 1e5,    costScale: 1.54, baseProd: 0.12, unlockZone: 12,  milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X2 · Logic Conduits.' },
  { id: 3, name: 'Lemma Foundry',     short: 'X4',  baseCost: 1e7,    costScale: 1.62, baseProd: 0.09, unlockZone: 28,  milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X3 · Theorem Looms.' },
  { id: 4, name: 'Corollary Spire',   short: 'X5',  baseCost: 1e9,    costScale: 1.70, baseProd: 0.07, unlockZone: 52,  milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X4 · Lemma Foundries.' },
  { id: 5, name: 'Proof Engine',      short: 'X6',  baseCost: 1e11,   costScale: 1.78, baseProd: 0.05, unlockZone: 80,  milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X5 · Corollary Spires.' },
  { id: 6, name: 'Postulate Crucible',short: 'X7',  baseCost: 1e13,   costScale: 1.86, baseProd: 0.04, unlockZone: 110, milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X6 · Proof Engines.' },
  { id: 7, name: 'Lattice Reactor',   short: 'X8',  baseCost: 1e15,   costScale: 1.94, baseProd: 0.03, unlockZone: 145, milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X7 · Postulate Crucibles.' },
  { id: 8, name: 'Citadel Core',      short: 'X9',  baseCost: 1e17,   costScale: 2.02, baseProd: 0.025,unlockZone: 180, milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X8 · Lattice Reactors.' },
  { id: 9, name: 'Axiom Singularity', short: 'X10', baseCost: 1e19,   costScale: 2.10, baseProd: 0.02, unlockZone: 210, milestoneStep: 25, milestoneMult: 1.08, desc: 'Manufactures X9 · Citadel Cores.' },
];

// ============================================================================
// 4. 6 LETHAL BOSS ARCHETYPES & 12 NAMED SUPER-BOSSES (Z20, Z40, ..., Z240)
// ============================================================================

export const U4_BOSS_ARCHETYPES = [
  {
    id: 'mirror_warden',
    zoneMod: 0, // Z1, Z7, Z13, ... ((z - 1) % 6 === 0)
    name: 'Mirror Warden',
    tag: 'Reflect',
    hpMult: 1.15,
    atkMult: 1.00,
    reflectPct: 0.18,
    rampPerHit: 0,
    gravityDrainPct: 0,
    armorMeltPerHit: 0,
    barrierPeriod: 0,
    barrierPct: 0,
    burstPeriod: 0,
    burstMult: 1.0,
    desc: 'Reflects 18% of Construct ATK back per hit; punishes pure glass-cannon setups without HP or Reflect Ward.',
  },
  {
    id: 'ramping_fury',
    zoneMod: 1,
    name: 'Ramping Fury',
    tag: 'Escalation',
    hpMult: 1.05,
    atkMult: 1.05,
    reflectPct: 0,
    rampPerHit: 0.12,
    gravityDrainPct: 0,
    armorMeltPerHit: 0,
    barrierPeriod: 0,
    barrierPct: 0,
    burstPeriod: 0,
    burstMult: 1.0,
    desc: 'Gains +12% ATK on every combat strike; drags long fights into lethal territory unless you burst it down.',
  },
  {
    id: 'gravity_reaper',
    zoneMod: 2,
    name: 'Gravity Reaper',
    tag: '% HP Drain',
    hpMult: 1.10,
    atkMult: 0.90,
    reflectPct: 0,
    rampPerHit: 0,
    gravityDrainPct: 0.08,
    armorMeltPerHit: 0,
    barrierPeriod: 0,
    barrierPct: 0,
    burstPeriod: 0,
    burstMult: 1.0,
    desc: 'Drains 8% of Construct Max HP per hit regardless of total HP; demands strong DPS and Drain Ward.',
  },
  {
    id: 'shatter_tyrant',
    zoneMod: 3,
    name: 'Shatter Tyrant',
    tag: 'Armor Melt',
    hpMult: 1.20,
    atkMult: 1.10,
    reflectPct: 0,
    rampPerHit: 0,
    gravityDrainPct: 0,
    armorMeltPerHit: 0.10, // up to 0.60 stripped
    barrierPeriod: 0,
    barrierPct: 0,
    burstPeriod: 0,
    burstMult: 1.0,
    desc: 'Strips 10% mitigation per hit (up to 60% melted); erodes defensive tanks over prolonged duels.',
  },
  {
    id: 'phase_bulwark',
    zoneMod: 4,
    name: 'Phase Bulwark',
    tag: 'Barrier',
    hpMult: 1.25,
    atkMult: 0.95,
    reflectPct: 0,
    rampPerHit: 0,
    gravityDrainPct: 0,
    armorMeltPerHit: 0,
    barrierPeriod: 6,
    barrierPct: 0.25,
    burstPeriod: 0,
    burstMult: 1.0,
    desc: 'Regenerates a 25% Max HP barrier every 6 strikes (stacks up to 50% Max HP); requires sustained DPS to shatter before it cycles.',
  },
  {
    id: 'executioner',
    zoneMod: 5,
    name: 'Executioner',
    tag: 'Burst',
    hpMult: 1.00,
    atkMult: 1.10,
    reflectPct: 0,
    rampPerHit: 0,
    gravityDrainPct: 0,
    armorMeltPerHit: 0,
    barrierPeriod: 0,
    barrierPct: 0,
    burstPeriod: 4,
    burstMult: 3.2,
    desc: 'Every 4th attack deals 3.2x damage; tests peak HP & mitigation survival thresholds.',
  },
];

export const U4_SUPER_BOSSES = [
  { id: 'sb_020', zone: 20,  name: 'Axiom Sentinel',     archetypes: ['mirror_warden', 'ramping_fury'],                hpMult: 1.10, atkMult: 1.05, rewardDesc: 'Unlocks 7x7 Flux Manifold (4 Sinks), 5x5 Circuit Grid perk, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_040', zone: 40,  name: 'Tessellated Warden', archetypes: ['gravity_reaper', 'phase_bulwark'],              hpMult: 1.15, atkMult: 1.05, rewardDesc: 'Unlocks Tier-2 Combat & Manifold Perks, +2 Prism Elbows & +2 Corner Turbines, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_060', zone: 60,  name: 'Manifold Conduit',   archetypes: ['shatter_tyrant', 'executioner'],                hpMult: 1.20, atkMult: 1.10, rewardDesc: 'Unlocks 9x9 Flux Manifold (6 Sinks), Merge Condenser & Booster T pipes, Auto-Perks/Shard Catalyst/Forge Theorem perks, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_080', zone: 80,  name: 'Refractive Tyrant',  archetypes: ['mirror_warden', 'shatter_tyrant'],              hpMult: 1.22, atkMult: 1.10, rewardDesc: 'Unlocks 6x6 Circuit Grid & Tier-2 Combat Perks, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_100', zone: 100, name: 'Citadel Arbiter',    archetypes: ['ramping_fury', 'gravity_reaper'],               hpMult: 1.25, atkMult: 1.12, rewardDesc: 'Unlocks Resonance Node pipes, Citadel Might perk, +2 Amplifier Straights, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_120', zone: 120, name: 'Harmonic Colossus',  archetypes: ['phase_bulwark', 'executioner'],                 hpMult: 1.28, atkMult: 1.12, rewardDesc: 'Unlocks 11x11 Flux Manifold (8 Sinks), Vault Mastery & Bounties perks, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_140', zone: 140, name: 'Gravity Sovereign',  archetypes: ['gravity_reaper', 'shatter_tyrant'],             hpMult: 1.30, atkMult: 1.15, rewardDesc: 'Unlocks Diagonal Harmonizer pipes, Manifold Mastery perk, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_160', zone: 160, name: 'Prismatic Inquisitor',archetypes: ['mirror_warden', 'executioner'],                hpMult: 1.32, atkMult: 1.15, rewardDesc: 'Unlocks 7x7 Circuit Grid & Sovereign Theorem perks, +3 Amplifier Straights, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_180', zone: 180, name: 'Apex Construct',     archetypes: ['ramping_fury', 'phase_bulwark', 'mirror_warden'], hpMult: 1.35, atkMult: 1.18, rewardDesc: 'Unlocks 13x13 Flux Manifold (All 10 Sinks), Crown Resonance perk, +5% Overkill Ceiling, & 1.08x Trophy.' },
  { id: 'sb_200', zone: 200, name: 'Citadel Warden',     archetypes: ['gravity_reaper', 'executioner', 'shatter_tyrant'], hpMult: 1.40, atkMult: 1.20, rewardDesc: 'Hits 50% Overkill Ceiling cap, unlocks Axiom Apotheosis perk, & 1.08x Trophy.' },
  { id: 'sb_220', zone: 220, name: 'Eternal Theorem',    archetypes: ['mirror_warden', 'ramping_fury', 'phase_bulwark'],  hpMult: 1.45, atkMult: 1.22, rewardDesc: 'Grants a 1.08x Super-Boss Trophy (Zone 220 also unlocks the Axiom Weave Vault plate).' },
  { id: 'sb_240', zone: 240, name: 'The Axiom Crown',    archetypes: ['gravity_reaper', 'executioner', 'shatter_tyrant'], hpMult: 1.50, atkMult: 1.25, rewardDesc: 'Axiom Citadel Victory! Claims the final 1.08x Trophy and crowns your Citadel.' },
];

// ============================================================================
// 5. MAIN AXIOM CIRCUIT GRID (15 SPATIAL NODES — STRICT NON-DECREASING UNLOCK)
// ============================================================================

export const U4_GRID_NODES = {
  axiom_forge: {
    id: 'axiom_forge', name: 'Axiom Forge', short: 'AF', symbol: '⚡', color: '#38bdf8',
    heat: 1, maxCopies: 6, unlockZone: 1, role: 'forge',
    desc: '+45% Aether Forge output (+1 Heat). Scales with spatial amplifiers.',
  },
  war_spire: {
    id: 'war_spire', name: 'War Spire', short: 'WS', symbol: '⚔', color: '#f97316',
    heat: 2, maxCopies: 6, unlockZone: 1, role: 'atk',
    desc: '+45% Construct ATK (+2 Heat). Fuels Pyro Push loadouts.',
  },
  bastion_core: {
    id: 'bastion_core', name: 'Bastion Core', short: 'BC', symbol: '🛡', color: '#22c55e',
    heat: -1, maxCopies: 6, unlockZone: 1, role: 'hp',
    desc: '+45% Construct HP (-1 Heat). Balances heat while bolstering survival.',
  },
  cryo_siphon: {
    id: 'cryo_siphon', name: 'Cryo Siphon', short: 'CS', symbol: '❄', color: '#06b6d4',
    heat: -4, maxCopies: 5, unlockZone: 1, role: 'thermal',
    desc: '-4 Heat thermal sink; +20% Dust & +15% Forge when Net Heat <= -6.',
  },
  pyro_igniter: {
    id: 'pyro_igniter', name: 'Pyro Igniter', short: 'PI', symbol: '🔥', color: '#ef4444',
    heat: 4, maxCopies: 5, unlockZone: 1, role: 'thermal',
    desc: '+4 Heat thermal booster; +25% ATK when Net Heat >= +6 (below Meltdown).',
  },
  dust_harvester: {
    id: 'dust_harvester', name: 'Dust Harvester', short: 'DH', symbol: '❖', color: '#a855f7',
    heat: -2, maxCopies: 5, unlockZone: 5, role: 'dust',
    desc: '+50% Void Dust drops (-2 Heat). Core piece for Cryo Idle-Farm layouts.',
  },
  shard_mint: {
    id: 'shard_mint', name: 'Shard Mint', short: 'SM', symbol: '✦', color: '#eab308',
    heat: 0, maxCopies: 5, unlockZone: 10, role: 'shards',
    desc: '+35% Axiom Shards (0 Heat). Thrives in Temperate H=0 Harvest grids.',
  },
  perimeter_anchor: {
    id: 'perimeter_anchor', name: 'Perimeter Anchor', short: 'PA', symbol: '⚓', color: '#14b8a6',
    heat: 0, maxCopies: 4, unlockZone: 18, role: 'amp',
    desc: 'When placed on the outer rim, boosts all orthogonally adjacent generators by +60% (0 Heat).',
  },
  diagonal_lens: {
    id: 'diagonal_lens', name: 'Diagonal Lens', short: 'DL', symbol: '◈', color: '#ec4899',
    heat: 2, maxCopies: 4, unlockZone: 32, role: 'amp',
    desc: 'Boosts all 4 diagonally adjacent generators by +30% (+2 Heat).',
  },
  thermal_inverter: {
    id: 'thermal_inverter', name: 'Thermal Inverter', short: 'TI', symbol: '⇄', color: '#6366f1',
    heat: 0, maxCopies: 3, unlockZone: 48, role: 'thermal',
    desc: 'Flips the Heat sign of the node directly north of it (0 base Heat), enabling surgical H=0 tuning.',
  },
  parity_conduit: {
    id: 'parity_conduit', name: 'Parity Conduit', short: 'PC', symbol: '⌘', color: '#f59e0b',
    heat: 1, maxCopies: 4, unlockZone: 68, role: 'amp',
    desc: 'Boosts every generator sharing the same checkerboard color in its row or column by +15% (+1 Heat).',
  },
  knight_relay: {
    id: 'knight_relay', name: 'Knight Relay', short: 'KR', symbol: '♞', color: '#8b5cf6',
    heat: 1, maxCopies: 4, unlockZone: 90, role: 'amp',
    desc: 'Boosts all generators at chess-knight offsets (±2, ±1) by +35% (+1 Heat).',
  },
  row_harmonizer: {
    id: 'row_harmonizer', name: 'Row Harmonizer', short: 'RH', symbol: '☰', color: '#10b981',
    heat: 0, maxCopies: 3, unlockZone: 115, role: 'row',
    desc: '+20% Row-Clear Cache strength per orthogonally adjacent Shard Mint or Axiom Forge (0 Heat; scales Caches; Axiom Cache capped at 4x).',
  },
  manifold_coupler: {
    id: 'manifold_coupler', name: 'Manifold Coupler', short: 'MC', symbol: '⬡', color: '#0ea5e9',
    heat: 1, maxCopies: 3, unlockZone: 145, role: 'cross',
    desc: 'Scales with Base Flux Manifold Sink bonuses before Sink Effect (+15% ATK, HP & Forge per 100% Base Sink bonus, +1 Heat).',
  },
  vault_resonator: {
    id: 'vault_resonator', name: 'Vault Resonator', short: 'VR', symbol: '⬢', color: '#d946ef',
    heat: -1, maxCopies: 3, unlockZone: 175, role: 'cross',
    desc: 'Scales with Tessellation Vault Geometric Score (+0.25% ATK, HP & Shards per Vault Score point, -1 Heat).',
  },
};

// ============================================================================
// 6. 10 LINEAR ARMAMENTS & 6 LINEAR CHASSIS EVOLUTIONS
// ============================================================================

export const U4_ARMAMENTS = [
  { id: 'kinetic_edge',   symbol: '⚔', color: '#f97316', name: 'Kinetic Edge',    baseAether: 80,     aetherScale: 1.55, baseDust: 18,   dustScale: 1.42, maxLevel: 100, perLv: 0.22, stat: 'atk',     desc: '+22% Construct ATK per level.' },
  { id: 'titan_plate',    symbol: '🛡', color: '#22c55e', name: 'Titan Plating',   baseAether: 80,     aetherScale: 1.55, baseDust: 18,   dustScale: 1.42, maxLevel: 100, perLv: 0.24, stat: 'hp',      desc: '+24% Construct HP per level.' },
  { id: 'aegis_weave',    symbol: '⛨', color: '#38bdf8', name: 'Aegis Weave',     baseAether: 200,    aetherScale: 1.60, baseDust: 35,   dustScale: 1.45, maxLevel: 40,  perLv: 0.012,stat: 'mit',     desc: '+1.2% flat Damage Mitigation per level (up to 48% from Weave; 70% global cap).' },
  { id: 'ward_mirror',    symbol: '◈', color: '#818cf8', name: 'Reflect Ward',    baseAether: 260,    aetherScale: 1.62, baseDust: 45,   dustScale: 1.48, maxLevel: 30,  perLv: 0.02, stat: 'ward',    desc: '-2% Reflect & Gravity Drain damage taken per level (up to -60%; 85% global cap).' },
  { id: 'chrono_servo',   symbol: '⚡', color: '#fbbf24', name: 'Chrono Servo',    baseAether: 350,    aetherScale: 1.70, baseDust: 60,   dustScale: 1.55, maxLevel: 20,  perLv: 0.02, stat: 'spd',     desc: '+0.02/s Attack Speed per level (hard-capped at 1.60/s total).' },
  { id: 'precision_lens', symbol: '◎', color: '#f43f5e', name: 'Precision Lens',  baseAether: 300,    aetherScale: 1.60, baseDust: 50,   dustScale: 1.45, maxLevel: 30,  perLv: 0.02, stat: 'crit',    desc: '+2% Critical Chance (up to 60%) and +0.05x Crit Damage per level (1.80x base; averaged into DPS).' },
  { id: 'dust_siphon',    symbol: '✦', color: '#c084fc', name: 'Dust Siphon',     baseAether: 220,    aetherScale: 1.58, baseDust: 40,   dustScale: 1.44, maxLevel: 60,  perLv: 0.18, stat: 'dust',    desc: '+18% Void Dust drops per level.' },
  { id: 'shard_prism',    symbol: '❖', color: '#34d399', name: 'Shard Prism',     baseAether: 600,    aetherScale: 1.65, baseDust: 90,   dustScale: 1.50, maxLevel: 50,  perLv: 0.12, stat: 'shards',  desc: '+12% Axiom Shards banked per level.' },
  { id: 'row_amplifier',  symbol: '☰', color: '#2dd4bf', name: 'Row Amplifier',   baseAether: 500,    aetherScale: 1.62, baseDust: 75,   dustScale: 1.48, maxLevel: 40,  perLv: 0.06, stat: 'row',     desc: '+6% Row-Clear Cache strength per level (scales Aether/Dust/Axiom Caches; Axiom capped at 4x).' },
  { id: 'boss_lance',     symbol: '♛', color: '#eab308', name: 'Citadel Lance',   baseAether: 800,    aetherScale: 1.64, baseDust: 110,  dustScale: 1.50, maxLevel: 60,  perLv: 0.20, stat: 'boss',    desc: '+20% Boss & Super-Boss damage per level.' },
];

export const U4_AUTO_ARMAMENT_MODES = {
  balanced: { id: 'balanced', label: 'Balanced (Cheapest)', strategy: 'cheapest', armamentIds: U4_ARMAMENTS.map((a) => a.id) },
  push:     { id: 'push',     label: 'Push (ATK / Boss / Crit)', strategy: 'priority', armamentIds: ['kinetic_edge', 'boss_lance', 'titan_plate', 'precision_lens', 'chrono_servo', 'aegis_weave', 'ward_mirror', 'row_amplifier', 'dust_siphon', 'shard_prism'] },
  survival: { id: 'survival', label: 'Survival (HP / Ward / Aegis)', strategy: 'priority', armamentIds: ['titan_plate', 'aegis_weave', 'ward_mirror', 'kinetic_edge', 'boss_lance', 'precision_lens', 'chrono_servo', 'dust_siphon', 'row_amplifier', 'shard_prism'] },
  shards:   { id: 'shards',   label: 'Harvest (Shards / Dust / Row)', strategy: 'priority', armamentIds: ['shard_prism', 'dust_siphon', 'row_amplifier', 'kinetic_edge', 'titan_plate', 'boss_lance', 'aegis_weave', 'ward_mirror', 'precision_lens', 'chrono_servo'] },
};

export const U4_CHASSIS = [
  { tier: 1, name: 'Mk.I Axiom Frame',      unlockZone: 1,   costAether: 0,      atkMult: 1.0, hpMult: 1.0, shardMult: 1.0,  regenPct: 0,    desc: 'Standard Citadel chassis frame.' },
  { tier: 2, name: 'Mk.II Theorem Rig',     unlockZone: 25,  costAether: 5e4,    atkMult: 1.8, hpMult: 1.8, shardMult: 1.15, regenPct: 0.01, desc: '1.8x ATK & HP, 1.15x Axiom Shards, +1%/s HP regen.' },
  { tier: 3, name: 'Mk.III Manifold Shell', unlockZone: 70,  costAether: 2e7,    atkMult: 3.0, hpMult: 3.0, shardMult: 1.35, regenPct: 0.02, desc: '3.0x ATK & HP, 1.35x Axiom Shards, +2%/s HP regen.' },
  { tier: 4, name: 'Mk.IV Vault Aegis',     unlockZone: 120, costAether: 1e10,   atkMult: 4.5, hpMult: 4.5, shardMult: 1.60, regenPct: 0.03, desc: '4.5x ATK & HP, 1.60x Axiom Shards, +3%/s HP regen.' },
  { tier: 5, name: 'Mk.V Citadel Titan',    unlockZone: 165, costAether: 5e12,   atkMult: 6.2, hpMult: 6.2, shardMult: 1.90, regenPct: 0.04, desc: '6.2x ATK & HP, 1.90x Axiom Shards, +4%/s HP regen.' },
  { tier: 6, name: 'Mk.VI Crown Sovereign', unlockZone: 200, costAether: 2e15,   atkMult: 8.5, hpMult: 8.5, shardMult: 2.30, regenPct: 0.05, desc: '8.5x ATK & HP, 2.30x Axiom Shards, +5%/s HP regen.' },
];

// ============================================================================
// 7. AXIOM WARDEN DISCIPLINES & LINEAR TRAITS
// ============================================================================

export const U4_WARDEN_DISCIPLINES = [
  { id: 'vanguard_marshal', name: 'Vanguard Marshal', atkMult: 1.45, hpMult: 0.90, shardMult: 1.00, dustMult: 1.00, wardBonus: 0,    desc: '+45% Construct ATK, -10% HP. Focused on breaking DPS checks.' },
  { id: 'iron_bulwark',     name: 'Iron Bulwark',     atkMult: 0.90, hpMult: 1.50, shardMult: 1.00, dustMult: 1.00, wardBonus: 0.15, desc: '+50% Construct HP, +15% Reflect & Drain Ward (85% global cap), -10% ATK. Counters lethal bosses.' },
  { id: 'axiom_scholar',    name: 'Axiom Scholar',    atkMult: 0.95, hpMult: 0.95, shardMult: 1.30, dustMult: 1.25, wardBonus: 0,    desc: '+30% Axiom Shards & +25% Void Dust, -5% ATK & HP. Ideal for Harvest runs.' },
];

export const U4_WARDEN_TRAITS = [
  { level: 5,  title: 'First Postulate',   desc: '+40% Void Dust & +25% Row-Clear Caches (Axiom Cache capped at 4x).' },
  { level: 10, title: 'Tactical Lemma',    desc: '+50% Construct ATK & HP.' },
  { level: 15, title: 'Axiom Insight',     desc: '+35% Axiom Shards & +40% Warden Boss XP.' },
  { level: 20, title: 'Thermal Mastery',   desc: 'Raises Axiom Circuit Meltdown threshold from +19 to +22.' },
  { level: 30, title: 'Manifold Attuned',  desc: '+25% Flux Manifold Sink Effect & +60% Construct ATK & HP.' },
  { level: 40, title: 'Vault Archivist',   desc: '+40% Vault Essence/hr & +50% Axiom Shards.' },
  { level: 50, title: 'Citadel Exemplar',  desc: '+100% Construct ATK, HP, Forge & +10% Damage Mitigation (70% global cap).' },
];

// ============================================================================
// 8. 36 PROGRESSIVE LINEAR AXIOM PERKS (ZERO WALL-BREAKERS, ZERO EXPONENTIALS)
// ============================================================================

export const U4_PERKS = [
  // --- Core Economy & Combat (Tier 1, always visible) ---
  { id: 'axiom_forge_amp',    name: 'Axiom Forge Amp',     cat: 'economy',    baseCost: 800,     costScale: 1.28, maxLevel: 100, perLv: 0.35, unlockReq: { type: 'always' }, desc: '+35% Aether Forge output per level.' },
  { id: 'war_doctrine',       name: 'War Doctrine',        cat: 'combat',     baseCost: 1000,    costScale: 1.26, maxLevel: 120, perLv: 0.40, unlockReq: { type: 'always' }, desc: '+40% Construct ATK per level.' },
  { id: 'citadel_fortitude',  name: 'Citadel Fortitude',   cat: 'combat',     baseCost: 1000,    costScale: 1.26, maxLevel: 120, perLv: 0.45, unlockReq: { type: 'always' }, desc: '+45% Construct HP per level.' },
  { id: 'shard_resonance',    name: 'Shard Resonance',     cat: 'prestige',   baseCost: 2000,    costScale: 1.32, maxLevel: 80,  perLv: 0.12, unlockReq: { type: 'always' }, desc: '+12% Axiom Shards banked per level.' },
  { id: 'dust_extraction',    name: 'Dust Extraction',     cat: 'economy',    baseCost: 1200,    costScale: 1.28, maxLevel: 80,  perLv: 0.25, unlockReq: { type: 'always' }, desc: '+25% Void Dust drops per level.' },
  { id: 'row_mastery',        name: 'Row Mastery',         cat: 'economy',    baseCost: 1800,    costScale: 1.30, maxLevel: 60,  perLv: 0.08, unlockReq: { type: 'always' }, desc: '+8% Row-Clear Cache strength per level (scales Caches, not stat upgrades; Axiom Cache capped at 4x).' },
  { id: 'starting_aether',    name: 'Seeded Forge',        cat: 'qol',        baseCost: 2500,    costScale: 2.20, maxLevel: 10,  perLv: 1,    unlockReq: { type: 'always' }, desc: 'Start each Axiom Realignment with 100 * 10^lv Aether.' },
  { id: 'auto_forge_u4',      name: 'Auto-Forge & Deploy', cat: 'automation', baseCost: 1200,    costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'always' }, desc: 'Unlocks independent Auto-Forge and Auto-Deploy toggles.' },

  // --- Early-Mid Progression (Zones 12–40) ---
  { id: 'auto_armaments_u4',  name: 'Auto-Armaments',      cat: 'automation', baseCost: 4500,    costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'zone', value: 12 }, desc: 'Automatically upgrades affordable Axiom Armaments.' },
  { id: 'auto_chassis_u4',    name: 'Auto-Chassis',        cat: 'automation', baseCost: 10000,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'zone', value: 20 }, desc: 'Automatically evolves Construct Chassis when affordable.' },
  { id: 'grid_expand_5_u4',   name: 'Circuit Matrix 5x5',  cat: 'grid',       baseCost: 30000,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'superBoss', value: 'sb_020' }, desc: 'Expands the Axiom Circuit Grid from 4x4 to 5x5 (preserving placed nodes).' },
  { id: 'auto_loadout_u4',    name: 'Auto-Loadout Swap',   cat: 'automation', baseCost: 18000,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'zone', value: 25 }, desc: 'Automatically swaps Farm / Push / Harvest Circuit loadouts by Zone.' },
  { id: 'boss_tactics',       name: 'Boss Tactics',        cat: 'combat',     baseCost: 8000,    costScale: 1.28, maxLevel: 80,  perLv: 0.30, unlockReq: { type: 'zone', value: 15 }, desc: '+30% Boss & Super-Boss damage per level.' },
  { id: 'ward_discipline',    name: 'Ward Discipline',     cat: 'combat',     baseCost: 10000,   costScale: 1.34, maxLevel: 25,  perLv: 0.015,unlockReq: { type: 'zone', value: 18 }, desc: '-1.5% Reflect & Gravity Drain damage taken per level (up to -37.5%; 85% global cap).' },
  { id: 'kinetic_tempo',      name: 'Kinetic Tempo',       cat: 'combat',     baseCost: 20000,   costScale: 1.80, maxLevel: 10,  perLv: 0.02, unlockReq: { type: 'zone', value: 22 }, desc: '+0.02/s Attack Speed per level (subject to 1.60/s hard cap).' },
  { id: 'warden_mentorship',  name: 'Warden Mentorship',   cat: 'combat',     baseCost: 12000,   costScale: 1.30, maxLevel: 50,  perLv: 0.25, unlockReq: { type: 'zone', value: 20 }, desc: '+25% Axiom Warden Boss XP per level.' },
  { id: 'vault_attunement',   name: 'Vault Attunement',    cat: 'minigame',   baseCost: 15000,   costScale: 1.32, maxLevel: 50,  perLv: 0.20, unlockReq: { type: 'zone', value: 15 }, desc: '+20% Tessellation Vault Essence/hr per level.' },
  { id: 'auto_vault_u4',      name: 'Auto-Vault Blessings',cat: 'automation', baseCost: 35000,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'zone', value: 35 }, desc: 'Automatically purchases Vault Blessings by smart ROI (holds Essence for higher-ROI blessings & unlocked Vault Stage expansions).' },

  // --- Mid-Game Buckets (Zones 40–100) ---
  { id: 'siege_craft',        name: 'Siege Craft',         cat: 'combat',     baseCost: 2.5e5,   costScale: 1.28, maxLevel: 120, perLv: 0.45, unlockReq: { type: 'superBoss', value: 'sb_040' }, desc: 'Independent multiplier: +45% Construct ATK per level.' },
  { id: 'bastion_masonry',    name: 'Bastion Masonry',     cat: 'combat',     baseCost: 2.5e5,   costScale: 1.28, maxLevel: 120, perLv: 0.50, unlockReq: { type: 'superBoss', value: 'sb_040' }, desc: 'Independent multiplier: +50% Construct HP per level.' },
  { id: 'manifold_tuning',    name: 'Manifold Tuning',     cat: 'minigame',   baseCost: 4e5,     costScale: 1.34, maxLevel: 40,  perLv: 0.06, unlockReq: { type: 'superBoss', value: 'sb_040' }, desc: '+6% Flux Manifold Sink Effect per level (amplifies Sink output, not flow).' },
  { id: 'circuit_harmony',    name: 'Circuit Harmony',     cat: 'grid',       baseCost: 5e5,     costScale: 1.32, maxLevel: 50,  perLv: 0.04, unlockReq: { type: 'zone', value: 50 }, desc: '+4% Axiom Circuit Grid power per level.' },
  { id: 'auto_perks_u4',      name: 'Auto-Axiom Perks',    cat: 'automation', baseCost: 1.5e6,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'superBoss', value: 'sb_060' }, desc: 'Automatically buys Axiom Perks by smart ROI within your % cap (holds Shards for higher-ROI perks).' },
  { id: 'shard_catalyst',     name: 'Shard Catalyst',      cat: 'prestige',   baseCost: 1.2e6,   costScale: 1.34, maxLevel: 60,  perLv: 0.12, unlockReq: { type: 'superBoss', value: 'sb_060' }, desc: 'Independent multiplier: +12% Axiom Shards per level.' },
  { id: 'forge_theorem',      name: 'Forge Theorem',       cat: 'economy',    baseCost: 1e6,     costScale: 1.30, maxLevel: 80,  perLv: 0.40, unlockReq: { type: 'superBoss', value: 'sb_060' }, desc: 'Independent multiplier: +40% Aether Forge output per level.' },
  { id: 'grid_expand_6_u4',   name: 'Circuit Matrix 6x6',  cat: 'grid',       baseCost: 1.5e7,   costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'superBoss', value: 'sb_080' }, desc: 'Expands the Axiom Circuit Grid from 5x5 to 6x6 (preserving placed nodes).' },
  { id: 'barrier_breaker',    name: 'Barrier Breaker',     cat: 'combat',     baseCost: 6e6,     costScale: 1.32, maxLevel: 60,  perLv: 0.30, unlockReq: { type: 'superBoss', value: 'sb_080' }, desc: '+30% damage vs shielded & Super-Boss enemies per level.' },
  { id: 'armament_craft',     name: 'Armament Craft',      cat: 'combat',     baseCost: 8e6,     costScale: 1.30, maxLevel: 60,  perLv: 0.20, unlockReq: { type: 'superBoss', value: 'sb_080' }, desc: '+20% Armament ATK & HP effectiveness per level.' },

  // --- Late-Game Buckets (Zones 100–240) ---
  { id: 'citadel_might',      name: 'Citadel Might',       cat: 'combat',     baseCost: 6e7,     costScale: 1.28, maxLevel: 120, perLv: 0.55, unlockReq: { type: 'superBoss', value: 'sb_100' }, desc: 'Independent multiplier: +55% Construct ATK & HP per level.' },
  { id: 'vault_mastery',      name: 'Vault Mastery',       cat: 'minigame',   baseCost: 4e8,     costScale: 1.36, maxLevel: 50,  perLv: 0.22, unlockReq: { type: 'superBoss', value: 'sb_120' }, desc: '+22% Tessellation Vault Essence/hr & Blessing power per level.' },
  { id: 'row_bounty_amp',     name: 'Citadel Bounties',    cat: 'economy',    baseCost: 2.2e8,   costScale: 1.30, maxLevel: 50,  perLv: 0.10, unlockReq: { type: 'superBoss', value: 'sb_120' }, desc: 'Independent multiplier: +10% Row-Clear Cache strength per level (scales Caches; Axiom Cache capped at 4x).' },
  { id: 'axiom_conduit_amp',  name: 'Manifold Mastery',    cat: 'minigame',   baseCost: 2e9,     costScale: 1.38, maxLevel: 35,  perLv: 0.05, unlockReq: { type: 'superBoss', value: 'sb_140' }, desc: 'Independent multiplier: +5% Flux Manifold Sink Effect per level.' },
  { id: 'grid_expand_7_u4',   name: 'Circuit Matrix 7x7',  cat: 'grid',       baseCost: 3e10,    costScale: 1,    maxLevel: 1,   perLv: 1,    unlockReq: { type: 'superBoss', value: 'sb_160' }, desc: 'Expands the Axiom Circuit Grid from 6x6 to 7x7 (preserving placed nodes).' },
  { id: 'sovereign_theorem',  name: 'Sovereign Theorem',   cat: 'combat',     baseCost: 3e10,    costScale: 1.36, maxLevel: 120, perLv: 0.65, unlockReq: { type: 'superBoss', value: 'sb_160' }, desc: 'Independent multiplier: +65% Construct ATK, HP & Forge per level.' },
  { id: 'crown_resonance',    name: 'Crown Resonance',     cat: 'prestige',   baseCost: 4e12,    costScale: 1.40, maxLevel: 80,  perLv: 0.15, unlockReq: { type: 'superBoss', value: 'sb_180' }, desc: 'Independent multiplier: +15% Axiom Shards & +45% Construct ATK/HP per level.' },
  { id: 'axiom_apotheosis',   name: 'Axiom Apotheosis',    cat: 'combat',     baseCost: 6e13,    costScale: 1.40, maxLevel: 120, perLv: 0.75, unlockReq: { type: 'superBoss', value: 'sb_200' }, desc: 'Final independent multiplier: +75% Construct ATK, HP, Forge & +12% Shards per level.' },
];

// ============================================================================
// 9. 5 CHALLENGES (SOLE SOURCE OF OVERKILL CELLS: +1 EACH, MAX 5)
// ============================================================================

export const U4_CHALLENGES = [
  {
    id: 'c_iron_axiom',
    name: 'Trial of the Iron Axiom',
    unlockZone: 25,
    goalZone: 30,
    desc: 'Armaments disabled during this run. Clear Zone 30 to complete.',
    rewardDesc: '+1 Overkill Cell (within current zone) & +40% permanent Construct ATK/HP.',
  },
  {
    id: 'c_silent_manifold',
    name: 'Trial of the Silent Manifold',
    unlockZone: 45,
    goalZone: 55,
    desc: 'Flux Manifold Sinks disabled during this run. Clear Zone 55 to complete.',
    rewardDesc: '+1 Overkill Cell, +2 Merge Condenser pipes, & +40% permanent Construct ATK/HP.',
  },
  {
    id: 'c_mirror_gauntlet',
    name: 'Trial of the Mirror Gauntlet',
    unlockZone: 80,
    goalZone: 90,
    desc: 'Every Zone Boss gains at least 18% Mirror Warden Reflect in addition to its archetype (does not stack above 18%). Clear Zone 90.',
    rewardDesc: '+1 Overkill Cell, +1 Resonance Node pipe, & +40% permanent Construct ATK/HP.',
  },
  {
    id: 'c_narrow_matrix',
    name: 'Trial of the Narrow Matrix',
    unlockZone: 120,
    goalZone: 130,
    desc: 'Axiom Circuit Grid capped at 4x4 and Overdrive disabled. Clear Zone 130 to complete.',
    rewardDesc: '+1 Overkill Cell, +1 Diagonal Harmonizer pipe, & +40% permanent Construct ATK/HP.',
  },
  {
    id: 'c_apex_citadel',
    name: 'Trial of the Apex Citadel',
    unlockZone: 160,
    goalZone: 170,
    desc: 'Enemies deal 1.8x damage and Chassis is locked to Mk.I. Clear Zone 170 to complete.',
    rewardDesc: '+1 Overkill Cell (5/5 max), +2 Overdrive Cross pipes, & +50% permanent Construct ATK/HP & Shards.',
  },
];

// ============================================================================
// 10. MINIGAME 1: THE FLUX MANIFOLD (13x13, CENTRAL SOURCE (6,6), 10 SINKS)
// ============================================================================

export const U4_MANIFOLD_SIZE = 13;
export const U4_MANIFOLD_CENTER = 6; // (6, 6)

export const U4_MANIFOLD_RINGS = [
  { radius: 2, dim: 5,  unlockZone: 1,   superBoss: null,     label: '5x5 (25 cells, 2 Sinks)' },
  { radius: 3, dim: 7,  unlockZone: 20,  superBoss: 'sb_020', label: '7x7 (49 cells, 4 Sinks)' },
  { radius: 4, dim: 9,  unlockZone: 60,  superBoss: 'sb_060', label: '9x9 (81 cells, 6 Sinks)' },
  { radius: 5, dim: 11, unlockZone: 120, superBoss: 'sb_120', label: '11x11 (121 cells, 8 Sinks)' },
  { radius: 6, dim: 13, unlockZone: 180, superBoss: 'sb_180', label: '13x13 (169 cells, 10 Sinks)' },
];

// Sparse strategic Citadel pillars (2 single-tile pillars per ring = 10 total across 13x13)
// Leaves ~90% of the board open for multi-branch split/merge junction lattices & Wall-Hugger T-anchors
export const U4_MANIFOLD_WALLS = [
  // Ring 2 (5x5: rows/cols 4..8)
  [4, 7], [8, 5],
  // Ring 3 (7x7: rows/cols 3..9)
  [3, 5], [9, 7],
  // Ring 4 (9x9: rows/cols 2..10)
  [4, 10], [8, 2],
  // Ring 5 (11x11: rows/cols 1..11)
  [1, 8], [11, 4],
  // Ring 6 (13x13: rows/cols 0..12)
  [5, 12], [7, 0],
];

// 10 Fixed Sinks scattered across ALL 4 quadrants & far corners (ZERO on Row 6 or Col 6!)
// Outer-ring flowCaps demand long serpentine amplifier chains, Dual-Bridges, & Aura clusters
export const U4_MANIFOLD_SINKS = [
  { id: 'forge_sink',    icon: '⚡', name: 'Forge Sink',    r: 4,  c: 4,  ringRadius: 2, flowCap: 0.9, maxBonus: 1.50, stat: 'forge',    desc: 'Up to +150% Aether Forge output at 0.9 flow.' },
  { id: 'vanguard_sink', icon: '⚔', name: 'Vanguard Sink', r: 8,  c: 8,  ringRadius: 2, flowCap: 0.9, maxBonus: 1.20, stat: 'combat',   desc: 'Up to +120% Construct ATK & HP at 0.9 flow.' },
  { id: 'axiom_sink',    icon: '❖', name: 'Axiom Sink',    r: 3,  c: 9,  ringRadius: 3, flowCap: 1.0, maxBonus: 1.00, stat: 'shards',   desc: 'Up to +100% Axiom Shards at 1.0 flow.' },
  { id: 'dust_sink',     icon: '✦', name: 'Dust Sink',     r: 9,  c: 3,  ringRadius: 3, flowCap: 1.0, maxBonus: 1.50, stat: 'dust',     desc: 'Up to +150% Void Dust drops at 1.0 flow.' },
  { id: 'vault_sink',    icon: '⬢', name: 'Vault Sink',    r: 2,  c: 2,  ringRadius: 4, flowCap: 1.4, maxBonus: 0.80, stat: 'vault',    desc: 'Up to +80% Tessellation Vault Essence/hr at 1.4 flow.' },
  { id: 'circuit_sink',  icon: '◈', name: 'Circuit Sink',  r: 10, c: 10, ringRadius: 4, flowCap: 1.4, maxBonus: 0.60, stat: 'circuit',  desc: 'Up to +60% Axiom Circuit Grid power at 1.4 flow.' },
  { id: 'aegis_sink',    icon: '🛡', name: 'Aegis Sink',    r: 1,  c: 11, ringRadius: 5, flowCap: 2.0, maxBonus: 0.30, stat: 'aegis',    desc: 'Up to +30% All-Enemy Mitigation (35% cap) & -15% Reflect/Drain Ward (22.5% cap) at 2.0 flow (Sink Effect capped at 1.5x; 70% Mit / 85% Ward global caps).' },
  { id: 'bounty_sink',   icon: '☰', name: 'Bounty Sink',   r: 11, c: 1,  ringRadius: 5, flowCap: 2.0, maxBonus: 1.00, stat: 'row',      desc: 'Up to +100% Row-Clear Cache strength at 2.0 flow (scales Aether/Dust/Axiom Caches; Axiom capped at 4x).' },
  { id: 'armament_sink', icon: '⚒', name: 'Armament Sink', r: 0,  c: 3,  ringRadius: 6, flowCap: 2.8, maxBonus: 1.20, stat: 'armament', desc: 'Up to +120% Armament ATK & HP effectiveness at 2.8 flow.' },
  { id: 'ascendant_sink',icon: '♛', name: 'Ascendant Sink',r: 12, c: 9,  ringRadius: 6, flowCap: 2.8, maxBonus: 1.00, stat: 'all',      desc: 'Up to +100% Forge, Construct ATK/HP, Axiom Shards & Void Dust at 2.8 flow.' },
];

// Strictly Directional Pipes (explicit inPorts -> outPorts at rotation 0°; rotated CW 90° by R)
// Default routing includes both handedness/split+merge; special pipes have asymmetric orientations & distinct effects!
export const U4_MANIFOLD_PIPES = {
  // Default routing (x1.00; both handedness & split/merge orientations included)
  straight:       { id: 'straight',       name: 'Straight Pipe',       short: 'ST', cat: 'routing',     ports: [1, 0, 1, 0], inPorts: [0],    outPorts: [2],       mult: 1.00, color: '#64748b', desc: 'Directed N→S straight conduit (100% flow, rotates CW 90°).' },
  elbow_ccw:      { id: 'elbow_ccw',      name: 'Left Elbow',          short: 'EL', cat: 'routing',     ports: [1, 1, 0, 0], inPorts: [0],    outPorts: [1],       mult: 1.00, color: '#64748b', desc: 'Directed CCW bend (N→E at 0°, 100% flow).' },
  elbow_cw:       { id: 'elbow_cw',       name: 'Right Elbow',         short: 'ER', cat: 'routing',     ports: [1, 0, 0, 1], inPorts: [0],    outPorts: [3],       mult: 1.00, color: '#64748b', desc: 'Directed CW bend (N→W at 0°, 100% flow).' },
  t_split:        { id: 't_split',        name: 'T-Splitter',          short: 'TS', cat: 'routing',     ports: [1, 1, 0, 1], inPorts: [0],    outPorts: [1, 3],    mult: 1.00, color: '#475569', desc: 'Directed 1→2 splitter (N→E,W at 0°); splits flow 50%/50% across both out-ports (open out-ports leak).' },
  t_merge:        { id: 't_merge',        name: 'T-Merger',            short: 'TM', cat: 'routing',     ports: [0, 1, 1, 1], inPorts: [1, 3], outPorts: [2],       mult: 1.00, color: '#475569', desc: 'Directed 2→1 merger (E,W→S at 0°); sums both incoming streams into 1 exit.' },
  cross_split:    { id: 'cross_split',    name: 'Cross Splitter',      short: 'CS', cat: 'routing',     ports: [1, 1, 1, 1], inPorts: [0],    outPorts: [1, 2, 3], mult: 1.00, color: '#475569', desc: 'Directed 1→3 splitter (N→E,S,W at 0°); splits flow 1/3 per out-port (open out-ports leak).' },
  cross_merge:    { id: 'cross_merge',    name: 'Cross Merger',        short: 'CM', cat: 'routing',     ports: [1, 1, 1, 1], inPorts: [0, 3], outPorts: [1, 2],    mult: 1.00, color: '#475569', desc: 'Directed 2→2 mixer (N,W→E,S at 0°); sums inputs and splits 50%/50% across both out-ports.' },

  // Vanilla multipliers (gentle compounding rewards dense 80%+ board packing without runaway!)
  amp_straight:   { id: 'amp_straight',   name: 'Amplifier Straight',  short: 'AS', cat: 'multiplier',  ports: [1, 0, 1, 0], inPorts: [0],    outPorts: [2],       mult: 1.05, color: '#38bdf8', desc: 'Directed N→S straight: multiplies flow by 1.05x.' },
  prism_elbow:    { id: 'prism_elbow',    name: 'Prism Elbow (CCW)',   short: 'PE', cat: 'multiplier',  ports: [1, 1, 0, 0], inPorts: [0],    outPorts: [1],       mult: 1.06, color: '#0ea5e9', desc: 'Directed CCW bend (N→E at 0°): multiplies corner flow by 1.06x.' },
  booster_t:      { id: 'booster_t',      name: 'Booster T-Split',     short: 'BT', cat: 'multiplier',  ports: [1, 1, 0, 1], inPorts: [0],    outPorts: [1, 3],    mult: 1.15, color: '#0284c7', desc: 'Directed 1→2 Splitter T (N→E,W at 0°): multiplies flow by 1.15x before splitting 50%/50%.' },
  overdrive_cross:{ id: 'overdrive_cross',name: 'Overdrive Cross',     short: 'OC', cat: 'multiplier',  ports: [1, 1, 1, 1], inPorts: [0, 3], outPorts: [1, 2],    mult: 1.22, color: '#2563eb', desc: 'Directed 2→2 Mixer Cross (N,W→E,S at 0°): multiplies combined flow by 1.22x before splitting 50%/50%.' },

  // Conditional pipes (asymmetric orientations rewarding tailored routing!)
  corner_turbine: { id: 'corner_turbine', name: 'Corner Turbine (CW)', short: 'CT', cat: 'conditional', ports: [1, 0, 0, 1], inPorts: [0],    outPorts: [3],       mult: 1.10, baseMult: 1.02, color: '#fb923c', desc: 'Directed CW bend (N→W at 0°): 1.10x flow if fed by a Straight pipe, else 1.02x.' },
  momentum_tube:  { id: 'momentum_tube',  name: 'Momentum Tube',       short: 'MT', cat: 'conditional', ports: [1, 0, 1, 0], inPorts: [0],    outPorts: [2],       mult: 1.12, baseMult: 1.00, color: '#f59e0b', desc: 'Directed N→S straight: +3% per consecutive Straight pipe immediately upstream (up to 1.12x).' },
  wall_hugger:    { id: 'wall_hugger',    name: 'Wall-Hugger T',       short: 'WH', cat: 'conditional', ports: [1, 1, 0, 1], inPorts: [0, 3], outPorts: [1],       mult: 1.18, baseMult: 1.03, color: '#f97316', desc: 'Directed Side-Merge T (N,W→E at 0°): 1.18x flow if orthogonally adjacent to >= 1 Wall pillar or rim, else 1.03x.' },
  merge_condenser:{ id: 'merge_condenser',name: 'Merge Condenser',     short: 'MC', cat: 'conditional', ports: [0, 1, 1, 1], inPorts: [1, 3], outPorts: [2],       mult: 1.25, baseMult: 1.00, color: '#eab308', desc: 'Directed 2→1 Merger T (E,W→S at 0°): 1.25x combined flow when >= 2 inputs carry flow, else 1.00x.' },
  open_air_relay: { id: 'open_air_relay', name: 'Open-Air Cross',      short: 'OA', cat: 'conditional', ports: [1, 1, 1, 1], inPorts: [0],    outPorts: [1, 2, 3], mult: 1.20, baseMult: 1.04, color: '#84cc16', desc: 'Directed 1→3 Splitter Cross (N→E,S,W at 0°): 1.20x flow if >= 2 playable diagonal neighbors are empty, else 1.04x.' },

  // Aura & Bridge pipes
  resonance_node: { id: 'resonance_node', name: 'Resonance Node',      short: 'RN', cat: 'aura',        ports: [0, 0, 0, 0], inPorts: [],     outPorts: [],        mult: 1.00, auraBonus: 0.06, color: '#a855f7', desc: 'Aura tile (no flow): grants +6% flow multiplier to all orthogonally adjacent pipes.' },
  diagonal_harm:  { id: 'diagonal_harm',  name: 'Diagonal Harmonizer', short: 'DH', cat: 'aura',        ports: [0, 0, 0, 0], inPorts: [],     outPorts: [],        mult: 1.00, auraBonus: 0.05, color: '#d946ef', desc: 'Aura tile (no flow): grants +5% flow multiplier to all 4 diagonally adjacent pipes.' },
  dual_bridge:    { id: 'dual_bridge',    name: 'Dual-Bridge Overpass',short: 'DB', cat: 'bridge',      ports: [1, 1, 1, 1], inPorts: [0, 3], outPorts: [2, 1],    streams: [[0, 2], [3, 1]], mult: 1.08, color: '#14b8a6', desc: 'Two independent directed streams (N→S & W→E at 0°, rotated CW 90°), granting 1.08x to each stream without mixing.' },
};

// ============================================================================
// 11. MINIGAME 2: THE TESSELLATION VAULT (POLYOMINO PACKING & EDGE SYNERGIES)
// ============================================================================

// Chamfered octagonal chambers: 5x5-4=21, 6x6-4=32, 7x7-4=45, 8x8-4=60 cells
export const U4_VAULT_STAGES = [
  {
    stage: 1, dim: 5, cells: 21, unlockZone: 10, costEssence: 0,
    sockets: [
      { r: 2, c: 2, type: 'solar' },
      { r: 1, c: 2, type: 'bridge' },
    ],
    desc: '5x5 chamfered chamber (21 cells, 2 Floor Sockets). Unlocks at Zone 10.',
  },
  {
    stage: 2, dim: 6, cells: 32, unlockZone: 50, costEssence: 250,
    sockets: [
      { r: 2, c: 2, type: 'solar' },
      { r: 3, c: 3, type: 'solar' },
      { r: 1, c: 3, type: 'bridge' },
      { r: 4, c: 2, type: 'crown' },
    ],
    desc: '6x6 chamfered chamber (32 cells, 4 Floor Sockets). Requires Zone 50 & 250 Vault Essence.',
  },
  {
    stage: 3, dim: 7, cells: 45, unlockZone: 110, costEssence: 1500,
    sockets: [
      { r: 3, c: 3, type: 'crown' },
      { r: 1, c: 3, type: 'solar' },
      { r: 5, c: 3, type: 'solar' },
      { r: 3, c: 1, type: 'bridge' },
      { r: 3, c: 5, type: 'bridge' },
      { r: 2, c: 4, type: 'solar' },
    ],
    desc: '7x7 chamfered chamber (45 cells, 6 Floor Sockets). Requires Zone 110 & 1,500 Vault Essence.',
  },
  {
    stage: 4, dim: 8, cells: 60, unlockZone: 170, costEssence: 8000,
    sockets: [
      { r: 3, c: 3, type: 'crown' },
      { r: 4, c: 4, type: 'crown' },
      { r: 1, c: 3, type: 'solar' },
      { r: 6, c: 4, type: 'solar' },
      { r: 3, c: 1, type: 'bridge' },
      { r: 4, c: 6, type: 'bridge' },
      { r: 2, c: 5, type: 'solar' },
      { r: 5, c: 2, type: 'bridge' },
    ],
    desc: '8x8 chamfered chamber (60 cells, 8 Floor Sockets). Requires Zone 170 & 8,000 Vault Essence.',
  },
];

// 18 Deterministic Polyomino Plates (rotation-only: 0/90/180/270 deg; more plates than fit -> real subset + packing puzzle!)
export const U4_VAULT_PLATES = [
  { id: 'bar_a',      name: 'Obsidian Bar',     kind: 'bar',       cells: [[0,0],[0,1],[0,2]],                 baseScore: 6,  unlockZone: 10,  color: '#38bdf8', desc: '1x3 Bar: +25% per Vault wall edge it sits flush against.' },
  { id: 'core_a',     name: 'Solar Core',       kind: 'core',      cells: [[0,0],[0,1],[1,0],[1,1]],           baseScore: 8,  unlockZone: 10,  color: '#f59e0b', desc: '2x2 Core: +60% if covering at least 1 Floor Socket.' },
  { id: 'crook_l1',   name: 'Axiom Crook L',    kind: 'crook_l',   cells: [[0,0],[1,0],[2,0],[2,1]],           baseScore: 8,  unlockZone: 10,  color: '#22c55e', desc: 'L-4 Crook: +40% per distinct plate nestled in its inner nook.' },
  { id: 'crook_j1',   name: 'Axiom Crook J',    kind: 'crook_j',   cells: [[0,1],[1,1],[2,1],[2,0]],           baseScore: 8,  unlockZone: 15,  color: '#10b981', desc: 'J-4 Crook: +40% per distinct plate nestled in its inner nook.' },
  { id: 'wedge_t1',   name: 'Theorem Wedge',    kind: 'wedge',     cells: [[0,0],[0,1],[0,2],[1,1]],           baseScore: 9,  unlockZone: 20,  color: '#a855f7', desc: 'T-4 Wedge: +30% per distinct neighboring plate touching any side.' },
  { id: 'zigzag_s1',  name: 'Flux Zigzag S',    kind: 'zigzag',    cells: [[0,1],[0,2],[1,0],[1,1]],           baseScore: 9,  unlockZone: 30,  color: '#ec4899', desc: 'S-4 Zigzag: +25% per distinct neighboring plate.' },
  { id: 'zigzag_z1',  name: 'Flux Zigzag Z',    kind: 'zigzag',    cells: [[0,0],[0,1],[1,1],[1,2]],           baseScore: 9,  unlockZone: 40,  color: '#f43f5e', desc: 'Z-4 Zigzag: +25% per distinct neighboring plate.' },
  { id: 'bar_b',      name: 'Prism Bar',        kind: 'bar',       cells: [[0,0],[0,1],[0,2]],                 baseScore: 7,  unlockZone: 50,  color: '#0ea5e9', desc: '1x3 Bar: +25% per Vault wall edge it sits flush against.' },
  { id: 'cradle_u1',  name: 'Citadel Cradle',   kind: 'cradle',    cells: [[0,0],[0,2],[1,0],[1,1],[1,2]],     baseScore: 13, unlockZone: 60,  color: '#eab308', desc: 'U-5 Cradle: +90% if another plate occupies its inner pocket cell.' },
  { id: 'cross_p1',   name: 'Harmonic Cross',   kind: 'cross',     cells: [[0,1],[1,0],[1,1],[1,2],[2,1]],     baseScore: 14, unlockZone: 75,  color: '#8b5cf6', desc: '+-5 Cross: grants +30% aura to every plate sharing >= 2 edges with it.' },
  { id: 'core_b',     name: 'Aether Core',      kind: 'core',      cells: [[0,0],[0,1],[1,0],[1,1]],           baseScore: 10, unlockZone: 90,  color: '#fb923c', desc: '2x2 Core: +60% if covering at least 1 Floor Socket.' },
  { id: 'stair_w1',   name: 'Vault Staircase',  kind: 'staircase', cells: [[0,0],[1,0],[1,1],[2,1],[2,2]],     baseScore: 13, unlockZone: 110, color: '#14b8a6', desc: 'W-5 Staircase: +20% per adjacent Socket or Vault wall edge (max 6 hits / +120%).' },
  { id: 'wedge_t2',   name: 'Crown Wedge',      kind: 'wedge',     cells: [[0,0],[0,1],[0,2],[1,1]],           baseScore: 11, unlockZone: 125, color: '#c084fc', desc: 'T-4 Wedge: +30% per distinct neighboring plate touching any side.' },
  { id: 'crook_l2',   name: 'Bastion Crook L',  kind: 'crook_l',   cells: [[0,0],[1,0],[2,0],[2,1]],           baseScore: 11, unlockZone: 140, color: '#4ade80', desc: 'L-4 Crook: +40% per distinct plate nestled in its inner nook.' },
  { id: 'cradle_u2',  name: 'Sovereign Cradle', kind: 'cradle',    cells: [[0,0],[0,2],[1,0],[1,1],[1,2]],     baseScore: 15, unlockZone: 160, color: '#facc15', desc: 'U-5 Cradle: +90% if another plate occupies its inner pocket cell.' },
  { id: 'cross_p2',   name: 'Apex Cross',       kind: 'cross',     cells: [[0,1],[1,0],[1,1],[1,2],[2,1]],     baseScore: 16, unlockZone: 180, color: '#a78bfa', desc: '+-5 Cross: grants +30% aura to every plate sharing >= 2 edges with it.' },
  { id: 'stair_w2',   name: 'Grand Staircase',  kind: 'staircase', cells: [[0,0],[1,0],[1,1],[2,1],[2,2]],     baseScore: 16, unlockZone: 200, color: '#2dd4bf', desc: 'W-5 Staircase: +20% per adjacent Socket or Vault wall edge (max 6 hits / +120%).' },
  { id: 'zigzag_s2',  name: 'Axiom Weave',      kind: 'zigzag',    cells: [[0,1],[0,2],[1,0],[1,1]],           baseScore: 12, unlockZone: 220, color: '#fb7185', desc: 'S-4 Zigzag: +25% per distinct neighboring plate.' },
];

export const U4_VAULT_BLESSINGS = [
  { id: 'vb_atk',    name: 'Vault Edge',      baseCost: 60,  costScale: 1.46, perLv: 0.16, stat: 'atk',    desc: '+16% Construct ATK per level (level cap scales with Highest Zone).' },
  { id: 'vb_hp',     name: 'Vault Bulwark',   baseCost: 60,  costScale: 1.46, perLv: 0.16, stat: 'hp',     desc: '+16% Construct HP per level (level cap scales with Highest Zone).' },
  { id: 'vb_forge',  name: 'Vault Kiln',      baseCost: 55,  costScale: 1.44, perLv: 0.20, stat: 'forge',  desc: '+20% Aether Forge output per level (level cap scales with Highest Zone).' },
  { id: 'vb_shards', name: 'Vault Mint',      baseCost: 90,  costScale: 1.50, perLv: 0.10, stat: 'shards', desc: '+10% Axiom Shards per level (level cap scales with Highest Zone).' },
  { id: 'vb_dust',   name: 'Vault Siphon',    baseCost: 65,  costScale: 1.46, perLv: 0.18, stat: 'dust',   desc: '+18% Void Dust drops per level (level cap scales with Highest Zone).' },
  { id: 'vb_row',    name: 'Vault Bounty',    baseCost: 80,  costScale: 1.48, perLv: 0.06, stat: 'row',    desc: '+6% Row-Clear Cache strength per level (scales Caches; Axiom capped at 4x; cap scales with Highest Zone).' },
];
