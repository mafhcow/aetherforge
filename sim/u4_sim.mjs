/**
 * The Axiom Citadel (Phases XXVII–XXXIV, Zones 1–240) Real-Engine Principled Simulator.
 *
 * Activity period is the SOLE constraint (`5m`, `10m`, `15m`, `30m`, `Std 2h`, `Idle 4h`).
 * Zero arbitrary wall-clock floors (`minRealignHrs = intervalHrs`); constant 300s engine chunking;
 * cadence-invariant climb-knee guards; uses real `sim/u4_solvers.mjs` layouts for
 * Tessellation Vault, Flux Manifold, and Axiom Circuit Grid!
 */

import { createInitialState } from '../src/engine/state.mjs';
import {
  switchContinuum,
  computeU4Multipliers,
  getU4ConstructStats,
  getU4EnemyStats,
  buyMaxU4Tiers,
  buildU4Constructs,
  getU4ArmamentCost,
  buyU4Armament,
  upgradeU4Chassis,
  setU4WardenDiscipline,
  setU4Stance,
  setU4Sector,
  toggleU4Overdrive,
  getVisibleU4Perks,
  getU4PerkCost,
  buyU4Perk,
  U4_SMART_PERK_WEIGHTS,
  getU4SmartPerkRecommendation,
  canAxiomRealign,
  doAxiomRealignment,
  startU4Challenge,
  abandonU4Challenge,
  tickU4,
} from '../src/engine/engine.mjs';
import {
  U4_PHASES,
  U4_ARMAMENTS,
  U4_CHALLENGES,
  U4_VAULT_STAGES,
  U4_VAULT_BLESSINGS,
} from '../src/engine/u4Config.mjs';
import { getU4GridDimension, saveU4GridLoadout, loadU4GridLoadout } from '../src/engine/u4Grid.mjs';
import { getU4ManifoldRadius, getU4ManifoldInventory } from '../src/engine/u4Manifold.mjs';
import {
  isU4VaultUnlocked,
  canExpandU4VaultStage,
  expandU4VaultStage,
  getU4VaultBlessingCap,
  getU4VaultBlessingCost,
  buyU4VaultBlessing,
} from '../src/engine/u4Vault.mjs';
import { solveU4Vault, solveU4Manifold, solveU4Grid } from './u4_solvers.mjs';

// Shared deterministic memo caches across profiles (same unlock state => identical optimal layout!)
const GLOBAL_MANIFOLD_CACHE = new Map();
const GLOBAL_GRID_CACHE = new Map();

