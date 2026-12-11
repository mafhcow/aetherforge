/**
 * Adversarial 90-Day Shattered Continuum (Phases XI-XVIII) Balance Simulator.
 *
 * Validates ALL 4 strict design requirements before production engine/UI code:
 *   1. 8 Content-Rich Phases (XI-XVIII), EVERY phase duration <= 14.0 days,
 *      total completion ~80-98 days (target ~88-92d), 0 NaN/Infinity:
 *        Phase XI   (Z1-14):    Shattered Awakening       (~2d)
 *        Phase XII  (Z15-44):   Void Collapse             (~10d)
 *        Phase XIII (Z45-79):   Astral Fracture           (~12d)
 *        Phase XIV  (Z80-109):  The Resonance Forge       (~12d)
 *        Phase XV   (Z110-139): Singularity Reckoning     (~13d)
 *        Phase XVI  (Z140-164): Parallel Astral Circuits  (~13d)
 *        Phase XVII (Z165-184): The Entropy Crucible      (~13d)
 *        Phase XVIII(Z185-200): The True Omega            (~13d)
 *   2. 16 Complex Geometric/Thermal Grid Nodes (up to 7x7 = 49 cells), including
 *      phase_inverter, void_bridge, thermal_reactor (Thermal Dynamo), singularity_mirror,
 *      plus Naive/Greedy vs Simulated-Annealing optimization difficulty gap!
 *   3. Empirical "Optimal Time to Reset" curve across walls (5m..24h sweep):
 *      starts short (~10-20m) in early Phase XII, ramps approaching walls, drops right
 *      after breaking each wall, and trends steadily upward to 8-24h in late phases.
 *   4. Zero artificial run-time multipliers — 100% organic depth scaling!
 */

// ============================================================================
// 1. SHATTERED CONTINUUM TUNED BALANCE TABLE (PHASES XI-XVIII)
// ============================================================================

export const U2_BALANCE = {
  veteranEchoMult: 1.25,

  tiers: [
    { id: 0, name: 'Astral Spark',    baseCost: 10,    costScale: 1.40, baseProd: 0.8,   unlockZone: 0 },
    { id: 1, name: 'Void Filament',   baseCost: 1800,  costScale: 1.75, baseProd: 0.05,  unlockZone: 4 },
    { id: 2, name: 'Rift Loom',       baseCost: 4e6,   costScale: 2.10, baseProd: 0.04,  unlockZone: 14 },
    { id: 3, name: 'Fracture Core',   baseCost: 2e12,  costScale: 2.50, baseProd: 0.03,  unlockZone: 30 },
    { id: 4, name: 'Prism Forge',     baseCost: 2e20,  costScale: 2.95, baseProd: 0.025, unlockZone: 45 },
    { id: 5, name: 'Crucible Engine', baseCost: 2e32,  costScale: 3.45, baseProd: 0.02,  unlockZone: 80 },
    { id: 6, name: 'Entropy Weaver',  baseCost: 2e48,  costScale: 4.05, baseProd: 0.015, unlockZone: 110 },
    { id: 7, name: 'Omega Loom',      baseCost: 2e70,  costScale: 4.85, baseProd: 0.012, unlockZone: 165 },
  ],

  constructBaseCostAether: 3500,
  constructCostScale: 1.78,
  constructBaseAtk: 4.0,
  constructBaseHp: 30.0,

  armaments: {
    // Void Dust is the organic deep-run driver: early Phase XII caps quickly (~15-30m), while deep-zone Dust + cascading Forge + Modulators drive 4h-16h late runs!
    astral_edge:      { baseAether: 1e4, aetherScale: 1.34, baseDust: 25, dustScale: 1.28 },
    obsidian_aegis:   { baseAether: 1e4, aetherScale: 1.34, baseDust: 25, dustScale: 1.28 },
    chrono_thrusters: { baseAether: 3e4, aetherScale: 1.48, baseDust: 40, dustScale: 1.32, maxLevel: 40 },
    entropy_siphon:   { baseAether: 2e4, aetherScale: 1.36, baseDust: 32, dustScale: 1.28 },
  },

  // NEW Phase XIV (Z80+): 4 Astral Modulators (bought with Void Dust + Astral Prisms, reset on Reckoning)
  modulators: {
    strike_mod:   { baseDust: 2e7, dustScale: 1.32, basePrisms: 100, prismScale: 1.45, maxLevel: 60 }, // 1.18x ATK/lv
    bulwark_mod:  { baseDust: 2e7, dustScale: 1.32, basePrisms: 100, prismScale: 1.45, maxLevel: 60 }, // 1.18x HP/lv
    flux_mod:     { baseDust: 4e7, dustScale: 1.35, basePrisms: 150, prismScale: 1.50, maxLevel: 50 }, // 1.16x Forge & Dust/lv
    resonant_mod: { baseDust: 8e7, dustScale: 1.40, basePrisms: 200, prismScale: 1.60, maxLevel: 30 }, // +10% Grid & +10% Sentinel XP/lv
  },

  // Multi-Phase Enemy Wall Scaling — smooth, non-snowballing per-phase zone bands
  cellsPerZone: 25,
  enemyHpBase: 255,
  enemyHpZoneGrowth: 1.86,
  earlyArmorCapZone: 14,
  earlyArmorBase: 1.325,
  wall1Start: 15,  wall1Width: 30, wall1Extra: 1.295,                                                        // Phase XII  (Z15-44)
  wall2Start: 45,  wall2Width: 35, wall2Extra: 3.410, wall2Floor: 2.10, wall2BreakStep: 0.030,               // Phase XIII (Z45-79, broken by wb1)
  wall3Start: 80,  wall3Width: 30, wall3Extra: 2.990, wall3Floor: 1.70, wall3BreakStep: 0.025,               // Phase XIV  (Z80-109, broken by Modulators!)
  wall4Start: 110, wall4Width: 30, wall4Extra: 3.050, wall4Floor: 1.78, wall4BreakStep: 0.050,               // Phase XV   (Z110-139, broken by wb2)
  wall5Start: 140, wall5Width: 25, wall5Extra: 3.450, wall5Floor: 1.98, wall5BreakStep: 0.045, wall5WbMin: 6,// Phase XVI  (Z140-164, broken by wb2 > 6)
  wall6Start: 165, wall6Width: 20, wall6Extra: 6.180, wall6Floor: 3.42, wall6BreakStep: 0.050, wall6WbMin: 12,// Phase XVII (Z165-184, broken by wb2 > 12)
  wall7Start: 185, wall7Width: 99, wall7Extra: 4.350, wall7Floor: 2.30, wall7BreakStep: 0.055, wall7WbMin: 22,// Phase XVIII(Z185-200, broken by wb2 > 22)

  enemyAtkBase: 11.5,
  enemyAtkZoneGrowth: 1.70,
  bossHpMult: 3.5,
  bossAtkMult: 1.75,

  // Prestige Unlocks (aligned to Phase XII Z15, Phase XIII Z45, Phase XV Z110)
  voidCollapseZone: 15,
  voidCollapseBaseZone: 13,
  voidCollapseZoneGrowth: 1.38,

  astralFractureZone: 45,
  astralFractureAether: 1e19,
  astralFractureBaseZone: 42,
  astralFractureZoneGrowth: 1.42,

  reckoningZone: 110,
  reckoningAether: 1e46,
  reckoningBaseZone: 107,
  reckoningZoneGrowth: 1.44,

  sentinelXpBase: 10,
  sentinelXpZoneBase: 10,
  sentinelXpZoneGrowth: 1.15,
  sentinelLevelBaseXp: 1000,
  sentinelLevelXpScale: 3.2,
};

// ============================================================================
// 2. 16 COMPLEX GEOMETRIC & THERMAL ASTRAL GRID NODES (3x3 -> 7x7)
// ============================================================================

export const U2_GRID_NODES = {
  astral_conduit:     { id: 'astral_conduit',     unlockZone: 1,   heat: 1,  maxCopies: 4, forge: 0.60 },
  void_blade_node:    { id: 'void_blade_node',    unlockZone: 1,   heat: 1,  maxCopies: 4, atk: 0.50 },
  aegis_lattice:      { id: 'aegis_lattice',      unlockZone: 4,   heat: 1,  maxCopies: 4, hp: 0.55 },
  dust_harvester:     { id: 'dust_harvester',     unlockZone: 6,   heat: 1,  maxCopies: 4, dust: 0.45 },
  cryo_sink:          { id: 'cryo_sink',          unlockZone: 8,   heat: -2, maxCopies: 6, focus: 0.20, chillNeighbors: 1 },
  phase_amplifier:    { id: 'phase_amplifier',    unlockZone: 12,  heat: 2,  maxCopies: 3, orthoBoost: 0.40 },
  prism_splitter:     { id: 'prism_splitter',     unlockZone: 18,  heat: 2,  maxCopies: 3, diagBoost: 0.35 },
  echo_prism:         { id: 'echo_prism',         unlockZone: 24,  heat: 1,  maxCopies: 2, isMirror: true },
  void_hermit:        { id: 'void_hermit',        unlockZone: 32,  heat: 1,  maxCopies: 2, isHermit: true },
  line_resonator:     { id: 'line_resonator',     unlockZone: 45,  heat: 3,  maxCopies: 2, lineBoost: 0.18 },
  sentinel_beacon:    { id: 'sentinel_beacon',    unlockZone: 55,  heat: -1, maxCopies: 3, sentinelXp: 0.35, armCostDiv: 0.15 },
  // Phase XIV (Z80) — 2 new complex geometric/thermal nodes
  phase_inverter:     { id: 'phase_inverter',     unlockZone: 80,  heat: 2,  maxCopies: 2, isInverter: true },
  void_bridge:        { id: 'void_bridge',        unlockZone: 80,  heat: 2,  maxCopies: 2, isBridge: true },
  // Phase XV (Z110)
  entropy_heart:      { id: 'entropy_heart',      unlockZone: 110, heat: 4,  maxCopies: 1, orthoBoost: 0.60, prestigeGain: 0.35, heatAtkPerAdj: 0.10 },
  // Phase XVII (Z165) — 2 Masterwork nodes
  thermal_reactor:    { id: 'thermal_reactor',    unlockZone: 165, heat: 3,  maxCopies: 1, isThermalDynamo: true },
  singularity_mirror: { id: 'singularity_mirror', unlockZone: 165, heat: 3,  maxCopies: 1, isDiagMirror: true },
};

