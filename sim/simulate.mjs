/**
 * Multi-Month Human-Schedule Balance & Pacing Simulator for Aetherforge (100 Days / 10 Phases).
 *
 * Models a realistic player:
 *  - First 20 minutes: active onboarding (acts every 10s).
 *  - Thereafter (up to 100 days):
 *      * 16 waking hours/day: checks in once per hour for a brief session.
 *      * 8 sleeping hours/night: zero player actions (pure offline/idle progress).
 *
 * Verifies all 10 phases, <=14-day maximum phase duration, ~3-month Zone 200 Omega Victory,
 * and zero NaN/Infinity numeric anomalies.
 */

import { createInitialState } from '../src/engine/state.mjs';
import {
  tick,
  clickAether,
  buyMaxTiers,
  balanceAllFocus,
  buildConstructs,
  setStance,
  buyRelicUpgrade,
  placeGridNode,
  clearGrid,
  saveGridLoadout,
  loadGridLoadout,
  toggleOverdrive,
  harvestAllReadyIncubators,
  upgradeIncubatorTier,
  canCollapse,
  getCollapseReward,
  doCollapse,
  buyPerk,
  startChallenge,
  canConverge,
  getConvergenceReward,
  doConverge,
  buyMetaUpgrade,
  canEternity,
  getEternityReward,
  doEternity,
  buyEternityUpgrade,
  canTranscend,
  getTranscendenceReward,
  doTranscend,
  buyTranscendenceUpgrade,
  getConstructCost,
  getRelicUpgradeCost,
  getPerkCost,
  getMetaUpgradeCost,
  getEternityUpgradeCost,
  getTranscendenceUpgradeCost,
  getUnassignedFocus,
  getGridDimension,
  getIncubatorTierCost,
  isIncubatorUnlocked,
  computeMultipliers,
} from '../src/engine/engine.mjs';
import {
  COLLAPSE_PERKS,
  CONVERGENCE_UPGRADES,
  ETERNITY_UPGRADES,
  TRANSCENDENCE_UPGRADES,
  CHALLENGES,
  INCUBATORS,
} from '../src/engine/config.mjs';
import { formatDuration, formatNumber } from '../src/engine/format.mjs';

function formatDayTime(seconds) {
  if (seconds === undefined) return 'NOT REACHED';
  if (seconds < 3600) return formatDuration(seconds);
  const days = Math.floor(seconds / 86400);
  const hrs = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days === 0) return `${hrs}h ${mins}m`;
  return `Day ${days + 1}, ${String(hrs).padStart(2, '0')}h${String(mins).padStart(2, '0')}m`;
}

function buildGridWithPriority(state, priority) {
  const dim = getGridDimension(state);
  const unlocked = new Set(state.grid.unlockedNodes);
  clearGrid(state);

  const tryPlace = (r, c, id) => {
    if (r < 0 || r >= dim || c < 0 || c >= dim) return false;
    if (!unlocked.has(id)) return false;
    return placeGridNode(state, r * dim + c, id);
  };

  const ampCenters =
    dim === 3
      ? [[1, 1]]
      : dim === 4
      ? [[1, 1], [2, 2], [1, 2], [2, 1]]
      : dim === 5
      ? [[1, 1], [1, 3], [3, 1], [3, 3], [2, 2]]
      : [[1, 1], [1, 4], [4, 1], [4, 4], [2, 2], [3, 3]];

  for (const [r, c] of ampCenters) {
    if (!tryPlace(r, c, 'omega_core')) {
      if (!tryPlace(r, c, 'omega_relay')) {
        tryPlace(r, c, 'amplifier');
      }
    }
  }

  for (let idx = 0; idx < dim * dim; idx++) {
    if (state.grid.cells[idx]) continue;
    for (const id of priority) {
      if (unlocked.has(id) && placeGridNode(state, idx, id)) {
        break;
      }
    }
  }
}