function syncU4Solvers(state, cache) {
  const u4 = state.u4;
  const z = u4.rift.maxZoneAll || 1;

  // 1. Vault stage expansion + polyomino solver
  if (isU4VaultUnlocked(state)) {
    while (canExpandU4VaultStage(state)) expandU4VaultStage(state);
    const vSig = `${u4.vault.stage}:${Math.floor(z / 15)}`;
    if (vSig !== cache.vaultSig) {
      const res = solveU4Vault(u4, { deep: false, restarts: 3, lnsIters: 20, bnbNodeCap: 600 });
      u4.vault.placements = res.placements;
      cache.vaultSig = vSig;
    }
  }

  // 2. Flux Manifold solver (memoized across all 6 profiles by ring + 30-zone band; <30s total!)
  const rad = getU4ManifoldRadius(u4);
  const mSig = `${rad}:${Math.floor(z / 30)}`;
  if (mSig !== cache.manifoldSig) {
    let res = GLOBAL_MANIFOLD_CACHE.get(mSig);
    if (!res) {
      res = solveU4Manifold(u4, { deep: rad >= 5, saIters: rad >= 5 ? 500 : 180 });
      GLOBAL_MANIFOLD_CACHE.set(mSig, res);
    }
    const prevBonus = cache.manifoldBonus || 0;
    if (res.eval.totalSinkBonusSum >= prevBonus - 1e-6 || rad > (cache.manifoldRad || 0)) {
      u4.manifold.cells = res.cells.map((c) => (c ? { ...c } : null));
      cache.manifoldBonus = res.eval.totalSinkBonusSum;
      cache.manifoldRad = rad;
    }
    cache.manifoldSig = mSig;
  }

  // 3. Axiom Circuit Grid (re-solve when dim, unlocked nodes, or Warden Lv.20 meltdown cap changes)
  const dim = getU4GridDimension(u4);
  const w20 = (u4.warden?.level || 0) >= 20 ? 1 : 0;
  const gSig = `${dim}:${u4.grid.unlockedNodes.length}:${w20}`;
  if (gSig !== cache.gridSig) {
    const mults = computeU4Multipliers(state);
    const ctx = { manifoldSinkSum: mults.manifold.baseSinkBonusSum, vaultScore: mults.vault.totalScore };
    const ctxKey = `${gSig}:${Math.round(ctx.manifoldSinkSum)}:${Math.round(ctx.vaultScore / 50)}`;

    for (const mode of ['push', 'harvest', 'farm']) {
      const key = `${mode}:${ctxKey}`;
      let res = GLOBAL_GRID_CACHE.get(key);
      if (!res) {
        res = solveU4Grid(u4, mode, ctx, { deep: true, restarts: 10, steps: 1000 });
        GLOBAL_GRID_CACHE.set(key, res);
      }
      u4.grid.cells = res.cells.slice();
      saveU4GridLoadout(state, mode);
    }

    loadU4GridLoadout(state, u4.grid.activeLoadout || 'push');
    cache.gridSig = gSig;
  }
}

const DEFAULT_PERK_WEIGHTS = U4_SMART_PERK_WEIGHTS;

function buySmartU4VaultBlessings(state, w = DEFAULT_PERK_WEIGHTS) {
  const u4 = state.u4;
  if (!isU4VaultUnlocked(state)) return;

  while (canExpandU4VaultStage(state)) expandU4VaultStage(state);

  const nextStage = U4_VAULT_STAGES.find((s) => s.stage === (u4.vault.stage || 1) + 1);
  const savingForStage =
    nextStage &&
    (u4.rift.maxZoneAll || 1) >= nextStage.unlockZone &&
    u4.vault.essence < nextStage.costEssence;

  const capLv = getU4VaultBlessingCap(u4);
  const masteryMult = 1 + (u4.perks?.vault_mastery || 0) * 0.22;
  const dLog = (curLv, r) => Math.log(1 + r / (1 + curLv * r));

  for (let g = 0; g < 25; g++) {
    const essence = u4.vault.essence;
    const mults = computeU4Multipliers(state);
    const essencePerHr = mults.vault?.essencePerHr || 0;
    const rowW = (mults.rowRewardMult || 1) < 4.0 ? 0.38 : 0.14;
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

    if (!bestAff) break;

    if (savingForStage && bestAff.cost > nextStage.costEssence * w.saveTrivialPct) break;

    if (bestTarget && bestTarget.roi > bestAff.roi * w.saveRatio) {
      if (bestAff.cost > bestTarget.cost * w.saveTrivialPct) break;
    }

    if (!buyU4VaultBlessing(state, bestAff.id)) break;
  }
}

function buySmartU4Perks(state, actionIntervalMin, recentRunShards, w = DEFAULT_PERK_WEIGHTS) {
  for (let g = 0; g < 35; g++) {
    const rec = getU4SmartPerkRecommendation(state, null, {
      actionIntervalMin,
      recentRunShards,
      weights: w,
    });
    if (!rec.buyId || !buyU4Perk(state, rec.buyId)) break;
  }
}