export const U2_CHALLENGES = [
  { id: 'unarmed',           tier: 1, unlockZone: 16,  goalZone: 20 },
  { id: 'brittle_chassis',   tier: 1, unlockZone: 25,  goalZone: 30 },
  { id: 'thermal_inversion', tier: 1, unlockZone: 36,  goalZone: 42 },
  { id: 'static_chassis',    tier: 2, unlockZone: 52,  goalZone: 60 },
  { id: 'solo_channel',      tier: 2, unlockZone: 70,  goalZone: 78 },
  { id: 'dust_drought',      tier: 2, unlockZone: 92,  goalZone: 102 },
  { id: 'entropy_siege',     tier: 3, unlockZone: 125, goalZone: 135 },
  { id: 'astral_gauntlet',   tier: 3, unlockZone: 165, goalZone: 175 },
];

export const U2_VOID_UPGRADES = {
  void_forge:        { baseCost: 2,  costScale: 3.12, maxLevel: 40 },
  void_combat:       { baseCost: 2,  costScale: 3.18, maxLevel: 40 },
  void_dust:         { baseCost: 3,  costScale: 3.05, maxLevel: 25 },
  armament_discount: { baseCost: 4,  costScale: 3.15, maxLevel: 20 },
  void_shard_mult:   { baseCost: 5,  costScale: 3.30, maxLevel: 25 },
  auto_armaments:    { baseCost: 12, costScale: 1.00, maxLevel: 1 },
  grid_expand_4:     { baseCost: 20, costScale: 1.00, maxLevel: 1 },
};

export const U2_PRISM_UPGRADES = {
  prism_ascendance:  { baseCost: 2,  costScale: 5.75, maxLevel: 45 },
  void_wall_breaker: { baseCost: 3,  costScale: 5.75, maxLevel: 35 },
  void_shard_surge:  { baseCost: 2,  costScale: 4.75, maxLevel: 25 },
  auto_void_perks:   { baseCost: 8,  costScale: 1.00, maxLevel: 1 },
  grid_expand_5:     { baseCost: 15, costScale: 1.00, maxLevel: 1 },
};

export const U2_PEARL_UPGRADES = {
  entropy_ascendance:  { baseCost: 2,  costScale: 5.05, maxLevel: 55 },
  astral_wall_breaker: { baseCost: 3,  costScale: 5.15, maxLevel: 50 },
  prism_surge:         { baseCost: 2,  costScale: 4.55, maxLevel: 35 },
  auto_prisms:         { baseCost: 8,  costScale: 1.00, maxLevel: 1 },
  singularity_mastery: { baseCost: 12, costScale: 1.00, maxLevel: 1 },
  grid_expand_6:       { baseCost: 18, costScale: 1.00, maxLevel: 1 },
  // Phase XVI (Z140+) & XVII (Z165+) Reckoning upgrades
  parallel_circuits_2: { baseCost: 2e3,  costScale: 1.00, maxLevel: 1 }, // Passive Idle (50%) + Auto-Modulators
  parallel_circuits_3: { baseCost: 2e5,  costScale: 1.00, maxLevel: 1 }, // Passive Harvest (40%)
  grid_expand_7:       { baseCost: 2e7,  costScale: 1.00, maxLevel: 1 }, // 7x7 Astral Matrix (49 cells)
  auto_pearls:         { baseCost: 5e7,  costScale: 1.00, maxLevel: 1 }, // Auto-Pearls
};

// ============================================================================
// 3. GEOMETRIC GRID EVALUATOR (3x3 -> 7x7, 16 NODES) + NAIVE vs SA OPTIMIZER
// ============================================================================

const ORTHO = {};
const DIAG = {};
const LINE = {};
for (const d of [3, 4, 5, 6, 7]) {
  const oArr = [], dgArr = [], lnArr = [];
  for (let i = 0; i < d * d; i++) {
    const r = Math.floor(i / d), c = i % d;
    const o = [], dg = [], ln = [];
    if (r > 0) o.push((r - 1) * d + c);
    if (r < d - 1) o.push((r + 1) * d + c);
    if (c > 0) o.push(r * d + (c - 1));
    if (c < d - 1) o.push(r * d + (c + 1));
    for (const dr of [-1, 1]) {
      for (const dc of [-1, 1]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < d && nc >= 0 && nc < d) dg.push(nr * d + nc);
      }
    }
    for (let k = 0; k < d; k++) {
      if (k !== c) ln.push(r * d + k);
      if (k !== r) ln.push(k * d + c);
    }
    oArr.push(o);
    dgArr.push(dg);
    lnArr.push(ln);
  }
  ORTHO[d] = oArr;
  DIAG[d] = dgArr;
  LINE[d] = lnArr;
}

const MIRROR_ORDER = [
  'thermal_reactor', 'entropy_heart', 'void_hermit', 'void_blade_node', 'astral_conduit',
  'aegis_lattice', 'phase_inverter', 'line_resonator', 'prism_splitter', 'phase_amplifier',
  'dust_harvester', 'sentinel_beacon', 'cryo_sink', 'void_bridge',
];

export function getU2GridDim(s) {
  const raw =
    s.reckoning.upgrades.grid_expand_7 > 0 ? 7 :
    s.reckoning.upgrades.grid_expand_6 > 0 ? 6 :
    s.fracture.upgrades.grid_expand_5 > 0 ? 5 :
    s.void.upgrades.grid_expand_4 > 0 ? 4 : 3;
  if (s.challenges.active === 'astral_gauntlet') return Math.min(4, raw);
  return raw;
}

