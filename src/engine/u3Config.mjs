/**
 * The Sovereign Expanse (Phases XIX–XXVI, Zones 1–300) central balance & progression configuration.
 * Pure, deterministic, DOM-free single-source constants shared by engine, UI tooltips, and Codex.
 */

export const U3_PHASES = [
  { phase: 19, roman: 'XIX',   name: 'Sovereign Awakening',  minZone: 1,   maxZone: 30 },
  { phase: 20, roman: 'XX',    name: 'The Prism Conduit',    minZone: 31,  maxZone: 65 },
  { phase: 21, roman: 'XXI',   name: 'The Stellar Astrolabe', minZone: 66, maxZone: 105 },
  { phase: 22, roman: 'XXII',  name: 'Harmonic Convergence', minZone: 106, maxZone: 150 },
  { phase: 23, roman: 'XXIII', name: 'Celestial Crucible',   minZone: 151, maxZone: 195 },
  { phase: 24, roman: 'XXIV',  name: 'Sovereign Dominion',   minZone: 196, maxZone: 240 },
  { phase: 25, roman: 'XXV',   name: 'Astral Zenith',        minZone: 241, maxZone: 275 },
  { phase: 26, roman: 'XXVI',  name: 'The Sovereign Crown',  minZone: 276, maxZone: 300 },
];

export const U3_BALANCE = {
  entryZone: 200, // Shattered Continuum Zone 200 cleared
  maxZone: 300,
  cellsPerZone: 20,
  baseClickAether: 5,

  // Per-zone banked Sovereign Echoes: deltaEcho = floor(echoBase * echoZoneGrowth^(z - echoStartZone) * liveEchoMult)
  // r = 1.08 keeps final zone ~7.4% of run yield, eliminating last-zone Harvest swap exploits.
  echoStartZone: 15,
  echoBase: 10,
  echoZoneGrowth: 1.08,

  // Overkill & Zone-Skip bounds
  overkillBaseCells: 1,
  overkillMaxCells: 20,
  multiZoneOverkillMax: 5,

  // Continuous Thermal Polarity (-18 Cryo .. -3 | -2..+2 Temperate | +3..+18 Pyro; Meltdown >= +19, or >= +22 Warden Lv.20)
  thermalMin: -18,
  thermalMax: 18,
  meltdownThreshold: 19,
  wardenMeltdownThreshold: 22,
  // Pyro (+3..+18 / +21): Push specialist (+85% ATK, +40% AtkSpd, +35% Super-Boss dmg, +3 Overkill; -45% Echoes, -25% Dust)
  pyroAtkMax: 0.85,
  pyroSpeedMax: 0.40,
  pyroSuperBossMax: 0.35,
  pyroOverkillPer6Deg: 1,
  pyroEchoPenaltyMax: 0.45,
  pyroDustPenaltyMax: 0.25,
  // Temperate (|H| <= 2, peaking at H = 0): Echo Harvest specialist (+65% Echoes, +25% ATK/HP, +20% Forge/Dust)
  tempEchoMax: 0.65,
  tempCombatMax: 0.25,
  tempForgeDustMax: 0.20,
  // Cryo (-3..-18): Idle / Farm specialist (+85% Forge & Dust, +65% Warden XP, +55% HP; -20% ATK, 0% Echo bonus)
  cryoForgeMax: 0.85,
  cryoDustMax: 0.85,
  cryoWardenXpMax: 0.65,
  cryoHpMax: 0.55,
  cryoAtkPenaltyMax: 0.20,
  meltdownPenalty: 0.50,        // 0.50x Forge & Construct Power during Meltdown

  // Hard cap on total minigame speed across all perks/traits (<= 1.25x, zero heat coupling!)
  minigameSpeedCap: 1.25,

  // Minigame unlock zones
  conduitUnlockZone: 30,
  astrolabeUnlockZone: 65,

  // Constructs
  constructBaseCostAether: 2500,
  constructCostScale: 1.72,
  constructBaseAtk: 6.0,
  constructBaseHp: 45.0,
  constructSynergyPerUnit: 0.025,
  constructLateStart: 50,
  constructLateScale: 1.045,

  // 8 Phase Walls (Z1-30, Z31-65, Z66-105, Z106-150, Z151-195, Z196-240, Z241-275, Z276-300)
  enemyHpBase: 180,
  enemyHpZoneGrowth: 1.60,
  enemyAtkHpRatio: 0.0045,
  bossHpMult: 3.5,
  bossAtkMult: 1.7,
  superBossHpMult: 6.5,
  superBossAtkMult: 2.2,

  walls: [
    { id: 1, start: 1,   width: 30, extra: 1.15,  floor: 1.04, breakStep: 0.006, perkId: 'wall_breaker_1' },
    { id: 2, start: 31,  width: 35, extra: 3.92,  floor: 1.55, breakStep: 0.115, perkId: 'wall_breaker_1' },
    { id: 3, start: 66,  width: 40, extra: 3.48,  floor: 1.52, breakStep: 0.130, perkId: 'wall_breaker_2' },
    { id: 4, start: 106, width: 45, extra: 3.95,  floor: 1.66, breakStep: 0.145, perkId: 'wall_breaker_2' },
    { id: 5, start: 151, width: 45, extra: 4.32,  floor: 1.76, breakStep: 0.172, perkId: 'wall_breaker_3' },
    { id: 6, start: 196, width: 45, extra: 6.70,  floor: 2.41, breakStep: 0.215, perkId: 'wall_breaker_3' },
    { id: 7, start: 241, width: 35, extra: 6.95,  floor: 2.47, breakStep: 0.265, perkId: 'wall_breaker_4' },
    { id: 8, start: 276, width: 25, extra: 12.75, floor: 3.76, breakStep: 0.410, perkId: 'wall_breaker_4' },
  ],

  // Overdrive
  overdriveMult: 3.5,
  baseOverdriveCap: 600,
  baseOverdriveGenPerSec: 0.08,

  // Sovereign Warden (permanent XP-leveling commander)
  wardenXpBase: 12,
  wardenXpZoneGrowth: 1.11,
  wardenLevelBaseXp: 1000,
  wardenLevelXpScale: 2.85,
  wardenPowerPerLevel: 1.32,
};