function autoLayoutGrid(state) {
  if (!state.milestones.gridUnlocked || state.grid.unlockedNodes.length === 0) return;

  // Save Idle loadout (Coolants + Focus + Incubators) for Parallel Timeline II
  if (state.convergence.count > 0 || state.eternity.count > 0 || state.transcendence.count > 0) {
    buildGridWithPriority(state, [
      'cosmic_cryo',
      'temporal_nexus',
      'chronometer',
      'prism',
      'mirror',
      'catalyst',
      'amplifier',
    ]);
    saveGridLoadout(state, 'idle');
  }

  // Save Harvest loadout (Prestige & Loot) for Parallel Timeline III
  if ((state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0) {
    buildGridWithPriority(state, [
      'timeline_anchor',
      'omega_relay',
      'singularity_lens',
      'omega_core',
      'astral_prism',
      'mirror',
      'void_conduit',
      'amplifier',
    ]);
    saveGridLoadout(state, 'harvest');
  }

  // Active Push loadout
  buildGridWithPriority(state, [
    'omega_core',
    'astral_prism',
    'void_conduit',
    'quantum_core',
    'timeline_anchor',
    'cosmic_cryo',
    'temporal_nexus',
    'siphon',
    'singularity_lens',
    'mirror',
    'bastion_core',
    'catalyst',
    'chronometer',
    'prism',
    'omega_relay',
    'amplifier',
  ]);
  saveGridLoadout(state, 'push');
  loadGridLoadout(state, 'push');
}

function spendPerksSmartly(state) {
  const autoPriority = ['auto_forge', 'auto_construct', 'auto_focus'];
  for (const id of autoPriority) {
    if ((state.collapse.perks[id] || 0) === 0) {
      const cost = getPerkCost(id, 0);
      if (state.collapse.shards >= cost * 1.3) buyPerk(state, id);
    }
  }

  if (state.milestones.incubatorsUnlocked) {
    for (const inc of INCUBATORS) {
      if (!isIncubatorUnlocked(state, inc)) continue;
      const tier = state.incubators[inc.id].tier;
      const cost = getIncubatorTierCost(inc, tier);
      if (cost <= state.collapse.shards * 0.30) {
        upgradeIncubatorTier(state, inc.id);
      }
    }
  }

  let bought = true;
  let guard = 0;
  while (bought && guard < 40) {
    bought = false;
    guard++;
    let bestId = null;
    let bestScore = -1;
    for (const p of COLLAPSE_PERKS) {
      if (p.isAutomation) continue;
      const lvl = state.collapse.perks[p.id] || 0;
      const cost = getPerkCost(p.id, lvl);
      if (cost > state.collapse.shards) continue;
      const weight =
        p.id === 'iron_constructs' ? 1.6 :
        p.id === 'spark_memory' ? 1.5 :
        p.id === 'focus_reservoir' ? 1.25 :
        p.id === 'shard_harvest' ? 1.2 :
        p.id === 'cost_attunement' ? 1.1 : 0.8;
      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestId = p.id;
      }
    }
    if (bestId) {
      buyPerk(state, bestId);
      bought = true;
    }
  }
}

function spendMetaSmartly(state) {
  if ((state.convergence.upgrades.grid_expand_4 || 0) === 0) {
    if (state.convergence.chronons >= getMetaUpgradeCost('grid_expand_4', 0)) {
      buyMetaUpgrade(state, 'grid_expand_4');
    }
  }

  let bought = true;
  let guard = 0;
  while (bought && guard < 30) {
    bought = false;
    guard++;
    let bestId = null;
    let bestScore = -1;
    for (const u of CONVERGENCE_UPGRADES) {
      const lvl = state.convergence.upgrades[u.id] || 0;
      const cost = getMetaUpgradeCost(u.id, lvl);
      if (cost > state.convergence.chronons) continue;
      const weight =
        u.id === 'chrono_mastery' ? 1.6 :
        u.id === 'rift_piercer' ? 1.5 :
        u.id === 'grid_overcharge' ? 1.3 :
        u.id === 'eternal_perks' ? 1.25 : 1.15;
      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestId = u.id;
      }
    }
    if (bestId) {
      buyMetaUpgrade(state, bestId);
      bought = true;
    }
  }
}

function spendEternitySmartly(state) {
  if ((state.eternity.upgrades.grid_expand_5 || 0) === 0) {
    if (state.eternity.essence >= getEternityUpgradeCost('grid_expand_5', 0)) {
      buyEternityUpgrade(state, 'grid_expand_5');
    }
  }

  let bought = true;
  let guard = 0;
  while (bought && guard < 30) {
    bought = false;
    guard++;
    let bestId = null;
    let bestScore = -1;
    for (const u of ETERNITY_UPGRADES) {
      const lvl = state.eternity.upgrades[u.id] || 0;
      const cost = getEternityUpgradeCost(u.id, lvl);
      if (cost > state.eternity.essence) continue;
      const weight =
        u.id === 'spire_breaker' ? 1.65 :
        u.id === 'eternal_ascendance' ? 1.55 : 1.3;
      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestId = u.id;
      }
    }
    if (bestId) {
      buyEternityUpgrade(state, bestId);
      bought = true;
    }
  }
}