export function evaluateU2Grid(cells, dim, globalGridMult = 1.0, activeChallenge = null) {
  const n = dim * dim;
  const eff = new Array(n).fill(null);

  // 1. Resolve echo_prism mirrors (75% of strongest orthogonal non-mirror neighbor)
  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    if (id === 'echo_prism') {
      const cands = ORTHO[dim][i]
        .map((j) => cells[j])
        .filter((cid) => cid && cid !== 'echo_prism' && cid !== 'singularity_mirror' && U2_GRID_NODES[cid]);
      if (cands.length > 0) {
        cands.sort((a, b) => MIRROR_ORDER.indexOf(a) - MIRROR_ORDER.indexOf(b));
        eff[i] = { id: cands[0], scale: 0.75 };
      }
    } else {
      eff[i] = { id, scale: 1.0 };
    }
  }

  // 2. Per-cell raw & effective heat (cryo_sink chills ortho -1; phase_inverter without adj cryo absorbs -1 from ortho hot & adds +2 self)
  const cellHeat = new Array(n).fill(0);
  const inverterHasCryo = new Array(n).fill(false);
  let rawPositiveHeat = 0;
  let netHeat = 0;

  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    if (id === 'phase_inverter') {
      inverterHasCryo[i] = ORTHO[dim][i].some((j) => cells[j] === 'cryo_sink');
    }
    const baseH = U2_GRID_NODES[id].heat;
    if (baseH > 0) rawPositiveHeat += baseH;
  }

  for (let i = 0; i < n; i++) {
    const id = cells[i];
    if (!id || !U2_GRID_NODES[id]) continue;
    let h = U2_GRID_NODES[id].heat;
    if (id === 'phase_inverter' && !inverterHasCryo[i]) {
      h += 2; // Absorbing mode adds +2 Heat to itself
    }
    if (h > 0) {
      let chill = 0;
      for (const j of ORTHO[dim][i]) {
        if (cells[j] === 'cryo_sink') chill += 1;
        if (cells[j] === 'phase_inverter' && !inverterHasCryo[j]) chill += 1;
      }
      h = Math.max(0, h - chill);
    }
    cellHeat[i] = h;
    netHeat += h;
  }

  // 3. Two-Sided Thermal Load
  const isThrottled = netHeat >= 6;
  const buffThrottle = isThrottled ? 0.5 : 1.0;

  let thermalForgeMult = 1.0;
  let thermalHpMult = 1.0;
  let supercoolGridMult = 1.0;

  if (activeChallenge === 'thermal_inversion' && netHeat > 0) {
    thermalForgeMult = Math.max(0.10, 1 - netHeat * 0.15);
    thermalHpMult = thermalForgeMult;
  } else if (netHeat > 0) {
    const pen = Math.max(0.15, 1 - netHeat * 0.12);
    thermalForgeMult = pen;
    thermalHpMult = pen;
  } else if (netHeat <= -3) {
    const t = Math.min(1.0, (-netHeat - 3) / 3);
    supercoolGridMult = 1.15 + 0.15 * t;
    thermalHpMult = 1.20 + 0.20 * t;
  }

  // 4. Compute void_bridge relayed ortho amps (50% of orthogonal amp buffs relayed left<->right and top<->bottom)
  const bridgeBonus = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const e = eff[i];
    if (!e || e.id !== 'void_bridge') continue;
    const r = Math.floor(i / dim), c = i % dim;
    const getOrthoAmpAt = (idx) => {
      if (idx < 0 || idx >= n) return 0;
      const ne = eff[idx];
      if (!ne || !U2_GRID_NODES[ne.id]?.orthoBoost) return 0;
      return U2_GRID_NODES[ne.id].orthoBoost * ne.scale * buffThrottle;
    };
    if (c > 0 && c < dim - 1) {
      const leftAmp = getOrthoAmpAt(r * dim + (c - 1));
      const rightAmp = getOrthoAmpAt(r * dim + (c + 1));
      if (leftAmp > 0) bridgeBonus[r * dim + (c + 1)] += leftAmp * 0.5 * e.scale;
      if (rightAmp > 0) bridgeBonus[r * dim + (c - 1)] += rightAmp * 0.5 * e.scale;
    }
    if (r > 0 && r < dim - 1) {
      const topAmp = getOrthoAmpAt((r - 1) * dim + c);
      const botAmp = getOrthoAmpAt((r + 1) * dim + c);
      if (topAmp > 0) bridgeBonus[(r + 1) * dim + c] += topAmp * 0.5 * e.scale;
      if (botAmp > 0) bridgeBonus[(r - 1) * dim + c] += botAmp * 0.5 * e.scale;
    }
  }

  // 5. Sum node effects
  let forgeAdd = 0, atkAdd = 0, hpAdd = 0, dustAdd = 0, focusAdd = 0;
  let armCostDivAdd = 0, prestigeAdd = 0, sentinelXpAdd = 0;

  const applyNodeContribution = (node, pwr, orthoOccupied, adjHeatSum, adjCryoCount) => {
    if (node.isHermit) {
      if (orthoOccupied === 0) {
        atkAdd += 1.40 * pwr;
        hpAdd += 1.40 * pwr;
        forgeAdd += 0.80 * pwr;
      } else {
        atkAdd += 0.25 * pwr;
        hpAdd += 0.25 * pwr;
        forgeAdd += 0.25 * pwr;
      }
    }
    if (node.isInverter && adjCryoCount > 0) {
      const bonus = 0.55 * adjCryoCount * pwr;
      forgeAdd += bonus;
      atkAdd += bonus;
      hpAdd += bonus;
    }
    if (node.isThermalDynamo && netHeat <= 0 && rawPositiveHeat > 0) {
      const bonus = 0.25 * rawPositiveHeat * pwr;
      forgeAdd += bonus;
      atkAdd += bonus;
      hpAdd += bonus;
    }
    if (node.forge) forgeAdd += node.forge * pwr;
    if (node.atk) atkAdd += node.atk * pwr;
    if (node.hp) hpAdd += node.hp * pwr;
    if (node.dust) dustAdd += node.dust * pwr;
    if (node.focus) focusAdd += node.focus * pwr;
    if (node.armCostDiv) armCostDivAdd += node.armCostDiv * pwr;
    if (node.prestigeGain) prestigeAdd += node.prestigeGain * pwr;
    if (node.sentinelXp) sentinelXpAdd += node.sentinelXp * pwr;
    if (node.heatAtkPerAdj && adjHeatSum > 0) {
      atkAdd += node.heatAtkPerAdj * adjHeatSum * pwr;
    }
  };

  for (let i = 0; i < n; i++) {
    const e = eff[i];
    if (!e) continue;
    const node = U2_GRID_NODES[e.id];

    let amp = bridgeBonus[i];
    let orthoOccupied = 0;
    let adjHeatSum = 0;
    let adjCryoCount = 0;

    for (const j of ORTHO[dim][i]) {
      if (cells[j]) orthoOccupied++;
      if (cells[j] === 'cryo_sink') adjCryoCount++;
      if (cellHeat[j] > 0) adjHeatSum += cellHeat[j];
      const ne = eff[j];
      if (ne && U2_GRID_NODES[ne.id].orthoBoost) {
        amp += U2_GRID_NODES[ne.id].orthoBoost * ne.scale * buffThrottle;
      }
    }
    for (const j of DIAG[dim][i]) {
      const ne = eff[j];
      if (ne && U2_GRID_NODES[ne.id].diagBoost) {
        amp += U2_GRID_NODES[ne.id].diagBoost * ne.scale * buffThrottle;
      }
    }
    for (const j of LINE[dim][i]) {
      const ne = eff[j];
      if (ne && U2_GRID_NODES[ne.id].lineBoost) {
        amp += U2_GRID_NODES[ne.id].lineBoost * ne.scale * buffThrottle;
      }
    }

    const pwr = (1 + amp) * e.scale * globalGridMult * supercoolGridMult;

    if (node.isDiagMirror) {
      // Singularity Lens: copies ALL 4 diagonal neighbors at 35% strength each
      for (const j of DIAG[dim][i]) {
        const cid = cells[j];
        if (!cid || cid === 'singularity_mirror' || cid === 'echo_prism') continue;
        const cNode = U2_GRID_NODES[cid];
        if (cNode) {
          applyNodeContribution(cNode, pwr * 0.35, orthoOccupied, adjHeatSum, adjCryoCount);
        }
      }
    } else {
      applyNodeContribution(node, pwr, orthoOccupied, adjHeatSum, adjCryoCount);
    }
  }

  return {
    netHeat,
    rawPositiveHeat,
    isThrottled,
    supercooled: netHeat <= -3,
    forgeMult: (1 + forgeAdd) * thermalForgeMult,
    atkMult: 1 + atkAdd,
    hpMult: (1 + hpAdd) * thermalHpMult,
    dustMult: 1 + dustAdd,
    focusMult: 1 + focusAdd,
    armCostDiv: 1 + armCostDivAdd,
    prestigeMult: 1 + prestigeAdd,
    sentinelXpMult: 1 + sentinelXpAdd,
  };
}

function gridScore(g, objective) {
  if (objective === 'xp') return g.sentinelXpMult;
  if (objective === 'prestige') return g.prestigeMult * Math.pow(g.atkMult * g.hpMult, 0.05);
  if (objective === 'idle') {
    return (
      Math.pow(g.forgeMult, 0.45) *
      Math.pow(g.dustMult, 0.40) *
      Math.pow(g.sentinelXpMult, 0.35) *
      Math.pow(g.focusMult, 0.25) *
      Math.pow(g.atkMult * g.hpMult, 0.20)
    );
  }
  if (objective === 'harvest') {
    return (
      Math.pow(g.prestigeMult, 0.70) *
      Math.pow(g.dustMult, 0.45) *
      Math.pow(g.forgeMult, 0.30) *
      Math.pow(g.atkMult * g.hpMult, 0.15)
    );
  }
  return (
    Math.sqrt(g.atkMult * g.hpMult) *
    Math.pow(g.forgeMult, 0.25) *
    Math.pow(g.dustMult, 0.20) *
    Math.pow(g.armCostDiv, 0.20) *
    Math.pow(g.sentinelXpMult, 0.15)
  );
}

const SA_GRID_CACHE = new Map();
function getCachedSAGrid(unlockedIds, dim, objective, activeChallenge, bonusCopies) {
  const key = `${dim}|${unlockedIds.join(',')}|${objective}|${activeChallenge || ''}|${bonusCopies}`;
  if (SA_GRID_CACHE.has(key)) return SA_GRID_CACHE.get(key);
  const opt = optimizeU2Grid(unlockedIds, dim, 1.0, objective, activeChallenge, bonusCopies, true);
  const padded = opt.cells.concat(new Array(49 - dim * dim).fill(null));
  SA_GRID_CACHE.set(key, padded);
  return padded;
}

/**
 * Naive/Greedy single-pass placement (represents a casual player placing nodes left-to-right).
 */
export function naiveU2Grid(unlockedIds, dim, globalGridMult, objective = 'push', activeChallenge = null, bonusCopies = 0) {
  const n = dim * dim;
  const cells = new Array(n).fill(null);
  const counts = {};
  let bestScore = gridScore(evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), objective);
  for (let i = 0; i < n; i++) {
    let bestId = null;
    for (const cid of unlockedIds) {
      if ((counts[cid] || 0) >= U2_GRID_NODES[cid].maxCopies + bonusCopies) continue;
      cells[i] = cid;
      const sc = gridScore(evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), objective);
      if (sc > bestScore + 1e-9) {
        bestScore = sc;
        bestId = cid;
      }
    }
    cells[i] = bestId;
    if (bestId) counts[bestId] = (counts[bestId] || 0) + 1;
  }
  return { cells, eval: evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), score: bestScore };
}

/**
 * Adversarial Coordinate-Descent + Simulated-Annealing Grid Optimizer.
 */