export const U3_TIERS = [
  { id: 0,  short: 'S1',  name: 'Sovereign Spark',    baseCost: 10,    costScale: 1.38, baseProd: 1.0,   unlockZone: 0,   milestoneStep: 10, milestoneMult: 1.50, desc: 'Condenses raw Sovereign Aether from the Expanse.' },
  { id: 1,  short: 'S2',  name: 'Harmonic Thread',    baseCost: 1200,  costScale: 1.62, baseProd: 0.035, unlockZone: 5,   milestoneStep: 10, milestoneMult: 1.50, desc: 'Spins Sovereign Sparks along resonant filaments.' },
  { id: 2,  short: 'S3',  name: 'Prism Loom',         baseCost: 5e5,   costScale: 1.88, baseProd: 0.022, unlockZone: 15,  milestoneStep: 10, milestoneMult: 1.50, desc: 'Weaves Harmonic Threads into refracted currents.' },
  { id: 3,  short: 'S4',  name: 'Expanse Dynamo',     baseCost: 2e9,   costScale: 2.15, baseProd: 0.016, unlockZone: 30,  milestoneStep: 10, milestoneMult: 1.50, desc: 'Accelerates Prism Looms with conduit harmonics.' },
  { id: 4,  short: 'S5',  name: 'Aether Turbine',     baseCost: 5e13,  costScale: 2.42, baseProd: 0.014, unlockZone: 50,  milestoneStep: 10, milestoneMult: 1.50, desc: 'Channels orbital torque into Expanse Dynamos.' },
  { id: 5,  short: 'S6',  name: 'Orbital Foundry',    baseCost: 1e19,  costScale: 2.70, baseProd: 0.012, unlockZone: 70,  milestoneStep: 10, milestoneMult: 1.50, desc: 'Forges Aether Turbines inside stellar gravity wells.' },
  { id: 6,  short: 'S7',  name: 'Syzygy Reactor',     baseCost: 2e25,  costScale: 2.98, baseProd: 0.011, unlockZone: 95,  milestoneStep: 10, milestoneMult: 1.50, desc: 'Harvests aligned orbital pulses to build Orbital Foundries.' },
  { id: 7,  short: 'S8',  name: 'Echo Crucible',      baseCost: 5e32,  costScale: 3.25, baseProd: 0.010, unlockZone: 120, milestoneStep: 10, milestoneMult: 1.50, desc: 'Tempers Syzygy Reactors with banked Sovereign Echoes.' },
  { id: 8,  short: 'S9',  name: 'Dominion Spire',     baseCost: 1e41,  costScale: 3.55, baseProd: 0.009, unlockZone: 150, milestoneStep: 10, milestoneMult: 1.50, desc: 'Projects Echo Crucibles across high-zone sectors.' },
  { id: 9,  short: 'S10', name: 'Celestial Kiln',     baseCost: 2e50,  costScale: 3.85, baseProd: 0.008, unlockZone: 175, milestoneStep: 10, milestoneMult: 1.50, desc: 'Smelts Dominion Spires under pure solar pressure.' },
  { id: 10, short: 'S11', name: 'Zenith Lattice',     baseCost: 5e60,  costScale: 4.15, baseProd: 0.007, unlockZone: 200, milestoneStep: 10, milestoneMult: 1.50, desc: 'Interlocks Celestial Kilns across dimensional planes.' },
  { id: 11, short: 'S12', name: 'Crown Conduit',      baseCost: 1e72,  costScale: 4.45, baseProd: 0.006, unlockZone: 225, milestoneStep: 10, milestoneMult: 1.50, desc: 'Binds Zenith Lattices with crowned harmonic relays.' },
  { id: 12, short: 'S13', name: 'Sovereign Engine',   baseCost: 2e85,  costScale: 4.75, baseProd: 0.005, unlockZone: 250, milestoneStep: 10, milestoneMult: 1.50, desc: 'Synthesizes Crown Conduits at relativistic cadence.' },
  { id: 13, short: 'S14', name: 'Eternity Throne',    baseCost: 5e99,  costScale: 5.05, baseProd: 0.004, unlockZone: 275, milestoneStep: 10, milestoneMult: 1.50, desc: 'The apex Sovereign Forge conduit. Sustains the Crown of the Expanse.' },
];

// 6 Boss Archetypes (gcd(6, 5) = 1, gcd(6, 25) = 1 -> cycles evenly across all milestone & Super-Boss zones!)
export const U3_BOSS_ARCHETYPES = [
  { id: 'juggernaut', zoneMod: 0, name: 'Juggernaut', color: '#f59e0b', hpMult: 1.45, atkMult: 0.85, regenPct: 0,     thornsPct: 0,    shieldPct: 0,    xpMult: 1.0, desc: 'Colossal hull (+45% HP, -15% ATK). Rewards high burst Attack and Armor Shred.' },
  { id: 'striker',    zoneMod: 1, name: 'Striker',    color: '#ef4444', hpMult: 0.85, atkMult: 1.45, regenPct: 0,     thornsPct: 0,    shieldPct: 0,    xpMult: 1.0, desc: 'Lethal precision (-15% HP, +45% ATK). Rewards Bastion defense and Cryo armor.' },
  { id: 'weaver',     zoneMod: 2, name: 'Weaver',     color: '#10b981', hpMult: 1.05, atkMult: 1.00, regenPct: 0.035, thornsPct: 0,    shieldPct: 0,    xpMult: 1.15, desc: 'Regenerates 3.5% Max HP/sec. Rewards sustained DPS and Pyro burst.' },
  { id: 'aegis',      zoneMod: 3, name: 'Aegis',      color: '#38bdf8', hpMult: 1.15, atkMult: 0.95, regenPct: 0,     thornsPct: 0,    shieldPct: 0.25, xpMult: 1.1, desc: '25% damage-reducing barrier. Rewards Armor Shred and Capacitor charges.' },
  { id: 'disruptor',  zoneMod: 4, name: 'Disruptor',  color: '#a855f7', hpMult: 1.00, atkMult: 1.10, regenPct: 0,     thornsPct: 0.12, shieldPct: 0,    xpMult: 1.25, desc: 'Reflects 12% of incoming hit damage back onto Constructs. Grants +25% Warden XP.' },
  { id: 'berserker',  zoneMod: 5, name: 'Berserker',  color: '#fb7185', hpMult: 0.95, atkMult: 1.20, regenPct: 0,     thornsPct: 0,    shieldPct: 0,    enragePerHit: 0.06, xpMult: 1.35, desc: 'Gains +6% ATK per hit exchanged. Grants +35% Warden XP.' },
];