function botSpendU4(state, isHarvestRun, actionIntervalMin, stalledNow, recentRunShards = 0, perkWeights = DEFAULT_PERK_WEIGHTS) {
  const u4 = state.u4;
  u4.autoArmamentMode = isHarvestRun ? 'shards' : 'balanced';

  buyMaxU4Tiers(state);
  buildU4Constructs(state, 'max');
  while (upgradeU4Chassis(state)) { /* buy all affordable chassis */ }

  // Buy cheapest affordable Armaments
  if (u4.challenges.active !== 'c_iron_axiom') {
    for (let g = 0; g < 20; g++) {
      let bestId = null;
      let bestDust = Infinity;
      for (const a of U4_ARMAMENTS) {
        const c = getU4ArmamentCost(state, a.id);
        if (u4.aether >= c.aether && u4.dust >= c.dust && c.dust < bestDust) {
          bestDust = c.dust;
          bestId = a.id;
        }
      }
      if (!bestId || !buyU4Armament(state, bestId)) break;
    }
  }

  // Smart ROI + lookahead-saving Vault Blessings & stage expansions
  buySmartU4VaultBlessings(state, perkWeights);

  // Smart ROI + lookahead-saving Axiom Perk buyer
  buySmartU4Perks(state, actionIntervalMin, recentRunShards, perkWeights);

  // Trigger Overdrive when pushing walls
  if (!u4.overdrive.active && u4.overdrive.bankSeconds >= 60 && stalledNow) {
    toggleU4Overdrive(state);
  }

  // Tactical stance & Warden discipline aware of all 6 lethal boss archetypes!
  const mults = computeU4Multipliers(state);
  const cStats = getU4ConstructStats(state, mults);
  const z = u4.rift.zone;
  const eBoss = getU4EnemyStats(state, z, z % 20 === 0 ? 64 : 36);

  const reflectDanger = eBoss.reflectPct > 0 && cStats.attack * eBoss.reflectPct * (1 - mults.reflectWard) * 5 > cStats.maxHp;
  const drainDanger = eBoss.gravityDrainPct > 0 && eBoss.gravityDrainPct * (1 - mults.reflectWard) * 8 > 0.7;
  const burstDanger = eBoss.attack * (eBoss.burstMult || 1) * (1 - mults.mitigation) * 2.5 > cStats.maxHp;
  const survivalThreat = reflectDanger || drainDanger || burstDanger;

  const desiredLoadout = isHarvestRun ? 'harvest' : 'push';
  if (u4.grid.activeLoadout !== desiredLoadout) loadU4GridLoadout(state, desiredLoadout);

  const desiredStance = survivalThreat ? 'bastion' : !eBoss.reflectPct && cStats.maxHp > eBoss.attack * 8 ? 'vanguard' : 'balanced';
  if (u4.rift.stance !== desiredStance) setU4Stance(state, desiredStance);

  const desiredDisc = isHarvestRun ? 'axiom_scholar' : survivalThreat ? 'iron_bulwark' : 'vanguard_marshal';
  if (u4.warden.discipline !== desiredDisc) setU4WardenDiscipline(state, desiredDisc);

  // Keep in Core Corridor (Part 4 has no Breach)
  if (u4.rift.sector !== 'core' && u4.rift.pendingSector !== 'core') {
    setU4Sector(state, 'core');
  }
}