export function optimizeU2Grid(unlockedIds, dim, globalGridMult, objective = 'push', activeChallenge = null, bonusCopies = 0, useSA = false) {
  const n = dim * dim;
  const cells = new Array(n).fill(null);
  const counts = {};
  let bestScore = gridScore(evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), objective);

  // Coordinate descent passes
  for (let pass = 0; pass < 3; pass++) {
    let improved = false;
    for (let i = 0; i < n; i++) {
      const prev = cells[i];
      if (prev) counts[prev]--;
      let bestId = prev;
      let cellBest = bestScore;
      for (const cid of [null, ...unlockedIds]) {
        if (cid !== null && (counts[cid] || 0) >= U2_GRID_NODES[cid].maxCopies + bonusCopies) continue;
        cells[i] = cid;
        const sc = gridScore(evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), objective);
        if (sc > cellBest + 1e-9) {
          cellBest = sc;
          bestId = cid;
        }
      }
      cells[i] = bestId;
      if (bestId) counts[bestId] = (counts[bestId] || 0) + 1;
      if (bestId !== prev) {
        bestScore = cellBest;
        improved = true;
      }
    }
    if (!improved) break;
  }

  if (useSA) {
    // Deterministic PRNG for reproducible Simulated Annealing swap/replace search
    let seed = 1337 + dim * 97 + unlockedIds.length * 13;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let curCells = cells.slice();
    let curCounts = { ...counts };
    let curScore = bestScore;
    let bestCells = cells.slice();

    const iters = 1800;
    for (let it = 0; it < iters; it++) {
      const temp = 0.35 * Math.pow(0.01, it / iters);
      const isSwap = rand() < 0.55;
      if (isSwap) {
        const a = Math.floor(rand() * n);
        const b = Math.floor(rand() * n);
        if (a === b || curCells[a] === curCells[b]) continue;
        const tmp = curCells[a];
        curCells[a] = curCells[b];
        curCells[b] = tmp;
        const sc = gridScore(evaluateU2Grid(curCells, dim, globalGridMult, activeChallenge), objective);
        const ratio = sc / Math.max(1e-9, curScore);
        if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) {
            bestScore = sc;
            bestCells = curCells.slice();
          }
        } else {
          curCells[b] = curCells[a];
          curCells[a] = tmp;
        }
      } else {
        const idx = Math.floor(rand() * n);
        const prev = curCells[idx];
        const pick = rand() < 0.12 ? null : unlockedIds[Math.floor(rand() * unlockedIds.length)];
        if (pick === prev) continue;
        if (pick !== null && (curCounts[pick] || 0) >= U2_GRID_NODES[pick].maxCopies + bonusCopies) continue;
        if (prev) curCounts[prev]--;
        if (pick) curCounts[pick] = (curCounts[pick] || 0) + 1;
        curCells[idx] = pick;
        const sc = gridScore(evaluateU2Grid(curCells, dim, globalGridMult, activeChallenge), objective);
        const ratio = sc / Math.max(1e-9, curScore);
        if (sc > curScore || rand() < Math.exp((ratio - 1) / Math.max(1e-4, temp))) {
          curScore = sc;
          if (sc > bestScore) {
            bestScore = sc;
            bestCells = curCells.slice();
          }
        } else {
          if (pick) curCounts[pick]--;
          if (prev) curCounts[prev] = (curCounts[prev] || 0) + 1;
          curCells[idx] = prev;
        }
      }
    }
    return { cells: bestCells, eval: evaluateU2Grid(bestCells, dim, globalGridMult, activeChallenge), score: bestScore };
  }

  return { cells, eval: evaluateU2Grid(cells, dim, globalGridMult, activeChallenge), score: bestScore };
}

// ============================================================================
// 4. STATE & FORMULAS (PURE ORGANIC — ZERO RUN-TIME CLOCK MULTIPLIERS)
// ============================================================================

export function createU2State() {
  return {
    totalTime: 0,
    runTime: 0,
    aether: 10,
    totalAetherRun: 10,
    voidDust: 0,
    tiers: U2_BALANCE.tiers.map(() => ({ amount: 0, bought: 0 })),
    focusProgress: 0,
    constructs: 0,
    armaments: { astral_edge: 0, obsidian_aegis: 0, chrono_thrusters: 0, entropy_siphon: 0 },
    modulators: { strike_mod: 0, bulwark_mod: 0, flux_mod: 0, resonant_mod: 0 },
    rift: { zone: 1, cell: 1, maxZoneRun: 0, maxZoneAll: 0 },
    grid: {
      cells: new Array(49).fill(null),
      idleCells: new Array(49).fill(null),
      harvestCells: new Array(49).fill(null),
      prestigeCells: new Array(49).fill(null),
      lastOptZone: -1,
      lastOptDim: 0,
      lastOptBonusCopies: -1,
    },
    void: {
      count: 0, shards: 0, totalShards: 0, shardsThisLayer: 0,
      upgrades: { void_forge: 0, void_combat: 0, void_dust: 0, armament_discount: 0, void_shard_mult: 0, auto_armaments: 0, grid_expand_4: 0 },
    },
    fracture: {
      count: 0, prisms: 0, totalPrisms: 0, prismsThisLayer: 0,
      upgrades: { prism_ascendance: 0, void_wall_breaker: 0, void_shard_surge: 0, auto_void_perks: 0, grid_expand_5: 0 },
    },
    sentinel: { level: 0, xp: 0 },
    reckoning: {
      count: 0, pearls: 0, totalPearls: 0, omegaCleared: false,
      upgrades: {
        entropy_ascendance: 0, astral_wall_breaker: 0, prism_surge: 0,
        auto_prisms: 0, singularity_mastery: 0, grid_expand_6: 0,
        parallel_circuits_2: 0, parallel_circuits_3: 0, grid_expand_7: 0, auto_pearls: 0,
      },
    },
    challenges: { active: null, completed: {} },
  };
}

export function getTotalArmamentLevels(s) {
  return (
    s.armaments.astral_edge +
    s.armaments.obsidian_aegis +
    s.armaments.chrono_thrusters +
    s.armaments.entropy_siphon
  );
}

export function getChassisMark(s) {
  if (s.challenges.active === 'static_chassis') return 1;
  const z = s.rift.maxZoneRun;
  const a = getTotalArmamentLevels(s);
  if (z >= 130 && a >= 120) return 5;
  if (z >= 80 && a >= 70) return 4;
  if (z >= 40 && a >= 35) return 3;
  if (z >= 15 && a >= 12) return 2;
  return 1;
}

export function getU2BossArchetype(zone) {
  const m = zone % 4;
  if (m === 1) return { id: 'juggernaut', hpMult: 1.8, atkMult: 0.75, regenPct: 0, lootMult: 1.0, xpMult: 1.0 };
  if (m === 2) return { id: 'reaper',     hpMult: 0.75, atkMult: 2.6, regenPct: 0, lootMult: 1.0, xpMult: 1.0 };
  if (m === 3) return { id: 'leech',      hpMult: 1.25, atkMult: 1.5, regenPct: 0.015, lootMult: 1.0, xpMult: 1.0 };
  return              { id: 'warden',     hpMult: 1.6, atkMult: 1.8, regenPct: 0, lootMult: 2.0, xpMult: 2.0 };
}