// 12 Named Super-Bosses at every 25 zones (Z25..Z300)
export const U3_SUPER_BOSSES = [
  { zone: 25,  id: 'sb_025', name: 'Vaelor, The Gatekeeper',      hpMult: 1.20, atkMult: 1.15, regenPct: 0.015, shieldPct: 0.10, unlockId: 'conduit_prep',      desc: 'Zone 25 Super-Boss: fortified barrier (10% shield, 1.5% HP/sec regen).', rewardDesc: 'Unlocks Tier-1 Sovereign Perks & +20% permanent Sovereign Echoes.' },
  { zone: 50,  id: 'sb_050', name: 'Kaelith, Prism Sovereign',    hpMult: 1.25, atkMult: 1.20, regenPct: 0.020, shieldPct: 0.15, unlockId: 'conduit_5x4',       desc: 'Zone 50 Super-Boss: prismatic barrier (15% shield, 2.0% HP/sec regen).', rewardDesc: 'Expands Prism Conduit chamber to 5×4 & unlocks Matrix V (5×5) perk.' },
  { zone: 75,  id: 'sb_075', name: 'Orryx, Astrolabe Warden',     hpMult: 1.30, atkMult: 1.25, regenPct: 0.020, thornsPct: 0.08, unlockId: 'astrolabe_ring_4',  desc: 'Zone 75 Super-Boss: reflective orbital plating (8% thorns, 2.0% HP/sec regen).', rewardDesc: 'Unlocks Astrolabe Ring 4 & permanent 1.5× Construct Power.' },
  { zone: 100, id: 'sb_100', name: 'Seraphis, The Centurion',     hpMult: 1.35, atkMult: 1.30, regenPct: 0.025, shieldPct: 0.20, unlockId: 'multi_overkill_1',  desc: 'Zone 100 Super-Boss: sovereign phalanx (20% shield, 2.5% HP/sec regen).', rewardDesc: 'Unlocks Multi-Zone Overkill & Matrix VI (6×6) perk.' },
  { zone: 125, id: 'sb_125', name: 'Nyxara, Harmonic Eclipse',    hpMult: 1.40, atkMult: 1.35, regenPct: 0.025, thornsPct: 0.10, unlockId: 'conduit_6x4',       desc: 'Zone 125 Super-Boss: harmonic feedback shell (10% thorns, 2.5% HP/sec regen).', rewardDesc: 'Expands Prism Conduit chamber to 6×4 & boosts Echoes by +35%.' },
  { zone: 150, id: 'sb_150', name: 'Solarius, Crucible Monarch',  hpMult: 1.45, atkMult: 1.40, regenPct: 0.030, shieldPct: 0.22, unlockId: 'astrolabe_ring_5',  desc: 'Zone 150 Super-Boss: solar crucible mantle (22% shield, 3.0% HP/sec regen).', rewardDesc: 'Unlocks Astrolabe Ring 5 & permanent 2.0× Forge & Construct Power.' },
  { zone: 175, id: 'sb_175', name: 'Vorath, The Polarity Rend',   hpMult: 1.50, atkMult: 1.45, regenPct: 0.030, thornsPct: 0.12, unlockId: 'thermal_mastery',   desc: 'Zone 175 Super-Boss: polarity backlash armor (12% thorns, 3.0% HP/sec regen).', rewardDesc: 'Boosts Cryo/Pyro thermal polarity bonuses by +25% permanently.' },
  { zone: 200, id: 'sb_200', name: 'Aurelia, Dominion Empress',   hpMult: 1.55, atkMult: 1.50, regenPct: 0.035, shieldPct: 0.25, unlockId: 'conduit_6x5',       desc: 'Zone 200 Super-Boss: imperial aegis (25% shield, 3.5% HP/sec regen).', rewardDesc: 'Expands Prism Conduit to max 6×5 & unlocks Matrix VII (7×7) perk.' },
  { zone: 225, id: 'sb_225', name: 'Thalor, Zenith Architect',    hpMult: 1.60, atkMult: 1.55, regenPct: 0.035, thornsPct: 0.14, unlockId: 'astrolabe_ring_6',  desc: 'Zone 225 Super-Boss: zenith counter-lattice (14% thorns, 3.5% HP/sec regen).', rewardDesc: 'Unlocks Astrolabe Ring 6 (max) & permanent 2.5× Sovereign Echoes.' },
  { zone: 250, id: 'sb_250', name: 'Chronos-Vex, The Unbound',    hpMult: 1.65, atkMult: 1.60, regenPct: 0.040, shieldPct: 0.28, unlockId: 'apex_overkill',     desc: 'Zone 250 Super-Boss: temporal stasis ward (28% shield, 4.0% HP/sec regen).', rewardDesc: 'Adds +2 Multi-Zone Overkill cap & permanent 3.0× Construct Power.' },
  { zone: 275, id: 'sb_275', name: 'Elysia, Crown Sentinel',      hpMult: 1.75, atkMult: 1.70, regenPct: 0.045, thornsPct: 0.15, unlockId: 'crown_prelude',     desc: 'Zone 275 Super-Boss: crown retaliation ward (15% thorns, 4.5% HP/sec regen).', rewardDesc: 'Unlocks final Sovereign Crown Perks & 3.0× Echoes.' },
  { zone: 300, id: 'sb_300', name: 'The Sovereign Apex',          hpMult: 2.00, atkMult: 1.85, regenPct: 0.050, shieldPct: 0.30, unlockId: 'sovereign_victory', desc: 'Zone 300 Grand Super-Boss: apex sovereign ward (30% shield, 5.0% HP/sec regen).', rewardDesc: 'Conquers The Sovereign Expanse (Zone 300 Victory) & unlocks Endless Sovereign Mode!' },
];