function spendTranscendenceSmartly(state) {
  if ((state.transcendence.upgrades.grid_expand_6 || 0) === 0) {
    if (state.transcendence.cores >= getTranscendenceUpgradeCost('grid_expand_6', 0)) {
      buyTranscendenceUpgrade(state, 'grid_expand_6');
    }
  }
  if ((state.transcendence.upgrades.parallel_timeline_3 || 0) === 0) {
    if (state.transcendence.cores >= getTranscendenceUpgradeCost('parallel_timeline_3', 0)) {
      buyTranscendenceUpgrade(state, 'parallel_timeline_3');
    }
  }

  let bought = true;
  let guard = 0;
  while (bought && guard < 30) {
    bought = false;
    guard++;
    let bestId = null;
    let bestScore = -1;
    for (const u of TRANSCENDENCE_UPGRADES) {
      const lvl = state.transcendence.upgrades[u.id] || 0;
      const cost = getTranscendenceUpgradeCost(u.id, lvl);
      if (cost > state.transcendence.cores) continue;
      const weight =
        u.id === 'horizon_breaker' ? 1.7 :
        u.id === 'cosmic_ascendance' ? 1.6 :
        u.id === 'omega_resonance' ? 1.45 :
        u.id === 'essence_cascade' ? 1.3 : 1.2;
      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestId = u.id;
      }
    }
    if (bestId) {
      buyTranscendenceUpgrade(state, bestId);
      bought = true;
    }
  }
}