export function computeU2Mults(s, { forPrestige = false } = {}) {
  const c = s.challenges.completed;
  const active = s.challenges.active;
  const vu = s.void.upgrades;
  const pu = s.fracture.upgrades;
  const ru = s.reckoning.upgrades;
  const mod = s.modulators;

  const globalGridMult = (c.thermal_inversion ? 1.30 : 1.0) * (1 + (mod.resonant_mod || 0) * 0.15);
  const dim = getU2GridDim(s);
  const primaryCells = forPrestige && s.grid.prestigeCells ? s.grid.prestigeCells : s.grid.cells;
  const baseGrid = evaluateU2Grid(primaryCells, dim, globalGridMult, active);

  // Phase XVI: True SA-Optimized Parallel Astral Circuits (passive Idle @ 50% + passive Harvest @ 40%)
  const grid = { ...baseGrid };
  const blend = (secondary, w) => {
    grid.forgeMult += Math.max(0, secondary.forgeMult - 1) * w;
    grid.atkMult += Math.max(0, secondary.atkMult - 1) * w;
    grid.hpMult += Math.max(0, secondary.hpMult - 1) * w;
    grid.dustMult += Math.max(0, secondary.dustMult - 1) * w;
    grid.focusMult += Math.max(0, secondary.focusMult - 1) * w;
    grid.armCostDiv += Math.max(0, secondary.armCostDiv - 1) * w;
    grid.prestigeMult += Math.max(0, secondary.prestigeMult - 1) * w;
    grid.sentinelXpMult += Math.max(0, secondary.sentinelXpMult - 1) * w;
  };
  if (ru.parallel_circuits_2 > 0 && s.grid.idleCells) {
    blend(evaluateU2Grid(s.grid.idleCells, dim, globalGridMult, active), 0.50);
  }
  if (ru.parallel_circuits_3 > 0 && s.grid.harvestCells) {
    blend(evaluateU2Grid(s.grid.harvestCells, dim, globalGridMult, active), 0.40);
  }

  // Astral Sentinel
  const sLvl = s.sentinel.level;
  const sentinelBaseMult = Math.pow(1.35, sLvl);
  const sentinelDustMult = sLvl >= 1 ? 1.40 : 1.0;
  const sentinelShardMult = sLvl >= 3 ? 1.25 : 1.0;
  const sentinelPrismMult = sLvl >= 7 ? 1.30 : 1.0;
  const sentinelArmMult = sLvl >= 10 ? 2.0 : 1.0;
  const sentinelPearlMult = sLvl >= 10 ? 1.35 : 1.0;
  const sentinelCombatLv12 = sLvl >= 12 ? 3.0 : 1.0;
  const sentinelXpMult =
    grid.sentinelXpMult *
    (1 + pu.void_shard_surge * 0.40) *
    (1 + (mod.resonant_mod || 0) * 0.15) *
    (s.fracture.count > 0 || s.reckoning.count > 0 ? 2.0 : 1.0) *
    (sLvl >= 7 ? 2.0 : 1.0);

  // Focus Channels
  const focusEffLvl = Math.log(1 + s.focusProgress / 35) / Math.log(1.25);
  const focusForge = 1 + Math.pow(Math.max(0, focusEffLvl), 0.92) * 0.45;
  const focusCombat = 1 + Math.pow(Math.max(0, focusEffLvl), 0.94) * 0.42;

  // Void Armaments
  const armMult = c.unarmed ? 1.35 : 1.0;
  const edgeLv = active === 'unarmed' ? 0 : s.armaments.astral_edge;
  const aegisLv = active === 'unarmed' ? 0 : s.armaments.obsidian_aegis;
  const thrustLv = active === 'unarmed' ? 0 : s.armaments.chrono_thrusters;
  const siphonLv = active === 'unarmed' ? 0 : s.armaments.entropy_siphon;

  const armAtk = Math.pow((1 + 0.18 * edgeLv) * Math.pow(1.065, edgeLv), armMult) * sentinelArmMult;
  const armHp = Math.pow((1 + 0.20 * aegisLv) * Math.pow(1.072, aegisLv), armMult) * sentinelArmMult;
  const armDmgMitigation = 1 - Math.min(0.40, (0.04 * aegisLv) / (1 + 0.04 * aegisLv));
  const atkSpeed = 1 + 1.5 * (1 - Math.exp(-0.08 * thrustLv));
  const critChance = Math.min(0.50, thrustLv * 0.025);
  const critMult = 1 + critChance * 1.5;
  const armDustMult = Math.pow(1.09, siphonLv);
  const bossShredMult = siphonLv > 0 ? 1 + Math.min(0.40, 0.04 * Math.min(10, 2 + siphonLv * 0.5)) : 1.0;

  // Phase XIV Astral Modulators
  const modAtk = Math.pow(1.18, mod.strike_mod || 0);
  const modHp = Math.pow(1.18, mod.bulwark_mod || 0);
  const modForgeDust = Math.pow(1.16, mod.flux_mod || 0);

  // Chassis Evolutions
  const chassisBoost = c.static_chassis ? 1.5 : 1.0;
  const mark = getChassisMark(s);
  const mk2Atk = mark >= 2 ? 1 + Math.min(3.0, s.rift.maxZoneRun * 0.15) * chassisBoost : 1.0;
  const mk3Hp = mark >= 3 && active !== 'brittle_chassis' ? 1 + 1.2 * chassisBoost : 1.0;
  const mk4Dps = mark >= 4 ? 1 + 0.6 * chassisBoost : 1.0;
  const mk5Both = mark >= 5 ? Math.pow(1 + 0.02 * chassisBoost, getTotalArmamentLevels(s)) : 1.0;

  // Tactical Zone Mastery
  const masteryBase = ru.singularity_mastery > 0 ? 1.10 : 1.06;
  const zoneMastery = Math.pow(masteryBase, s.rift.maxZoneRun / 5);

  // Prestige Upgrades
  const voidForge = Math.pow(2.25, vu.void_forge);
  const voidCombat = Math.pow(2.35, vu.void_combat);
  const voidDust = Math.pow(1.65, vu.void_dust);
  const armCostDiv = (Math.pow(1.40, vu.armament_discount) * grid.armCostDiv) / (active === 'astral_gauntlet' ? 5 : 1);
  const voidShardUp = Math.pow(1.75, vu.void_shard_mult);

  const prismForge = Math.pow(2.50, pu.prism_ascendance);
  const prismCombat = Math.pow(2.45, pu.prism_ascendance) * Math.pow(2.35, pu.void_wall_breaker);
  const prismVoidShard = Math.pow(2.10, pu.void_shard_surge);

  const pearlForge = Math.pow(2.90, ru.entropy_ascendance);
  const pearlCombat = Math.pow(2.85, ru.entropy_ascendance) * Math.pow(2.75, ru.astral_wall_breaker);
  const pearlPrismMult = Math.pow(2.20, ru.prism_surge);
  const pearlSelfMult = Math.pow(1.42, ru.prism_surge);

  // Challenge Rewards
  const chalForge = c.astral_gauntlet ? 6.0 : 1.0;
  const chalCombat = (c.entropy_siege ? 4.0 : 1.0) * (c.astral_gauntlet ? 6.0 : 1.0);
  const chalHp = (c.brittle_chassis ? 2.0 : 1.0) * (active === 'brittle_chassis' ? 0.5 : 1.0);
  const chalDust = (c.dust_drought ? 2.5 : 1.0) * (active === 'dust_drought' ? 0.2 : 1.0);
  const chalShard = c.brittle_chassis ? 1.15 : 1.0;
  const chalPrism = c.dust_drought ? 1.8 : 1.0;
  const chalPearl = (c.entropy_siege ? 2.0 : 1.0) * (c.astral_gauntlet ? 2.5 : 1.0);

  const forgeMult = U2_BALANCE.veteranEchoMult * focusForge * grid.forgeMult * sentinelBaseMult * modForgeDust * voidForge * prismForge * pearlForge * chalForge;
  const atkMult = U2_BALANCE.veteranEchoMult * focusCombat * grid.atkMult * sentinelBaseMult * sentinelCombatLv12 * armAtk * modAtk * critMult * mk2Atk * mk4Dps * mk5Both * zoneMastery * voidCombat * prismCombat * pearlCombat * chalCombat;
  const hpMult = U2_BALANCE.veteranEchoMult * focusCombat * grid.hpMult * sentinelBaseMult * sentinelCombatLv12 * armHp * modHp * mk3Hp * mk5Both * zoneMastery * voidCombat * prismCombat * pearlCombat * chalCombat * chalHp;
  const dustMult = grid.dustMult * armDustMult * modForgeDust * voidDust * chalDust * sentinelDustMult;

  const voidShardMult = voidShardUp * prismVoidShard * grid.prestigeMult * sentinelShardMult * chalShard;
  const prismMult = pearlPrismMult * grid.prestigeMult * sentinelPrismMult * chalPrism;
  const pearlMult = pearlSelfMult * grid.prestigeMult * sentinelPearlMult * chalPearl;

  return {
    grid, forgeMult, atkMult, hpMult, armDmgMitigation, atkSpeed, bossShredMult,
    dustMult, armCostDiv, voidShardMult, prismMult, pearlMult,
    sentinelXpMult, mark,
  };
}

export function getU2EnemyStats(s, zone, isBoss = true) {
  const wb1 = s.fracture.upgrades.void_wall_breaker;
  const wb2 = s.reckoning.upgrades.astral_wall_breaker;
  const active = s.challenges.active;
  const arch = isBoss ? getU2BossArchetype(zone) : null;

  const earlyArmor = Math.pow(U2_BALANCE.earlyArmorBase, Math.min(U2_BALANCE.earlyArmorCapZone, Math.max(0, zone - 1)));
  const band = (start, width) => Math.min(width, Math.max(0, zone - start));
  const modBreak = Math.floor(((s.modulators?.strike_mod || 0) + (s.modulators?.bulwark_mod || 0)) / 2);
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

  const hpMult = ((isBoss || active === 'entropy_siege') ? U2_BALANCE.bossHpMult : 1.0) * (arch ? arch.hpMult : 1.0);
  const atkMult = (isBoss ? U2_BALANCE.bossAtkMult : 1.0) * (arch ? arch.atkMult : 1.0) * (active === 'astral_gauntlet' ? 2.5 : 1.0);

  const maxHp = U2_BALANCE.enemyHpBase * Math.pow(U2_BALANCE.enemyHpZoneGrowth, zone - 1) * earlyArmor * w1 * w2 * w3 * w4 * w5 * w6 * w7 * hpMult;
  const attack = U2_BALANCE.enemyAtkBase * Math.pow(U2_BALANCE.enemyAtkZoneGrowth, zone - 1) *
    Math.pow(1.11, Math.max(0, zone - U2_BALANCE.wall1Start)) *
    Math.pow(1.09, Math.max(0, zone - U2_BALANCE.wall2Start)) *
    Math.pow(1.08, Math.max(0, zone - U2_BALANCE.wall4Start)) * atkMult;

  return { maxHp, attack, archetype: arch };
}

export function getVoidCollapseReward(s, m) {
  if (s.rift.maxZoneRun < U2_BALANCE.voidCollapseZone) return 0;
  const zonePart = Math.pow(U2_BALANCE.voidCollapseZoneGrowth, s.rift.maxZoneRun - U2_BALANCE.voidCollapseBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, s.totalAetherRun)) - 4);
  const aetherPart = Math.pow(logA, 1.0) * 0.35;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.voidShardMult));
}