// 16 Brand-New Complex Sovereign Circuit Nodes (single-source constants for engine + UI tooltips)
export const U3_GRID_NODES = {
  cryo_core: {
    id: 'cryo_core', name: 'Cryo Core', symbol: '❄', color: '#38bdf8',
    heat: -4, maxCopies: 4, unlockZone: 1,
    hpBonus: 0.40, dustBonus: 0.30,
    desc: 'Radiates -4 Heat (Cryo). Grants +40% Construct HP and +30% Sovereign Dust.',
  },
  pyro_furnace: {
    id: 'pyro_furnace', name: 'Pyro Furnace', symbol: '🔥', color: '#f97316',
    heat: 4, maxCopies: 4, unlockZone: 1,
    atkBonus: 0.55, forgeBonus: 0.50,
    desc: 'Generates +4 Heat (Pyro). Grants +55% Construct ATK and +50% Forge Output.',
  },
  thermal_valve: {
    id: 'thermal_valve', name: 'Thermal Valve', symbol: '⚖', color: '#14b8a6',
    heat: 0, maxCopies: 2, unlockZone: 10,
    heatDampen: 2, allBonus: 0.25,
    desc: 'Pulls Net Heat 2 degrees closer to 0 (preventing Meltdown) and grants +25% Forge, ATK, and HP.',
  },
  corner_anchor: {
    id: 'corner_anchor', name: 'Corner Anchor', symbol: '◰', color: '#eab308',
    heat: 1, maxCopies: 4, unlockZone: 5,
    cornerMult: 0.85, nonCornerMult: 0.15,
    desc: 'Grants +85% Forge & Construct Power when placed in a grid corner (+15% elsewhere). +1 Heat.',
  },
  perimeter_bastion: {
    id: 'perimeter_bastion', name: 'Perimeter Bastion', symbol: '⬚', color: '#60a5fa',
    heat: -1, maxCopies: 4, unlockZone: 12,
    edgeHpBonus: 0.70, interiorHpBonus: 0.20,
    desc: 'Grants +70% Construct HP & +30% Dust on outer border cells (+20% HP in interior). -1 Heat.',
  },
  center_nexus: {
    id: 'center_nexus', name: 'Center Nexus', symbol: '◎', color: '#c084fc',
    heat: 2, maxCopies: 1, unlockZone: 20,
    centerAmp: 0.45, nonCenterAmp: 0.15,
    desc: 'Amplifies all 8 surrounding neighbors by +45% when placed in the exact center (+15% elsewhere). +2 Heat.',
  },
  parity_lattice: {
    id: 'parity_lattice', name: 'Parity Lattice', symbol: '▦', color: '#2dd4bf',
    heat: 0, maxCopies: 4, unlockZone: 25,
    evenForge: 0.65, oddAtk: 0.65,
    desc: 'On even (row+col) cells: +65% Forge Output. On odd (row+col) cells: +65% Construct ATK. 0 Heat.',
  },
  void_monolith: {
    id: 'void_monolith', name: 'Void Monolith', symbol: '◆', color: '#a855f7',
    heat: 2, maxCopies: 2, unlockZone: 35,
    isolatedPower: 1.60, isolatedEcho: 0.45, crowdedPower: 0.20,
    desc: 'If all 4 orthogonal neighbors are empty: +160% Construct Power & +45% Echoes (+20% Power if crowded). +2 Heat.',
  },
  diagonal_prism: {
    id: 'diagonal_prism', name: 'Diagonal Prism', symbol: '✕', color: '#f472b6',
    heat: 1, maxCopies: 3, unlockZone: 45,
    diagAmp: 0.35,
    desc: 'Amplifies all 4 diagonal neighbors by +35% each. +1 Heat.',
  },
  axial_rail: {
    id: 'axial_rail', name: 'Axial Rail', symbol: '┼', color: '#fb923c',
    heat: 2, maxCopies: 2, unlockZone: 55,
    linePerNode: 0.18,
    desc: 'Grants +18% Construct ATK & Forge for every other occupied cell in its same row and column. +2 Heat.',
  },
  vector_beam: {
    id: 'vector_beam', name: 'Vector Beam', symbol: '⇒', color: '#facc15',
    heat: 1, maxCopies: 2, unlockZone: 70,
    rowRightAmp: 0.40,
    desc: 'Projects a beam rightward across its row, amplifying every node to its right by +40%. +1 Heat.',
  },
  harmonic_relay: {
    id: 'harmonic_relay', name: 'Harmonic Relay', symbol: '∿', color: '#34d399',
    heat: -1, maxCopies: 3, unlockZone: 85,
    orthoAmp: 0.30, wardenXpBonus: 0.25,
    desc: 'Amplifies 4 orthogonal neighbors by +30% and grants +25% Sovereign Warden XP. -1 Heat.',
  },
  echo_duplicator: {
    id: 'echo_duplicator', name: 'Echo Duplicator', symbol: '⧉', color: '#818cf8',
    heat: 1, maxCopies: 2, unlockZone: 105,
    copyFactor: 0.75,
    desc: 'Mirrors 75% of the strongest orthogonally adjacent node’s base bonuses. +1 Heat.',
  },
  polarity_inverter: {
    id: 'polarity_inverter', name: 'Polarity Inverter', symbol: '⇄', color: '#f43f5e',
    heat: 0, maxCopies: 2, unlockZone: 125,
    invertBonus: 0.35,
    desc: 'Inverts the Heat sign of all 4 orthogonal neighbors and grants +35% Forge & Construct Power. 0 Heat.',
  },
  echo_collector: {
    id: 'echo_collector', name: 'Echo Collector', symbol: '✦', color: '#fbbf24',
    heat: -2, maxCopies: 3, unlockZone: 150,
    echoBonus: 0.35, dustBonus: 0.45,
    desc: 'Grants +35% Sovereign Echoes on Zone Boss clears and +45% Sovereign Dust. -2 Heat.',
  },
  resonance_anchor: {
    id: 'resonance_anchor', name: 'Resonance Anchor', symbol: '❖', color: '#e879f9',
    heat: 3, maxCopies: 2, unlockZone: 185,
    distinctNodeBonus: 0.14,
    desc: 'Grants +14% multiplicative Forge, ATK, and HP for every distinct node type placed on the grid. +3 Heat.',
  },
};

export const U3_ARMAMENTS = [
  { id: 'edge',      name: 'Sovereign Edge',     symbol: '⚔', color: '#f59e0b', baseAether: 5e3,  aetherScale: 1.48, baseDust: 20, dustScale: 1.38, maxLevel: Infinity, desc: 'Multiplies Construct Attack by (1 + 0.22 × lv) × 1.07^lv.' },
  { id: 'aegis',     name: 'Sovereign Aegis',    symbol: '🛡', color: '#38bdf8', baseAether: 5e3,  aetherScale: 1.48, baseDust: 20, dustScale: 1.38, maxLevel: Infinity, desc: 'Multiplies Construct HP by (1 + 0.24 × lv) × 1.075^lv and grants up to 45% mitigation.' },
  { id: 'thrusters', name: 'Chrono Thrusters',   symbol: '⚡', color: '#a855f7', baseAether: 1.5e4, aetherScale: 1.55, baseDust: 35, dustScale: 1.40, maxLevel: 50,       desc: 'Boosts Attack Speed asymptotically (up to +180%) and grants +2% Crit Chance/lv (up to 60% for 2.5× hits).' },
  { id: 'siphon',    name: 'Dust Siphon',        symbol: '✦', color: '#10b981', baseAether: 1e4,  aetherScale: 1.52, baseDust: 25, dustScale: 1.42, maxLevel: Infinity, desc: 'Multiplies Sovereign Dust drops by 1.10^lv and adds Boss Armor Shred (+4% damage/hit, up to +48%).' },
  { id: 'capacitor', name: 'Echo Capacitor',     symbol: '◈', color: '#f472b6', baseAether: 2.5e4, aetherScale: 1.52, baseDust: 45, dustScale: 1.42, maxLevel: 80,       desc: 'Multiplies Sovereign Echoes by 1.035^lv and grants +1% Overkill splash carry per level.' },
];