export function runU4Simulation(options = {}) {
  const opts = typeof options === 'number' ? { actionIntervalMin: options } : options;
  const actionIntervalMin = Math.max(5, Number(opts.actionIntervalMin) || 120);
  const maxDays = opts.maxDays || 600;
  const perkWeights = opts.perkWeights ? { ...DEFAULT_PERK_WEIGHTS, ...opts.perkWeights } : DEFAULT_PERK_WEIGHTS;

  const s = createInitialState(1000);
  switchContinuum(s, 4);
  s.u4.aether = 40; // initial manual click start
  s.u4.automation.autoPerks = false; // Let smart ROI + lookahead-saving perk buyer control Shard spending
  s.u4.automation.autoVault = false; // Let smart ROI + lookahead-saving Vault buyer control Essence spending

  const cache = { vaultSig: '', manifoldSig: '', gridSig: '' };
  syncU4Solvers(s, cache);

  const phaseStarts = { p27: 0 };
  const phaseResetHours = {};
  for (const ph of U4_PHASES) phaseResetHours[ph.phase] = [];
  let peakAether = 0;
  let anomalies = 0;

  const intervalHrs = actionIntervalMin / 60;
  const minRealignHrs = intervalHrs; // ZERO arbitrary wall-clock floor!
  const stepSec = Math.round(actionIntervalMin * 60);
  const engineChunkSec = 300; // constant 5m chunking across ALL profiles

  let peakShardPerHr = 0;
  let shardBelowPeakSec = 0;
  let stalledSec = 0;
  let isHarvestRun = false;
  let recentRunShards = 0;
  const chRetryAfterRealign = {};

  const totalSec = maxDays * 86400;
  for (let elapsed = 0; elapsed < totalSec; elapsed += stepSec) {
    const u4 = s.u4;
    const prevMaxZone = u4.rift.maxZoneRun;

    // Step in constant 300s chunks (cadence-invariant stall & climb-knee tracking!)
    let rem = stepSec;
    let lastChunkZones = 0;
    while (rem > 0) {
      const dt = Math.min(engineChunkSec, rem);
      const zBefore = u4.rift.zone;
      const maxBefore = u4.rift.maxZoneRun;
      tickU4(s, dt);
      lastChunkZones = u4.rift.zone - zBefore;
      if (u4.rift.maxZoneRun <= maxBefore) stalledSec += dt;
      else stalledSec = 0;
      rem -= dt;
    }

    const day = (elapsed + stepSec) / 86400;
    const maxAll = u4.rift.maxZoneAll;

    // Record phase milestones
    for (const ph of U4_PHASES) {
      const k = `p${ph.phase}`;
      if (phaseStarts[k] == null && maxAll >= ph.minZone) phaseStarts[k] = +day.toFixed(2);
    }
    if (phaseStarts.z240 == null && maxAll >= 240) phaseStarts.z240 = +day.toFixed(2);

    const slowedDown = lastChunkZones <= 1;

    syncU4Solvers(s, cache);
    botSpendU4(s, isHarvestRun, actionIntervalMin, slowedDown, recentRunShards, perkWeights);

    // Check Challenge completion / entry when comfortably past goalZone
    if (u4.challenges.active) {
      const ch = U4_CHALLENGES.find((x) => x.id === u4.challenges.active);
      if (ch && u4.runTime >= 3600 * 6 && u4.rift.maxZoneRun < ch.goalZone) {
        chRetryAfterRealign[ch.id] = u4.realignment.count + 3;
        abandonU4Challenge(s);
      }
    } else if (u4.realignment.count >= 2 && slowedDown) {
      for (const ch of U4_CHALLENGES) {
        if (
          !u4.challenges.completed[ch.id] &&
          maxAll >= ch.goalZone + 12 &&
          u4.realignment.count >= (chRetryAfterRealign[ch.id] || 0)
        ) {
          startU4Challenge(s, ch.id);
          syncU4Solvers(s, cache);
          botSpendU4(s, false, actionIntervalMin, false, recentRunShards, perkWeights);
          peakShardPerHr = 0;
          shardBelowPeakSec = 0;
          stalledSec = 0;
          break;
        }
      }
    }

    // Cadence-invariant Axiom Realignment decision
    const runHrs = u4.runTime / 3600;
    const curRate = runHrs > 0 ? u4.realignment.bankedShards / runHrs : 0;
    if (curRate > peakShardPerHr) {
      peakShardPerHr = curRate;
      shardBelowPeakSec = 0;
    } else if (peakShardPerHr > 0 && curRate <= peakShardPerHr * 0.85) {
      shardBelowPeakSec += stepSec;
    }

    const shouldRealign =
      !u4.challenges.active &&
      canAxiomRealign(s) &&
      runHrs >= minRealignHrs &&
      ((u4.realignment.count === 0 && slowedDown && stalledSec >= Math.max(stepSec, 900)) ||
        (shardBelowPeakSec >= Math.max(stepSec, 1200) && stalledSec >= Math.max(stepSec, 900)) ||
        runHrs >= 24);

    if (shouldRealign) {
      const z = u4.rift.maxZoneRun || 1;
      const ph = U4_PHASES.find((p) => z >= p.minZone && z <= p.maxZone) || U4_PHASES[U4_PHASES.length - 1];
      phaseResetHours[ph.phase].push(runHrs);
      const bankedNow = u4.realignment.bankedShards || 0;
      recentRunShards = recentRunShards > 0 ? Math.max(bankedNow, recentRunShards * 0.7 + bankedNow * 0.3) : bankedNow;
      doAxiomRealignment(s);
      isHarvestRun = u4.realignment.count % 3 !== 0;
      botSpendU4(s, isHarvestRun, actionIntervalMin, false, recentRunShards, perkWeights);
      syncU4Solvers(s, cache);
      peakShardPerHr = 0;
      shardBelowPeakSec = 0;
      stalledSec = 0;
    }

    if (u4.aether > peakAether) peakAether = u4.aether;
    const m = computeU4Multipliers(s);
    for (const v of [u4.aether, u4.dust, m.forgeMult, m.atkMult, m.hpMult, m.shardMult]) {
      if (!Number.isFinite(v) || Number.isNaN(v)) anomalies++;
    }

    if (phaseStarts.z240 && day >= Math.ceil(phaseStarts.z240) + 1) break;
  }

  return { state: s, phaseStarts, phaseResetHours, peakAether, anomalies };
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('u4_sim.mjs');
if (isDirectRun) {
  const t0 = Date.now();
  console.log('=== THE AXIOM CITADEL (PHASES XXVII-XXXIV, Z1-Z240) PRINCIPLED SIMULATOR ===\n');

  const profiles = [
    { key: '5m',   label: 'Active 5m',  opts: { actionIntervalMin: 5 } },
    { key: '10m',  label: 'Active 10m', opts: { actionIntervalMin: 10 } },
    { key: '15m',  label: 'Active 15m', opts: { actionIntervalMin: 15 } },
    { key: '30m',  label: 'Active 30m', opts: { actionIntervalMin: 30 } },
    { key: '120m', label: 'Std (2h)',   opts: { actionIntervalMin: 120 } },
    { key: '240m', label: 'Idle (4h)',  opts: { actionIntervalMin: 240 } },
  ];

  const results = {};
  for (const p of profiles) results[p.key] = runU4Simulation(p.opts);

  const phaseDefs = [
    ['Phase XXVII  (Z1-25)   Axiom Threshold',     'p27', 'p28', 27],
    ['Phase XXVIII (Z26-55)  Tessellation Vault',  'p28', 'p29', 28],
    ['Phase XXIX   (Z56-85)  Harmonic Conduits',   'p29', 'p30', 29],
    ['Phase XXX    (Z86-120) Lethal Bastion',      'p30', 'p31', 30],
    ['Phase XXXI   (Z121-155) Manifold Nexus',     'p31', 'p32', 31],
    ['Phase XXXII  (Z156-190) Grand Tessellation', 'p32', 'p33', 32],
    ['Phase XXXIII (Z191-220) Citadel Ascendant',  'p33', 'p34', 33],
    ['Phase XXXIV  (Z221-240) The Axiom Crown',    'p34', 'z240', 34],
  ];

  const colW = 10;
  console.log(`  ${'Phase'.padEnd(44)} | ${profiles.map((p) => p.label.padStart(colW)).join(' | ')} | 5m MeanRun   | Std MeanRun`);
  console.log(`  ${'-'.repeat(44)}-+-${profiles.map(() => '-'.repeat(colW)).join('-+-')}-+--------------+------------`);

  const act5 = results['5m'];
  const std = results['120m'];
  let stdPhasesOk = true;
  for (const [name, sKey, eKey, phNum] of phaseDefs) {
    const cols = profiles.map((p) => {
      const st = results[p.key].phaseStarts;
      const d = st[sKey] != null && st[eKey] != null ? +(st[eKey] - st[sKey]).toFixed(2) : null;
      if (p.key === '120m' && (d === null || d > 14.0)) stdPhasesOk = false;
      return (d !== null ? `${d.toFixed(2)}d` : 'N/A').padStart(colW);
    });
    const r5 = act5.phaseResetHours[phNum] || [];
    const mean5 = r5.length ? `${((r5.reduce((a, b) => a + b, 0) / r5.length) * 60).toFixed(0)}m (${r5.length})` : 'N/A';
    const runs = std.phaseResetHours[phNum] || [];
    const meanHr = runs.length ? `${(runs.reduce((a, b) => a + b, 0) / runs.length).toFixed(2)}h (${runs.length})` : 'N/A';
    console.log(`  ${name.padEnd(44)} | ${cols.join(' | ')} | ${mean5.padEnd(12)} | ${meanHr}`);
  }
  console.log(`  ${'-'.repeat(44)}-+-${profiles.map(() => '-'.repeat(colW)).join('-+-')}-+--------------+------------`);
  console.log(
    `  ${'TOTAL TO ZONE 240'.padEnd(44)} | ${profiles
      .map((p) => (results[p.key].phaseStarts.z240 != null ? `Day ${results[p.key].phaseStarts.z240.toFixed(2)}` : 'N/A').padStart(colW))
      .join(' | ')}`
  );

  console.log('');
  for (const p of profiles) {
    const r = results[p.key];
    const u4 = r.state.u4;
    const chDone = Object.values(u4.challenges.completed).filter(Boolean).length;
    console.log(
      `  ${p.label.padEnd(11)}: Z240=${String(r.phaseStarts.z240 ?? 'N/A').padStart(6)}d | MaxZ=${String(u4.rift.maxZoneAll).padStart(3)} | PeakAe=${r.peakAether.toExponential(2).padStart(9)} | Warden Lv.${String(u4.warden.level).padStart(2)} | Realigns: ${String(u4.realignment.count).padStart(3)} | Ch:${chDone}/5 | Vault S${u4.vault.stage} | Anomalies: ${r.anomalies}`
    );
  }

  const totals = profiles.map((p) => results[p.key].phaseStarts.z240);
  const allCleared = profiles.every((p) => results[p.key].phaseStarts.z240 != null && results[p.key].anomalies === 0);
  let monotonic = allCleared;
  for (let i = 1; i < totals.length; i++) {
    if (totals[i] == null || totals[i - 1] == null || totals[i] <= totals[i - 1]) monotonic = false;
  }
  const linearCeilingOk = profiles.every((p) => results[p.key].peakAether < 1e100);
  const active5mDay = results['5m'].phaseStarts.z240 || 0;
  const active30mDay = results['30m'].phaseStarts.z240 || 0;
  const pacingTargetOk = active5mDay > 45 && active30mDay >= 75 && active30mDay <= 116;

  console.log(`\n=== SUMMARY (${Date.now() - t0}ms) ===`);
  console.log(`  All 6 Profiles Clear Z240 & 0 NaN:     ${allCleared ? 'PASS' : 'FAIL'}`);
  console.log(`  Strict 6-Profile Monotonicity:         ${monotonic ? 'PASS' : 'FAIL'}`);
  console.log(`  Pacing (5m >45d, 30m 75-116d):         ${pacingTargetOk ? 'PASS' : 'FAIL'} (5m=${active5mDay.toFixed(1)}d, 30m=${active30mDay.toFixed(1)}d)`);
  console.log(`  Linear Economy Ceiling (< 1e100 Ae):   ${linearCeilingOk ? 'PASS' : 'FAIL'}`);
  process.exit(allCleared && monotonic && pacingTargetOk && linearCeilingOk ? 0 : 1);
}