export function getAstralFractureReward(s, m) {
  if (s.rift.maxZoneRun < U2_BALANCE.astralFractureZone || s.totalAetherRun < U2_BALANCE.astralFractureAether) return 0;
  const zonePart = Math.pow(U2_BALANCE.astralFractureZoneGrowth, s.rift.maxZoneRun - U2_BALANCE.astralFractureBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, s.totalAetherRun)) - 15);
  const aetherPart = Math.pow(logA, 2.2) * 0.05;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.prismMult));
}

export function getReckoningReward(s, m) {
  if (s.rift.maxZoneRun < U2_BALANCE.reckoningZone || s.totalAetherRun < U2_BALANCE.reckoningAether) return 0;
  const zonePart = Math.pow(U2_BALANCE.reckoningZoneGrowth, s.rift.maxZoneRun - U2_BALANCE.reckoningBaseZone);
  const logA = Math.max(1, Math.log10(Math.max(10, s.totalAetherRun)) - 42);
  const aetherPart = Math.pow(logA, 2.4) * 0.14;
  return Math.max(1, Math.floor(zonePart * aetherPart * m.pearlMult));
}

// ============================================================================
// 5. SIMULATION STEPPER & PRESTIGE ACTIONS
// ============================================================================

function getUnlockedNodeIds(s) {
  return Object.values(U2_GRID_NODES)
    .filter((n) => n.id === 'astral_conduit' || n.id === 'void_blade_node' || s.rift.maxZoneAll >= n.unlockZone)
    .map((n) => n.id);
}

function maybeReoptimizeGrid(s) {
  const dim = getU2GridDim(s);
  const unlocked = getUnlockedNodeIds(s);
  const bonusCopies = s.sentinel.level >= 5 ? 1 : 0;
  const active = s.challenges.active;
  s.grid.cells = getCachedSAGrid(unlocked, dim, 'push', active, bonusCopies);
  s.grid.idleCells = getCachedSAGrid(unlocked, dim, 'idle', active, bonusCopies);
  s.grid.harvestCells = getCachedSAGrid(unlocked, dim, 'harvest', active, bonusCopies);
  s.grid.prestigeCells = getCachedSAGrid(unlocked, dim, 'prestige', active, bonusCopies);
  s.grid.lastOptZone = unlocked.length;
  s.grid.lastOptDim = dim;
  s.grid.lastOptBonusCopies = bonusCopies;
}

function stepU2(s, dt) {
  const m = computeU2Mults(s);
  s.totalTime += dt;
  s.runTime += dt;

  const c = s.challenges.completed;
  const maxFocus = 16 + (c.solo_channel ? 40 : 0) + Math.floor(s.rift.maxZoneRun * 0.4);
  const focusPerCh = s.challenges.active === 'solo_channel' ? maxFocus * 0.5 : maxFocus / 4;
  const fMult = m.grid.focusMult * (c.solo_channel ? 2.2 : 1.0);
  s.focusProgress += dt * focusPerCh * fMult;

  // 1. Cascading Forge Tiers
  for (let i = U2_BALANCE.tiers.length - 1; i >= 1; i--) {
    const t = U2_BALANCE.tiers[i];
    if (s.tiers[i].amount > 0) {
      const ms = Math.floor(s.tiers[i].bought / 10);
      const msBonus = ms <= 10 ? Math.pow(1.45, ms) : Math.pow(1.45, 10) * Math.pow(1 + (ms - 10) * 0.4, 2);
      s.tiers[i - 1].amount += s.tiers[i].amount * t.baseProd * msBonus * Math.pow(m.forgeMult, 0.12) * dt;
    }
  }
  {
    const t0 = U2_BALANCE.tiers[0];
    const ms = Math.floor(s.tiers[0].bought / 10);
    const msBonus = ms <= 10 ? Math.pow(1.45, ms) : Math.pow(1.45, 10) * Math.pow(1 + (ms - 10) * 0.4, 2);
    const aetherGain = Math.max(3 * m.forgeMult, s.tiers[0].amount * t0.baseProd * msBonus * m.forgeMult) * dt;
    s.aether += aetherGain;
    s.totalAetherRun += aetherGain;
  }

  for (let i = U2_BALANCE.tiers.length - 1; i >= 0; i--) {
    const t = U2_BALANCE.tiers[i];
    if (s.rift.maxZoneAll < t.unlockZone) continue;
    let bought = 0;
    while (bought < 50) {
      const cost = t.baseCost * Math.pow(t.costScale, s.tiers[i].bought);
      if (s.aether < cost) break;
      s.aether -= cost;
      s.tiers[i].bought++;
      s.tiers[i].amount++;
      bought++;
    }
  }

  let cGuard = 0;
  while (cGuard < 20) {
    const cost = U2_BALANCE.constructBaseCostAether * Math.pow(U2_BALANCE.constructCostScale, s.constructs);
    if (s.aether * 0.35 < cost) break;
    s.aether -= cost;
    s.constructs++;
    cGuard++;
  }

  // Buy Void Armaments (organic late-game Armament Mastery flattens cost scaling across Fracture/Reckoning/7x7 Matrix)
  if (s.challenges.active !== 'unarmed') {
    const scaleReduce =
      (s.fracture.upgrades.auto_void_perks > 0 ? 0.058 : 0) +
      (s.reckoning.upgrades.singularity_mastery > 0 ? 0.032 : 0) +
      (s.reckoning.upgrades.grid_expand_7 > 0 ? 0.025 : 0);
    for (const [aid, cfg] of Object.entries(U2_BALANCE.armaments)) {
      const effAetherScale = Math.max(1.16, cfg.aetherScale - scaleReduce);
      const effDustScale = Math.max(1.14, cfg.dustScale - scaleReduce);
      let aGuard = 0;
      while (aGuard < 10) {
        const lv = s.armaments[aid];
        if (cfg.maxLevel && lv >= cfg.maxLevel) break;
        const aCost = (cfg.baseAether * Math.pow(effAetherScale, lv)) / m.armCostDiv;
        const dCost = (cfg.baseDust * Math.pow(effDustScale, lv)) / m.armCostDiv;
        if (s.aether < aCost || s.voidDust < dCost) break;
        s.aether -= aCost;
        s.voidDust -= dCost;
        s.armaments[aid]++;
        aGuard++;
      }
    }
  }

  // Phase XIV (Z80+): Buy Astral Modulators (Void Dust + Prisms, spending up to 25% of Prisms)
  if (s.rift.maxZoneAll >= 80 && s.fracture.prisms > 0) {
    for (const [mid, cfg] of Object.entries(U2_BALANCE.modulators)) {
      let mGuard = 0;
      while (mGuard < 5) {
        const lv = s.modulators[mid];
        if (lv >= cfg.maxLevel) break;
        const dCost = cfg.baseDust * Math.pow(cfg.dustScale, lv);
        const pCost = Math.floor(cfg.basePrisms * Math.pow(cfg.prismScale, lv));
        if (s.voidDust < dCost || s.fracture.prisms * 0.25 < pCost) break;
        s.voidDust -= dCost;
        s.fracture.prisms -= pCost;
        s.modulators[mid]++;
        mGuard++;
      }
    }
  }

  // 2. Rift Combat & Void Dust Farming
  if (s.constructs > 0) {
    const n = s.constructs;
    const countFactor = n * (1 + 0.02 * n) * Math.pow(1.055, Math.max(0, n - 45));
    const atk = countFactor * U2_BALANCE.constructBaseAtk * m.atkMult;
    const hp = countFactor * U2_BALANCE.constructBaseHp * m.hpMult;
    const dps = atk * m.atkSpeed * m.bossShredMult;
    const regenPerSec = (m.mark >= 3 && s.challenges.active !== 'brittle_chassis') ? hp * 0.04 : 0;

    let remainingDt = dt;
    let zAdvances = 0;
    while (remainingDt > 0 && zAdvances < 20) {
      const boss = getU2EnemyStats(s, s.rift.zone, true);
      const mob = getU2EnemyStats(s, s.rift.zone, false);
      const arch = boss.archetype;
      const auraAtk = arch.id === 'juggernaut' ? 1.60 : (arch.id === 'reaper' || arch.id === 'leech') ? 0.80 : 1.0;
      const auraHp  = arch.id === 'juggernaut' ? 0.75 : (arch.id === 'reaper' || arch.id === 'leech') ? 1.80 : 1.0;
      const effDps = dps * auraAtk;
      const effHp = hp * auraHp;
      const effRegen = regenPerSec * auraHp;
      const bossRegenDps = arch.regenPct > 0 ? boss.maxHp * arch.regenPct : 0;
      const netPlayerDps = effDps - bossRegenDps;
      const timeToKillBoss = netPlayerDps > 0 ? boss.maxHp / netPlayerDps : Infinity;
      const netEnemyDps = Math.max(0, boss.attack * m.armDmgMitigation * m.atkSpeed - effRegen);
      const timeToDie = netEnemyDps > 0 ? effHp / netEnemyDps : Infinity;
      const canBeatBoss = timeToKillBoss <= timeToDie * 1.15 && timeToKillBoss <= 45;

      const minSwings = m.mark >= 4 ? 18 : U2_BALANCE.cellsPerZone;
      const minZoneTime = minSwings / Math.max(1, m.atkSpeed);
      const zoneClearTime = Math.max(minZoneTime, (mob.maxHp * (U2_BALANCE.cellsPerZone - 1) + boss.maxHp) / Math.max(1e-9, effDps));

      const dustPerKill = (1.5 + Math.pow(s.rift.zone, 1.45) * 0.40) * Math.pow(1.075, Math.max(0, s.rift.zone - 40)) * m.dustMult;

      if (canBeatBoss && remainingDt >= zoneClearTime) {
        remainingDt -= zoneClearTime;
        s.voidDust += dustPerKill * (14 + 3.5 * arch.lootMult);
        const xpGain = Math.pow(U2_BALANCE.sentinelXpZoneGrowth, Math.max(0, s.rift.zone - U2_BALANCE.sentinelXpZoneBase)) * U2_BALANCE.sentinelXpBase * m.sentinelXpMult * arch.xpMult;
        s.sentinel.xp += xpGain;
        while (s.sentinel.xp >= U2_BALANCE.sentinelLevelBaseXp * Math.pow(U2_BALANCE.sentinelLevelXpScale, s.sentinel.level)) {
          s.sentinel.xp -= U2_BALANCE.sentinelLevelBaseXp * Math.pow(U2_BALANCE.sentinelLevelXpScale, s.sentinel.level);
          s.sentinel.level++;
        }
        if (s.rift.zone > s.rift.maxZoneRun) s.rift.maxZoneRun = s.rift.zone;
        if (s.rift.zone > s.rift.maxZoneAll) s.rift.maxZoneAll = s.rift.zone;

        if (s.challenges.active) {
          const ch = U2_CHALLENGES.find((x) => x.id === s.challenges.active);
          if (ch && s.rift.maxZoneRun >= ch.goalZone) {
            s.challenges.completed[ch.id] = true;
            s.challenges.active = null;
          }
        }
        if (s.rift.maxZoneAll >= 200) s.reckoning.omegaCleared = true;

        s.rift.zone++;
        zAdvances++;
      } else {
        const killsPerSec = Math.min(m.atkSpeed, dps / Math.max(1, mob.maxHp));
        s.voidDust += killsPerSec * remainingDt * dustPerKill * 0.85;
        remainingDt = 0;
      }
    }
  }
}