export const U3_AUTO_ARMAMENT_MODES = {
  balanced: { id: 'balanced', label: 'Balanced', strategy: 'cheapest', armamentIds: ['edge', 'aegis', 'thrusters', 'siphon', 'capacitor'] },
  offense:  { id: 'offense',  label: 'Offense',  strategy: 'priority', armamentIds: ['edge', 'thrusters', 'siphon', 'capacitor'] },
  defense:  { id: 'defense',  label: 'Defense',  strategy: 'priority', armamentIds: ['aegis', 'siphon', 'capacitor'] },
  echo:     { id: 'echo',     label: 'Echo',     strategy: 'priority', armamentIds: ['capacitor', 'siphon', 'edge', 'aegis'] },
};

export const U3_CHASSIS = [
  { tier: 1, id: 'mk1', name: 'Mk.I Vanguard Frame',    unlockZone: 1,   costAether: 0,     atkMult: 1.0,  hpMult: 1.0,  overkillBonus: 0, echoMult: 1.00, desc: 'Standard Sovereign Construct hull.' },
  { tier: 2, id: 'mk2', name: 'Mk.II Harmonic Frame',   unlockZone: 25,  costAether: 1e10,  atkMult: 2.2,  hpMult: 2.2,  overkillBonus: 1, echoMult: 1.15, desc: '2.2× ATK & HP, +1 Overkill cell, and +15% Sovereign Echoes.' },
  { tier: 3, id: 'mk3', name: 'Mk.III Aegis Frame',     unlockZone: 75,  costAether: 1e24,  atkMult: 5.5,  hpMult: 6.5,  overkillBonus: 2, echoMult: 1.35, desc: '5.5× ATK, 6.5× HP, +2 Overkill cells, 2% HP regen/sec, and +35% Echoes.' },
  { tier: 4, id: 'mk4', name: 'Mk.IV Celestial Frame',  unlockZone: 140, costAether: 1e44,  atkMult: 16.0, hpMult: 18.0, overkillBonus: 3, echoMult: 1.65, desc: '16× ATK, 18× HP, +3 Overkill cells, +15% Armor Shred cap, and +65% Echoes.' },
  { tier: 5, id: 'mk5', name: 'Mk.V Sovereign Frame',   unlockZone: 210, costAether: 1e68,  atkMult: 50.0, hpMult: 55.0, overkillBonus: 5, echoMult: 2.10, desc: '50× ATK, 55× HP, +5 Overkill cells, +100% Crit Damage, and 2.1× Echoes.' },
];

export const U3_WARDEN_DISCIPLINES = [
  { id: 'executioner',  name: 'Executioner',  atkMult: 1.45, hpMult: 0.90, echoMult: 1.00, dustMult: 1.00, overkillBonus: 1, desc: '+45% Construct ATK, +1 Overkill cell, -10% Construct HP.' },
  { id: 'aegis_bearer', name: 'Aegis-Bearer', atkMult: 0.92, hpMult: 1.55, echoMult: 1.00, dustMult: 1.15, overkillBonus: 0, desc: '+55% Construct HP, +15% Sovereign Dust, -8% Construct ATK.' },
  { id: 'harvester',    name: 'Harvester',    atkMult: 0.95, hpMult: 0.95, echoMult: 1.25, dustMult: 1.40, overkillBonus: 0, desc: '+25% Sovereign Echoes & +40% Sovereign Dust, -5% ATK & HP.' },
];

export const U3_WARDEN_TRAITS = [
  { level: 5,  id: 'warden_l5',  title: 'Lv.5 — Tactical Eye',         desc: 'Permanent +35% Sovereign Dust & +1 Overkill cell.' },
  { level: 10, id: 'warden_l10', title: 'Lv.10 — Circuit Savant',      desc: 'Permanent +1 max copy of every Sovereign Circuit node.' },
  { level: 15, id: 'warden_l15', title: 'Lv.15 — Echo Resonance',      desc: 'Permanent 1.40× Sovereign Echoes & 1.50× Warden XP.' },
  { level: 20, id: 'warden_l20', title: 'Lv.20 — Thermal Mastery',     desc: 'Expands Sovereign Circuit Meltdown threshold from +19 to +22 Heat!' },
  { level: 25, id: 'warden_l25', title: 'Lv.25 — Harmonic Momentum',   desc: 'Permanent +10% Conduit & Astrolabe speed (subject to 1.25× total cap) & 2.0× Construct Power.' },
  { level: 30, id: 'warden_l30', title: 'Lv.30 — Overkill Cascade',    desc: 'Adds +2 Multi-Zone Overkill cap & 2.0× Sovereign Echoes.' },
  { level: 35, id: 'warden_l35', title: 'Lv.35 — Sovereign Bastion',   desc: 'Permanent 3.0× Forge & Construct Power and +10% damage mitigation.' },
  { level: 40, id: 'warden_l40', title: 'Lv.40 — Crown Ascendant',     desc: 'Permanent 4.0× Construct Power & 2.5× Sovereign Echoes.' },
];