function performPlayerSession(state, t, ctx) {
  // 1. Harvest any ripe Temporal Incubators (>= 100% mature)
  if (state.milestones.incubatorsUnlocked) {
    const mults = computeMultipliers(state);
    harvestAllReadyIncubators(state, 1.0, mults.incubatorYieldMult);
  }

  // 2. Focus allocation
  const focusLocked =
    state.challenges.active === 'silent_forge' ||
    state.challenges.active === 'singularity_debt' ||
    state.challenges.active === 'omega_gauntlet';
  if (state.milestones.focusUnlocked && getUnassignedFocus(state) > 0 && !focusLocked) {
    balanceAllFocus(state);
  }

  // 3. Relic Shard upgrades
  let rGuard = 0;
  while (rGuard < 20) {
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

  // 4. Constructs & Stance
  if (state.milestones.riftUnlocked) {
    let cGuard = 0;
    while (cGuard < 25 && getConstructCost(state) <= state.aether * 0.45) {
      buildConstructs(state, 1);
      cGuard++;
    }
    setStance(state, state.rift.respawnTimer > 0 ? 'bastion' : 'vanguard');
  }

  // 5. Forge Tiers
  buyMaxTiers(state);

  // 6. Spend any passively-accumulated currencies
  if (state.collapse.shards > 0) spendPerksSmartly(state);
  if (state.convergence.chronons > 0) spendMetaSmartly(state);
  if (state.eternity.essence > 0) spendEternitySmartly(state);
  if (state.transcendence.cores > 0) spendTranscendenceSmartly(state);

  // 7. Re-optimize Resonance Grid if new nodes, grid dimension, or Parallel Timeline III unlocked
  const dim = getGridDimension(state);
  const hasP3 = (state.transcendence.upgrades.parallel_timeline_3 || 0) > 0 ? 1 : 0;
  if (
    state.milestones.gridUnlocked &&
    (state.grid.unlockedNodes.length !== ctx.lastGridNodes ||
      dim !== ctx.lastGridDim ||
      hasP3 !== ctx.lastP3)
  ) {
    autoLayoutGrid(state);
    ctx.lastGridNodes = state.grid.unlockedNodes.length;
    ctx.lastGridDim = dim;
    ctx.lastP3 = hasP3;
  }

  // 8. Activate Overdrive bursts during active check-in when bank >= 60s
  if (!state.overdrive.active && state.overdrive.bankSeconds >= 60) {
    toggleOverdrive(state);
  }

  // 9. Prestige & Challenge decisions
  const timeStuck = t - ctx.lastZoneAdvanceTime;

  // Priority A: Transcendence (Layer 4)
  if (canTranscend(state) && !state.challenges.active) {
    const reward = getTranscendenceReward(state);
    const minT =
      state.transcendence.count === 0
        ? 1
        : Math.max(2, Math.floor(ctx.coresThisLayer * 0.35));
    if (reward >= minT && (state.transcendence.count === 0 || timeStuck >= 7200)) {
      doTranscend(state);
      ctx.coresThisLayer += reward;
      ctx.essenceThisLayer = 0;
      ctx.chrononsThisLayer = 0;
      ctx.shardsThisLayer = 0;
      spendTranscendenceSmartly(state);
      autoLayoutGrid(state);
      ctx.lastZoneAdvanceTime = t;
      ctx.lastMaxZone = 0;
      ctx.record(`transcendence_${state.transcendence.count}`, t);
      return;
    }
  }

  // Priority B: Eternity (Layer 3)
  if (canEternity(state) && !state.challenges.active) {
    const reward = getEternityReward(state);
    const minE = state.eternity.count === 0 ? 1 : Math.max(2, Math.floor(ctx.essenceThisLayer * 0.4));
    if (reward >= minE && (state.eternity.count === 0 || timeStuck >= 3600)) {
      doEternity(state);
      ctx.essenceThisLayer += reward;
      ctx.chrononsThisLayer = 0;
      ctx.shardsThisLayer = 0;
      spendEternitySmartly(state);
      autoLayoutGrid(state);
      ctx.lastZoneAdvanceTime = t;
      ctx.lastMaxZone = 0;
      ctx.record(`eternity_${state.eternity.count}`, t);
      return;
    }
  }

  // Priority C: Convergence (Layer 2)
  if (canConverge(state) && !state.challenges.active) {
    const reward = getConvergenceReward(state);
    const minC = state.convergence.count === 0 ? 1 : Math.max(2, Math.floor(ctx.chrononsThisLayer * 0.45));
    if (reward >= minC && (state.convergence.count === 0 || timeStuck >= 1800)) {
      doConverge(state);
      ctx.chrononsThisLayer += reward;
      ctx.shardsThisLayer = 0;
      spendMetaSmartly(state);
      autoLayoutGrid(state);
      ctx.lastZoneAdvanceTime = t;
      ctx.lastMaxZone = 0;
      ctx.record(`convergence_${state.convergence.count}`, t);
      return;
    }
  }

  // Priority D: Challenges (attempt when maxZoneAll comfortably exceeds goalZone)
  if (
    !state.challenges.active &&
    (state.collapse.count >= 1 || state.convergence.count >= 1 || state.transcendence.count >= 1)
  ) {
    for (const ch of CHALLENGES) {
      if (state.challenges.completed[ch.id]) continue;
      const margin = ch.tier === 3 ? 10 : 3;
      if (state.rift.maxZoneAll >= ch.goalZone + margin && timeStuck >= 180) {
        startChallenge(state, ch.id);
        spendPerksSmartly(state);
        ctx.lastZoneAdvanceTime = t;
        ctx.lastMaxZone = 0;
        return;
      }
    }
  }

  // Priority E: Collapse (Layer 1)
  if (canCollapse(state) && !state.challenges.active) {
    const reward = getCollapseReward(state);
    const minReward =
      state.collapse.count === 0 ? 3 : Math.max(5, Math.floor(ctx.shardsThisLayer * 0.35));
    const stallThreshold = state.collapse.count === 0 ? 120 : 1200;
    if (reward >= minReward && timeStuck >= stallThreshold) {
      doCollapse(state);
      ctx.shardsThisLayer += reward;
      spendPerksSmartly(state);
      ctx.lastZoneAdvanceTime = t;
      ctx.lastMaxZone = 0;
      ctx.record(`collapse_${state.collapse.count}`, t);
    }
  }
}

export function runMultiWeekSimulation({ maxDays = 100 } = {}) {
  const state = createInitialState(0);
  const maxSec = maxDays * 86400;
  const milestones = {};
  const record = (key, t) => {
    if (!(key in milestones)) milestones[key] = t;
  };

  const ctx = {
    lastZoneAdvanceTime: 0,
    lastMaxZone: 0,
    lastGridNodes: 0,
    lastGridDim: 3,
    lastP3: 0,
    shardsThisLayer: 0,
    chrononsThisLayer: 0,
    essenceThisLayer: 0,
    coresThisLayer: 0,
    record,
  };

  const run1ZoneTimes = {};
  const run2ZoneTimes = {};
  const zoneFirstClearedAt = {};
  const anomalies = [];

  let t = 0;
  let nextCheckIn = 0;

  while (t < maxSec) {
    // Adaptive time step: 1s for first 25m, 60s for rest of Day 1, 1800s (30m) for Days 2-100
    const dt = t < 1500 ? 1 : t < 86400 ? 60 : 1800;

    if (t < 25 && state.tiers[0].bought < 2 && state.collapse.count === 0) {
      clickAether(state);
      clickAether(state);
    }

    const hourOfDay = Math.floor((t % 86400) / 3600);
    const isSleeping = t >= 1800 && (hourOfDay >= 23 || hourOfDay < 7); // 8h sleep block

    if (!isSleeping && t >= nextCheckIn) {
      performPlayerSession(state, t, ctx);
      nextCheckIn = t < 1500 ? t + 10 : t + 3600;
    }

    tick(state, dt);
    t += dt;

    if (state.rift.maxZoneRun > ctx.lastMaxZone) {
      for (let z = ctx.lastMaxZone + 1; z <= state.rift.maxZoneRun; z++) {
        if (
          state.collapse.count === 0 &&
          state.convergence.count === 0 &&
          state.eternity.count === 0 &&
          state.transcendence.count === 0
        ) {
          run1ZoneTimes[z] = state.runTime;
        } else if (
          state.collapse.count === 1 &&
          state.convergence.count === 0 &&
          state.eternity.count === 0 &&
          state.transcendence.count === 0
        ) {
          run2ZoneTimes[z] = state.runTime;
        }
        if (!(z in zoneFirstClearedAt)) zoneFirstClearedAt[z] = t;
      }
      ctx.lastMaxZone = state.rift.maxZoneRun;
      ctx.lastZoneAdvanceTime = t;
    }

    // Milestones
    if (state.tiers[0].bought >= 1) record('first_t1', t);
    if (state.milestones.focusUnlocked) record('focus_unlock', t);
    if (state.milestones.riftUnlocked) record('rift_unlock', t);
    if (state.milestones.gridUnlocked) record('grid_unlock', t);
    if (state.milestones.collapseUnlocked) record('collapse_unlock', t);
    if (state.milestones.incubatorsUnlocked) record('incubators_unlock', t);
    if (state.milestones.convergenceUnlocked) record('convergence_unlock', t);
    if (state.milestones.eternityUnlocked) record('eternity_unlock', t);
    if (state.milestones.transcendenceUnlocked) record('transcendence_unlock', t);
    if (getGridDimension(state) >= 4) record('grid_4x4', t);
    if (getGridDimension(state) >= 5) record('grid_5x5', t);
    if (getGridDimension(state) >= 6) record('grid_6x6', t);
    if ((state.transcendence.upgrades.parallel_timeline_3 || 0) > 0) record('parallel_timeline_3', t);
    if (state.eternity.spireCleared) record('spire_victory', t);
    if (state.transcendence.omegaCleared) record('omega_victory', t);

    // Phase boundary markers (Phases 1..10)
    if (state.rift.maxZoneAll >= 60) record('phase5_astral', t);
    if (state.rift.maxZoneAll >= 95) record('phase7_spire', t);
    if (state.rift.maxZoneAll >= 135) record('phase9_parallel', t);
    if (state.rift.maxZoneAll >= 166) record('phase10_omega', t);

    for (let i = 0; i < state.tiers.length; i++) {
      if (state.tiers[i].bought >= 1) record(`tier_${i + 1}`, t);
    }
    for (const ch of CHALLENGES) {
      if (state.challenges.completed[ch.id]) record(`chal_${ch.id}`, t);
    }

    if (
      !Number.isFinite(state.aether) ||
      state.aether < 0 ||
      !Number.isFinite(state.rift.enemyMaxHp) ||
      !Number.isFinite(state.collapse.shards) ||
      !Number.isFinite(state.convergence.chronons) ||
      !Number.isFinite(state.eternity.essence) ||
      !Number.isFinite(state.transcendence.cores)
    ) {
      anomalies.push(
        `Invalid numeric state (aether=${state.aether}, hp=${state.rift.enemyMaxHp}) at t=${formatDayTime(t)}`
      );
      break;
    }
  }

  return {
    milestones,
    run1ZoneTimes,
    run2ZoneTimes,
    zoneFirstClearedAt,
    finalState: state,
    anomalies,
  };
}

function checkWindow(name, value, minSec, maxSec, results) {
  const pass = value !== undefined && value >= minSec && value <= maxSec;
  results.push({
    name,
    value: formatDayTime(value),
    target: `${formatDayTime(minSec)} – ${formatDayTime(maxSec)}`,
    pass,
  });
}

if (process.argv[1] && process.argv[1].endsWith('simulate.mjs')) {
  const sim = runMultiWeekSimulation({ maxDays: 100 });
  const m = sim.milestones;
  const s = sim.finalState;
  const mults = computeMultipliers(s);

  console.log(`\n========================================================================`);
  console.log(`  AETHERFORGE 100-DAY HUMAN-SCHEDULE SIMULATION (10 PHASES)`);
  console.log(`  (Active first 20m -> Hourly check-ins 16h/day + 8h overnight sleep)`);
  console.log(`========================================================================`);

  const rows = [
    ['Phase I:    First Spark Emitter (T1)', m.first_t1],
    ['Phase I:    Focus Pool Unlocked', m.focus_unlock],
    ['Phase I:    Rift Expeditions Unlocked', m.rift_unlock],
    ['Phase I:    Zone 4 (3×3 Resonance Grid)', m.grid_unlock],
    ['Phase II:   First Collapse Executed', m.collapse_1],
    ['Phase III:  Temporal Incubators (Zone 15)', m.incubators_unlock],
    ['Phase III:  Tier-1 Challenges Done (Z20)', m.chal_iron_rift],
    ['Phase IV:   First Convergence Executed', m.convergence_1],
    ['Phase IV:   4×4 Resonance Grid Unlocked', m.grid_4x4],
    ['Phase IV:   Void Loom (T7)', m.tier_7],
    ['Phase V:    Astral Sanctum (Z60)', m.phase5_astral],
    ['Phase V:    Astral Loom (T8)', m.tier_8],
    ['Phase V:    Trial: Singularity Debt (Z56)', m.chal_singularity_debt],
    ['Phase VI:   First Eternity Executed (Z68)', m.eternity_1],
    ['Phase VI:   5×5 Resonance Grid Unlocked', m.grid_5x5],
    ['Phase VI:   Eternity Engine (T9)', m.tier_9],
    ['Phase VII:  Singularity Spire Ascent (Z95)', m.phase7_spire],
    ['Phase VII:  Genesis Singularity (T10)', m.tier_10],
    ['Phase VII:  Zone 100 Spire Victory', m.spire_victory],
    ['Phase VIII: First Transcendence Executed', m.transcendence_1],
    ['Phase VIII: 6×6 Resonance Grid Unlocked', m.grid_6x6],
    ['Phase VIII: Cosmic Weaver (T11)', m.tier_11],
    ['Phase VIII: Transcendent Loom (T12)', m.tier_12],
    ['Phase VIII: Cosmic Trial: Entropy (Z115)', m.chal_cosmic_entropy],
    ['Phase IX:   Parallel Timeline III', m.parallel_timeline_3],
    ['Phase IX:   Parallel Rift (Z135)', m.phase9_parallel],
    ['Phase IX:   Cosmic Trial: Void Eclipse (Z128)', m.chal_void_eclipse],
    ['Phase IX:   Parallel Continuum (T13)', m.tier_13],
    ['Phase X:    Omega Horizon (Z166)', m.phase10_omega],
    ['Phase X:    Cosmic Trial: Omega Gauntlet (Z162)', m.chal_omega_gauntlet],
    ['Phase X:    Omega Singularity (T14)', m.tier_14],
    ['Phase X:    Zone 200 OMEGA VICTORY!', m.omega_victory],
  ];

  for (const [label, t] of rows) {
    console.log(`  ${label.padEnd(48)} ${formatDayTime(t)}`);
  }

  console.log(`\n  --- Zone Progression Milestones (Walls & Breakthroughs) ---`);
  for (const z of [10, 20, 25, 42, 68, 85, 100, 115, 135, 150, 166, 185, 200]) {
    console.log(`  Zone ${String(z).padStart(3)}: ${formatDayTime(sim.zoneFirstClearedAt[z])}`);
  }

  const D = 86400;
  const phaseBoundaries = [
    ['Phase I   (Start -> Grid Z4)', 0, m.grid_unlock],
    ['Phase II  (Grid Z4 -> Collapse #1)', m.grid_unlock, m.collapse_1],
    ['Phase III (Collapse #1 -> Convergence #1)', m.collapse_1, m.convergence_1],
    ['Phase IV  (Convergence #1 -> Astral Z60)', m.convergence_1, m.phase5_astral],
    ['Phase V   (Astral Z60 -> Eternity #1)', m.phase5_astral, m.eternity_1],
    ['Phase VI  (Eternity #1 -> Spire Z95)', m.eternity_1, m.phase7_spire],
    ['Phase VII (Spire Z95 -> Transcendence #1)', m.phase7_spire, m.transcendence_1],
    ['Phase VIII(Transcendence #1 -> Parallel Z135)', m.transcendence_1, m.phase9_parallel],
    ['Phase IX  (Parallel Z135 -> Omega Z166)', m.phase9_parallel, m.phase10_omega],
    ['Phase X   (Omega Z166 -> Z200 Victory)', m.phase10_omega, m.omega_victory],
  ];

  console.log(`\n  --- Per-Phase Duration Check (Target: EVERY Phase <= 14.0d) ---`);
  const checks = [];
  for (const [label, start, end] of phaseBoundaries) {
    const dur = start !== undefined && end !== undefined ? end - start : Infinity;
    const durDays = Number.isFinite(dur) ? `${(dur / D).toFixed(2)}d` : 'N/A';
    const pass = Number.isFinite(dur) && dur >= 0 && dur <= 14 * D;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${label.padEnd(46)} ${durDays}`);
    checks.push({
      name: label,
      value: durDays,
      target: '<= 14.0d',
      pass,
    });
  }

  console.log(`\n  --- End of 100-Day Snapshot ---`);
  console.log(`  Max Zone Ever: ${s.rift.maxZoneAll} | Best Aether: ${formatNumber(s.bestAetherRun)} | Grid: ${getGridDimension(s)}×${getGridDimension(s)}`);
  console.log(`  Forge Mult: ${formatNumber(mults.forgeMult)}× | Combat Mult: ${formatNumber(mults.combatMult)}×`);
  console.log(`  Shards: ${formatNumber(s.collapse.totalShards)} | Chronons: ${formatNumber(s.convergence.totalChronons)} | Essence: ${formatNumber(s.eternity.totalEssence)} | Cosmic Cores: ${formatNumber(s.transcendence.totalCores)}`);

  checkWindow('Phase I: Focus Pool Unlock', m.focus_unlock, 45, 120, checks);
  checkWindow('Phase I: Rift Expeditions Unlock', m.rift_unlock, 150, 300, checks);
  checkWindow('Phase I: Grid Unlock (Z4)', m.grid_unlock, 420, 960, checks);
  checkWindow('Phase II: First Collapse', m.collapse_1, 1080, 3000, checks);
  checkWindow('Phase IV: First Convergence', m.convergence_1, 12 * 3600, 4 * D, checks);
  checkWindow('Phase VI: First Eternity', m.eternity_1, 14 * D, 28 * D, checks);
  checkWindow('Phase VIII: First Transcendence', m.transcendence_1, 36 * D, 54 * D, checks);
  checkWindow('Phase X: Zone 200 Omega Victory', m.omega_victory, 72 * D, 96 * D, checks);

  checks.push({
    name: 'Zero NaN/Infinity Anomalies',
    value: String(sim.anomalies.length),
    target: '0',
    pass: sim.anomalies.length === 0,
  });

  console.log(`\n========================================================================`);
  console.log(`  100-DAY PACING ASSERTIONS`);
  console.log(`========================================================================`);
  let failed = 0;
  for (const c of checks) {
    const icon = c.pass ? 'PASS' : 'FAIL';
    if (!c.pass) failed++;
    console.log(`  [${icon}] ${c.name.padEnd(46)} actual=${c.value.padEnd(18)} target=${c.target}`);
  }
  console.log(`========================================================================\n`);

  if (failed > 0) process.exitCode = 1;
}