function resetU2Run(s) {
  s.runTime = 0;
  s.focusProgress = 0;
  s.aether = 10 + (s.void.count > 0 ? 5000 : 0) + (s.fracture.count > 0 ? 1e6 : 0) + (s.reckoning.count > 0 ? 1e12 : 0);
  s.totalAetherRun = s.aether;
  s.voidDust = 0;
  s.tiers = U2_BALANCE.tiers.map(() => ({ amount: 0, bought: 0 }));
  s.constructs = 0;
  s.armaments = { astral_edge: 0, obsidian_aegis: 0, chrono_thrusters: 0, entropy_siphon: 0 };
  s.rift.zone = 1;
  s.rift.cell = 1;
  s.rift.maxZoneRun = 0;
}

function buyBestUpgrades(currencyGetter, currencySetter, upgradesObj, defs) {
  let bought = true;
  while (bought) {
    bought = false;
    let bestId = null;
    let bestCost = Infinity;
    for (const [id, cfg] of Object.entries(defs)) {
      const lv = upgradesObj[id] || 0;
      if (lv >= cfg.maxLevel) continue;
      const cost = Math.floor(cfg.baseCost * Math.pow(cfg.costScale, lv));
      if (currencyGetter() >= cost && cost < bestCost) {
        bestCost = cost;
        bestId = id;
      }
    }
    if (bestId) {
      currencySetter(currencyGetter() - bestCost);
      upgradesObj[bestId]++;
      bought = true;
    }
  }
}

function doVoidCollapse(s) {
  const m = computeU2Mults(s, { forPrestige: true });
  const gain = getVoidCollapseReward(s, m);
  if (gain <= 0) return 0;
  s.void.count++;
  s.void.shards += gain;
  s.void.totalShards += gain;
  s.void.shardsThisLayer += gain;
  s.challenges.active = null;
  buyBestUpgrades(() => s.void.shards, (v) => (s.void.shards = v), s.void.upgrades, U2_VOID_UPGRADES);
  resetU2Run(s);
  return gain;
}

function doAstralFracture(s) {
  const m = computeU2Mults(s, { forPrestige: true });
  const gain = getAstralFractureReward(s, m);
  if (gain <= 0) return 0;
  s.fracture.count++;
  s.fracture.prisms += gain;
  s.fracture.totalPrisms += gain;
  s.fracture.prismsThisLayer += gain;
  buyBestUpgrades(() => s.fracture.prisms, (v) => (s.fracture.prisms = v), s.fracture.upgrades, U2_PRISM_UPGRADES);

  const keepG4 = s.void.upgrades.grid_expand_4;
  const keepAuto = s.void.upgrades.auto_armaments;
  s.void.count = 0;
  s.void.shards = 0;
  s.void.shardsThisLayer = 0;
  for (const k of Object.keys(s.void.upgrades)) s.void.upgrades[k] = 0;
  s.void.upgrades.grid_expand_4 = keepG4;
  s.void.upgrades.auto_armaments = keepAuto;
  s.challenges.active = null;
  resetU2Run(s);
  return gain;
}

function doReckoning(s) {
  const m = computeU2Mults(s, { forPrestige: true });
  const gain = getReckoningReward(s, m);
  if (gain <= 0) return 0;
  s.reckoning.count++;
  s.reckoning.pearls += gain;
  s.reckoning.totalPearls += gain;
  buyBestUpgrades(() => s.reckoning.pearls, (v) => (s.reckoning.pearls = v), s.reckoning.upgrades, U2_PEARL_UPGRADES);

  const keepG5 = s.fracture.upgrades.grid_expand_5;
  const keepAutoV = s.fracture.upgrades.auto_void_perks;
  s.fracture.count = 0;
  s.fracture.prisms = 0;
  s.fracture.prismsThisLayer = 0;
  for (const k of Object.keys(s.fracture.upgrades)) s.fracture.upgrades[k] = 0;
  s.fracture.upgrades.grid_expand_5 = keepG5;
  s.fracture.upgrades.auto_void_perks = keepAutoV;

  // Modulators reset on Reckoning
  for (const k of Object.keys(s.modulators)) s.modulators[k] = 0;

  const keepG4 = s.void.upgrades.grid_expand_4;
  const keepAutoA = s.void.upgrades.auto_armaments;
  s.void.count = 0;
  s.void.shards = 0;
  s.void.shardsThisLayer = 0;
  for (const k of Object.keys(s.void.upgrades)) s.void.upgrades[k] = 0;
  s.void.upgrades.grid_expand_4 = keepG4;
  s.void.upgrades.auto_armaments = keepAutoA;
  s.challenges.active = null;
  resetU2Run(s);
  return gain;
}

// ============================================================================
// 6. GRID COMPLEXITY BENCHMARK (NAIVE vs SIMULATED ANNEALING ON 7x7, 16 NODES)
// ============================================================================

function verifyGridComplexity() {
  const allNodes = Object.keys(U2_GRID_NODES);
  const naive = naiveU2Grid(allNodes, 7, 1.30, 'push', null, 1);
  const sa = optimizeU2Grid(allNodes, 7, 1.30, 'push', null, 1, true);
  const gapRatio = sa.score / Math.max(1e-9, naive.score);
  const pass =
    Number.isFinite(sa.eval.forgeMult) &&
    Number.isFinite(sa.eval.atkMult) &&
    gapRatio >= 1.15;
  return { pass, naive, sa, gapRatio };
}

// ============================================================================
// 7. EMPIRICAL OPTIMAL TIME-TO-RESET SWEEP (5m .. 24h)
// ============================================================================

const RESET_DURATIONS_MIN = [5, 10, 15, 30, 60, 120, 240, 480, 960, 1440];

function findOptimalResetTime(snapshot, layer) {
  let best = { min: 0, perHour: -1, gain: 0, maxZone: 0 };
  for (const mins of RESET_DURATIONS_MIN) {
    const s = structuredClone(snapshot);
    if (layer === 'reckoning') {
      for (const k of Object.keys(s.modulators)) s.modulators[k] = 0;
    }
    resetU2Run(s);
    const totalSec = mins * 60;
    const step = Math.min(300, Math.max(15, totalSec / 32));
    let elapsed = 0;
    while (elapsed < totalSec) {
      const dt = Math.min(step, totalSec - elapsed);
      stepU2(s, dt);
      elapsed += dt;
    }
    const m = computeU2Mults(s, { forPrestige: true });
    const gain =
      layer === 'void'
        ? getVoidCollapseReward(s, m)
        : layer === 'fracture'
        ? getAstralFractureReward(s, m)
        : getReckoningReward(s, m);
    const perHour = gain / (mins / 60);
    if (perHour > best.perHour) {
      best = { min: mins, perHour, gain, maxZone: s.rift.maxZoneRun };
    }
  }
  return best;
}

// ============================================================================
// 8. FULL 8-PHASE (XI-XVIII) SIMULATION
// ============================================================================