// 36 Deep Exponential Sovereign Perks (1 SE -> 1e40+ SE) with varied unlockReq for progressive disclosure
export const U3_PERKS = [
  // Core Foundations (visible from start / early zones)
  { id: 'forge_power',       name: 'Sovereign Forge',         baseCost: 1,     costScale: 5.2,  maxLevel: 45, unlockReq: { type: 'always' },                          desc: '2.25× Sovereign Forge Output per level.' },
  { id: 'combat_power',      name: 'Sovereign Might',         baseCost: 1,     costScale: 5.3,  maxLevel: 55, unlockReq: { type: 'always' },                          desc: '2.20× Construct Attack & HP per level.' },
  { id: 'echo_amplifier',    name: 'Echo Amplifier',          baseCost: 2,     costScale: 5.8,  maxLevel: 45, unlockReq: { type: 'always' },                          desc: '1.38× banked Sovereign Echoes per level.' },
  { id: 'dust_harvester',    name: 'Dust Harvester',          baseCost: 2,     costScale: 5.2,  maxLevel: 40, unlockReq: { type: 'zone', value: 10 },                 desc: '1.75× Sovereign Dust drops per level.' },
  { id: 'overkill_surge',    name: 'Overkill Surge',          baseCost: 5,     costScale: 5.5,  maxLevel: 12, unlockReq: { type: 'zone', value: 15 },                 desc: '+1 Overkill cell per level & +8% splash carry.' },
  { id: 'auto_forge',        name: 'Auto-Forge & Constructs', baseCost: 8,     costScale: 1,    maxLevel: 1,  unlockReq: { type: 'zone', value: 15 }, isAutomation: true, desc: 'Automatically purchases Sovereign Forge Tiers and deploys Constructs.' },
  { id: 'warden_xp_boost',   name: 'Warden Mentorship',       baseCost: 10,    costScale: 4.5,  maxLevel: 25, unlockReq: { type: 'zone', value: 20 },                 desc: '+45% Sovereign Warden XP per level.' },
  { id: 'wall_breaker_1',    name: 'Expanse Breaker I',       baseCost: 15,    costScale: 4.9,  maxLevel: 25, unlockReq: { type: 'superBoss', value: 'sb_025' },      desc: 'Weakens Phases XIX–XX enemy walls (Z1–65) and grants 1.85× Construct Power per level.' },
  { id: 'auto_armaments',    name: 'Auto-Armaments',          baseCost: 25,    costScale: 1,    maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_025' }, isAutomation: true, desc: 'Automatically upgrades Sovereign Armaments using your chosen priority mode.' },
  { id: 'start_aether',      name: 'Sovereign Genesis',       baseCost: 40,    costScale: 6.0,  maxLevel: 15, unlockReq: { type: 'ascensions', value: 1 },            desc: 'Start every Ascension with 10^(4 + 2×lv) Sovereign Aether.' },

  // Prism Conduit Era (Z30–65)
  { id: 'conduit_efficiency', name: 'Prism Efficiency',       baseCost: 120,   costScale: 4.8,  maxLevel: 30, unlockReq: { type: 'conduitTier', value: 1 },           desc: '1.65× Prism Conduit Lumens output per level.' },
  { id: 'conduit_speed_1',    name: 'Prism Cadence',          baseCost: 400,   costScale: 8.0,  maxLevel: 5,  unlockReq: { type: 'conduitTier', value: 2 },           desc: '+3% Prism Conduit speed per level (subject to 1.25× total speed cap).' },
  { id: 'grid_expand_5',      name: 'Sovereign Matrix V (5×5)', baseCost: 600, costScale: 1,    maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_050' },      desc: 'Expands the Sovereign Circuit to 5×5 (25 cells).' },
  { id: 'auto_chassis',       name: 'Auto-Chassis',           baseCost: 1200,  costScale: 1,    maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_050' }, isAutomation: true, desc: 'Automatically upgrades Construct Chassis Evolutions as soon as affordable.' },
  { id: 'zone_skip_1',        name: 'Momentum Leap',          baseCost: 2500,  costScale: 12.0, maxLevel: 4,  unlockReq: { type: 'trial', value: 't_cold_iron' },     desc: 'Grants +1 bonus Zone Skip on one-shot Boss clears (up to 50% of Highest Zone) when not facing a Super-Boss.' },
  { id: 'auto_conduit',       name: 'Auto-Conduit Cores',     baseCost: 8000,  costScale: 1,    maxLevel: 1,  unlockReq: { type: 'conduitTier', value: 4 }, isAutomation: true, desc: 'Automatically purchases affordable Harmonic Core upgrades.' },

  // Stellar Astrolabe Era (Z66–105)
  { id: 'astrolabe_harmony',  name: 'Orbital Harmony',        baseCost: 2e4,   costScale: 5.0,  maxLevel: 30, unlockReq: { type: 'astrolabeCrown', value: 1 },        desc: '1.70× Stellar Astrolabe Harmonics output per level.' },
  { id: 'astrolabe_speed_1',  name: 'Orbital Cadence',        baseCost: 8e4,   costScale: 9.0,  maxLevel: 5,  unlockReq: { type: 'astrolabeCrown', value: 2 },        desc: '+3% Stellar Astrolabe speed per level (subject to 1.25× total speed cap).' },
  { id: 'wall_breaker_2',     name: 'Expanse Breaker II',     baseCost: 1.5e5, costScale: 5.4,  maxLevel: 25, unlockReq: { type: 'superBoss', value: 'sb_075' },      desc: 'Weakens Phases XXI–XXII enemy walls (Z66–150) and grants 2.10× Construct Power per level.' },
  { id: 'auto_loadout',       name: 'Auto-Loadout Swap',      baseCost: 5e5,   costScale: 1,    maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_075' }, isAutomation: true, desc: 'Automatically switches between Push, Farm, and Harvest Circuit Loadouts at configured zones.' },
  { id: 'multi_overkill',     name: 'Multi-Zone Overkill',    baseCost: 2e6,   costScale: 18.0, maxLevel: 4,  unlockReq: { type: 'superBoss', value: 'sb_100' },      desc: 'Allows Overkill splash to carry directly across consecutive Zones (+1 Zone/lv).' },
  { id: 'grid_expand_6',      name: 'Sovereign Matrix VI (6×6)', baseCost: 5e6, costScale: 1,   maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_100' },      desc: 'Expands the Sovereign Circuit to 6×6 (36 cells).' },

  // Harmonic Convergence & Celestial Crucible Era (Z106–195)
  { id: 'armament_mastery',   name: 'Armament Mastery',       baseCost: 2e7,   costScale: 7.5,  maxLevel: 12, unlockReq: { type: 'trial', value: 't_prism_trial' },   desc: 'Flattens Armament cost scaling & grants 1.45× Construct Power per level.' },
  { id: 'auto_astrolabe',     name: 'Auto-Astrolabe Crowns',  baseCost: 1e8,   costScale: 1,    maxLevel: 1,  unlockReq: { type: 'astrolabeCrown', value: 4 }, isAutomation: true, desc: 'Automatically purchases affordable Celestial Crown upgrades.' },
  { id: 'syzygy_amp',         name: 'Syzygy Resonance',       baseCost: 5e8,   costScale: 6.2,  maxLevel: 20, unlockReq: { type: 'superBoss', value: 'sb_125' },      desc: '+20% Astrolabe Syzygy/Trine alignment bonus & 1.50× Forge Output per level.' },
  { id: 'auto_perks',         name: 'Auto-Sovereign Perks',   baseCost: 3e9,   costScale: 1,    maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_150' }, isAutomation: true, desc: 'Automatically buys the cheapest Sovereign Perks below your configured % of Echoes.' },
  { id: 'wall_breaker_3',     name: 'Expanse Breaker III',    baseCost: 1e10,  costScale: 5.8,  maxLevel: 25, unlockReq: { type: 'superBoss', value: 'sb_150' },      desc: 'Weakens Phases XXIII–XXIV enemy walls (Z151–240) and grants 2.40× Construct Power per level.' },
  { id: 'thermal_amp',        name: 'Thermal Polarity Amp',   baseCost: 5e11,  costScale: 6.5,  maxLevel: 18, unlockReq: { type: 'superBoss', value: 'sb_175' },      desc: 'Increases Cryo & Pyro per-degree circuit scaling by +15% per level.' },
  { id: 'echo_singularity',   name: 'Echo Singularity',       baseCost: 2e13,  costScale: 7.0,  maxLevel: 20, unlockReq: { type: 'trial', value: 't_eclipse_run' },   desc: '1.55× banked Sovereign Echoes per level.' },

  // Sovereign Dominion, Astral Zenith & Crown Era (Z196–300)
  { id: 'grid_expand_7',      name: 'Sovereign Matrix VII (7×7)', baseCost: 1e15, costScale: 1, maxLevel: 1,  unlockReq: { type: 'superBoss', value: 'sb_200' },      desc: 'Expands the Sovereign Circuit to the Masterwork 7×7 (49 cells) matrix.' },
  { id: 'circuit_mastery',    name: 'Circuit Mastery',        baseCost: 5e16,  costScale: 7.5,  maxLevel: 20, unlockReq: { type: 'superBoss', value: 'sb_200' },      desc: '+15% global Sovereign Circuit node strength per level.' },
  { id: 'crown_harmony',      name: 'Crown Harmony',          baseCost: 1e19,  costScale: 8.0,  maxLevel: 20, unlockReq: { type: 'superBoss', value: 'sb_225' },      desc: '2.80× Forge Output & 2.60× Construct Power per level.' },
  { id: 'wall_breaker_4',     name: 'Expanse Breaker IV',     baseCost: 1e16,  costScale: 6.2,  maxLevel: 25, unlockReq: { type: 'superBoss', value: 'sb_250' },      desc: 'Weakens Phases XXV–XXVI enemy walls (Z241–300) and grants 2.85× Construct Power per level.' },
  { id: 'zenith_echo',        name: 'Zenith Echoes',          baseCost: 1e26,  costScale: 8.5,  maxLevel: 18, unlockReq: { type: 'trial', value: 't_sovereign_gauntlet' }, desc: '1.80× banked Sovereign Echoes & 2.0× Warden XP per level.' },
  { id: 'sovereign_apotheosis', name: 'Sovereign Apotheosis', baseCost: 1e31,  costScale: 10.0, maxLevel: 15, unlockReq: { type: 'superBoss', value: 'sb_275' },      desc: '3.50× Forge Output & Construct Power per level.' },
  { id: 'eternal_crown',      name: 'Eternal Crown',          baseCost: 1e38,  costScale: 15.0, maxLevel: 10, unlockReq: { type: 'superBoss', value: 'sb_275' },      desc: '5.00× Construct Power & 2.25× Sovereign Echoes per level. Forged for the Zone 300 Apex.' },
];

export const U3_TRIALS = [
  { id: 't_cold_iron',         tier: 1, name: 'Sovereign Trial: Cold Iron',        unlockZone: 35,  goalZone: 40,  desc: 'Positive Net Heat is forbidden (0.25× ATK if Net Heat > 0). Clear Zone 40.', rewardDesc: 'Unlocks Momentum Leap perk & permanent +30% Cryo bonuses.' },
  { id: 't_unarmed_expanse',   tier: 1, name: 'Sovereign Trial: Bare Hull',        unlockZone: 60,  goalZone: 70,  desc: 'Sovereign Armaments are disabled for this run. Clear Zone 70.', rewardDesc: 'Permanent +35% Sovereign Armament scaling.' },
  { id: 't_prism_trial',       tier: 2, name: 'Sovereign Trial: Fractured Beam',   unlockZone: 95,  goalZone: 105, desc: 'Circuit capped at 4×4 and Overdrive disabled. Clear Zone 105.', rewardDesc: 'Unlocks Armament Mastery perk & 2.0× Conduit Lumens.' },
  { id: 't_boss_rush',         tier: 2, name: 'Sovereign Trial: Titan March',      unlockZone: 130, goalZone: 140, desc: 'Every enemy cell has Boss HP (3.5×). Clear Zone 140.', rewardDesc: 'Permanent 2.5× Construct Power & +25% Echoes.' },
  { id: 't_eclipse_run',       tier: 2, name: 'Sovereign Trial: Total Eclipse',    unlockZone: 160, goalZone: 170, desc: 'Enemy ATK is 2.2× and Bosses regenerate 5% HP/sec. Clear Zone 170.', rewardDesc: 'Unlocks Echo Singularity perk & 2.5× Astrolabe Harmonics.' },
  { id: 't_minimal_chassis',   tier: 3, name: 'Sovereign Trial: Mk.I Crucible',    unlockZone: 195, goalZone: 205, desc: 'Chassis locked at Mk.I and Warden Discipline disabled. Clear Zone 205.', rewardDesc: 'Permanent 2.0× Chassis & Warden Power.' },
  { id: 't_sovereign_gauntlet', tier: 3, name: 'Sovereign Trial: Crown Gauntlet',  unlockZone: 230, goalZone: 245, desc: 'Armament costs 5×, Circuit capped at 5×5, and Enemy ATK 2.5×. Clear Zone 245.', rewardDesc: 'Unlocks Zenith Echoes perk & 4.0× Construct Power.' },
  { id: 't_apex_ascetic',      tier: 3, name: 'Sovereign Trial: Apex Ascetic',     unlockZone: 265, goalZone: 280, desc: 'Every enemy has Boss HP and Overkill is disabled. Clear Zone 280.', rewardDesc: 'Permanent 6.0× Forge & Construct Power and 3.0× Echoes.' },
];

// Minigame 1: Harmonic Prism Conduit (unlocks Zone 30)
export const U3_CONDUIT_TILES = {
  extractor: { id: 'extractor', name: 'Lumen Extractor', symbol: '☀', color: '#fbbf24', basePower: 10,  heat: 2,  baseCost: 10,   costScale: 2.2, desc: 'Generates 10 base Lumens/hr along the snaking conduit path. +2 Chamber Heat.' },
  condenser: { id: 'condenser', name: 'Flux Condenser',  symbol: '◈', color: '#38bdf8', mult: 1.45,     heat: 1,  baseCost: 40,   costScale: 2.6, desc: 'Multiplies the incoming beam by 1.45× when placed downstream of an Extractor. +1 Chamber Heat.' },
  refractor: { id: 'refractor', name: 'Corner Refractor', symbol: '↱', color: '#a855f7', turnMult: 1.75, straightMult: 1.15, heat: 1, baseCost: 120, costScale: 2.8, desc: 'Multiplies beam by 1.75× at snaking bend cells (1.15× on straight cells). +1 Chamber Heat.' },
  resonator: { id: 'resonator', name: 'Harmonic Resonator', symbol: '∿', color: '#10b981', adjBonus: 0.35, heat: 2, baseCost: 300, costScale: 3.0, desc: 'Boosts orthogonally adjacent Conduit tiles by +35% effectiveness. +2 Chamber Heat.' },
  chiller:   { id: 'chiller',   name: 'Cryo Chiller',    symbol: '❄', color: '#60a5fa', heat: -4,       baseCost: 60,   costScale: 2.4, desc: 'Removes 4 Chamber Heat (+1 per 2 tile levels). Prevents Conduit Thermal Throttling (-25% per excess Heat).' },
  catalyst:  { id: 'catalyst',  name: 'Prism Catalyst',  symbol: '✦', color: '#f472b6', flatMult: 1.55, heat: 2,  baseCost: 800,  costScale: 3.4, desc: 'Adds +25% chamber output per distinct tile type placed in the chamber (additive per Catalyst). +2 Chamber Heat.' },
  sink:      { id: 'sink',      name: 'Resonance Sink',  symbol: '◎', color: '#fb7185', endMult: 2.20,  midMult: 1.10, heat: 0, baseCost: 500, costScale: 3.2, desc: 'Multiplies final beam by 2.20× when placed on the terminal chamber cell (1.10× elsewhere). 0 Heat.' },
};

export const U3_CONDUIT_CORES = [
  { id: 'core_forge',   name: 'Luminous Forge Core',    baseCost: 50,   costScale: 8.5, maxLevel: 30, perLevelMult: 1.65, desc: '1.65× Sovereign Forge Output per level.' },
  { id: 'core_combat',  name: 'Luminous Combat Core',   baseCost: 80,   costScale: 8.5, maxLevel: 35, perLevelMult: 1.60, desc: '1.60× Construct Attack & HP per level.' },
  { id: 'core_echo',    name: 'Luminous Echo Core',     baseCost: 150,  costScale: 9.0, maxLevel: 25, perLevelMult: 1.24, desc: '1.24× banked Sovereign Echoes per level.' },
  { id: 'core_dust',    name: 'Luminous Dust Core',     baseCost: 100,  costScale: 8.0, maxLevel: 30, perLevelMult: 1.55, desc: '1.55× Sovereign Dust drops per level.' },
  { id: 'core_lumens',  name: 'Prismatic Amplifier',    baseCost: 200,  costScale: 9.5, maxLevel: 30, perLevelMult: 1.80, desc: '1.80× Prism Conduit Lumens/hr per level.' },
];

// Minigame 2: The Stellar Astrolabe (unlocks Zone 65)
// 3 -> 6 concentric rings, 12 angular slots (0..11, 30 deg each), discrete gear ratios
export const U3_ASTROLABE_GEARS = [
  { id: 'g1', label: '1:1 (1 slot/step)',  step: 1 },
  { id: 'g2', label: '2:1 (2 slots/step)', step: 2 },
  { id: 'g3', label: '3:1 (3 slots/step)', step: 3 },
  { id: 'g4', label: '4:1 (4 slots/step)', step: 4 },
  { id: 'g5', label: '5:1 (5 slots/step)', step: 5 },
];

export const U3_ASTROLABE_BODIES = {
  solar_core:       { id: 'solar_core',       name: 'Solar Core',       symbol: '☉', color: '#f59e0b', baseHarmonics: 20, syzygyWeight: 1.65, eclipseGroup: 'solar', desc: 'Emits 20 base Harmonics. Strong 0° Syzygy transits (1.65×), but suffers Eclipse Interference at 0° with Lunar Prism.' },
  lunar_prism:      { id: 'lunar_prism',      name: 'Lunar Prism',      symbol: '☽', color: '#38bdf8', baseHarmonics: 18, trineWeight: 1.75,  eclipseGroup: 'lunar', desc: 'Emits 18 base Harmonics. Excels at 120° Trine transits (1.75×); suffers Eclipse Interference at 0° with Solar Core.' },
  gravity_well:     { id: 'gravity_well',     name: 'Gravity Well',     symbol: '◉', color: '#a855f7', baseHarmonics: 16, oppWeight: 1.95,    desc: 'Emits 16 base Harmonics. Amplifies 180° Opposition transits by 1.95×.' },
  phase_mirror:     { id: 'phase_mirror',     name: 'Phase Mirror',     symbol: '◇', color: '#2dd4bf', baseHarmonics: 14, mirrorMult: 1.45,  desc: 'Emits 14 base Harmonics and multiplies every dynamic transit it participates in by 1.45×.' },
  pendulum:         { id: 'pendulum',         name: 'Harmonic Pendulum', symbol: '⧗', color: '#f472b6', baseHarmonics: 16, trineWeight: 1.55, oppWeight: 1.55, desc: 'Emits 16 base Harmonics with balanced 120° Trine & 180° Opposition amplification (1.55×).' },
  void_singularity: { id: 'void_singularity', name: 'Void Singularity', symbol: '✦', color: '#c084fc', baseHarmonics: 22, syzygyWeight: 1.85, desc: 'Emits 22 base Harmonics and supercharges 0° Syzygy transits (1.85× weight).' },
  aether_lens:      { id: 'aether_lens',      name: 'Aether Lens',      symbol: '◎', color: '#34d399', baseHarmonics: 15, ringBonus: 0.22,   desc: 'Emits 15 base Harmonics and boosts total Astrolabe output by +22% per active ring.' },
  chrono_anchor:    { id: 'chrono_anchor',    name: 'Chrono Anchor',    symbol: '❖', color: '#fbbf24', baseHarmonics: 20, syzygyWeight: 1.45, trineWeight: 1.45, oppWeight: 1.35, desc: 'Emits 20 base Harmonics with universal Syzygy, Trine, & Opposition resonance.' },
};

export const U3_ASTROLABE_CROWNS = [
  { id: 'crown_combat',    name: 'Celestial Might Crown',   baseCost: 80,   costScale: 7.2, maxLevel: 35, perLevelMult: 1.75, desc: '1.75× Construct Attack & HP per level.' },
  { id: 'crown_forge',     name: 'Celestial Forge Crown',   baseCost: 80,   costScale: 7.2, maxLevel: 30, perLevelMult: 1.75, desc: '1.75× Sovereign Forge Output per level.' },
  { id: 'crown_echo',      name: 'Celestial Echo Crown',    baseCost: 150,  costScale: 7.8, maxLevel: 25, perLevelMult: 1.28, desc: '1.28× banked Sovereign Echoes per level.' },
  { id: 'crown_warden',    name: 'Celestial Warden Crown',  baseCost: 120,  costScale: 6.8, maxLevel: 25, perLevelMult: 1.50, desc: '1.50× Sovereign Warden XP per level.' },
  { id: 'crown_harmonics', name: 'Astrolabe Resonance',     baseCost: 220,  costScale: 8.0, maxLevel: 30, perLevelMult: 1.85, desc: '1.85× Stellar Astrolabe Harmonics/hr per level.' },
];