function runFullSimulation() {
  const s = createU2State();
  maybeReoptimizeGrid(s, 'push');

  // Phase start timestamps (days)
  const phaseStarts = { p11: 0 };
  const resetSnapshots = [];
  const captured = new Set();
  const snap = (label, layer) => {
    if (captured.has(label)) return;
    captured.add(label);
    resetSnapshots.push({ label, layer, day: +(s.totalTime / 86400).toFixed(2), state: structuredClone(s) });
  };

  let anomalies = 0;
  const checkHealth = () => {
    const m = computeU2Mults(s);
    for (const v of [s.aether, s.voidDust, m.forgeMult, m.atkMult, m.hpMult, m.sentinelXpMult]) {
      if (!Number.isFinite(v) || Number.isNaN(v)) anomalies++;
    }
  };

  for (let day = 1; day <= 115; day++) {
    const stepSec = day <= 2 ? 120 : 1200;
    const stepsPerDay = Math.round(86400 / stepSec);

    for (let st = 0; st < stepsPerDay; st++) {
      stepU2(s, stepSec);

      // Re-optimize SA grids ONLY when dimension, unlocked node count, or Sentinel Lv.5 bonus changes (memoized!)
      const unlockedCnt = getUnlockedNodeIds(s).length;
      const bonusCopies = s.sentinel.level >= 5 ? 1 : 0;
      if (getU2GridDim(s) !== s.grid.lastOptDim || unlockedCnt !== s.grid.lastOptZone || bonusCopies !== s.grid.lastOptBonusCopies) {
        maybeReoptimizeGrid(s);
      }

      const dNow = +(s.totalTime / 86400).toFixed(2);
      const z = s.rift.maxZoneAll;
      if (!phaseStarts.p12 && z >= 15)  phaseStarts.p12 = dNow;
      if (!phaseStarts.p13 && z >= 45)  phaseStarts.p13 = dNow;
      if (!phaseStarts.p14 && z >= 80)  phaseStarts.p14 = dNow;
      if (!phaseStarts.p15 && z >= 110) phaseStarts.p15 = dNow;
      if (!phaseStarts.p16 && z >= 140) phaseStarts.p16 = dNow;
      if (!phaseStarts.p17 && z >= 165) phaseStarts.p17 = dNow;
      if (!phaseStarts.p18 && z >= 185) phaseStarts.p18 = dNow;
      if (!phaseStarts.z200 && z >= 200) phaseStarts.z200 = dNow;

      // Capture snapshots for empirical reset-time curve
      if (s.void.count >= 8 && s.rift.maxZoneRun >= 24) snap('Early Phase XII (Z24-28)', 'void');
      if (s.rift.maxZoneRun >= 38 && s.rift.maxZoneAll < 44 && s.fracture.count === 0) snap('Approaching Z45 Wall', 'void');
      if (s.fracture.count >= 1 && s.rift.maxZoneRun >= 50) snap('Post-Z45 (Early Fracture)', 'fracture');
      if (s.rift.maxZoneRun >= 102 && s.reckoning.count === 0) snap('Approaching Z110 Wall', 'fracture');
      if (s.reckoning.count >= 1 && s.rift.maxZoneRun >= 118) snap('Post-Z110 (Early Reckoning)', 'reckoning');
      if (s.rift.maxZoneRun >= 160) snap('Approaching Z165 Wall', 'reckoning');
      if (s.rift.maxZoneRun >= 186) snap('Approaching Z200 Omega', 'reckoning');

      const runHrs = s.runTime / 3600;
      const m = computeU2Mults(s, { forPrestige: true });

      if (!s.challenges.active && runHrs >= 4) {
        const nextChal = U2_CHALLENGES.find(
          (ch) => !s.challenges.completed[ch.id] && s.rift.maxZoneAll >= ch.goalZone + 5
        );
        if (nextChal && getVoidCollapseReward(s, m) > 0) {
          doVoidCollapse(s);
          s.challenges.active = nextChal.id;
          maybeReoptimizeGrid(s, 'push');
          continue;
        }
      }

      const pGain = getReckoningReward(s, m);
      if (pGain > 0 && (s.reckoning.count === 0 || (runHrs >= 10 && pGain >= Math.max(2, s.reckoning.totalPearls * 0.25)) || runHrs >= 24)) {
        doReckoning(s);
        maybeReoptimizeGrid(s, 'push');
        continue;
      }

      const fGain = getAstralFractureReward(s, m);
      if (fGain > 0 && pGain < Math.max(2, s.reckoning.totalPearls * 0.25) && (s.fracture.count === 0 || (runHrs >= 8 && fGain >= Math.max(2, s.fracture.prismsThisLayer * 0.20)) || (runHrs >= 20 && pGain === 0))) {
        doAstralFracture(s);
        maybeReoptimizeGrid(s, 'push');
        continue;
      }

      const vGain = getVoidCollapseReward(s, m);
      if (vGain > 0 && (s.void.count === 0 || (runHrs >= (s.void.count < 5 ? 0.5 : 6) && vGain >= Math.max(2, s.void.shardsThisLayer * 0.20)) || (runHrs >= 16 && fGain === 0 && pGain === 0))) {
        doVoidCollapse(s);
        maybeReoptimizeGrid(s, 'push');
        continue;
      }
    }

    checkHealth();
    if (phaseStarts.z200 && day >= Math.ceil(phaseStarts.z200) + 1) break;
  }

  return { state: s, phaseStarts, resetSnapshots, anomalies };
}

// ============================================================================
// 9. RUN & REPORT
// ============================================================================

const t0 = Date.now();
console.log('=== SHATTERED CONTINUUM (PHASES XI-XVIII) ADVERSARIAL 90-DAY SIMULATOR ===\n');

const gridCheck = verifyGridComplexity();
console.log('[1. Grid Optimization Difficulty Gap (7x7, all 16 geometric/thermal nodes)]');
console.log(`  Naive Greedy Grid:      Score ${gridCheck.naive.score.toFixed(2)} | Forge ${gridCheck.naive.eval.forgeMult.toFixed(2)}x | ATK ${gridCheck.naive.eval.atkMult.toFixed(2)}x | HP ${gridCheck.naive.eval.hpMult.toFixed(2)}x | NetHeat ${gridCheck.naive.eval.netHeat}`);
console.log(`  Simulated Annealing:    Score ${gridCheck.sa.score.toFixed(2)} | Forge ${gridCheck.sa.eval.forgeMult.toFixed(2)}x | ATK ${gridCheck.sa.eval.atkMult.toFixed(2)}x | HP ${gridCheck.sa.eval.hpMult.toFixed(2)}x | NetHeat ${gridCheck.sa.eval.netHeat} (RawHeat ${gridCheck.sa.eval.rawPositiveHeat})`);
console.log(`  Optimization Spread:    ${gridCheck.gapRatio.toFixed(2)}x (${gridCheck.pass ? 'PASS' : 'FAIL'})\n`);

console.log('[2. 8-Phase Duration Table (EVERY Phase MUST be <= 14.0d, Total ~80-98d)]');
const sim = runFullSimulation();
const ps = sim.phaseStarts;
const phases = [
  ['Phase XI   (Z1-14)   Shattered Awakening',      ps.p11, ps.p12],
  ['Phase XII  (Z15-44)  Void Collapse',            ps.p12, ps.p13],
  ['Phase XIII (Z45-79)  Astral Fracture',          ps.p13, ps.p14],
  ['Phase XIV  (Z80-109) The Resonance Forge',      ps.p14, ps.p15],
  ['Phase XV   (Z110-139) Singularity Reckoning',   ps.p15, ps.p16],
  ['Phase XVI  (Z140-164) Parallel Astral Circuits',ps.p16, ps.p17],
  ['Phase XVII (Z165-184) The Entropy Crucible',    ps.p17, ps.p18],
  ['Phase XVIII(Z185-200) The True Omega',          ps.p18, ps.z200],
];

let allPhasesOk = Boolean(ps.z200) && ps.z200 >= 80 && ps.z200 <= 98 && sim.anomalies === 0;
for (const [name, start, end] of phases) {
  const dur = (start != null && end != null) ? +(end - start).toFixed(2) : null;
  const ok = dur !== null && dur > 0 && dur <= 14.0;
  if (!ok) allPhasesOk = false;
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name.padEnd(44)} Start D${String(start ?? '-').padStart(5)} -> End D${String(end ?? '-').padStart(5)} | Dur: ${dur !== null ? dur.toFixed(2) + 'd' : 'N/A'}`);
}
console.log(`  Total Completion: Day ${ps.z200 ?? 'NOT REACHED'} | MaxZone: ${sim.state.rift.maxZoneAll} | Sentinel Lv.${sim.state.sentinel.level} | Grid ${getU2GridDim(sim.state)}x${getU2GridDim(sim.state)} | Anomalies: ${sim.anomalies}\n`);

console.log('[3. Empirical Optimal Time-to-Reset Curve (5m..24h Sweep)]');
for (const entry of sim.resetSnapshots) {
  const opt = findOptimalResetTime(entry.state, entry.layer);
  const labelDur = opt.min >= 60 ? `${(opt.min / 60).toFixed(1)}h` : `${opt.min}m`;
  console.log(`  D${String(entry.day).padStart(5)} | ${entry.label.padEnd(30)} (${entry.layer.padEnd(9)}) -> Optimal Reset: ${labelDur.padStart(5)} (Z${opt.maxZone}, ${opt.perHour.toExponential(2)}/hr)`);
}

console.log(`\n=== SUMMARY (${Date.now() - t0}ms) ===`);
console.log(`  Grid Optimization Difficulty (SA/Naive >= 1.15x): ${gridCheck.pass ? 'PASS' : 'FAIL'}`);
console.log(`  All 8 Phases <= 14.0d & Total 80-98d, 0 NaN:      ${allPhasesOk ? 'PASS' : 'FAIL'}`);

if (!gridCheck.pass || !allPhasesOk) process.exitCode = 1;
