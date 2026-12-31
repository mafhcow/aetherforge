import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createInitialState } from '../src/engine/state.mjs';
import {
  tick,
  switchContinuum,
  clickAether,
  buyTier,
  allocateFocus,
  buildConstructs,
  getConstructStats,
  setStance,
  getRelicDropBreakdown,
  setSector,
  setAutoNebulaZone,
  placeGridNode,
  swapGridCells,
  saveGridLoadout,
  loadGridLoadout,
  encodeGridBlueprint,
  importGridBlueprint,
  harvestIncubator,
  upgradeIncubatorTier,
  canCollapse,
  doCollapse,
  buyPerk,
  setAutoPerkMaxPct,
  setAutoConvergenceMaxPct,
  setAutoEternityMaxPct,
  doConverge,
  buyMetaUpgrade,
  doEternity,
  buyEternityUpgrade,
  doTranscend,
  buyTranscendenceUpgrade,
  hasEternityMilestone,
  hasTranscendenceMilestone,
  getCurrentPhase,
  applyOfflineProgress,
  computeMultipliers,
  getGridDimension,
  canEnterUniverse2,
  enterUniverse2,
  getU2Phase,
  computeU2Multipliers,
  getU2GridDimension,
  getU2NodeMaxCopies,
  placeU2GridNode,
  swapU2GridCells,
  saveU2GridLoadout,
  loadU2GridLoadout,
  encodeU2GridBlueprint,
  importU2GridBlueprint,
  evaluateU2Grid,
  getU2ArmamentCost,
  buyU2Armament,
  isU2ModulatorsUnlocked,
  getU2ModulatorCost,
  buyU2Modulator,
  getU2ChassisEvolution,
  getU2SentinelEffects,
  getU2SentinelBossXp,
  hasU2SentinelMilestone,
  buildU2Constructs,
  setU2Stance,
  setU2Sector,
  getU2ConstructStats,
  getU2EnemyStats,
  getU2DropBreakdown,
  getU2BossArchetype,
  setU2SentinelStance,
  setU2AutoArmamentMode,
  canVoidCollapse,
  doVoidCollapse,
  buyU2VoidUpgrade,
  canAstralFracture,
  doAstralFracture,
  buyU2PrismUpgrade,
  canReckoning,
  doReckoning,
  buyU2PearlUpgrade,
  hasU2PrismMilestone,
  hasU2PearlMilestone,
  setU2AutoVoidMaxPct,
  setU2AutoPrismMaxPct,
  setU2AutoPearlMaxPct,
  allocateU2Focus,
  startU2Challenge,
  chooseAxisScale,
  tickTelemetryCycles,
  recordZoneClear,
  recordPrestigeRun,
  extractCycleSeries,
  getActivePrestigeMetric,
  getUnlockedTelemetryLayers,
  getPrestigeMetricForLayer,
  getCycleMetricForLayer,
  getXpCycleMetric,
  TELEMETRY_LAYERS,
  TELEMETRY_MAX_CYCLE_POINTS,
  TELEMETRY_MAX_PAST_CYCLES,
  canEnterUniverse3,
  enterUniverse3,
  getU3CurrentPhase,
  computeU3Multipliers,
  evaluateU3Grid,
  placeU3GridNode,
  swapU3GridCells,
  saveU3GridLoadout,
  loadU3GridLoadout,
  encodeU3GridBlueprint,
  importU3GridBlueprint,
  getU3BossArchetype,
  getU3SuperBoss,
  getU3ZoneEchoReward,
  getU3WardenBossXp,
  getU3DropBreakdown,
  buildU3Constructs,
  getU3ConstructStats,
  setU3Stance,
  setU3WardenDiscipline,
  buyU3Armament,
  buyU3ArmamentMax,
  buyAllU3ArmamentsMax,
  upgradeU3Chassis,
  toggleU3Overdrive,
  startU3Trial,
  setU3Sector,
  setU3AutoNebulaZone,
  buyU3Perk,
  getVisibleU3Perks,
  doSovereignAscension,
  evaluateU3Conduit,
  placeU3ConduitTile,
  upgradeU3ConduitTile,
  getU3ConduitTileCost,
  getU3ConduitTileRefund,
  swapU3ConduitCells,
  buyU3ConduitCore,
  encodeU3ConduitPreset,
  importU3ConduitPreset,
  getU3ConduitSpeedMult,
  evaluateU3Astrolabe,
  setU3AstrolabeRing,
  buyU3AstrolabeCrown,
  encodeU3AstrolabePreset,
  importU3AstrolabePreset,
  getU3AstrolabeSpeedMult,
  tickU3,
  applyU3OfflineProgress,
  getU3TierCost,
  getU3TierBulkCost,
  getU3AetherPerSec,
  buyU3Tier,
  buyMaxU3Tiers,
  getU3ConstructCost,
  isBn,
  bn,
  bnAdd,
  bnSub,
  bnMul,
  bnDiv,
  bnPow,
  bnPow10,
  bnCmp,
  bnGt,
  bnLog10,
  bnToNumber,
  bnIsFinite,
  bnSerialize,
  bnDeserialize,
  bnCalcMaxAffordable,
  computeU4Multipliers,
  getU4ZoneGridSize,
  getU4ZoneCellCount,
  getU4RowReward,
  getU4OverkillMaxZone,
  getU4OverkillCells,
  getU4BossArchetype,
  getU4EnemyStats,
  setU4Sector,
  setU4Stance,
  setU4WardenDiscipline,
  buyU4Tier,
  buildU4Constructs,
  buyU4Armament,
  buyU4Perk,
  getU4SmartPerkRecommendation,
  doAxiomRealignment,
  startU4Challenge,
  tickU4,
  applyU4OfflineProgress,
  placeU4GridNode,
  evaluateU4Grid,
  encodeU4GridBlueprint,
  importU4GridBlueprint,
  placeU4ManifoldPipe,
  evaluateU4Manifold,
  encodeU4ManifoldBlueprint,
  importU4ManifoldBlueprint,
  placeU4VaultPlate,
  evaluateU4Vault,
  expandU4VaultStage,
  buyU4VaultBlessing,
  encodeU4VaultBlueprint,
  importU4VaultBlueprint,
} from '../src/engine/engine.mjs';
import * as U4_CONFIG from '../src/engine/u4Config.mjs';
import * as U3_CONFIG from '../src/engine/u3Config.mjs';
import { evaluateGrid } from '../src/engine/grid.mjs';
import * as CONFIG from '../src/engine/config.mjs';
import { ETERNITY_MILESTONES } from '../src/engine/config.mjs';
import * as U2_CONFIG from '../src/engine/u2Config.mjs';
import {
  U2_GRID_NODES,
  U2_ARMAMENTS,
  U2_AUTO_ARMAMENT_MODES,
  U2_MODULATORS,
  VOID_HERMIT_ISOLATED_BONUS,
  U2_PARALLEL_CIRCUIT_WEIGHTS,
} from '../src/engine/u2Config.mjs';
import { PHASES as WIKI_PHASES, WIKI_TOPICS } from '../src/wiki/wikiData.mjs';
import { formatNumber } from '../src/engine/format.mjs';
import { migrateSaveState } from '../src/engine/migrations.mjs';
import {
  encodeSave,
  decodeSave,
  saveToCookies,
  loadFromCookies,
  clearSavedData,
  clearCookies,
  createSaveSession,
  getSaveProgressSignature,
  compareSaveProgress,
  isSaveRegression,
} from '../src/engine/save.mjs';

function createMockDocument() {
  const jar = new Map();
  return {
    get cookie() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    },
    set cookie(str) {
      const [pair, ...attrs] = str.split(';').map((s) => s.trim());
      const idx = pair.indexOf('=');
      if (idx === -1) return;
      const key = pair.slice(0, idx);
      const val = pair.slice(idx + 1);
      const maxAgeAttr = attrs.find((a) => a.toLowerCase().startsWith('max-age='));
      if (maxAgeAttr && Number(maxAgeAttr.split('=')[1]) <= 0) {
        jar.delete(key);
      } else {
        jar.set(key, val);
      }
    },
    jar,
  };
}

test('cascading forge tiers produce lower tiers and Aether', () => {
  const s = createInitialState(1000);
  s.aether = 1000;
  s.totalAetherRun = 1000;
  assert.equal(buyTier(s, 0, 1), 1);
  assert.equal(buyTier(s, 1, 1), 1);

  const t0Before = s.tiers[0].amount;
  const aetherBefore = s.aether;
  tick(s, 10);

  assert.ok(s.tiers[0].amount > t0Before, 'Tier 2 should produce Tier 1');
  assert.ok(s.aether > aetherBefore, 'Tier 1 should produce Aether');
});

test('focus channels level up and use Echo Memory catch-up after Collapse', () => {
  const s = createInitialState(1000);
  s.milestones.focusUnlocked = true;
  assert.equal(allocateFocus(s, 'overclock', 10), true);
  tick(s, 15);
  assert.ok(s.focus.levels.overclock >= 2, 'Overclocking should level up');
  const prevBest = s.focus.bestLevels.overclock;

  // Simulate post-collapse state where bestLevels is preserved
  s.focus.levels.overclock = 0;
  s.focus.progress.overclock = 0;
  tick(s, 4);
  assert.ok(s.focus.levels.overclock >= 2, `Echo Memory (best=${prevBest}) should accelerate catch-up`);
});

test('resonance grid adjacency amplifiers and mirror nodes compute properly', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'mirror'];
  // Place Amplifier in center (4), Catalyst at top (1), Mirror at bottom (7)
  // Actually Mirror copies adjacent non-Mirror: put Catalyst at 1, Amplifier at 4, Mirror at 0 (adjacent to 1)
  assert.equal(placeGridNode(s, 1, 'catalyst'), true);
  assert.equal(placeGridNode(s, 4, 'amplifier'), true);
  assert.equal(placeGridNode(s, 0, 'mirror'), true);

  const g = evaluateGrid(s, 1.0);
  assert.ok(g.forgeMult > 2.5, `Expected boosted forgeMult > 2.5, got ${g.forgeMult}`);
  assert.equal(g.cellEffective[0].copied, 'catalyst', 'Mirror should copy adjacent Catalyst');
  assert.ok(g.cellPower[1] >= 1.5, 'Catalyst adjacent to Amplifier should have >= 1.5x power');
});

test('rift combat defeats enemies, drops relic shards, and advances zones', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.aether = 1e6;
  assert.ok(buildConstructs(s, 10) === 10);
  tick(s, 120);
  assert.ok(s.rift.kills > 0, 'Constructs should defeat Rift enemies');
  assert.ok(s.rift.relicShards > 0, 'Enemies should drop Relic Shards');
  assert.ok(s.rift.maxZoneRun >= 1, 'Squad should clear Zone 1');
});

test('collapse resets run state, grants shards, and allows perk purchases', () => {
  const s = createInitialState(1000);
  s.rift.maxZoneRun = 11;
  s.rift.maxZoneAll = 11;
  s.totalAetherRun = 2e6;

  const gained = doCollapse(s);
  assert.ok(gained >= 3, `Expected >= 3 shards at Zone 11, got ${gained}`);
  assert.equal(s.collapse.count, 1);
  assert.equal(s.rift.zone, 1);
  assert.equal(s.tiers[0].bought, 0);

  assert.equal(buyPerk(s, 'spark_memory'), true);
  assert.equal(s.collapse.perks.spark_memory, 1);
});

test('convergence preserves automation perks and grants chronons', () => {
  const s = createInitialState(1000);
  s.collapse.perks.auto_forge = 1;
  s.collapse.perks.spark_memory = 5;
  s.rift.maxZoneRun = 25;
  s.totalAetherRun = 1e16;

  const chronons = doConverge(s);
  assert.ok(chronons >= 1, 'Should earn Chronons on Convergence');
  assert.equal(s.collapse.perks.auto_forge, 1, 'Automation perk should persist across Convergence');
  assert.equal(s.collapse.perks.spark_memory, 0, 'Standard Collapse perks should reset');
});

test('cookie autosave chunks large saves and import/export validates checksum', () => {
  const s = createInitialState(12345);
  for (let i = 0; i < 10; i++) clickAether(s);
  s.aether = 987654.32;
  s.rift.maxZoneAll = 14;

  // Test import/export string
  const exported = encodeSave(s);
  assert.ok(exported.startsWith('AF7:'));
  const decoded = decodeSave(exported);
  assert.equal(decoded.aether, s.aether);
  assert.equal(decoded.rift.maxZoneAll, 14);

  // Tampering fails checksum
  assert.throws(() => decodeSave(exported.slice(0, -3) + 'AAA'), /checksum/i);

  // Test chunked cookie save/load
  const doc = createMockDocument();
  const res = saveToCookies(s, doc);
  assert.equal(res.ok, true);
  assert.equal(res.storage, 'cookie');
  assert.ok(doc.jar.has('af_save_meta'));

  const loaded = loadFromCookies(doc);
  assert.equal(loaded.storage, 'cookie');
  assert.equal(loaded.state.aether, s.aether);
  assert.equal(loaded.state.rift.maxZoneAll, 14);

  clearSavedData(doc);
  assert.equal(doc.jar.size, 0);
});

test('offline progress grants Aether and Overdrive charge', () => {
  const s = createInitialState(1000);
  s.aether = 100;
  buyTier(s, 0, 5);
  s.lastTickAt = 1000;
  const report = applyOfflineProgress(s, 1000 + 600_000); // 10 minutes
  assert.equal(report.elapsedSec, 600);
  assert.ok(report.aetherGained > 0);
  assert.ok(report.overdriveGained > 0);
  assert.ok(Number.isFinite(computeMultipliers(s).forgeMult));
});

test('thermal grid loadouts, 4x4 expansion, and parallel timeline II work together', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'chronometer', 'void_conduit'];
  s.convergence.count = 1;
  s.convergence.upgrades.grid_expand_4 = 1;
  assert.equal(getGridDimension(s), 4);

  // Build an idle cryo loadout and save it
  placeGridNode(s, 0, 'chronometer');
  placeGridNode(s, 1, 'chronometer');
  assert.equal(saveGridLoadout(s, 'idle'), true);

  // Switch to push loadout with high-heat nodes
  loadGridLoadout(s, 'push');
  placeGridNode(s, 5, 'amplifier');
  placeGridNode(s, 6, 'void_conduit');
  placeGridNode(s, 9, 'void_conduit');
  const g = evaluateGrid(s, 1.0);
  assert.equal(g.parallelActive, true, 'Convergence should activate Parallel Timeline II from saved idle loadout');
  assert.ok(g.chronoGen > 0, 'Background idle Chronometers should generate Overdrive');
});

test('rift sectors alter loot and zone skipping', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.aether = 1e9;
  buildConstructs(s, 20);
  assert.equal(setSector(s, 'breach'), 'applied');
  tick(s, 60);
  assert.ok(s.rift.zone >= 3, 'Anomaly Breach should leap +2 zones on Boss clear');
});

test('temporal incubators mature overnight and auto-harvest after Eternity', () => {
  const s = createInitialState(1000);
  s.milestones.incubatorsUnlocked = true;
  s.rift.maxZoneAll = 20;
  s.collapse.shards = 100;
  assert.equal(upgradeIncubatorTier(s, 'forge_seed'), true);
  // Simulate 2 hours (200% overcharge on 1h cycle)
  tick(s, 7200);
  const gained = harvestIncubator(s, 'forge_seed');
  assert.ok(gained > 2, 'Overcharged harvest should grant substantial permanent points');

  // After Eternity #1, auto-harvest triggers automatically
  s.rift.maxZoneRun = 68;
  s.totalAetherRun = 1e40;
  assert.ok(doEternity(s) >= 1);
  const beforeCount = s.incubators.forge_seed.harvestCount;
  tick(s, 4000);
  assert.ok(s.incubators.forge_seed.harvestCount > beforeCount, 'Eternity Milestone 1 should auto-harvest Incubators');
});

test('spatial boss hazards and thermal flux tempering interact with resonance grid', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'chronometer', 'void_conduit'];

  // Zone 5: Solar Flare (+3 ambient Heat)
  s.rift.zone = 5;
  placeGridNode(s, 4, 'void_conduit'); // +3 heat -> total 6 (at cap)
  placeGridNode(s, 1, 'void_conduit'); // +3 heat -> total 9 (overheated by 3!)
  const g5 = evaluateGrid(s, 1.0);
  assert.equal(g5.hazard.id, 'solar_flare');
  assert.equal(g5.isOverheated, true);

  // Ticking while overheated builds Thermal Flux tempering
  tick(s, 20);
  assert.ok(s.grid.thermalFlux > 0, 'Overheated circuit should accumulate Thermal Flux');
  assert.ok(evaluateGrid(s, 1.0).thermalTemperMult > 1.0, 'Thermal Flux should temper Grid efficiency');

  // Zone 10: Cryo Lock freezes bottom row unless adjacent to Coolant
  s.rift.zone = 10;
  placeGridNode(s, 7, 'catalyst'); // bottom center (row 2, col 1)
  const g10Frozen = evaluateGrid(s, 1.0);
  assert.equal(g10Frozen.hazard.id, 'cryo_lock');
  assert.equal(g10Frozen.frozenCells[7], true, 'Bottom row cell without adjacent Coolant should be frozen');

  // Place Cryo Chronometer adjacent at cell 6 (row 2, col 0) -> thaws cell 7!
  placeGridNode(s, 6, 'chronometer');
  const g10Thawed = evaluateGrid(s, 1.0);
  assert.equal(g10Thawed.frozenCells[7], false, 'Adjacent Coolant should thaw Cryo-Locked cell');
});

test('legacy v1, v2, v3, v4, and v5 save states migrate forward to v6 without data loss', () => {
  // Frozen v1 save structure (9-cell grid, no sector, no incubators, no eternity, no thermalFlux, no transcendence)
  const legacyV1 = {
    version: 1,
    aether: 123456,
    totalAetherRun: 250000,
    tiers: [{ amount: 42, bought: 15 }, { amount: 5, bought: 5 }],
    rift: { zone: 8, cell: 3, maxZoneRun: 7, maxZoneAll: 9, constructs: 6 },
    grid: {
      cells: ['catalyst', 'amplifier', null, null, 'bastion_core', null, null, null, null],
      unlockedNodes: ['catalyst', 'amplifier', 'bastion_core'],
    },
    collapse: { count: 1, shards: 12, totalShards: 20, perks: { spark_memory: 2 } },
  };

  const migratedV1 = migrateSaveState(legacyV1);
  assert.equal(migratedV1.version, 7);
  assert.equal(migratedV1.universe, 1);
  assert.equal(migratedV1.aether, 123456);
  assert.equal(migratedV1.tiers.length, 14, 'Should expand 2 legacy tiers to full 14-tier array');
  assert.equal(migratedV1.tiers[0].bought, 15);
  assert.equal(migratedV1.grid.cells.length, 36, 'Should expand 9-cell v1 grid to 36-cell v4 array');
  assert.equal(migratedV1.grid.cells[0], 'catalyst', 'Should preserve existing v1 node placements');
  assert.equal(migratedV1.grid.cells[4], 'bastion_core');
  assert.equal(migratedV1.rift.sector, 'core', 'Should default missing rift sector');
  assert.equal(migratedV1.grid.thermalFlux, 0, 'Should initialize thermalFlux');
  assert.equal(migratedV1.collapse.perks.spark_memory, 2);
  assert.equal(migratedV1.transcendence.count, 0, 'Should initialize transcendence state');
  assert.equal(migratedV1.collapse.autoEnabled.relics, true);

  // Must tick cleanly with no NaN/exceptions
  tick(migratedV1, 30);
  assert.ok(Number.isFinite(migratedV1.aether) && migratedV1.aether > 123456);

  // Frozen v2 save structure (25-cell grid, no thermalFlux, no transcendence)
  const legacyV2 = {
    version: 2,
    aether: 5e20,
    rift: { zone: 30, cell: 1, maxZoneAll: 32, sector: 'nebula', constructs: 12 },
    grid: { cells: Array(25).fill(null), unlockedNodes: ['catalyst'], activeLoadout: 'idle' },
  };
  const migratedV2 = migrateSaveState(legacyV2);
  assert.equal(migratedV2.version, 7);
  assert.equal(migratedV2.rift.sector, 'nebula');
  assert.equal(migratedV2.grid.thermalFlux, 0);
  assert.equal(migratedV2.grid.cells.length, 36);
  tick(migratedV2, 10);
  assert.ok(Number.isFinite(migratedV2.aether));

  // Frozen v3 save structure (25-cell grid + thermalFlux, no transcendence)
  const v3Cells = Array(25).fill(null);
  v3Cells[12] = 'void_conduit';
  v3Cells[24] = 'omega_relay';
  const legacyV3 = {
    version: 3,
    aether: 1e42,
    totalAetherRun: 1e42,
    rift: { zone: 75, cell: 5, maxZoneRun: 74, maxZoneAll: 78, sector: 'breach', constructs: 40 },
    grid: {
      cells: v3Cells,
      unlockedNodes: ['void_conduit', 'omega_relay'],
      activeLoadout: 'push',
      thermalFlux: 420,
      loadouts: {
        push: v3Cells.slice(),
        idle: Array(25).fill(null),
        harvest: Array(25).fill(null),
      },
    },
    eternity: { count: 2, essence: 15, totalEssence: 25, upgrades: { grid_expand_5: 1 }, spireCleared: false },
  };
  const migratedV3 = migrateSaveState(legacyV3);
  assert.equal(migratedV3.version, 7);
  assert.equal(migratedV3.grid.cells.length, 36, 'v3 25-cell grid should expand to 36 cells');
  assert.equal(migratedV3.grid.cells[12], 'void_conduit');
  assert.equal(migratedV3.grid.cells[24], 'omega_relay');
  assert.equal(migratedV3.grid.loadouts.push.length, 36);
  assert.equal(migratedV3.grid.thermalFlux, 420);
  assert.equal(migratedV3.eternity.upgrades.grid_expand_5, 1);
  assert.equal(migratedV3.transcendence.count, 0);
  assert.equal(migratedV3.transcendence.omegaCleared, false);
  tick(migratedV3, 15);
  assert.ok(Number.isFinite(migratedV3.aether));

  // Frozen v4 save structure (36-cell grid + transcendence, no seenTutorials)
  const v4Cells = Array(36).fill(null);
  v4Cells[0] = 'catalyst';
  v4Cells[35] = 'omega_core';
  const legacyV4 = {
    version: 4,
    aether: 1e70,
    totalAetherRun: 1e70,
    rift: { zone: 110, cell: 2, maxZoneRun: 109, maxZoneAll: 112, sector: 'core', constructs: 80 },
    grid: {
      cells: v4Cells,
      unlockedNodes: ['catalyst', 'omega_core'],
      activeLoadout: 'push',
      thermalFlux: 1200,
      loadouts: {
        push: v4Cells.slice(),
        idle: Array(36).fill(null),
        harvest: Array(36).fill(null),
      },
    },
    milestones: {
      focusUnlocked: true,
      riftUnlocked: true,
      gridUnlocked: true,
      collapseUnlocked: true,
      incubatorsUnlocked: true,
      convergenceUnlocked: true,
      eternityUnlocked: false,
      transcendenceUnlocked: false,
    },
    transcendence: { count: 1, cores: 42, totalCores: 50, upgrades: { grid_expand_6: 1 }, omegaCleared: false },
  };
  const migratedV4 = migrateSaveState(legacyV4);
  assert.equal(migratedV4.version, 7);
  assert.equal(migratedV4.universe, 1);
  assert.equal(migratedV4.u2, null);
  assert.equal(migratedV4.grid.cells[35], 'omega_core');
  assert.equal(migratedV4.transcendence.cores, 42);
  assert.equal(migratedV4.seenTutorials.focus, true, 'Unlocked focus milestone should be marked seen');
  assert.equal(migratedV4.seenTutorials.rift, true, 'Unlocked rift milestone should be marked seen');
  assert.equal(migratedV4.seenTutorials.grid, true, 'Unlocked grid milestone should be marked seen');
  assert.equal(migratedV4.seenTutorials.convergence, true, 'Unlocked convergence milestone should be marked seen');
  assert.equal(migratedV4.seenTutorials.eternity, undefined, 'Locked eternity milestone should remain unseen');
  assert.equal(migratedV4.seenTutorials.transcendence, undefined, 'Locked transcendence milestone should remain unseen');
  tick(migratedV4, 10);
  assert.ok(Number.isFinite(migratedV4.aether));
});

test('transcendence, 6x6 grid matrix VI, auto-relics, and parallel timeline III work together', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.milestones.riftUnlocked = true;
  s.rift.maxZoneRun = 105;
  s.rift.maxZoneAll = 105;
  s.totalAetherRun = 1e70;
  s.eternity.upgrades.grid_expand_5 = 1;
  s.convergence.upgrades.grid_expand_4 = 1;

  const cores = doTranscend(s);
  assert.ok(cores >= 1, 'Transcendence at Zone 105 should grant Cosmic Cores');
  assert.equal(s.transcendence.count, 1);
  assert.equal(hasTranscendenceMilestone(s, 'auto_relics'), true);
  assert.equal(s.eternity.upgrades.grid_expand_5, 1, '5x5 grid expansion should persist across Transcendence');
  assert.equal(getCurrentPhase(s), 8);

  // Auto-Relic Upgrades should purchase relic upgrades automatically on tick
  s.rift.relicShards = 1000;
  tick(s, 1);
  assert.ok(
    s.rift.relicCombatLvl + s.rift.relicForgeLvl + s.rift.relicFocusLvl > 0,
    'Auto-Relic milestone should buy Relic upgrades'
  );

  // Buy 6x6 Grid Matrix VI & Parallel Timeline III
  s.transcendence.cores = 500;
  assert.equal(buyTranscendenceUpgrade(s, 'grid_expand_6'), true);
  assert.equal(getGridDimension(s), 6);
  assert.equal(buyTranscendenceUpgrade(s, 'parallel_timeline_3'), true);
  assert.equal(getCurrentPhase(s), 9);

  s.grid.unlockedNodes = ['cosmic_cryo', 'timeline_anchor', 'omega_core', 'astral_prism'];

  // Save idle loadout (cryo)
  placeGridNode(s, 0, 'cosmic_cryo');
  saveGridLoadout(s, 'idle');

  // Save harvest loadout (timeline_anchor)
  placeGridNode(s, 0, 'timeline_anchor');
  saveGridLoadout(s, 'harvest');

  // Switch to push loadout (omega_core at cell 35 — 6x6 corner!)
  loadGridLoadout(s, 'push');
  assert.equal(placeGridNode(s, 35, 'omega_core'), true, 'Should place node in 6x6 cell 35');

  const g = evaluateGrid(s, 1.0);
  assert.equal(g.dim, 6);
  assert.equal(g.parallelActive, true, 'Parallel Timeline II (idle) should be active');
  assert.equal(g.parallelHarvestActive, true, 'Parallel Timeline III (harvest) should be active');
  assert.ok(g.coreMult > 1.0, 'Harvest Timeline Anchor should boost Cosmic Core multiplier');
  assert.ok(g.chronoGen > 0, 'Idle Zero-Point Cryo should generate Overdrive');
});

test('resonance circuit blueprint encode/import round-trip, skipping, and validation', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'bastion_core', 'siphon', 'chronometer', 'prism'];

  // Place a 3x3 layout with empty cells
  placeGridNode(s, 0, 'catalyst');
  placeGridNode(s, 1, 'amplifier');
  placeGridNode(s, 2, 'catalyst');
  placeGridNode(s, 4, 'amplifier');
  placeGridNode(s, 6, 'chronometer');
  placeGridNode(s, 7, 'prism');
  placeGridNode(s, 8, 'chronometer');

  const code = encodeGridBlueprint(s.grid.cells, 3);
  assert.equal(code, 'AFG1:3:catalyst,amplifier,catalyst,-,amplifier,-,chronometer,prism,chronometer');

  // Round-trip import on a fresh state with same unlocks
  const s2 = createInitialState(1000);
  s2.milestones.gridUnlocked = true;
  s2.grid.unlockedNodes = ['catalyst', 'amplifier', 'chronometer', 'prism'];
  const res = importGridBlueprint(s2, code);
  assert.deepEqual(res, { ok: true, dim: 3, placed: 7, skippedLocked: 0, skippedCap: 0 });
  assert.equal(encodeGridBlueprint(s2.grid.cells, 3), code);

  // Importing a 3x3 blueprint into a 4x4 grid preserves 2D row/col geometry
  s2.convergence.upgrades.grid_expand_4 = 1;
  const res4 = importGridBlueprint(s2, code);
  assert.equal(res4.ok, true);
  assert.equal(s2.grid.cells[0], 'catalyst');
  assert.equal(s2.grid.cells[5], 'amplifier', 'Row 1 col 1 in 3x3 maps to index 5 in 4x4');
  assert.equal(s2.grid.cells[10], 'chronometer', 'Row 2 col 2 in 3x3 maps to index 10 in 4x4');

  // Skips locked/unknown nodes and enforces max copy cap cleanly
  const s3 = createInitialState(1000);
  s3.milestones.gridUnlocked = true;
  s3.grid.unlockedNodes = ['catalyst', 'amplifier']; // max copies = 2
  const resSkip = importGridBlueprint(
    s3,
    'AFG1:3:catalyst,catalyst,catalyst,void_conduit,amplifier,unknown_node,-,-,-'
  );
  assert.deepEqual(resSkip, { ok: true, dim: 3, placed: 3, skippedLocked: 2, skippedCap: 1 });
  assert.equal(s3.grid.cells[0], 'catalyst');
  assert.equal(s3.grid.cells[1], 'catalyst');
  assert.equal(s3.grid.cells[2], null, '3rd catalyst should be skipped by copy cap');
  assert.equal(s3.grid.cells[3], null, 'locked void_conduit should be skipped');
  assert.equal(s3.grid.cells[4], 'amplifier');

  // Rejects grid dimension larger than player's unlocked grid
  const tooBig = importGridBlueprint(
    s3,
    'AFG1:4:catalyst,amplifier,-,-,-,-,-,-,-,-,-,-,-,-,-,-'
  );
  assert.equal(tooBig.ok, false);
  assert.match(tooBig.error, /4×4/);

  // Rejects invalid/malformed blueprint strings
  assert.equal(importGridBlueprint(s3, '').ok, false);
  assert.equal(importGridBlueprint(s3, 'BAD:3:a,b,c').ok, false);
  assert.equal(importGridBlueprint(s3, 'AFG1:7:a,b,c').ok, false);
  assert.equal(importGridBlueprint(s3, 'AFG1:3:catalyst,amplifier').ok, false);
});

test('formatNumber preserves >= 2 decimals for abbreviated values (>= 1000)', () => {
  assert.equal(formatNumber(2158, 'scientific', 0), '2.16e3');
  assert.equal(formatNumber(2158, 'engineering', 0), '2.16e3');
  assert.equal(formatNumber(2158, 'standard', 0), '2.16K');
  assert.equal(formatNumber(250, 'standard', 0), '250');
});

test('rift sector mid-fight swap queues core/breach until zone clear or respawn while nebula applies immediately', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.rift.constructs = 12;

  // Fresh cell 1 full HP: applies immediately
  assert.equal(setSector(s, 'breach'), 'applied');
  assert.equal(s.rift.sector, 'breach');
  assert.equal(s.rift.pendingSector, null);
  const breachHp = s.rift.enemyMaxHp;

  // Mid-fight (damaged enemy): swapping to core must queue and NOT shrink enemy HP
  s.rift.enemyHp = breachHp * 0.5;
  assert.equal(setSector(s, 'core'), 'queued');
  assert.equal(s.rift.sector, 'breach');
  assert.equal(s.rift.pendingSector, 'core');
  assert.equal(s.rift.enemyMaxHp, breachHp);
  assert.equal(s.rift.enemyHp, breachHp * 0.5);

  // Re-selecting already-active sector cancels queued pendingSector
  assert.equal(setSector(s, 'breach'), 'applied');
  assert.equal(s.rift.pendingSector, null);

  // Mid-zone on Core (cell 15 boss): queuing Breach must NOT grant +2 skip on current zone,
  // and must activate Breach on the NEXT zone's cell 1
  s.rift.sector = 'core';
  s.rift.zone = 1;
  s.rift.cell = 15;
  s.rift.enemyMaxHp = 10;
  s.rift.enemyHp = 5;
  assert.equal(setSector(s, 'breach'), 'queued');
  assert.equal(s.rift.sector, 'core');
  tick(s, 8);
  assert.equal(s.rift.zone, 2, 'Current zone fought in Core should advance +1, not +2');
  assert.equal(s.rift.sector, 'breach', 'Queued Breach sector should activate after zone clear');
  assert.equal(s.rift.pendingSector, null);

  // Queued core sector activates cleanly on squad respawn
  s.rift.cell = 5;
  s.rift.enemyHp = 50;
  assert.equal(setSector(s, 'core'), 'queued');
  s.rift.constructHp = 0;
  s.rift.respawnTimer = 1.0;
  tick(s, 2);
  assert.equal(s.rift.sector, 'core', 'Queued Core sector should activate on squad respawn');
  assert.equal(s.rift.pendingSector, null);
});

test('Relic Nebula applies immediately mid-fight with fresh full enemy HP (both Continua) and Auto-Nebula persists', () => {
  // 1. First Continuum: mid-fight swap to Relic Nebula applies immediately & resets enemy to fresh full Nebula HP
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.rift.constructs = 25;
  s.rift.sector = 'breach';
  s.rift.zone = 2;
  s.rift.cell = 15;
  s.rift.enemyMaxHp = 500;
  s.rift.enemyHp = 10; // nearly dead Breach boss!

  assert.equal(setSector(s, 'nebula'), 'applied', 'Switching to Relic Nebula mid-fight must apply immediately');
  assert.equal(s.rift.sector, 'nebula');
  assert.equal(s.rift.pendingSector, null);
  assert.equal(s.rift.enemyHp, s.rift.enemyMaxHp, 'Enemy HP must reset to fresh full Nebula HP (no carryover exploit)');
  assert.ok(s.rift.enemyMaxHp > 100 && s.rift.enemyMaxHp !== 500, 'Enemy Max HP must reflect Relic Nebula scaling');

  // 2. Shattered Continuum: mid-fight swap to Relic Nebula applies immediately with fresh enemy HP, while Breach still queues
  const u2s = createInitialState(1000);
  u2s.transcendence.omegaCleared = true;
  enterUniverse2(u2s);
  u2s.u2.rift.constructs = 10;
  u2s.u2.rift.sector = 'core';
  u2s.u2.rift.zone = 3;
  u2s.u2.rift.cell = 10;
  u2s.u2.rift.enemyMaxHp = 1000;
  u2s.u2.rift.enemyHp = 20;
  assert.equal(setU2Sector(u2s, 'breach'), 'queued', 'Mid-fight swap to Breach in Shattered Continuum must still queue');
  assert.equal(setU2Sector(u2s, 'nebula'), 'applied', 'Mid-fight swap to Relic Nebula in Shattered Continuum must apply immediately');
  assert.equal(u2s.u2.rift.sector, 'nebula');
  assert.equal(u2s.u2.rift.pendingSector, null);
  assert.equal(u2s.u2.rift.enemyHp, u2s.u2.rift.enemyMaxHp);

  // 3. Auto-Nebula at Zone 3 pushes Zones 1->2 in Core, auto-switches at Zone 3, loops Zone 3, and persists across Collapse
  const s2 = createInitialState(1000);
  s2.milestones.riftUnlocked = true;
  s2.aether = 1e15;
  buildConstructs(s2, 35);
  assert.equal(setAutoNebulaZone(s2, 3), 3);
  assert.equal(s2.rift.sector, 'core', 'Should stay in Core Corridor before reaching Zone 3');

  tick(s2, 240);
  assert.equal(s2.rift.zone, 3, 'Should reach Zone 3 and loop it instead of advancing to Zone 4');
  assert.equal(s2.rift.sector, 'nebula', 'Should auto-switch to Relic Nebula upon arriving at Zone 3');
  assert.ok(s2.rift.maxZoneRun >= 3, 'Looping Zone 3 in Nebula should credit Zone 3 clears');

  // Persists across Collapse
  s2.rift.maxZoneRun = 10;
  s2.rift.maxZoneAll = 10;
  doCollapse(s2);
  assert.equal(s2.rift.autoNebulaZone, 3, 'autoNebulaZone should persist across Collapse');
  assert.equal(setAutoNebulaZone(s2, 0), 0, 'Setting 0 should turn Auto-Nebula Off');
});

test('Anomaly Breach stops at every-5th-Zone Big Bosses and credits non-boss +2 skips', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.rift.constructs = 1500;
  s.rift.sector = 'breach';
  s.rift.zone = 9;
  s.rift.cell = 15;
  s.rift.maxZoneRun = 8;
  s.rift.maxZoneAll = 8;
  s.rift.enemyMaxHp = 100;
  s.rift.enemyHp = 1;

  // Clearing Zone 9 in Breach must stop ON Big Boss Zone 10 (no skipping Z10)
  assert.equal(canCollapse(s), false);
  tick(s, 1);
  assert.equal(s.rift.zone, 10, 'Clearing Zone 9 in Breach must stop on Big Boss Zone 10');
  assert.equal(s.rift.maxZoneRun, 9, 'Zone 10 was not skipped so maxZoneRun should be 9');
  assert.equal(canCollapse(s), false, 'Collapse should wait until Zone 10 Big Boss is actually cleared');

  // Clearing Big Boss Zone 10 in Breach leaps +2 to Zone 12 (crediting bypassed Zone 11)
  s.rift.cell = 15;
  s.rift.enemyMaxHp = 100;
  s.rift.enemyHp = 1;
  tick(s, 1);
  assert.equal(s.rift.zone, 12, 'Clearing Zone 10 in Breach should leap +2 to Zone 12');
  assert.equal(s.rift.maxZoneRun, 11, 'Bypassed Zone 11 should be credited to maxZoneRun');
  assert.equal(s.rift.maxZoneAll, 11, 'Bypassed Zone 11 should be credited to maxZoneAll');
  assert.equal(canCollapse(s), true, 'Collapse should unlock after clearing Zone 10');
});

test('Convergence Auto-Perks respects max-spend % threshold, toggle, and persists across Eternity & Transcendence', () => {
  const s = createInitialState(1000);
  s.convergence.chronons = 5;
  assert.equal(buyMetaUpgrade(s, 'auto_perks'), true, 'Should purchase auto_perks for 2 Chronons');
  assert.equal(s.convergence.upgrades.auto_perks, 1);

  // Clamp check
  assert.equal(setAutoPerkMaxPct(s, 0), 1);
  assert.equal(setAutoPerkMaxPct(s, 150), 100);
  assert.equal(setAutoPerkMaxPct(s, 20), 20);

  // With 10 Shards and 20% cap (budget = 2 Shards): buys spark_memory (cost 1 -> 9 Shards, budget 1.8),
  // then spark_memory lv1 costs floor(1*1.8)=1 <= 1.8 -> 8 Shards (budget 1.6); cheapest remaining is 2 > 1.6 -> stops!
  s.collapse.shards = 10;
  tick(s, 1);
  assert.equal(s.collapse.perks.spark_memory, 2, 'Should buy cheapest perks <= 20% of Shards');
  assert.equal(s.collapse.shards, 8, 'Should stop and preserve reserve Shards above 20% threshold');
  assert.equal(s.collapse.perks.auto_forge, 0, 'Should never auto-buy automation perks');

  // Respects autoEnabled.perks = false
  s.collapse.autoEnabled.perks = false;
  s.collapse.shards = 1000;
  tick(s, 1);
  assert.equal(s.collapse.shards, 1000, 'Disabled Auto-Perks should not spend Shards');

  // Persists across Eternity and Transcendence
  s.rift.maxZoneRun = 70;
  s.rift.maxZoneAll = 70;
  s.totalAetherRun = 1e40;
  assert.ok(doEternity(s) >= 1);
  assert.equal(s.convergence.upgrades.auto_perks, 1, 'auto_perks should persist across Eternity');

  s.rift.maxZoneRun = 105;
  s.rift.maxZoneAll = 105;
  s.totalAetherRun = 1e70;
  assert.ok(doTranscend(s) >= 1);
  assert.equal(s.convergence.upgrades.auto_perks, 1, 'auto_perks should persist across Transcendence');
});

test('evaluateGrid returns structured synergy links for amp, mirror, thaw, and catalyst', () => {
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.rift.zone = 10; // Zone 10 Cryo Lock (freezesBottomRow = true)
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'mirror', 'chronometer', 'siphon'];

  // 3x3 layout:
  // [0: catalyst]    [1: amplifier]   [2: mirror]
  // [3: chronometer] [4: siphon]      [5: -]
  // [6: catalyst]    [7: -]           [8: -]
  // Note: cell 6 (bottom row) is thawed by cell 3 (chronometer, heat -1)!
  placeGridNode(s, 0, 'catalyst');
  placeGridNode(s, 1, 'amplifier');
  placeGridNode(s, 2, 'mirror');
  placeGridNode(s, 3, 'chronometer');
  placeGridNode(s, 4, 'siphon');
  placeGridNode(s, 6, 'catalyst');

  const g = evaluateGrid(s, 1.0);
  assert.ok(g.links, 'evaluateGrid should return links object');

  // Amplifier at 1 boosts occupied non-frozen orthogonal neighbors 0, 2, 4
  assert.deepEqual(
    g.links.amp
      .filter((e) => e.from === 1)
      .map((e) => ({ to: e.to, boost: e.boost }))
      .sort((a, b) => a.to - b.to),
    [
      { to: 0, boost: 0.5 },
      { to: 2, boost: 0.5 },
      { to: 4, boost: 0.5 },
    ]
  );

  // Echo Mirror at 2 has only 1 occupied neighbor: amplifier at 1
  assert.deepEqual(g.links.mirror, [{ from: 1, to: 2, copiedId: 'amplifier' }]);

  // Cryo Lock thaw link: chronometer at 3 thaws bottom-row catalyst at 6
  assert.deepEqual(g.links.thaw, [{ from: 3, to: 6 }]);

  // Catalyst at 0 has occupied non-frozen neighbors 1 and 3; catalyst at 6 has neighbor 3
  assert.deepEqual(
    g.links.catalyst.filter((e) => e.to === 0).map((e) => e.from).sort((a, b) => a - b),
    [1, 3]
  );
  assert.deepEqual(
    g.links.catalyst.filter((e) => e.to === 6).map((e) => e.from),
    [3]
  );

  // Hollow Circuit returns empty links
  s.challenges.active = 'hollow_circuit';
  const gDisabled = evaluateGrid(s, 1.0);
  assert.deepEqual(gDisabled.links, { amp: [], mirror: [], thaw: [], catalyst: [] });
});

test('swapGridCells moves to empty and swaps occupied cells without tripping max copy cap', () => {
  const s = createInitialState(1000);
  assert.equal(swapGridCells(s, 0, 1), false, 'Should reject when grid is locked');

  s.milestones.gridUnlocked = true;
  s.grid.unlockedNodes = ['catalyst', 'amplifier'];
  placeGridNode(s, 0, 'catalyst');
  placeGridNode(s, 1, 'catalyst'); // now at 2/2 max copies!
  placeGridNode(s, 4, 'amplifier');

  // Move to empty cell at max copies
  assert.equal(swapGridCells(s, 0, 8), true);
  assert.equal(s.grid.cells[0], null);
  assert.equal(s.grid.cells[8], 'catalyst');

  // Swap two occupied cells
  assert.equal(swapGridCells(s, 1, 4), true);
  assert.equal(s.grid.cells[1], 'amplifier');
  assert.equal(s.grid.cells[4], 'catalyst');

  // Reject same index and out-of-bounds for 3x3
  assert.equal(swapGridCells(s, 1, 1), false);
  assert.equal(swapGridCells(s, -1, 2), false);
  assert.equal(swapGridCells(s, 0, 9), false, 'Index 9 is out of bounds for 3x3 grid');
});

test('Eternity Auto-Convergence buys cheapest Convergence upgrades within % cap, respects toggle, persists, and migrates cleanly', () => {
  const s = createInitialState(1000);
  s.eternity.essence = 5;
  assert.equal(buyEternityUpgrade(s, 'auto_convergence'), true, 'Should purchase auto_convergence for 2 Essence');
  assert.equal(s.eternity.upgrades.auto_convergence, 1);

  // Clamp check
  assert.equal(setAutoConvergenceMaxPct(s, 0), 1);
  assert.equal(setAutoConvergenceMaxPct(s, 200), 100);
  assert.equal(setAutoConvergenceMaxPct(s, 25), 25);

  // With 10 Chronons and 25% cap (budget = 2.5):
  // buys chrono_mastery (cost 1 -> 9 Chronons, budget 2.25),
  // then grid_overcharge (cost 2 -> 7 Chronons, budget 1.75); next cheapest is 2 > 1.75 -> stops!
  s.convergence.chronons = 10;
  tick(s, 1);
  assert.equal(s.convergence.upgrades.chrono_mastery, 1, 'Should buy cheapest Convergence upgrade (cost 1)');
  assert.equal(s.convergence.upgrades.grid_overcharge, 1, 'Should buy next cheapest upgrade (cost 2 <= 2.25)');
  assert.equal(s.convergence.chronons, 7, 'Should stop and preserve Chronons above 25% threshold');
  assert.equal(s.convergence.upgrades.auto_perks, 0, 'Should never auto-buy automation upgrades');

  // Respects autoEnabled.convergence = false
  s.collapse.autoEnabled.convergence = false;
  s.convergence.chronons = 1000;
  tick(s, 1);
  assert.equal(s.convergence.chronons, 1000, 'Disabled Auto-Convergence should not spend Chronons');

  // Persists across Transcendence
  s.rift.maxZoneRun = 105;
  s.rift.maxZoneAll = 105;
  s.totalAetherRun = 1e70;
  assert.ok(doTranscend(s) >= 1);
  assert.equal(s.eternity.upgrades.auto_convergence, 1, 'auto_convergence should persist across Transcendence');

  // Backward compatibility: v4 save without autoConvergenceMaxPct or autoEnabled.convergence defaults cleanly
  const migrated = migrateSaveState({ version: 4, aether: 100 });
  assert.equal(migrated.convergence.autoConvergenceMaxPct, 100);
  assert.equal(migrated.collapse.autoEnabled.convergence, true);
});

test('expanding Resonance Grid and loading smaller presets preserve (row, col) coordinates without breaking past saves', () => {
  // 1. Expanding 4x4 -> 5x5 preserves every (row, col) on active grid & saved loadouts, filling col 4 & row 4 with null
  const s = createInitialState(1000);
  s.milestones.gridUnlocked = true;
  s.convergence.upgrades.grid_expand_4 = 1;
  s.grid.unlockedNodes = ['catalyst', 'amplifier', 'siphon', 'prism', 'chronometer', 'mirror', 'bastion_core', 'void_conduit'];

  // Fill a distinctive 4x4 pattern (corners + inner cells)
  s.grid.cells[0] = 'catalyst';       // (0,0)
  s.grid.cells[3] = 'amplifier';      // (0,3)
  s.grid.cells[5] = 'siphon';         // (1,1)
  s.grid.cells[12] = 'prism';         // (3,0)
  s.grid.cells[15] = 'chronometer';   // (3,3)
  saveGridLoadout(s, 'idle');

  s.eternity.essence = 10;
  assert.equal(buyEternityUpgrade(s, 'grid_expand_5'), true);
  assert.equal(getGridDimension(s), 5);

  // Verify exact (r, c) mapping in 5x5: index = r * 5 + c
  assert.equal(s.grid.cells[0 * 5 + 0], 'catalyst');
  assert.equal(s.grid.cells[0 * 5 + 3], 'amplifier');
  assert.equal(s.grid.cells[1 * 5 + 1], 'siphon');
  assert.equal(s.grid.cells[3 * 5 + 0], 'prism');
  assert.equal(s.grid.cells[3 * 5 + 3], 'chronometer');
  // New right column (col 4) and bottom row (row 4) are all null
  for (let r = 0; r < 5; r++) assert.equal(s.grid.cells[r * 5 + 4], null, `col 4 row ${r} should be null`);
  for (let c = 0; c < 5; c++) assert.equal(s.grid.cells[4 * 5 + c], null, `row 4 col ${c} should be null`);
  // Saved idle loadout was also remapped cleanly
  assert.equal(s.grid.loadouts.idle[3 * 5 + 3], 'chronometer');
  assert.equal(s.grid.loadouts.idle[0 * 5 + 4], null);

  // 2. Loading a 16-cell (4x4) preset onto a 5x5 grid preserves (row, col) positions
  const preset4x4 = Array(16).fill(null);
  preset4x4[0] = 'catalyst';     // (0,0)
  preset4x4[3] = 'amplifier';    // (0,3)
  preset4x4[12] = 'prism';       // (3,0)
  preset4x4[15] = 'siphon';      // (3,3)
  s.grid.loadouts.harvest = preset4x4;
  assert.equal(loadGridLoadout(s, 'harvest'), true);
  assert.equal(s.grid.cells[0 * 5 + 0], 'catalyst');
  assert.equal(s.grid.cells[0 * 5 + 3], 'amplifier');
  assert.equal(s.grid.cells[3 * 5 + 0], 'prism');
  assert.equal(s.grid.cells[3 * 5 + 3], 'siphon');
  assert.equal(s.grid.cells[0 * 5 + 4], null);
  assert.equal(s.grid.cells[4 * 5 + 0], null);

  // 3. Loading an existing 5x5 (25-cell) save leaves its exact layout completely untouched
  const existing5x5 = Array(25).fill(null);
  existing5x5[4] = 'amplifier';      // (0,4)
  existing5x5[12] = 'void_conduit';  // (2,2)
  existing5x5[24] = 'omega_relay';   // (4,4)
  const migrated5x5 = migrateSaveState({
    version: 3,
    eternity: { count: 1, essence: 0, totalEssence: 4, upgrades: { grid_expand_5: 1 } },
    grid: { cells: existing5x5, unlockedNodes: ['amplifier', 'void_conduit', 'omega_relay'] },
  });
  assert.equal(getGridDimension(migrated5x5), 5);
  assert.equal(migrated5x5.grid.cells[4], 'amplifier', 'Existing 5x5 cell (0,4) must remain untouched');
  assert.equal(migrated5x5.grid.cells[12], 'void_conduit', 'Existing 5x5 cell (2,2) must remain untouched');
  assert.equal(migrated5x5.grid.cells[24], 'omega_relay', 'Existing 5x5 cell (4,4) must remain untouched');
});

test('multi-tab save clash protection rejects regressions, allows normal spending/prestige, supports force overwrite and catch-up', () => {
  const doc = createMockDocument();

  // 1. Tab A (Convergence tier, 10 lifetime Chronons) saves
  const tabA = createInitialState(1000);
  tabA.convergence.count = 1;
  tabA.convergence.chronons = 10;
  tabA.convergence.totalChronons = 10;
  tabA.collapse.totalShards = 500;
  tabA.rift.maxZoneAll = 30;
  const resA = saveToCookies(tabA, doc);
  assert.equal(resA.ok, true);
  assert.equal(resA.clash, false);

  // 2. Tab B (lower tier: Collapse only, 800 lifetime Shards) attempts normal save -> REJECTED!
  const tabB = createInitialState(1000);
  tabB.collapse.count = 5;
  tabB.collapse.shards = 800;
  tabB.collapse.totalShards = 800;
  tabB.rift.maxZoneAll = 22;
  const resB = saveToCookies(tabB, doc);
  assert.equal(resB.ok, false);
  assert.equal(resB.clash, true);
  assert.equal(resB.current.tier, 1);
  assert.equal(resB.stored.tier, 2);
  assert.equal(resB.stored.label, 'Chronons');
  assert.equal(loadFromCookies(doc).state.convergence.totalChronons, 10, 'Stored save must remain Tab A');

  // 3. Same-tier lower lifetime currency (Tab C with 4 Chronons vs stored 10 Chronons) -> REJECTED!
  const tabC = createInitialState(1000);
  tabC.convergence.chronons = 4;
  tabC.convergence.totalChronons = 4;
  const resC = saveToCookies(tabC, doc);
  assert.equal(resC.ok, false);
  assert.equal(resC.clash, true);
  assert.equal(isSaveRegression(tabC, tabA), true);
  assert.equal(compareSaveProgress(tabC, tabA), -1);

  // 4. Normal spending & prestiging in Tab A never false-positives as a regression
  assert.equal(buyMetaUpgrade(tabA, 'chrono_mastery'), true); // spends Chronons
  assert.equal(tabA.convergence.chronons < 10, true);
  const resAfterSpend = saveToCookies(tabA, doc);
  assert.equal(resAfterSpend.ok, true);
  assert.equal(resAfterSpend.clash, false);

  tabA.rift.maxZoneRun = 26;
  tabA.totalAetherRun = 1e18;
  assert.ok(doConverge(tabA) >= 1);
  const resAfterPrestige = saveToCookies(tabA, doc);
  assert.equal(resAfterPrestige.ok, true);
  assert.equal(resAfterPrestige.clash, false);

  // 5. Force overwrite allows Tab B to intentionally replace stored save
  const resForce = saveToCookies(tabB, doc, { force: true });
  assert.equal(resForce.ok, true);
  assert.equal(resForce.clash, false);
  assert.equal(loadFromCookies(doc).state.collapse.totalShards, 800);
  assert.equal(loadFromCookies(doc).state.convergence.totalChronons, 0);

  // 6. Tab C catching up past stored save (Tier 2 > Tier 1) automatically succeeds without force
  const resCatchUp = saveToCookies(tabC, doc);
  assert.equal(resCatchUp.ok, true);
  assert.equal(resCatchUp.clash, false);
  assert.equal(getSaveProgressSignature(loadFromCookies(doc).state).tier, 2);

  // 7. Cascading tiebreakers:
  //    (a) Tied Eternity Essence (10) -> broken by Chronons (500 vs 5000)
  const docTie = createMockDocument();
  const storedTie = createInitialState(1000);
  storedTie.eternity.totalEssence = 10;
  storedTie.convergence.totalChronons = 5000;
  storedTie.collapse.totalShards = 1e6;
  storedTie.rift.maxZoneAll = 75;
  storedTie.totalAetherAll = 1e42;
  assert.equal(saveToCookies(storedTie, docTie).ok, true);

  const behindChronons = createInitialState(1000);
  behindChronons.eternity.totalEssence = 10;
  behindChronons.convergence.totalChronons = 500;
  behindChronons.collapse.totalShards = 1e6;
  behindChronons.rift.maxZoneAll = 75;
  behindChronons.totalAetherAll = 1e42;
  const resTieChronons = saveToCookies(behindChronons, docTie);
  assert.equal(resTieChronons.ok, false);
  assert.equal(resTieChronons.clash, true);
  assert.deepEqual(resTieChronons.diff, {
    key: 'chronons',
    label: 'Chronons',
    currentValue: 500,
    storedValue: 5000,
  });

  //    (b) Tied Essence, Chronons, Shards -> broken by maxZoneAll (70 vs 75)
  const behindZone = createInitialState(1000);
  behindZone.eternity.totalEssence = 10;
  behindZone.convergence.totalChronons = 5000;
  behindZone.collapse.totalShards = 1e6;
  behindZone.rift.maxZoneAll = 70;
  behindZone.totalAetherAll = 1e42;
  const resTieZone = saveToCookies(behindZone, docTie);
  assert.equal(resTieZone.ok, false);
  assert.equal(resTieZone.clash, true);
  assert.deepEqual(resTieZone.diff, {
    key: 'maxZoneAll',
    label: 'Best Zone',
    currentValue: 70,
    storedValue: 75,
  });

  //    (c) Tied Essence, Chronons, Shards, maxZoneAll -> broken by totalAetherAll (1e41 vs 1e42)
  const behindAether = createInitialState(1000);
  behindAether.eternity.totalEssence = 10;
  behindAether.convergence.totalChronons = 5000;
  behindAether.collapse.totalShards = 1e6;
  behindAether.rift.maxZoneAll = 75;
  behindAether.totalAetherAll = 1e41;
  const resTieAether = saveToCookies(behindAether, docTie);
  assert.equal(resTieAether.ok, false);
  assert.equal(resTieAether.clash, true);
  assert.deepEqual(resTieAether.diff, {
    key: 'aether',
    label: 'Lifetime Aether',
    currentValue: 1e41,
    storedValue: 1e42,
  });
});

test('optimistic concurrency control (_saveSeq + _saveTabId) catches float-identical concurrent tabs and grid-only edits', () => {
  const doc = createMockDocument();

  // 1. Single-tab repeated saves have 0 false positives
  const sessA = createSaveSession();
  const stateA = createInitialState(1000);
  stateA.totalAetherAll = 1e100;
  const s1 = saveToCookies(stateA, doc, { session: sessA });
  assert.equal(s1.ok, true);
  assert.equal(s1.saveSeq, 1);
  const s2 = saveToCookies(stateA, doc, { session: sessA });
  assert.equal(s2.ok, true);
  assert.equal(s2.saveSeq, 2);

  // 2. Close Tab A -> fresh Tab C loads & saves cleanly (0 false positives)
  const sessC = createSaveSession();
  const loadedC = loadFromCookies(doc, { session: sessC });
  assert.equal(sessC.lastKnownSeq, 2);
  assert.equal(sessC.hasSaved, false);
  const s3 = saveToCookies(loadedC.state, doc, { session: sessC });
  assert.equal(s3.ok, true);
  assert.equal(s3.saveSeq, 3);

  // 3. Two open tabs with float-identical 1e100 Aether (Tab B loaded at seq 3, Tab C saves seq 4)
  const sessB = createSaveSession();
  const loadedB = loadFromCookies(doc, { session: sessB });
  assert.equal(sessB.lastKnownSeq, 3);
  // Tab C makes a Grid-only edit and saves (seq 4)
  loadedC.state.grid.cells[0] = 'catalyst';
  const s4 = saveToCookies(loadedC.state, doc, { session: sessC });
  assert.equal(s4.ok, true);
  assert.equal(s4.saveSeq, 4);
  // Tab B tries to save (same 1e100 Aether!) -> caught deterministically as concurrent_tab!
  const clashB = saveToCookies(loadedB.state, doc, { session: sessB });
  assert.equal(clashB.ok, false);
  assert.equal(clashB.clash, true);
  assert.equal(clashB.reason, 'concurrent_tab');
  assert.equal(clashB.storedSeq, 4);
  assert.equal(clashB.localSeq, 3);

  // 4. Same-millisecond race: two tabs both have hasSaved=true at seq 4 with different tabIds
  const sessRace = createSaveSession();
  sessRace.lastKnownSeq = 4;
  sessRace.hasSaved = true; // different tabId than sessC!
  const clashRace = saveToCookies(loadedB.state, doc, { session: sessRace });
  assert.equal(clashRace.ok, false);
  assert.equal(clashRace.clash, true);
  assert.equal(clashRace.reason, 'concurrent_tab');

  // 5. force: true bumps max(local, stored) + 1, claims ownership, and subsequent normal saves succeed
  const forcedB = saveToCookies(loadedB.state, doc, { session: sessB, force: true });
  assert.equal(forcedB.ok, true);
  assert.equal(forcedB.clash, false);
  assert.equal(forcedB.saveSeq, 5);
  assert.equal(sessB.lastKnownSeq, 5);
  const followUpB = saveToCookies(loadedB.state, doc, { session: sessB });
  assert.equal(followUpB.ok, true);
  assert.equal(followUpB.saveSeq, 6);

  // 6. Reload Stored Save (loadFromCookies) syncs Tab C's session so subsequent saves succeed
  const reloadedC = loadFromCookies(doc, { session: sessC });
  assert.equal(sessC.lastKnownSeq, 6);
  assert.equal(sessC.hasSaved, false);
  const afterReloadC = saveToCookies(reloadedC.state, doc, { session: sessC });
  assert.equal(afterReloadC.ok, true);
  assert.equal(afterReloadC.saveSeq, 7);

  // 7. clearCookies resets session cleanly, and legacy saves without _saveSeq default to 0
  clearCookies(doc, { session: sessC });
  assert.equal(sessC.lastKnownSeq, 0);
  assert.equal(sessC.hasSaved, false);
  const legacyNoSeq = createInitialState(1000);
  delete legacyNoSeq._saveSeq;
  delete legacyNoSeq._saveTabId;
  const legacyEncoded = encodeSave(legacyNoSeq);
  doc.cookie = `af_save_0=${encodeURIComponent(legacyEncoded)}; Max-Age=3600; Path=/`;
  doc.cookie = `af_save_meta=1; Max-Age=3600; Path=/`;
  const loadedLegacy = loadFromCookies(doc, { session: sessC });
  assert.equal(sessC.lastKnownSeq, 0);
  const afterLegacy = saveToCookies(loadedLegacy.state, doc, { session: sessC });
  assert.equal(afterLegacy.ok, true);
  assert.equal(afterLegacy.saveSeq, 1);
});

test('Transcendence #2 (keep_eternity) keeps all Eternity Milestones & effects active even when eternity.count === 0', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.milestones.incubatorsUnlocked = true;
  s.transcendence.count = 1;
  s.rift.maxZoneRun = 105;
  s.rift.maxZoneAll = 105;
  s.totalAetherRun = 1e70;

  // Execute Transcendence #2 (resets eternity.count to 0, unlocks keep_eternity)
  assert.ok(doTranscend(s) >= 1);
  assert.equal(s.transcendence.count, 2);
  assert.equal(s.eternity.count, 0);
  assert.equal(hasTranscendenceMilestone(s, 'keep_eternity'), true);

  // Every Eternity Milestone must report active via hasEternityMilestone()
  for (const m of ETERNITY_MILESTONES) {
    assert.equal(
      hasEternityMilestone(s, m.id),
      true,
      `Eternity Milestone ${m.id} should be active on Transcendence #2`
    );
  }

  // spire_surge: starting Aether >= 1e6 on reset
  assert.ok(s.aether >= 1e6, 'spire_surge should grant >= 1e6 starting Aether');

  // auto_harvest: mature incubator auto-harvests on tick
  s.incubators.forge_seed.progressSec = 3600;
  const harvestsBefore = s.incubators.forge_seed.harvestCount;
  tick(s, 10);
  assert.ok(
    s.incubators.forge_seed.harvestCount > harvestsBefore,
    'auto_harvest should auto-harvest mature incubators when eternity.count === 0 on Transcendence #2'
  );

  // passive_prestige: passively generates pending Shards & Chronons on tick
  s.rift.maxZoneRun = 30;
  s.totalAetherRun = 1e20;
  const shardsBefore = s.collapse.shards;
  const chrononsBefore = s.convergence.chronons;
  tick(s, 60);
  assert.ok(s.collapse.shards > shardsBefore, 'passive_prestige should passively generate Shards');
  assert.ok(s.convergence.chronons > chrononsBefore, 'passive_prestige should passively generate Chronons');

  // keep_perks: preserves 50% of Collapse Perk levels on Convergence
  s.collapse.perks.spark_memory = 10;
  assert.ok(doConverge(s) >= 1);
  assert.equal(s.collapse.perks.spark_memory, 5, 'keep_perks should preserve 50% of perk levels on Convergence');
});

test('Transcendence Auto-Eternity buys cheapest Eternity upgrades within % cap, respects toggle, and migrates cleanly', () => {
  const s = createInitialState(1000);
  s.transcendence.cores = 5;
  assert.equal(buyTranscendenceUpgrade(s, 'auto_eternity'), true, 'Should purchase auto_eternity for 2 Cores');
  assert.equal(s.transcendence.upgrades.auto_eternity, 1);

  // Clamp check
  assert.equal(setAutoEternityMaxPct(s, 0), 1);
  assert.equal(setAutoEternityMaxPct(s, 200), 100);
  assert.equal(setAutoEternityMaxPct(s, 25), 25);

  // With 10 Essence and 25% cap (budget = 2.5):
  // buys eternal_ascendance (cost 1 -> 9 Essence, budget 2.25),
  // then chronon_cascade (cost 2 -> 7 Essence, budget 1.75); next cheapest is 2 > 1.75 -> stops!
  s.eternity.essence = 10;
  tick(s, 1);
  assert.equal(s.eternity.upgrades.eternal_ascendance, 1, 'Should buy cheapest Eternity upgrade (cost 1)');
  assert.equal(s.eternity.upgrades.chronon_cascade, 1, 'Should buy next cheapest upgrade (cost 2 <= 2.25)');
  assert.equal(s.eternity.essence, 7, 'Should stop and preserve Essence above 25% threshold');
  assert.equal(s.eternity.upgrades.auto_convergence, 0, 'Should never auto-buy automation upgrades');

  // Respects autoEnabled.eternity = false
  s.collapse.autoEnabled.eternity = false;
  s.eternity.essence = 1000;
  tick(s, 1);
  assert.equal(s.eternity.essence, 1000, 'Disabled Auto-Eternity should not spend Essence');

  // Backward compatibility: v4 save without autoEternityMaxPct or autoEnabled.eternity defaults cleanly
  const migrated = migrateSaveState({ version: 4, aether: 100 });
  assert.equal(migrated.eternity.autoEternityMaxPct, 100);
  assert.equal(migrated.collapse.autoEnabled.eternity, true);
});

test('offline rift combat matches online swing rate at high attack speed without 400-swing throttling', () => {
  // Compare 120s simulated in 1s online ticks vs a single 120s offline sub-step at >10 attacks/s
  const makeHighSpeedState = () => {
    const s = createInitialState(1000);
    s.milestones.riftUnlocked = true;
    s.milestones.focusUnlocked = true;
    s.focus.levels.probing = 600; // attackSpeed ~ 11/s -> ~1320 swings in 120s (well above old 400 cap!)
    s.aether = 1e20;
    buildConstructs(s, 30);
    setSector(s, 'nebula');
    return s;
  };

  const online = makeHighSpeedState();
  for (let i = 0; i < 120; i++) tick(online, 1);

  const offline = makeHighSpeedState();
  // 8-hour offline block uses 120s sub-steps; test a single 120s step via tick(offline, 120)
  // and also a full 8-hour (28800s) offline step
  tick(offline, 120);

  assert.equal(offline.rift.kills, online.rift.kills, '120s offline step should match 120×1s online kills 1:1');
  assert.ok(
    Math.abs(offline.rift.relicShards - online.rift.relicShards) / online.rift.relicShards < 1e-6,
    'Offline Relic Shards should match online Relic Shards 1:1'
  );

  // Also verify 8-hour (28800s) offline block does not leave thousands of throttled swings in attackAccumulator
  const sleepState = makeHighSpeedState();
  tick(sleepState, 28800);
  assert.ok(sleepState.rift.attackAccumulator < 2, '8h offline block should process all swings without backlog');
  assert.ok(sleepState.rift.kills > 250000, `Expected >250k kills over 8h at ~11/s, got ${sleepState.rift.kills}`);
});

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

test('saveToCookies(state, {}) writes to document.cookie and readStoredSave reconciles cookie vs localStorage', () => {
  const prevDoc = globalThis.document;
  const prevLS = globalThis.localStorage;
  const mockDoc = createMockDocument();
  const mockLS = createMockLocalStorage();

  try {
    globalThis.document = mockDoc;
    globalThis.localStorage = mockLS;

    // 1. saveToCookies(state, {}) with empty options object must resolve global document & write cookie
    const s1 = createInitialState(1000);
    s1.transcendence.cores = 9;
    s1.transcendence.totalCores = 9;
    s1.rift.maxZoneAll = 101;
    const res1 = saveToCookies(s1, {});
    assert.equal(res1.ok, true);
    assert.equal(res1.clash, false);
    assert.equal(res1.storage, 'cookie', 'saveToCookies(state, {}) must write to document.cookie');
    assert.ok(mockDoc.cookie.includes('af_save_meta='), 'document.cookie must contain af_save_meta');
    assert.ok(mockLS.getItem('aetherforge_save_v1'), 'localStorage mirror must also be written');

    // 2. Cookie has older save (9 Cores, Z101) while localStorage has newer save (33 Cores, Z103)
    const newerLS = createInitialState(2000);
    newerLS.transcendence.cores = 33;
    newerLS.transcendence.totalCores = 33;
    newerLS.rift.maxZoneAll = 103;
    newerLS._saveSeq = 12;
    mockLS.setItem('aetherforge_save_v1', encodeSave(newerLS));

    const loadedNewer = loadFromCookies();
    assert.equal(loadedNewer.storage, 'localStorage');
    assert.equal(loadedNewer.state.transcendence.totalCores, 33);
    assert.equal(loadedNewer.state.rift.maxZoneAll, 103);

    // Subsequent saveToCookies(loaded.state, {}) succeeds without clash and re-syncs document.cookie!
    const resResync = saveToCookies(loadedNewer.state, {});
    assert.equal(resResync.ok, true);
    assert.equal(resResync.clash, false);
    assert.equal(resResync.storage, 'cookie');
    assert.equal(resResync.saveSeq, 13);

    // Verify cookie itself now holds 33 Cores / Z103 even if localStorage is cleared
    mockLS.clear();
    const fromCookieOnly = loadFromCookies({});
    assert.equal(fromCookieOnly.storage, 'cookie');
    assert.equal(fromCookieOnly.state.transcendence.totalCores, 33);
    assert.equal(fromCookieOnly.state.rift.maxZoneAll, 103);

    // 3. Cookie is newer (33 Cores, Z103) than localStorage (9 Cores, Z101) -> loads cookie
    mockLS.setItem('aetherforge_save_v1', encodeSave(s1));
    const loadedCookie = loadFromCookies();
    assert.equal(loadedCookie.storage, 'cookie');
    assert.equal(loadedCookie.state.transcendence.totalCores, 33);
    assert.equal(loadedCookie.state.rift.maxZoneAll, 103);

    // 4. Equal progress tie-breakers: higher _saveSeq wins, then higher lastTickAt wins, exact tie prefers cookie
    const eqLS = createInitialState(5000);
    eqLS.transcendence.totalCores = 33;
    eqLS.rift.maxZoneAll = 103;
    eqLS._saveSeq = 99;
    mockLS.setItem('aetherforge_save_v1', encodeSave(eqLS));
    assert.equal(loadFromCookies().storage, 'localStorage', 'Higher _saveSeq should win on progress tie');

    eqLS._saveSeq = 13;
    eqLS.lastTickAt = 999999;
    mockLS.setItem('aetherforge_save_v1', encodeSave(eqLS));
    assert.equal(loadFromCookies().storage, 'localStorage', 'Higher lastTickAt should win on progress + seq tie');

    // clearSavedData({}) clears both cookie and localStorage
    clearCookies({});
    assert.equal(loadFromCookies().state, null);
    assert.equal(mockLS.getItem('aetherforge_save_v1'), null);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLS;
  }
});

test('v5 -> v6 migration preserves U1 saves and enterUniverse2 performs one-way transition after U1 Zone 200', () => {
  const legacyV5 = {
    version: 5,
    aether: 1e180,
    totalPlayTime: 86400 * 75,
    rift: { zone: 200, cell: 15, maxZoneRun: 200, maxZoneAll: 200, constructs: 200 },
    transcendence: { count: 10, cores: 500, totalCores: 5000, upgrades: { grid_expand_6: 1 }, omegaCleared: true },
    seenTutorials: { focus: true, transcendence: true },
  };
  const m = migrateSaveState(legacyV5);
  assert.equal(m.version, 7);
  assert.equal(m.universe, 1);
  assert.equal(m.u2, null);
  assert.equal(m.u1Legacy, null);
  assert.equal(canEnterUniverse2(m), true);

  // Cannot enter U2 without omegaCleared
  const notReady = createInitialState(1000);
  assert.equal(canEnterUniverse2(notReady), false);
  assert.equal(enterUniverse2(notReady), false);

  // One-way transition into Universe II
  assert.equal(enterUniverse2(m), true);
  assert.equal(m.universe, 2);
  assert.equal(canEnterUniverse2(m), false, 'One-way transition cannot be re-entered');
  assert.equal(m.u1Legacy.maxZone, 200);
  assert.equal(getCurrentPhase(m), 11);
  assert.equal(getU2Phase(m), 11);
  assert.deepEqual(m.u2.grid.unlockedNodes, ['astral_conduit', 'void_blade_node']);
  assert.equal(m.u2.autoEnabled.forge, true);

  // Ticking routes cleanly to U2 without NaN
  tick(m, 30);
  assert.ok(Number.isFinite(m.u2.aether) && m.u2.aether > 10);
});

test('U2 geometric grid evaluates all 12 nodes, two-sided Thermal Load, sentinel_beacon, void_hermit isolation, and SVG links', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.upgrades.grid_expand_6 = 1; // 6x6
  s.u2.grid.unlockedNodes = [
    'astral_conduit', 'void_blade_node', 'aegis_lattice', 'dust_harvester',
    'cryo_sink', 'phase_amplifier', 'prism_splitter', 'echo_prism',
    'void_hermit', 'line_resonator', 'sentinel_beacon', 'entropy_heart',
  ];

  // 1. void_hermit isolation + diagonal prism_splitter buff (does NOT break isolation!)
  // Place void_hermit at (1,1)=7, prism_splitter at (0,0)=0 (diagonal)
  assert.equal(placeU2GridNode(s, 7, 'void_hermit'), true);
  assert.equal(placeU2GridNode(s, 0, 'prism_splitter'), true);
  const gIso = evaluateU2Grid(s, 1.0);
  assert.equal(gIso.hermitIsolated[7], true, 'Diagonal neighbor must not break Void Hermit isolation');
  assert.ok(gIso.links.diag.some((l) => l.from === 0 && l.to === 7), 'Diagonal Prism should emit diag link to Void Hermit');
  assert.ok(gIso.atkMult > 1 + 1.40 * 1.30, 'Isolated Void Hermit buffed by Diagonal Prism should get +140% * 1.35');

  // Adding an orthogonal neighbor breaks isolation (drops to +25%)
  assert.equal(placeU2GridNode(s, 6, 'astral_conduit'), true); // (1,0) orthogonal to (1,1)=7
  const gBroken = evaluateU2Grid(s, 1.0);
  assert.equal(gBroken.hermitIsolated[7], false, 'Orthogonal neighbor must break Void Hermit isolation');

  // 2. Supercooled Cryo-Superconductivity (Net Heat <= -3) & cryo_sink orthogonal chilling
  s.u2.grid.cells = Array(36).fill(null);
  placeU2GridNode(s, 0, 'cryo_sink'); // -2
  placeU2GridNode(s, 1, 'void_blade_node'); // +1 chilled to 0 by cryo_sink at 0!
  placeU2GridNode(s, 2, 'cryo_sink'); // -2
  placeU2GridNode(s, 3, 'cryo_sink'); // -2 -> Net Heat = -6 (full Supercooled: +30% Grid, +40% HP!)
  const gCool = evaluateU2Grid(s, 1.0);
  assert.equal(gCool.cellHeat[1], 0, 'cryo_sink should chill orthogonal +1 Heat node down to 0');
  assert.equal(gCool.netHeat, -6);
  assert.equal(gCool.supercooled, true);
  assert.ok(Math.abs(gCool.supercoolGridMult - 1.30) < 1e-9);
  assert.ok(Math.abs(gCool.thermalHpMult - 1.40) < 1e-9);
  assert.ok(gCool.links.chill.some((l) => l.from === 0 && l.to === 1));

  // 3. Overheating & Thermal Throttling (Net Heat >= +6 halves Amp/Prism/Beam buffs & cuts HP/Forge -12%/heat)
  s.u2.grid.cells = Array(36).fill(null);
  placeU2GridNode(s, 0, 'entropy_heart'); // +4
  placeU2GridNode(s, 1, 'line_resonator'); // +3 -> Net Heat = +7 (Throttled!)
  placeU2GridNode(s, 6, 'phase_amplifier'); // +2 -> Net Heat = +9
  const gHot = evaluateU2Grid(s, 1.0);
  assert.equal(gHot.netHeat, 9);
  assert.equal(gHot.isThrottled, true);
  assert.ok(gHot.thermalForgeMult < 0.20 && gHot.thermalForgeMult >= 0.15);
  assert.ok(gHot.links.thermal.some((l) => l.from === 1 && l.to === 0), 'Entropy Heart should record thermal link from adjacent hot node');
  assert.ok(gHot.links.line.some((l) => l.from === 1 && l.to === 0), 'Line Resonator should emit line link along row/col');
  const ampLink = gHot.links.amp.find((l) => l.from === 6 && l.to === 0);
  assert.ok(ampLink && Math.abs(ampLink.boost - 0.20) < 1e-9, 'Throttled Phase Amplifier must be halved from 0.40 to 0.20');

  // 4. Sentinel Beacon boosts Astral Sentinel XP & divides Armament costs, and Sentinel Lv.5 grants +1 Max Copy per node
  s.u2.grid.cells = Array(36).fill(null);
  assert.equal(getU2NodeMaxCopies(s, 'sentinel_beacon'), 3);
  assert.equal(placeU2GridNode(s, 7, 'sentinel_beacon'), true);
  assert.equal(placeU2GridNode(s, 8, 'sentinel_beacon'), true);
  assert.equal(placeU2GridNode(s, 13, 'sentinel_beacon'), true);
  assert.equal(placeU2GridNode(s, 14, 'sentinel_beacon'), false, 'Should enforce max 3 copies before Sentinel Lv.5');
  const gBeacon = evaluateU2Grid(s, 1.0);
  assert.ok(gBeacon.sentinelXpMult > 2.0, '3 Sentinel Beacons should boost Astral Sentinel XP > 2x');
  assert.ok(gBeacon.armCostDiv > 1.4, '3 Sentinel Beacons should divide Armament costs');

  s.u2.sentinel.level = 5;
  assert.equal(getU2NodeMaxCopies(s, 'sentinel_beacon'), 4, 'Sentinel Lv.5 should grant +1 Max Copy per U2 Grid Node');
  assert.equal(placeU2GridNode(s, 14, 'sentinel_beacon'), true);
});

test('U2 Void Armaments, Chassis Evolutions Mk.I-Mk.V, Rift combat, 3 Prestige Layers, Grid Expansion & Challenges work cleanly', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  // 1. Armaments & Chassis Evolutions
  s.u2.aether = 1e30;
  s.u2.voidDust = 1e15;
  assert.equal(getU2ChassisEvolution(s).mark, 1);
  for (let i = 0; i < 4; i++) {
    assert.equal(buyU2Armament(s, 'astral_edge'), true);
    assert.equal(buyU2Armament(s, 'obsidian_aegis'), true);
    assert.equal(buyU2Armament(s, 'chrono_thrusters'), true);
    assert.equal(buyU2Armament(s, 'entropy_siphon'), true);
  }
  s.u2.rift.maxZoneRun = 15;
  assert.equal(getU2ChassisEvolution(s).mark, 2, 'Z15 + 16 Armaments should evolve to Mk.II Reaver');
  s.u2.rift.maxZoneRun = 130;
  s.u2.armaments.astral_edge = 120;
  assert.equal(getU2ChassisEvolution(s).mark, 5, 'Z130 + 120+ Armaments should evolve to Mk.V Void Sovereign');

  // 2. Void Collapse + coordinate-preserving 3x3 -> 4x4 expansion
  placeU2GridNode(s, 8, 'void_blade_node'); // (2,2) in 3x3
  assert.equal(canVoidCollapse(s), true);
  const vGain = doVoidCollapse(s);
  assert.ok(vGain >= 1);
  assert.equal(s.u2.void.count, 1);
  assert.equal(s.u2.aether, 500, 'Void Milestone 1 should start runs at 500 Aether');
  s.u2.void.shards = 100;
  assert.equal(buyU2VoidUpgrade(s, 'grid_expand_4'), true);
  assert.equal(getU2GridDimension(s), 4);
  assert.equal(s.u2.grid.cells[2 * 4 + 2], 'void_blade_node', '(2,2) should remap cleanly to index 10 in 4x4');

  // 3. Astral Fracture + Sentinel Resonance (2x XP) + Astral Sentinel Boss XP leveling & persistence + 4x4 -> 5x5 expansion
  s.u2.rift.maxZoneRun = 60;
  s.u2.rift.maxZoneAll = 60;
  s.u2.totalAetherRun = 1e30;
  assert.equal(canAstralFracture(s), true);
  assert.ok(doAstralFracture(s) >= 1);
  assert.equal(hasU2PrismMilestone(s, 'sentinel_resonance'), true);
  assert.equal(s.u2.void.upgrades.grid_expand_4, 1, '4x4 grid expansion must persist across Astral Fracture');

  // Defeating a high-zone Boss grants deep-run Astral XP and levels The Astral Sentinel permanently
  s.u2.aether = 1e60;
  buildU2Constructs(s, 30);
  s.u2.void.upgrades.void_combat = 25;
  s.u2.rift.zone = 40;
  s.u2.rift.cell = 25; // Boss cell
  const bossStats = getU2EnemyStats(s, 40, 25);
  s.u2.rift.enemyMaxHp = bossStats.maxHp;
  s.u2.rift.enemyHp = 1;
  const xpBefore = s.u2.sentinel.totalXp;
  tick(s, 2);
  assert.ok(s.u2.sentinel.totalXp > xpBefore, 'Clearing a U2 Boss should grant Astral Sentinel XP');
  assert.ok(s.u2.sentinel.level >= 1, 'Deep Boss clear should level up Astral Sentinel');
  assert.equal(hasU2SentinelMilestone(s, 'sentinel_dust'), true);
  const sentLvlBeforeReck = s.u2.sentinel.level;

  s.u2.fracture.prisms = 50;
  assert.equal(buyU2PrismUpgrade(s, 'grid_expand_5'), true);
  assert.equal(getU2GridDimension(s), 5);
  assert.equal(s.u2.grid.cells[2 * 5 + 2], 'void_blade_node', '(2,2) should remap cleanly to index 12 in 5x5');

  // 4. Singularity Reckoning + Sentinel persists + 5x5 -> 6x6 expansion + Phase 14/15
  s.u2.rift.maxZoneRun = 130;
  s.u2.rift.maxZoneAll = 130;
  s.u2.totalAetherRun = 1e60;
  assert.equal(canReckoning(s), true);
  assert.ok(doReckoning(s) >= 1);
  assert.equal(s.u2.sentinel.level, sentLvlBeforeReck, 'Astral Sentinel level must persist across Singularity Reckoning');
  assert.equal(getU2Phase(s), 15);
  s.u2.reckoning.pearls = 50;
  assert.equal(buyU2PearlUpgrade(s, 'grid_expand_6'), true);
  assert.equal(getU2GridDimension(s), 6);
  assert.equal(s.u2.grid.cells[2 * 6 + 2], 'void_blade_node', '(2,2) should remap cleanly to index 14 in 6x6');

  // 5. U2 Challenges: solo_channel & astral_gauntlet (caps grid at 4x4)
  s.u2.rift.maxZoneAll = 170;
  assert.equal(startU2Challenge(s, 'solo_channel'), true);
  assert.equal(allocateU2Focus(s, 'overclock', 5), true);
  assert.equal(allocateU2Focus(s, 'refining', 5), false, 'solo_channel must block allocating to a second Focus Channel');
  assert.equal(startU2Challenge(s, 'astral_gauntlet'), true);
  assert.equal(getU2GridDimension(s), 4, 'astral_gauntlet must cap active U2 grid at 4x4');

  // Auto max-spend % clamps
  assert.equal(setU2AutoVoidMaxPct(s, 0), 1);
  assert.equal(setU2AutoPrismMaxPct(s, 999), 100);
});

test('multi-tab save clash protection ranks Universe II strictly above Universe I (tiers 5..8 > tiers 0..4)', () => {
  const doc = createMockDocument();

  // U2 save (even fresh U2 with 10 Astral Aether -> tier 5)
  const u2State = createInitialState(1000);
  u2State.transcendence.omegaCleared = true;
  enterUniverse2(u2State);
  assert.equal(getSaveProgressSignature(u2State).tier, 5);
  assert.equal(saveToCookies(u2State, doc).ok, true);

  // Maxed U1 save (9999 Cosmic Cores, Zone 200 -> tier 4) must be REJECTED against U2 save!
  const u1Maxed = createInitialState(1000);
  u1Maxed.transcendence.totalCores = 9999;
  u1Maxed.rift.maxZoneAll = 200;
  assert.equal(getSaveProgressSignature(u1Maxed).tier, 4);
  assert.equal(isSaveRegression(u1Maxed, u2State), true);
  const clash = saveToCookies(u1Maxed, doc);
  assert.equal(clash.ok, false);
  assert.equal(clash.clash, true);

  // Within U2: Pearls (tier 8) > Prisms (tier 7) > Void Shards (tier 6) > U2 Aether (tier 5)
  u2State.u2.void.totalShards = 5;
  assert.equal(getSaveProgressSignature(u2State).tier, 6);
  u2State.u2.fracture.totalPrisms = 2;
  assert.equal(getSaveProgressSignature(u2State).tier, 7);
  u2State.u2.reckoning.totalPearls = 1;
  assert.equal(getSaveProgressSignature(u2State).tier, 8);
});

test('U2 4 rotating Boss Archetypes (incl. Leech regen & Warden 2x XP), Sentinel Tactical Aura, and Auto-Armament priority work cleanly', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  // 1. All 4 rotating Boss Archetypes on cell 25 (non-boss has archetype: null)
  assert.equal(getU2EnemyStats(s, 1, 1).archetype, null);
  assert.equal(getU2EnemyStats(s, 1, 25).archetype.id, 'juggernaut');
  assert.equal(getU2EnemyStats(s, 2, 25).archetype.id, 'reaper');
  assert.equal(getU2EnemyStats(s, 3, 25).archetype.id, 'leech');
  assert.equal(getU2EnemyStats(s, 4, 25).archetype.id, 'warden');
  assert.equal(getU2BossArchetype(8).id, 'warden');

  // Verify Reaper has high ATK / lower HP vs Juggernaut (at same zone ratio)
  const b1 = getU2EnemyStats(s, 5, 25); // juggernaut (1.8x HP, 0.75x ATK)
  const b2 = getU2EnemyStats(s, 6, 25); // reaper (0.75x HP, 2.6x ATK)
  assert.ok(b2.attack / b1.attack > 5.0, 'Void Reaper should hit dramatically harder than Juggernaut');

  // Verify Entropy Leech regenerates 1.5% Max HP/s during combat
  s.u2.aether = 1e12;
  buildU2Constructs(s, 1);
  s.u2.rift.zone = 3;
  s.u2.rift.cell = 25;
  const leech = getU2EnemyStats(s, 3, 25);
  s.u2.rift.enemyMaxHp = leech.maxHp;
  s.u2.rift.enemyHp = leech.maxHp * 0.5;
  s.u2.rift.constructHp = 1e18;
  s.u2.rift.attackAccumulator = 0;
  // Step 0.5s (no swing yet since attackAccumulator < 1, but Leech regenerates 0.75% Max HP!)
  tick(s, 0.5);
  assert.ok(s.u2.rift.enemyHp > leech.maxHp * 0.5, 'Entropy Leech Boss should regenerate HP during combat');

  // 2. Astral Sentinel Tactical Aura (balanced vs vanguard vs bastion)
  const baseStats = getU2ConstructStats(s);
  assert.equal(setU2SentinelStance(s, 'vanguard'), true);
  const vanStats = getU2ConstructStats(s);
  assert.ok(Math.abs(vanStats.attack / baseStats.attack - 1.60) < 1e-6, 'Vanguard Aura should grant 1.60x ATK');
  assert.ok(Math.abs(vanStats.maxHp / baseStats.maxHp - 0.75) < 1e-6, 'Vanguard Aura should set 0.75x HP');

  assert.equal(setU2SentinelStance(s, 'bastion'), true);
  const basStats = getU2ConstructStats(s);
  assert.ok(Math.abs(basStats.attack / baseStats.attack - 0.80) < 1e-6, 'Bastion Aura should set 0.80x ATK');
  assert.ok(Math.abs(basStats.maxHp / baseStats.maxHp - 1.80) < 1e-6, 'Bastion Aura should grant 1.80x HP');
  assert.equal(setU2SentinelStance(s, 'invalid'), false);

  // 3. Auto-Armaments starts LOCKED, then respects offense / defense / balanced modes once unlocked
  s.u2.aether = 1e20;
  s.u2.voidDust = 1e8;
  tick(s, 1);
  assert.equal(s.u2.armaments.astral_edge, 0, 'Auto-Armaments must remain locked until purchased in Void Collapse');

  s.u2.void.upgrades.auto_armaments = 1;
  assert.equal(setU2AutoArmamentMode(s, 'offense'), true);
  tick(s, 1);
  assert.ok(s.u2.armaments.astral_edge > 0, 'Offense mode should buy Astral Edge');
  assert.equal(s.u2.armaments.obsidian_aegis, 0, 'Offense mode should skip Obsidian Aegis');

  assert.equal(setU2AutoArmamentMode(s, 'defense'), true);
  const edgeBefore = s.u2.armaments.astral_edge;
  tick(s, 1);
  assert.ok(s.u2.armaments.obsidian_aegis > 0, 'Defense mode should buy Obsidian Aegis');
  assert.equal(s.u2.armaments.astral_edge, edgeBefore, 'Defense mode should skip Astral Edge');
  assert.equal(setU2AutoArmamentMode(s, 'invalid'), false);
});

test('Shattered Continuum 8 Phases (XI-XVIII) map cleanly to Zones 1..200+', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  const cases = [
    [0, 11],
    [14, 11],
    [15, 12],
    [44, 12],
    [45, 13],
    [79, 13],
    [80, 14],
    [109, 14],
    [110, 15],
    [139, 15],
    [140, 16],
    [164, 16],
    [165, 17],
    [184, 17],
    [185, 18],
    [200, 18],
  ];
  for (const [z, expectedPhase] of cases) {
    s.u2.rift.maxZoneAll = z;
    assert.equal(getU2Phase(s), expectedPhase, `Zone ${z} should be Phase ${expectedPhase}`);
    assert.equal(getCurrentPhase(s), expectedPhase);
  }
});

test('4 new complex Astral Circuit nodes (phase_inverter, void_bridge, thermal_reactor, singularity_mirror) & 6x6 -> 7x7 expansion', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  s.u2.grid.unlockedNodes.push(
    'cryo_sink',
    'phase_amplifier',
    'phase_inverter',
    'void_bridge',
    'thermal_reactor',
    'singularity_mirror'
  );
  s.u2.void.upgrades.grid_expand_4 = 1;
  s.u2.fracture.upgrades.grid_expand_5 = 1;
  s.u2.reckoning.upgrades.grid_expand_6 = 1;

  // Place node at (5,5) in 6x6, then expand to 7x7 via grid_expand_7
  assert.equal(placeU2GridNode(s, 5 * 6 + 5, 'void_blade_node'), true);
  s.u2.reckoning.pearls = 1e8;
  assert.equal(buyU2PearlUpgrade(s, 'grid_expand_7'), true);
  assert.equal(getU2GridDimension(s), 7);
  assert.equal(s.u2.grid.cells[5 * 7 + 5], 'void_blade_node', '(5,5) must remap cleanly to index 40 in 7x7');

  // 7x7 Blueprint encode/import round-trip
  const bp = encodeU2GridBlueprint(s.u2.grid.cells, 7);
  assert.ok(bp.startsWith('AFG2:7:'));
  s.u2.grid.cells = Array(49).fill(null);
  const imp = importU2GridBlueprint(s, bp);
  assert.equal(imp.ok, true);
  assert.equal(s.u2.grid.cells[5 * 7 + 5], 'void_blade_node');

  // 1. phase_inverter: adjacent cryo_sink -> +55% Forge/ATK/HP; without cryo_sink -> absorbs -1 heat from ortho hot & adds +2 self heat
  s.u2.grid.cells = Array(49).fill(null);
  assert.equal(placeU2GridNode(s, 0, 'phase_inverter'), true);
  assert.equal(placeU2GridNode(s, 1, 'void_blade_node'), true); // base heat +1 -> absorbed to 0
  const invHot = evaluateU2Grid(s, 1.0);
  assert.equal(invHot.cellHeat[1], 0, 'Non-chilled phase_inverter must absorb -1 Heat from orthogonal hot neighbor');
  assert.equal(invHot.cellHeat[0], 4, 'Non-chilled phase_inverter must add +2 self Heat (2+2=4)');
  assert.ok(invHot.links.invert.length >= 1, 'links.invert should record heat absorption');

  assert.equal(placeU2GridNode(s, 7, 'cryo_sink'), true); // ortho below (0,0) -> activates cryo boost!
  const invCryo = evaluateU2Grid(s, 1.0);
  assert.ok(invCryo.forgeMult > invHot.forgeMult, 'Cryo-adjacent phase_inverter must grant +55% Forge & Combat');
  assert.ok(invCryo.links.invert.some((l) => l.mode === 'cryo_boost'));

  // 2. void_bridge: relays 50% of orthogonal amp buffs across opposite sides (Left <-> Right)
  s.u2.grid.cells = Array(49).fill(null);
  assert.equal(placeU2GridNode(s, 0, 'phase_amplifier'), true); // (0,0) orthoBoost +40%
  assert.equal(placeU2GridNode(s, 1, 'void_bridge'), true);     // (0,1) relays 50% -> +20% to (0,2)
  assert.equal(placeU2GridNode(s, 2, 'void_blade_node'), true); // (0,2)
  // Keep netHeat <= 0 with cryo sinks far away
  assert.equal(placeU2GridNode(s, 46, 'cryo_sink'), true);
  assert.equal(placeU2GridNode(s, 47, 'cryo_sink'), true);
  assert.equal(placeU2GridNode(s, 48, 'cryo_sink'), true);
  const brEval = evaluateU2Grid(s, 1.0);
  assert.ok(brEval.links.bridge.length >= 1, 'links.bridge must record opposite-side relay');
  assert.ok(brEval.cellPower[2] > 1.19, 'Void Bridge must relay +20% amp buff to opposite cell');

  // 3. thermal_reactor (Thermal Dynamo): +25% per rawHeat ONLY IF netHeat <= 0 (0% if Overheated!)
  s.u2.grid.cells = Array(49).fill(null);
  assert.equal(placeU2GridNode(s, 0, 'thermal_reactor'), true); // heat +3
  assert.equal(placeU2GridNode(s, 2, 'void_blade_node'), true); // heat +1 -> rawHeat = 4, netHeat = +4 (Overheated!)
  const dynOver = evaluateU2Grid(s, 1.0);
  assert.equal(dynOver.rawHeat, 4);
  assert.ok(dynOver.netHeat > 0);
  assert.ok(dynOver.atkMult < 2.0, 'Overheated Thermal Dynamo must grant 0% bonus');

  assert.equal(placeU2GridNode(s, 47, 'cryo_sink'), true); // -2
  assert.equal(placeU2GridNode(s, 48, 'cryo_sink'), true); // -2 -> netHeat = 0, rawHeat still 4!
  const dynCool = evaluateU2Grid(s, 1.0);
  assert.equal(dynCool.rawHeat, 4);
  assert.equal(dynCool.netHeat, 0);
  assert.ok(dynCool.atkMult >= 2.49, 'Cooled Thermal Dynamo (netHeat <= 0) must grant +25% * rawHeat (+100% ATK/HP/Forge)');

  // 4. singularity_mirror (Singularity Lens): copies ALL 4 diagonal neighbors at 35% strength each
  s.u2.grid.cells = Array(49).fill(null);
  assert.equal(placeU2GridNode(s, 8, 'singularity_mirror'), true); // (1,1)
  assert.equal(placeU2GridNode(s, 0, 'void_blade_node'), true);    // (0,0) diag
  assert.equal(placeU2GridNode(s, 2, 'void_blade_node'), true);    // (0,2) diag
  assert.equal(placeU2GridNode(s, 14, 'astral_conduit'), true);    // (2,0) diag
  assert.equal(placeU2GridNode(s, 16, 'astral_conduit'), true);    // (2,2) diag
  assert.equal(placeU2GridNode(s, 45, 'cryo_sink'), true);
  assert.equal(placeU2GridNode(s, 46, 'cryo_sink'), true);
  assert.equal(placeU2GridNode(s, 47, 'cryo_sink'), true);
  assert.equal(placeU2GridNode(s, 48, 'cryo_sink'), true);
  const lensEval = evaluateU2Grid(s, 1.0);
  assert.equal(lensEval.links.diagMirror.length, 4, 'Singularity Lens must copy all 4 diagonal non-mirror neighbors');
  assert.ok(lensEval.atkMult > 2.3, 'Singularity Lens must add 2 * 35% of Void Blade Node ATK');
});

test('Astral Modulators, Parallel Astral Circuits II/III, Auto-Modulators, Auto-Pearls % cap, and legacy v6 default merging', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  // 1. Astral Modulators unlock at Zone 80, boost power, weaken Phase XIV wall, and reset on Reckoning
  assert.equal(isU2ModulatorsUnlocked(s), false);
  s.u2.rift.maxZoneAll = 80;
  assert.equal(isU2ModulatorsUnlocked(s), true);
  const z95Before = getU2EnemyStats(s, 95, 25).maxHp;
  const atkBefore = computeU2Multipliers(s).atkMult;
  s.u2.voidDust = 1e12;
  s.u2.fracture.prisms = 1e6;
  const modCost = getU2ModulatorCost(s, 'strike_mod');
  assert.equal(modCost.dust, 2e7);
  assert.equal(modCost.prisms, 100);
  assert.equal(buyU2Modulator(s, 'strike_mod'), true);
  assert.equal(buyU2Modulator(s, 'bulwark_mod'), true);
  assert.ok(computeU2Multipliers(s).atkMult > atkBefore * 1.17, 'Strike Modulator must grant 1.18x ATK');
  assert.ok(getU2EnemyStats(s, 95, 25).maxHp < z95Before, 'Strike + Bulwark Modulators must weaken Phase XIV Resonance Wall');

  // Reset on Reckoning
  s.u2.rift.maxZoneRun = 115;
  s.u2.totalAetherRun = 1e50;
  assert.ok(doReckoning(s) >= 1);
  assert.equal(s.u2.modulators.strike_mod, 0, 'Astral Modulators must reset on Singularity Reckoning');

  // 2. Parallel Astral Circuits II (idle @ 50%) & III (harvest @ 40%)
  s.u2.grid.unlockedNodes.push('dust_harvester');
  s.u2.grid.cells = Array(49).fill(null);
  placeU2GridNode(s, 0, 'void_blade_node');
  saveU2GridLoadout(s, 'push');
  s.u2.grid.cells = Array(49).fill(null);
  placeU2GridNode(s, 0, 'astral_conduit');
  saveU2GridLoadout(s, 'idle');
  s.u2.grid.cells = Array(49).fill(null);
  placeU2GridNode(s, 0, 'dust_harvester');
  saveU2GridLoadout(s, 'harvest');
  loadU2GridLoadout(s, 'push');

  const gBase = evaluateU2Grid(s, 1.0);
  assert.equal(gBase.parallelIdleWeight, 0);
  assert.equal(gBase.parallelHarvestWeight, 0);

  s.u2.reckoning.upgrades.parallel_circuits_2 = 1;
  const gP2 = evaluateU2Grid(s, 1.0);
  assert.equal(gP2.parallelIdleWeight, 0.50);
  assert.ok(gP2.forgeMult > gBase.forgeMult, 'Parallel Astral Circuits II must blend idle loadout Forge bonus at 50%');

  s.u2.reckoning.upgrades.parallel_circuits_3 = 1;
  const gP3 = evaluateU2Grid(s, 1.0);
  assert.equal(gP3.parallelHarvestWeight, 0.40);
  assert.ok(gP3.dustMult > gP2.dustMult, 'Parallel Astral Circuits III must blend harvest loadout Dust bonus at 40%');

  // 3. Auto-Modulators (unlocked by parallel_circuits_2) & Auto-Pearls (% cap)
  s.u2.voidDust = 1e12;
  s.u2.fracture.prisms = 1e6;
  s.u2.reckoning.upgrades.auto_pearls = 1;
  s.u2.reckoning.pearls = 100;
  assert.equal(setU2AutoPearlMaxPct(s, 0), 1);
  assert.equal(setU2AutoPearlMaxPct(s, 500), 100);
  assert.equal(setU2AutoPearlMaxPct(s, 10), 10);
  tick(s, 1);
  assert.ok(s.u2.modulators.strike_mod >= 1 || s.u2.modulators.bulwark_mod >= 1, 'Auto-Modulators should auto-buy affordable Modulators');
  assert.ok(s.u2.reckoning.upgrades.entropy_ascendance >= 1, 'Auto-Pearls should buy cheapest Reckoning upgrade within % budget');
  assert.ok(s.u2.reckoning.pearls >= 80, 'Auto-Pearls must respect 10% spend cap');

  // 4. Legacy v6 save (36-cell grid, no modulators / autoPearlMaxPct) migrates cleanly with zero errors
  const legacyV6 = structuredClone(s);
  legacyV6.u2.grid.cells = Array(36).fill(null);
  legacyV6.u2.grid.cells[0] = 'astral_conduit';
  delete legacyV6.u2.modulators;
  delete legacyV6.u2.reckoning.autoPearlMaxPct;
  delete legacyV6.u2.autoEnabled.modulators;
  delete legacyV6.u2.autoEnabled.pearlUpgrades;
  const migrated = migrateSaveState(legacyV6);
  assert.equal(migrated.u2.grid.cells.length, 49);
  assert.equal(migrated.u2.grid.cells[0], 'astral_conduit');
  assert.equal(migrated.u2.modulators.strike_mod, 0);
  assert.equal(migrated.u2.reckoning.autoPearlMaxPct, 100);
  assert.equal(migrated.u2.autoEnabled.modulators, true);
  assert.equal(migrated.u2.autoEnabled.pearlUpgrades, true);
});

test('maxed Phase XVIII save compacts dead First Continuum bloat and round-trips through cookies cleanly', () => {
  const doc = createMockDocument();
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  s.rift.maxZoneAll = 200;
  s.grid.cells[0] = 'aether_conduit';
  enterUniverse2(s);

  // Dead First Continuum bloat should be compacted immediately on transition
  assert.equal(s.tiers.length, 0);
  assert.equal(s.grid.cells.length, 0);
  assert.equal(s.u1Legacy.maxZone, 200);

  // Fill a maxed Phase XVIII state: 7x7 Grid + 3 filled 49-cell loadouts + all 16 nodes + Armaments/Modulators/Upgrades
  const nodeIds = Object.keys(U2_GRID_NODES);
  for (const k of ['push', 'idle', 'harvest']) {
    s.u2.grid.loadouts[k] = Array.from({ length: 49 }, (_, i) => nodeIds[i % nodeIds.length]);
  }
  s.u2.grid.cells = s.u2.grid.loadouts.push.slice();
  s.u2.grid.unlockedNodes = nodeIds.slice();
  for (const a of U2_ARMAMENTS) s.u2.armaments[a.id] = 40;
  for (const m of U2_MODULATORS) s.u2.modulators[m.id] = 30;
  for (const k of Object.keys(s.u2.void.upgrades)) s.u2.void.upgrades[k] = 15;
  for (const k of Object.keys(s.u2.fracture.upgrades)) s.u2.fracture.upgrades[k] = 15;
  for (const k of Object.keys(s.u2.reckoning.upgrades)) s.u2.reckoning.upgrades[k] = 15;
  s.u2.reckoning.trueOmegaCleared = true;
  s.u2.rift.maxZoneAll = 205;

  const encoded = encodeSave(s);
  const chunkCount = Math.ceil(encoded.length / 2800);
  assert.ok(encoded.length < 10000, `Expected compact Phase XVIII save < 10000 bytes, got ${encoded.length}`);
  assert.ok(chunkCount <= 4, `Expected <= 4 cookie chunks, got ${chunkCount}`);

  const saved = saveToCookies(s, doc);
  assert.equal(saved.ok, true);
  const loadedRes = loadFromCookies(doc);
  assert.ok(loadedRes?.state, 'Maxed Phase XVIII save must round-trip through cookies cleanly');
  const loaded = loadedRes.state;
  assert.equal(loaded.universe, 2);
  assert.equal(loaded.u1Legacy.maxZone, 200);
  assert.equal(loaded.u2.grid.cells.length, 49);
  assert.equal(loaded.u2.grid.cells[48], s.u2.grid.cells[48]);
  assert.equal(loaded.u2.modulators.strike_mod, 30);
  assert.equal(loaded.u2.reckoning.trueOmegaCleared, true);
});

test('8h Core and 24h Nebula offline progress in Shattered Continuum advance Zones, Dust, Sentinel XP, and Auto-Armaments without throttling', () => {
  // 1. 8-hour Core offline progress
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.aether = 1e10;
  s.u2.void.upgrades.auto_armaments = 1;
  s.lastTickAt = 1000;

  const rep8h = applyOfflineProgress(s, 1000 + 8 * 3600 * 1000);
  assert.equal(rep8h.elapsedSec, 8 * 3600);
  assert.ok(s.u2.rift.maxZoneRun >= 5, `Expected 8h offline to advance Zones, got Z${s.u2.rift.maxZoneRun}`);
  assert.ok(s.u2.voidDust > 0, 'Expected 8h offline to accumulate Void Dust');
  assert.ok(s.u2.sentinel.totalXp > 0, 'Expected 8h offline to earn Astral Sentinel XP');
  assert.ok(
    s.u2.armaments.astral_edge + s.u2.armaments.obsidian_aegis > 0,
    'Expected 8h offline to trigger Auto-Armaments'
  );
  assert.ok(Number.isFinite(s.u2.aether) && Number.isFinite(s.u2.voidDust));

  // 2. 24-hour Relic Nebula offline progress (O(1) fast-forward on Zone 4 Astral Warden: Dust/Relics only, 0 Sentinel XP)
  const neb = createInitialState(1000);
  neb.transcendence.omegaCleared = true;
  enterUniverse2(neb);
  neb.u2.aether = 1e15;
  neb.u2.void.upgrades.auto_armaments = 1;
  neb.u2.rift.zone = 4;
  neb.u2.rift.maxZoneRun = 4;
  neb.u2.rift.sector = 'nebula';
  neb.lastTickAt = 1000;

  const t0 = Date.now();
  applyOfflineProgress(neb, 1000 + 24 * 3600 * 1000);
  const elapsedMs = Date.now() - t0;
  assert.ok(elapsedMs < 500, `24h Nebula offline fast-forward should finish in <500ms, took ${elapsedMs}ms`);
  assert.ok(neb.u2.rift.kills > 50000, `Expected unthrottled 24h Nebula kills > 50k, got ${neb.u2.rift.kills}`);
  assert.equal(neb.u2.sentinel.totalXp, 0, 'Repeated Relic Nebula boss clears must NOT award Astral Sentinel XP');
  assert.ok(neb.u2.armaments.astral_edge >= 10, 'Expected Auto-Armaments to forge levels during 24h Nebula offline');
});

test('Astral Sentinel XP awards on first Boss clear per Zone per run (including Warden 2x) and 0 on repeated Relic Nebula loops', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.aether = 1e15;
  buildU2Constructs(s, 20);

  // First-time Boss clear on Zone 4 (Astral Warden, 2x XP)
  s.u2.void.upgrades.void_combat = 10;
  s.u2.rift.zone = 4;
  s.u2.rift.cell = 25;
  s.u2.rift.maxZoneRun = 3;
  s.u2.rift.sector = 'nebula';
  const expectedWardenXp = getU2SentinelBossXp(s, 4) * 2.0;
  tick(s, 1);
  assert.ok(
    Math.abs(s.u2.sentinel.totalXp - expectedWardenXp) < 1e-6,
    `First clear of Zone 4 Warden should grant exact 2x XP (${expectedWardenXp}), got ${s.u2.sentinel.totalXp}`
  );
  assert.equal(s.u2.rift.maxZoneRun, 4);

  // Repeated live-combat Boss clears on Zone 4 in Relic Nebula must grant 0 additional Sentinel XP
  const xpAfterFirst = s.u2.sentinel.totalXp;
  const killsBefore = s.u2.rift.kills;
  tick(s, 60);
  assert.ok(s.u2.rift.kills > killsBefore + 25, 'Relic Nebula should keep clearing Zone 4 Bosses for Dust/Relics');
  assert.equal(s.u2.sentinel.totalXp, xpAfterFirst, 'Repeated Relic Nebula Boss clears must grant 0 additional Sentinel XP');

  // Switching back to Core and clearing Zone 5 Boss (first time this run) grants full Zone 5 Sentinel XP
  s.u2.rift.sector = 'core';
  s.u2.rift.zone = 5;
  s.u2.rift.cell = 25;
  const expectedZ5Xp = getU2SentinelBossXp(s, 5);
  tick(s, 1);
  assert.ok(
    s.u2.sentinel.totalXp >= xpAfterFirst + expectedZ5Xp - 1e-6,
    'First-time clear of Zone 5 Boss in Core must award Sentinel XP'
  );
});

test('Exploit-Probe Invariants: Nebula loop, Breach Z5 stop, Thermal Throttle 0.5x, Save Clash spend/prestige, & Nebula streak reset', () => {
  // (a) 24h Relic Nebula looping at Z4 grants 0 Sentinel XP & 0 Zone advances
  const neb = createInitialState(1000);
  neb.transcendence.omegaCleared = true;
  enterUniverse2(neb);
  neb.u2.aether = 1e15;
  neb.u2.void.upgrades.void_combat = 10;
  buildU2Constructs(neb, 15);
  neb.u2.rift.zone = 4;
  neb.u2.rift.maxZoneRun = 4;
  neb.u2.rift.sector = 'nebula';
  neb.lastTickAt = 1000;
  applyOfflineProgress(neb, 1000 + 24 * 3600 * 1000);
  assert.equal(neb.u2.rift.zone, 4, 'Relic Nebula must never advance Zone');
  assert.equal(neb.u2.rift.maxZoneRun, 4, 'Relic Nebula must never increment maxZoneRun');
  assert.equal(neb.u2.sentinel.totalXp, 0, 'Relic Nebula looping must award 0 Sentinel XP');

  // (b) Anomaly Breach stops on every-5th-zone Bosses (Z4 -> Z5, not Z6) and skips +2 on non-5th (Z1 -> Z3)
  const br = createInitialState(1000);
  br.transcendence.omegaCleared = true;
  enterUniverse2(br);
  br.u2.aether = 1e15;
  br.u2.void.upgrades.void_combat = 12;
  buildU2Constructs(br, 20);
  br.u2.rift.sector = 'breach';
  br.u2.rift.zone = 1;
  br.u2.rift.cell = 25;
  tick(br, 1);
  assert.equal(br.u2.rift.zone, 3, 'Anomaly Breach should skip Z1 -> Z3 (+2)');
  br.u2.rift.zone = 4;
  br.u2.rift.cell = 25;
  tick(br, 1);
  assert.equal(br.u2.rift.zone, 5, 'Anomaly Breach must stop on every-5th-zone Big Boss (Z4 -> Z5, not Z6)');

  // (c) Thermal Throttling halves Amps/Prisms/Beams at NetHeat >= +6
  const th = createInitialState(1000);
  th.transcendence.omegaCleared = true;
  enterUniverse2(th);
  th.u2.void.upgrades.grid_expand_4 = 1;
  th.u2.grid.unlockedNodes.push('phase_amplifier', 'prism_splitter', 'line_resonator', 'entropy_heart');
  // Place phase_amplifier at (0,0) (+2) and void_blade_node at (0,1) (+1) -> NetHeat = +3 (NOT throttled)
  placeU2GridNode(th, 0, 'phase_amplifier');
  placeU2GridNode(th, 1, 'void_blade_node');
  const unthrottled = evaluateU2Grid(th, 1.0);
  assert.equal(unthrottled.isThrottled, false);
  assert.ok(Math.abs(unthrottled.cellPower[1] - 1.40) < 1e-6, 'Unthrottled Phase Amplifier must grant +40%');
  // Add entropy_heart at (3,3) (+4) -> NetHeat = +7 >= +6 (THROTTLED!)
  placeU2GridNode(th, 15, 'entropy_heart');
  const throttled = evaluateU2Grid(th, 1.0);
  assert.equal(throttled.isThrottled, true);
  assert.ok(Math.abs(throttled.cellPower[1] - 1.20) < 1e-6, 'Throttled Phase Amplifier at NetHeat >= +6 must halve buff to +20%');

  // (d) Save Clash never false-positives on spending or prestiging
  const prev = createInitialState(1000);
  prev.transcendence.omegaCleared = true;
  enterUniverse2(prev);
  prev.u2.rift.maxZoneRun = 20;
  prev.u2.rift.maxZoneAll = 20;
  prev.u2.void.shards = 100;
  prev.u2.void.totalShards = 100;
  const afterSpend = structuredClone(prev);
  assert.equal(buyU2VoidUpgrade(afterSpend, 'void_combat'), true);
  assert.equal(isSaveRegression(afterSpend, prev), false, 'Spending Void Shards must never trigger Save Clash');
  const afterPrestige = structuredClone(prev);
  assert.ok(doVoidCollapse(afterPrestige) >= 1);
  assert.equal(isSaveRegression(afterPrestige, prev), false, 'Void Collapse prestige must never trigger Save Clash');

  // (e) Instant Relic Nebula switch resets bossHitStreak to 0 & refreshes enemy to full HP
  const nb = createInitialState(1000);
  nb.transcendence.omegaCleared = true;
  enterUniverse2(nb);
  nb.u2.aether = 1e12;
  buildU2Constructs(nb, 5);
  nb.u2.rift.zone = 6;
  nb.u2.rift.cell = 25;
  nb.u2.rift.bossHitStreak = 7;
  nb.u2.rift.enemyHp = 1;
  assert.equal(setU2Sector(nb, 'nebula'), 'applied');
  assert.equal(nb.u2.rift.bossHitStreak, 0, 'Instant Relic Nebula switch must reset bossHitStreak to 0');
  assert.equal(nb.u2.rift.enemyHp, nb.u2.rift.enemyMaxHp, 'Instant Relic Nebula switch must refresh enemy to full HP');
});

test('Differential Live-vs-Offline Parity: 300s live 1s ticks match applyOfflineProgress for Core Corridor & Relic Nebula', () => {
  const N = 300;
  const makeState = (sector) => {
    const s = createInitialState(1000);
    s.transcendence.omegaCleared = true;
    enterUniverse2(s);
    // Disable automations so parity isolates core simulation (Forge, Focus, Rift combat, Dust, Sentinel XP)
    for (const k of Object.keys(s.u2.autoEnabled)) s.u2.autoEnabled[k] = false;
    s.u2.aether = 1e12;
    s.u2.void.upgrades.void_combat = 8;
    buildU2Constructs(s, 15);
    s.u2.rift.sector = sector;
    s.u2.rift.zone = sector === 'nebula' ? 4 : 1;
    s.u2.rift.maxZoneRun = sector === 'nebula' ? 4 : 0;
    s.u2.rift.maxZoneAll = sector === 'nebula' ? 4 : 0;
    const e0 = getU2EnemyStats(s);
    s.u2.rift.enemyMaxHp = e0.maxHp;
    s.u2.rift.enemyHp = e0.maxHp;
    s.lastTickAt = 1000;
    return s;
  };

  for (const sector of ['core', 'nebula']) {
    const live = makeState(sector);
    const offline = makeState(sector);

    for (let i = 0; i < N; i++) tick(live, 1);
    applyOfflineProgress(offline, 1000 + N * 1000);

    // Zone & Sentinel XP parity
    assert.ok(
      Math.abs(live.u2.rift.zone - offline.u2.rift.zone) <= 1,
      `[${sector}] Zone drift too large: live Z${live.u2.rift.zone} vs offline Z${offline.u2.rift.zone}`
    );
    if (sector === 'nebula') {
      assert.equal(live.u2.sentinel.totalXp, 0);
      assert.equal(offline.u2.sentinel.totalXp, 0);
    } else {
      const xpRatio = offline.u2.sentinel.totalXp / Math.max(1e-9, live.u2.sentinel.totalXp);
      assert.ok(
        xpRatio >= 0.85 && xpRatio <= 1.15,
        `[${sector}] Sentinel XP parity out of tolerance: live=${live.u2.sentinel.totalXp} vs offline=${offline.u2.sentinel.totalXp}`
      );
    }

    // Kills & Void Dust parity (within 10%)
    const killRatio = offline.u2.rift.kills / Math.max(1, live.u2.rift.kills);
    assert.ok(
      killRatio >= 0.90 && killRatio <= 1.10,
      `[${sector}] Kills parity out of tolerance: live=${live.u2.rift.kills} vs offline=${offline.u2.rift.kills}`
    );
    const dustRatio = offline.u2.voidDust / Math.max(1e-9, live.u2.voidDust);
    assert.ok(
      dustRatio >= 0.90 && dustRatio <= 1.10,
      `[${sector}] Void Dust parity out of tolerance: live=${live.u2.voidDust} vs offline=${offline.u2.voidDust}`
    );
  }
});

test('Unified Per-Layer Prestige Cycle Telemetry: Fracture->3 Collapses->Fracture, time/sub axes, thinning, & localStorage-only persistence', () => {
  // 1. Dynamic Axis Scale Selector
  assert.equal(chooseAxisScale([1e6, 1e9, 1e14, 1e20], 'auto'), 'log', 'Auto mode must choose log for >=100x span');
  assert.equal(chooseAxisScale([5, 12, 24, 45], 'auto'), 'linear', 'Auto mode must choose linear for <100x span');
  assert.equal(chooseAxisScale([1e6, 1e20], 'linear'), 'linear', 'Manual linear override must be respected');
  assert.equal(chooseAxisScale([5, 15], 'log'), 'log', 'Manual log override must be respected');

  // 2. Layer 1 deduplication (Relic Nebula repeat clears ignored) & extractCycleSeries across all 6 metrics
  const s = createInitialState(1000);
  tickTelemetryCycles(s, 15);
  assert.equal(recordZoneClear(s, 1, { universe: 1, pendingByLayer: [0, 0, 0, 0], aether: 1e4, dustOrRelics: 50 }), true);
  tickTelemetryCycles(s, 20);
  assert.equal(recordZoneClear(s, 2, { universe: 1, pendingByLayer: [0, 0, 0, 0], aether: 5e4, dustOrRelics: 120 }), true);
  tickTelemetryCycles(s, 25);
  assert.equal(recordZoneClear(s, 2, { universe: 1, pendingByLayer: [0, 0, 0, 0], aether: 6e4, dustOrRelics: 180 }), false, 'Duplicate zone clear (Relic Nebula) must be ignored');
  tickTelemetryCycles(s, 300); // total cycleSec = 360s = 0.1h
  assert.equal(recordZoneClear(s, 10, { universe: 1, pendingByLayer: [100, 0, 0, 0], aether: 1e8, dustOrRelics: 900 }), true);
  assert.equal(s.telemetry.currentCycles.shards.points.length, 3);
  assert.equal(s.telemetry.currentCycles.shards.subCount, 10);
  assert.equal(s.telemetry.currentCycles.shards.peakPerHr, 1000, '100 shards in 0.1h = 1000/hr');

  const sHrSub = extractCycleSeries(s.telemetry.currentCycles.shards, 'prestige_hr', 'sub', true);
  assert.equal(sHrSub.length, 3);
  assert.equal(sHrSub[2].x, 10);
  assert.equal(sHrSub[2].y, 1000);

  const sHrTime = extractCycleSeries(s.telemetry.currentCycles.shards, 'prestige_hr', 'time', true);
  assert.equal(sHrTime[2].x, 6, '360s = 6 min');
  assert.equal(sHrTime[2].y, 1000);

  assert.equal(extractCycleSeries(s.telemetry.currentCycles.shards, 'prestige', 'sub', true)[2].y, 100);
  const sZt = extractCycleSeries(s.telemetry.currentCycles.shards, 'step_time', 'sub', true);
  assert.equal(sZt[0].y, 15);
  assert.equal(sZt[1].y, 20);
  assert.equal(sZt[2].y, 325);
  assert.equal(extractCycleSeries(s.telemetry.currentCycles.shards, 'total_time', 'sub', true)[2].y, 6);
  assert.equal(extractCycleSeries(s.telemetry.currentCycles.shards, 'aether', 'sub', true)[2].y, 1e8);
  assert.equal(extractCycleSeries(s.telemetry.currentCycles.shards, 'dust', 'sub', true)[2].y, 900);

  // 3. Full Fracture -> 3 Void Collapses -> Fracture cycle in Shattered Continuum
  const u2s = createInitialState(1000);
  u2s.transcendence.omegaCleared = true;
  enterUniverse2(u2s);
  u2s.u2.rift.maxZoneAll = 115;

  // Collapse 1 (600s, Z25)
  tickTelemetryCycles(u2s, 300);
  recordZoneClear(u2s, 15, { universe: 2, pendingByLayer: [20, 0, 0], aether: 1e8, dustOrRelics: 1e4 });
  tickTelemetryCycles(u2s, 300);
  recordZoneClear(u2s, 25, { universe: 2, pendingByLayer: [120, 2, 0], aether: 1e12, dustOrRelics: 5e4 });
  recordPrestigeRun(u2s, {
    universe: 2,
    layer: 'void_shards',
    runSec: 600,
    maxZone: 25,
    reward: 120,
    pendingByLayer: [120, 2, 0],
    aether: 1e12,
    dustOrRelics: 5e4,
  });

  // Collapse 2 (900s, Z45 -> total prisms cycleSec = 1500s)
  tickTelemetryCycles(u2s, 450);
  recordZoneClear(u2s, 30, { universe: 2, pendingByLayer: [400, 10, 0], aether: 1e15, dustOrRelics: 2e5 });
  tickTelemetryCycles(u2s, 450);
  recordZoneClear(u2s, 45, { universe: 2, pendingByLayer: [2000, 30, 0], aether: 1e20, dustOrRelics: 1e6 });
  recordPrestigeRun(u2s, {
    universe: 2,
    layer: 'void_shards',
    runSec: 900,
    maxZone: 45,
    reward: 2000,
    pendingByLayer: [2000, 30, 0],
    aether: 1e20,
    dustOrRelics: 1e6,
  });

  // Collapse 3 (1500s, Z60 -> total prisms cycleSec = 3000s)
  tickTelemetryCycles(u2s, 1500);
  recordZoneClear(u2s, 60, { universe: 2, pendingByLayer: [15000, 90, 0], aether: 1e26, dustOrRelics: 1e7 });
  recordPrestigeRun(u2s, {
    universe: 2,
    layer: 'void_shards',
    runSec: 1500,
    maxZone: 60,
    reward: 15000,
    pendingByLayer: [15000, 90, 0],
    aether: 1e26,
    dustOrRelics: 1e7,
  });

  // Verify prisms cycle accumulated across all 3 Void Collapses
  const prismsCyc = u2s.telemetry.currentCycles.prisms;
  assert.equal(prismsCyc.cycleSec, 3000, 'Prisms cycleSec must accumulate across all 3 Void Collapses');
  assert.equal(prismsCyc.subCount, 3, 'Prisms subCount must equal 3 after 3 Void Collapses');
  assert.equal(prismsCyc.points.filter((p) => p[6] === 1).length, 3, 'Prisms cycle must record 3 isSubReset markers');
  assert.equal(u2s.telemetry.pastCycles.void_shards.length, 3, 'Each Void Collapse archives into pastCycles.void_shards');
  assert.equal(u2s.telemetry.currentCycles.void_shards.points.length, 0, 'Void Shards current cycle resets after each Collapse');

  // Verify extractCycleSeries on Layer 2+ for BOTH xAxis='time' and xAxis='sub'
  const prismsTime = extractCycleSeries(prismsCyc, 'prestige', 'time', false);
  assert.equal(prismsTime.filter((p) => p.isSubReset === 1).length, 3, 'Time axis must preserve all 3 sub-prestige markers');
  const prismsSub = extractCycleSeries(prismsCyc, 'prestige', 'sub', false);
  assert.deepEqual(
    prismsSub.map((p) => p.x),
    [0, 1, 2, 3],
    'Sub-prestige axis must collapse multiple points at the same subCount into one step per Collapse'
  );
  assert.equal(prismsSub[3].y, 90);

  // Final push (600s -> total prisms cycleSec = 3600s = 1.0h) then Astral Fracture for 120 Prisms!
  tickTelemetryCycles(u2s, 600);
  recordZoneClear(u2s, 65, { universe: 2, pendingByLayer: [30000, 120, 4], aether: 1e28, dustOrRelics: 2e7 });
  recordPrestigeRun(u2s, {
    universe: 2,
    layer: 'prisms',
    runSec: 600,
    maxZone: 65,
    reward: 120,
    pendingByLayer: [30000, 120, 4],
    aether: 1e28,
    dustOrRelics: 2e7,
  });

  assert.equal(u2s.telemetry.pastCycles.prisms.length, 1);
  const archivedPrism = u2s.telemetry.pastCycles.prisms[0];
  assert.equal(archivedPrism.cycleSec, 3600, 'Archived Prism cycle must have true total cycleSec = 3600s');
  assert.equal(archivedPrism.subCount, 3, 'Archived Prism cycle must have subCount = 3');
  assert.equal(archivedPrism.perHr, 120, 'True Prisms/hr = 120 / 1.0h = 120/hr');
  assert.equal(u2s.telemetry.currentCycles.prisms.cycleSec, 0, 'Prisms current cycle resets on Fracture');
  assert.equal(u2s.telemetry.currentCycles.void_shards.cycleSec, 0, 'Lower layer (void_shards) resets on Fracture');
  assert.equal(u2s.telemetry.currentCycles.pearls.cycleSec, 3600, 'Higher layer (pearls) keeps accumulating across Fracture');
  assert.equal(u2s.telemetry.currentCycles.pearls.subCount, 1, 'Higher layer (pearls) increments subCount on Fracture');
  assert.equal(u2s.telemetry.currentCycles.pearls.points.filter((p) => p[6] === 1).length, 1, 'Pearls records Fracture marker');

  // 4. getCycleMetricForLayer returns true cycle metrics & layer metadata
  u2s.u2.runTime = 600;
  u2s.u2.rift.maxZoneRun = 115;
  u2s.u2.totalAetherRun = 1e48;
  const pearlMetric = getCycleMetricForLayer(u2s, 'pearls');
  assert.equal(pearlMetric.layer, 'pearls');
  assert.equal(pearlMetric.tierIndex, 2);
  assert.equal(pearlMetric.isLayer1, false);
  assert.equal(pearlMetric.subLabel, 'Astral Fractures');
  assert.equal(pearlMetric.stepMetricLabel, 'Time / Fracture');
  assert.equal(pearlMetric.cycleSec, 3600);
  assert.equal(pearlMetric.subCount, 1);
  assert.equal(pearlMetric.maxZone, 65);
  assert.equal(pearlMetric.currentCycle, u2s.telemetry.currentCycles.pearls);
  assert.deepEqual(pearlMetric.pastCycles, []);
  assert.ok(pearlMetric.pending > 0 && pearlMetric.perHr > 0);
  const prismMetric = getCycleMetricForLayer(u2s, 'prisms');
  assert.equal(prismMetric.tierIndex, 1);
  assert.equal(prismMetric.pastCycles.length, 1);
  assert.equal(getCycleMetricForLayer(u2s, 'auto').layer, 'pearls');

  // 5. Thinning (<= 120 points) preserves points[0] & ALL isSubReset === 1 markers; pastCycles capped at 20
  const thinState = createInitialState(1000);
  thinState.transcendence.omegaCleared = true;
  enterUniverse2(thinState);
  for (let c = 1; c <= 10; c++) {
    for (let z = 1; z <= 25; z++) {
      tickTelemetryCycles(thinState, 10);
      recordZoneClear(thinState, z, { universe: 2, pendingByLayer: [z * 10, c * 10 + z, 0], aether: 1e10, dustOrRelics: 1e4 });
    }
    recordPrestigeRun(thinState, {
      universe: 2,
      layer: 'void_shards',
      runSec: 250,
      maxZone: 25,
      reward: 250,
      pendingByLayer: [250, c * 10 + 25, 0],
      aether: 1e10,
      dustOrRelics: 1e4,
    });
  }
  const thinnedPts = thinState.telemetry.currentCycles.prisms.points;
  assert.ok(thinnedPts.length <= TELEMETRY_MAX_CYCLE_POINTS, `Points must thin to <= ${TELEMETRY_MAX_CYCLE_POINTS}, got ${thinnedPts.length}`);
  assert.equal(thinnedPts[0][0], 10, 'Thinning must always preserve points[0]');
  assert.equal(thinnedPts.filter((p) => p[6] === 1).length, 10, 'Thinning must preserve ALL 10 isSubReset === 1 markers');

  for (let i = 1; i <= 25; i++) {
    tickTelemetryCycles(s, 600);
    recordZoneClear(s, 10 + i, { universe: 1, pendingByLayer: [50 * i, 0, 0, 0], aether: 1e9, dustOrRelics: 500 });
    recordPrestigeRun(s, { universe: 1, layer: 'shards', runSec: 600, maxZone: 10 + i, reward: 50 * i });
  }
  assert.equal(s.telemetry.pastCycles.shards.length, TELEMETRY_MAX_PAST_CYCLES, 'pastCycles[layer] must be capped at 20');
  assert.equal(s.telemetry.pastCycles.shards[19].maxZone, 35);

  // 6. getActivePrestigeMetric & getUnlockedTelemetryLayers work across both Continua
  assert.equal(getActivePrestigeMetric(s).layer, 'shards');
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  assert.equal(getActivePrestigeMetric(s).layer, 'void_shards');
  assert.deepEqual(getUnlockedTelemetryLayers(s).map((l) => l.key), ['void_shards']);
  s.u2.rift.maxZoneAll = 50;
  assert.equal(getActivePrestigeMetric(s).layer, 'prisms');
  assert.deepEqual(getUnlockedTelemetryLayers(s).map((l) => l.key), ['void_shards', 'prisms']);
  s.u2.rift.maxZoneAll = 115;
  assert.equal(getActivePrestigeMetric(s).layer, 'pearls');
  assert.deepEqual(getUnlockedTelemetryLayers(s).map((l) => l.key), ['void_shards', 'prisms', 'pearls']);
  assert.equal(getPrestigeMetricForLayer(u2s, 'void_shards').layer, 'void_shards');

  // 7. encodeSave strips telemetry completely (< 9,000 bytes for maxed Phase XVIII),
  //    while saveToCookies + loadFromCookies persists full per-layer telemetry via localStorage only
  const nodeIds = Object.keys(U2_GRID_NODES);
  for (const k of ['push', 'idle', 'harvest']) {
    u2s.u2.grid.loadouts[k] = Array.from({ length: 49 }, (_, i) => nodeIds[i % nodeIds.length]);
  }
  u2s.u2.grid.cells = u2s.u2.grid.loadouts.push.slice();
  u2s.u2.grid.unlockedNodes = nodeIds.slice();
  for (let z = 1; z <= 50; z++) {
    tickTelemetryCycles(u2s, 20);
    recordZoneClear(u2s, z, { universe: 2, pendingByLayer: [z * 100, z * 10, z], aether: 1e30, dustOrRelics: z * 1e6 });
  }
  const encodedFull = encodeSave(u2s);
  assert.ok(
    encodedFull.length < 9000,
    `Telemetry-stripped maxed Phase XVIII save must stay < 9000 bytes, got ${encodedFull.length}`
  );
  const decodedExport = decodeSave(encodedFull);
  assert.equal(decodedExport.telemetry.currentCycles.void_shards.points.length, 0, 'Manual export string must NOT carry telemetry bloat');
  assert.equal(decodedExport.telemetry.pastCycles.prisms.length, 0, 'Manual export string must NOT carry pastCycles');

  const doc = createMockDocument();
  const lsMap = new Map();
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
    setItem: (k, v) => lsMap.set(k, String(v)),
    removeItem: (k) => lsMap.delete(k),
  };
  try {
    assert.equal(saveToCookies(u2s, doc).ok, true);
    assert.ok(lsMap.has('aetherforge_telemetry_v1'), 'saveToCookies must persist telemetry to localStorage');
    const loaded = loadFromCookies(doc);
    assert.equal(loaded.state.telemetry.currentCycles.void_shards.points.length, 50, 'loadFromCookies must hydrate currentCycles from localStorage');
    assert.equal(loaded.state.telemetry.pastCycles.prisms.length, 1, 'loadFromCookies must hydrate pastCycles from localStorage');
    clearSavedData(doc);
    assert.equal(lsMap.has('aetherforge_telemetry_v1'), false, 'clearSavedData must clear localStorage telemetry');
  } finally {
    if (prevLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLS;
  }

  // 8. Backward-compatible migration from legacy currentRun/pastRuns telemetry & settings shapes
  const legacy = structuredClone(u2s);
  legacy.telemetry = {
    currentRun: { u: 2, layer: 'void_shards', zones: [[15, 180, 12, 1e6, 500]] },
    pastRuns: [],
  };
  delete legacy.settings.graphMetric;
  delete legacy.settings.graphScale;
  delete legacy.settings.graphCompare;
  delete legacy.settings.graphLayer;
  delete legacy.settings.graphXAxis;
  const migrated = migrateSaveState(legacy);
  assert.equal(migrated.telemetry.currentCycles.void_shards.points.length, 0, 'Legacy currentRun/pastRuns safely initializes fresh per-layer cycles');
  assert.equal(Array.isArray(migrated.telemetry.pastCycles.prisms), true);
  assert.equal(migrated.settings.graphMetric, 'prestige_hr');
  assert.equal(migrated.settings.graphScale, 'auto');
  assert.equal(migrated.settings.graphCompare, 'prev_best');
  assert.equal(migrated.settings.graphLayer, 'auto');
  assert.equal(migrated.settings.graphXAxis, 'time');
  assert.equal(TELEMETRY_LAYERS[1].length, 4);
  assert.equal(TELEMETRY_LAYERS[2].length, 3);
});

test('Shattered Continuum wall-coupled Enemy ATK stays strictly proportional to HP across Z15..Z200 and scales with Reaper & Wall Breakers', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);

  // Regular mob (cell 1): ATK / HP must equal exact enemyAtkHpRatio * lateAtkRamp across all zones!
  for (const [z, expectedRatio] of [
    [15, 0.0005],
    [80, 0.0005],
    [110, 0.0005 * 2.5],
    [165, 0.0005 * 2.5 * 2.5],
    [200, 0.0005 * 2.5 * 2.5],
  ]) {
    const e = getU2EnemyStats(s, z, 1);
    assert.ok(Number.isFinite(e.attack) && Number.isFinite(e.maxHp));
    const ratio = e.attack / e.maxHp;
    assert.ok(
      Math.abs(ratio - expectedRatio) / expectedRatio < 1e-9,
      `Zone ${z} mob ATK/HP ratio should be ${expectedRatio}, got ${ratio}`
    );
  }

  // Void Reaper (z % 4 === 2, cell 25): 2.6x ATK / 0.75x HP + bossAtkMult/bossHpMult (1.75/3.5 = 0.5)
  const jugg = getU2EnemyStats(s, 17, 25); // Juggernaut
  const reap = getU2EnemyStats(s, 18, 25); // Void Reaper
  assert.equal(reap.archetype.id, 'reaper');
  const reapRatio = reap.attack / reap.maxHp;
  const juggRatio = jugg.attack / jugg.maxHp;
  // (2.6 / 0.75) / (0.75 / 1.8) = 8.32x higher ATK/HP ratio on Void Reaper vs Juggernaut!
  assert.ok(reapRatio / juggRatio > 8.0, 'Void Reaper must have dramatically higher ATK/HP lethality than Juggernaut');

  // Wall Breakers reduce BOTH Enemy HP and wall-coupled Enemy ATK proportionally
  const z150Before = getU2EnemyStats(s, 150, 25);
  s.u2.reckoning.upgrades.astral_wall_breaker = 10;
  const z150After = getU2EnemyStats(s, 150, 25);
  assert.ok(z150After.maxHp < z150Before.maxHp, 'Astral Wall Breaker must reduce Enemy HP');
  assert.ok(z150After.attack < z150Before.attack, 'Astral Wall Breaker must reduce wall-coupled Enemy ATK');
  assert.ok(
    Math.abs((z150After.attack / z150After.maxHp) - (z150Before.attack / z150Before.maxHp)) < 1e-9,
    'Wall Breaker must preserve exact ATK/HP proportionality'
  );

  // computeU2Multipliers().breakdown & getU2EnemyStats().walls contract checks
  assert.ok(z150After.walls && z150After.walls.baseZoneHp > 0 && z150After.walls.w5 > 1 && z150After.walls.lateAtkRamp === 2.5);
  s.u2.armaments.astral_edge = 5;
  s.u2.armaments.obsidian_aegis = 5;
  s.u2.armaments.chrono_thrusters = 4;
  s.u2.modulators.strike_mod = 3;
  s.u2.modulators.bulwark_mod = 3;
  s.u2.rift.maxZoneRun = 50;
  const m = computeU2Multipliers(s);
  const b = m.breakdown;
  const prodAtk = b.veteranEcho * b.focusCombat * b.gridAtk * b.sentinelPower * b.sentinelLv12 * b.relicCombat * b.armAtk * b.modAtk * b.critMult * b.chassisAtk * b.zoneMastery * b.voidCombat * b.prismCombat * b.pearlCombat * b.chalCombat;
  const prodHp = b.veteranEcho * b.focusCombat * b.gridHp * b.sentinelPower * b.sentinelLv12 * b.relicCombat * b.armHp * b.modHp * b.chassisHp * b.zoneMastery * b.voidCombat * b.prismCombat * b.pearlCombat * b.chalCombat * b.chalHp;
  assert.ok(Math.abs(prodAtk - m.atkMult) / m.atkMult < 1e-9, 'breakdown ATK product must match atkMult exactly');
  assert.ok(Math.abs(prodHp - m.hpMult) / m.hpMult < 1e-9, 'breakdown HP product must match hpMult exactly');
  assert.equal(b.thermalHpMult, m.grid.thermalHpMult);
});

test('Automated Tooltip & Copy Guardrails: single-source constants, non-empty descriptions, zero meta/internal jargon or broken templates', () => {
  const BANNED_COPY = [
    { re: /\bU[123]\b/, label: 'internal U1/U2/U3 shorthand' },
    { re: /\bUniverse\s+(?:I|II|III|1|2|3)\b/i, label: 'internal Universe I/II/III name' },
    { re: /\b90-day\b/i, label: 'meta 90-day horizon' },
    { re: /\b3-month\b/i, label: 'meta 3-month horizon' },
    { re: /\bthree-month\b/i, label: 'meta three-month horizon' },
    { re: /\bundefined\b/, label: 'broken undefined literal' },
    { re: /\bNaN\b/, label: 'broken NaN literal' },
    { re: /\[object Object\]/, label: 'broken [object Object] literal' },
  ];

  const assertCleanCopy = (text, source) => {
    assert.equal(typeof text, 'string', `${source} must be a string`);
    assert.ok(text.trim().length > 0, `${source} must be non-empty`);
    for (const { re, label } of BANNED_COPY) {
      assert.ok(!re.test(text), `${source} contains banned ${label}: "${text}"`);
    }
  };

  // 1. Single-source constants integrity
  const validArmIds = new Set(U2_ARMAMENTS.map((a) => a.id));
  for (const [modeKey, modeDef] of Object.entries(U2_AUTO_ARMAMENT_MODES)) {
    assert.ok(Array.isArray(modeDef.armamentIds) && modeDef.armamentIds.length > 0, `U2_AUTO_ARMAMENT_MODES.${modeKey} must list armamentIds`);
    for (const aid of modeDef.armamentIds) {
      assert.ok(validArmIds.has(aid), `U2_AUTO_ARMAMENT_MODES.${modeKey} references unknown armament "${aid}"`);
    }
  }
  assert.deepEqual(
    new Set(U2_AUTO_ARMAMENT_MODES.balanced.armamentIds),
    validArmIds,
    'U2_AUTO_ARMAMENT_MODES.balanced must cover all U2_ARMAMENTS'
  );
  assert.ok(VOID_HERMIT_ISOLATED_BONUS.combatBonus > 0 && VOID_HERMIT_ISOLATED_BONUS.forgeBonus > 0);
  assert.ok(U2_PARALLEL_CIRCUIT_WEIGHTS.idle > 0 && U2_PARALLEL_CIRCUIT_WEIGHTS.harvest > 0);

  // 2. Every First Continuum & Shattered Continuum config entry has a non-empty, clean `desc`
  const configCollections = [
    ['FORGE_TIERS', CONFIG.FORGE_TIERS],
    ['FOCUS_CHANNELS', CONFIG.FOCUS_CHANNELS],
    ['RIFT_STANCES', CONFIG.RIFT_STANCES],
    ['RIFT_SECTORS', CONFIG.RIFT_SECTORS],
    ['GRID_NODES', Object.values(CONFIG.GRID_NODES)],
    ['INCUBATORS', CONFIG.INCUBATORS],
    ['COLLAPSE_PERKS', CONFIG.COLLAPSE_PERKS],
    ['CHALLENGES', CONFIG.CHALLENGES],
    ['CONVERGENCE_UPGRADES', CONFIG.CONVERGENCE_UPGRADES],
    ['ETERNITY_UPGRADES', CONFIG.ETERNITY_UPGRADES],
    ['ETERNITY_MILESTONES', CONFIG.ETERNITY_MILESTONES],
    ['TRANSCENDENCE_UPGRADES', CONFIG.TRANSCENDENCE_UPGRADES],
    ['TRANSCENDENCE_MILESTONES', CONFIG.TRANSCENDENCE_MILESTONES],
    ['U2_FORGE_TIERS', U2_CONFIG.U2_FORGE_TIERS],
    ['U2_ARMAMENTS', U2_CONFIG.U2_ARMAMENTS],
    ['U2_MODULATORS', U2_CONFIG.U2_MODULATORS],
    ['U2_CHASSIS_EVOLUTIONS', U2_CONFIG.U2_CHASSIS_EVOLUTIONS],
    ['U2_GRID_NODES', Object.values(U2_CONFIG.U2_GRID_NODES)],
    ['U2_BOSS_ARCHETYPES', U2_CONFIG.U2_BOSS_ARCHETYPES],
    ['U2_SENTINEL_STANCES', U2_CONFIG.U2_SENTINEL_STANCES],
    ['U2_SENTINEL_MILESTONES', U2_CONFIG.U2_SENTINEL_MILESTONES],
    ['U2_VOID_UPGRADES', U2_CONFIG.U2_VOID_UPGRADES],
    ['U2_VOID_MILESTONES', U2_CONFIG.U2_VOID_MILESTONES],
    ['U2_PRISM_UPGRADES', U2_CONFIG.U2_PRISM_UPGRADES],
    ['U2_PRISM_MILESTONES', U2_CONFIG.U2_PRISM_MILESTONES],
    ['U2_PEARL_UPGRADES', U2_CONFIG.U2_PEARL_UPGRADES],
    ['U2_PEARL_MILESTONES', U2_CONFIG.U2_PEARL_MILESTONES],
    ['U2_CHALLENGES', U2_CONFIG.U2_CHALLENGES],
    ['U3_TIERS', U3_CONFIG.U3_TIERS],
    ['U3_BOSS_ARCHETYPES', U3_CONFIG.U3_BOSS_ARCHETYPES],
    ['U3_SUPER_BOSSES', U3_CONFIG.U3_SUPER_BOSSES],
    ['U3_GRID_NODES', Object.values(U3_CONFIG.U3_GRID_NODES)],
    ['U3_ARMAMENTS', U3_CONFIG.U3_ARMAMENTS],
    ['U3_CHASSIS', U3_CONFIG.U3_CHASSIS],
    ['U3_WARDEN_DISCIPLINES', U3_CONFIG.U3_WARDEN_DISCIPLINES],
    ['U3_WARDEN_TRAITS', U3_CONFIG.U3_WARDEN_TRAITS],
    ['U3_PERKS', U3_CONFIG.U3_PERKS],
    ['U3_TRIALS', U3_CONFIG.U3_TRIALS],
    ['U3_CONDUIT_TILES', Object.values(U3_CONFIG.U3_CONDUIT_TILES)],
    ['U3_CONDUIT_CORES', U3_CONFIG.U3_CONDUIT_CORES],
    ['U3_ASTROLABE_BODIES', Object.values(U3_CONFIG.U3_ASTROLABE_BODIES)],
    ['U3_ASTROLABE_CROWNS', U3_CONFIG.U3_ASTROLABE_CROWNS],
  ];
  for (const [colName, items] of configCollections) {
    assert.ok(Array.isArray(items) && items.length > 0, `${colName} must be non-empty`);
    for (const item of items) {
      const label = `${colName}[${item.id ?? item.name}]`;
      assertCleanCopy(item.desc, `${label}.desc`);
      if (item.rewardDesc) assertCleanCopy(item.rewardDesc, `${label}.rewardDesc`);
      if (item.title) assertCleanCopy(item.title, `${label}.title`);
      if (item.name) assertCleanCopy(item.name, `${label}.name`);
    }
  }

  // 3. Wiki prose & phase summaries
  for (const ph of WIKI_PHASES) {
    assertCleanCopy(ph.name, `WIKI_PHASES[${ph.id}].name`);
    assertCleanCopy(ph.summary, `WIKI_PHASES[${ph.id}].summary`);
  }
  for (const topic of WIKI_TOPICS) {
    assertCleanCopy(topic.title, `WIKI_TOPICS[${topic.id}].title`);
    if (topic.summary) assertCleanCopy(topic.summary, `WIKI_TOPICS[${topic.id}].summary`);
    for (const sec of topic.sections || []) {
      if (sec.heading) assertCleanCopy(sec.heading, `WIKI_TOPICS[${topic.id}].section.heading`);
      if (Array.isArray(sec.paragraphs)) {
        for (const p of sec.paragraphs) assertCleanCopy(p, `WIKI_TOPICS[${topic.id}].paragraph`);
      }
      if (Array.isArray(sec.bullets)) {
        for (const b of sec.bullets) assertCleanCopy(b, `WIKI_TOPICS[${topic.id}].bullet`);
      }
      if (sec.tip) assertCleanCopy(sec.tip, `WIKI_TOPICS[${topic.id}].tip`);
    }
  }

  // 4. Static HTML tooltip attributes (index.html) & JS setTip(...) literals (renderers.mjs, u2Renderers.mjs)
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const attrRe = /\b(?:data-tooltip|data-tooltip-detail|data-tooltip-formula|title)="([^"]*)"/g;
  let m;
  while ((m = attrRe.exec(html)) !== null) {
    if (m[1].trim()) assertCleanCopy(m[1], 'index.html tooltip attribute');
  }
  for (const rel of ['src/ui/renderers.mjs', 'src/ui/u2Renderers.mjs']) {
    const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    const tipCallRe = /setTip\([^,]+,\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
    while ((m = tipCallRe.exec(src)) !== null) {
      if (m[2].trim()) assertCleanCopy(m[2], `${rel} setTip()`);
    }
  }

  // 5. Grid node registries across all 3 Continua must be strictly non-decreasing by unlockZone
  for (const [label, reg] of [
    ['GRID_NODES', CONFIG.GRID_NODES],
    ['U2_GRID_NODES', U2_CONFIG.U2_GRID_NODES],
    ['U3_GRID_NODES', U3_CONFIG.U3_GRID_NODES],
  ]) {
    let prev = -Infinity;
    for (const node of Object.values(reg)) {
      const z = node.unlockZone || 0;
      assert.ok(z >= prev, `${label}[${node.id}].unlockZone (${z}) must be >= previous (${prev})`);
      prev = z;
    }
  }
});

test('v6 -> v7 migration preserves U1 & U2 saves, enterUniverse3 transitions cleanly, and Save Clash ranks U3 above U2', () => {
  const legacyV6 = {
    version: 6,
    universe: 2,
    u2: {
      rift: { zone: 200, maxZoneRun: 200, maxZoneAll: 200 },
      reckoning: { count: 25, pearls: 1e18, totalPearls: 5e18, trueOmegaCleared: true },
    },
  };
  const m = migrateSaveState(legacyV6);
  assert.equal(m.version, 7);
  assert.equal(m.universe, 2);
  assert.equal(m.u3, null);
  assert.equal(m.u2Legacy, null);
  assert.equal(canEnterUniverse3(m), true);

  // Cannot enter without Z200 cleared
  const notReady = createInitialState(1000);
  notReady.transcendence.omegaCleared = true;
  enterUniverse2(notReady);
  assert.equal(canEnterUniverse3(notReady), false);
  assert.equal(enterUniverse3(notReady), false);

  // Enter Sovereign Expanse
  const u2Before = structuredClone(m);
  assert.equal(enterUniverse3(m), true);
  assert.equal(m.universe, 3);
  assert.equal(canEnterUniverse3(m), false);
  assert.equal(m.u2Legacy.maxZoneAll, 200);
  assert.equal(getU3CurrentPhase(m.u3).phase, 19);

  // Save Clash ranks Universe 3 strictly above Universe 2
  const sig2 = getSaveProgressSignature(u2Before);
  const sig3 = getSaveProgressSignature(m);
  assert.ok(sig3.tier > sig2.tier, `Expected U3 tier (${sig3.tier}) > U2 tier (${sig2.tier})`);
  assert.equal(isSaveRegression(m, u2Before), false);
  assert.equal(isSaveRegression(u2Before, m), true);

  // Compact AF7 save round-trip
  m.u3.ascension.echoes = 420;
  m.u3.ascension.totalEchoes = 420;
  const encoded = encodeSave(m);
  assert.ok(encoded.startsWith('AF7:'));
  const decoded = decodeSave(encoded);
  assert.equal(decoded.universe, 3);
  assert.equal(decoded.u3.ascension.echoes, 420);
});

test('Sovereign Circuit: continuous Cryo/Pyro polarity (-18..+18), Meltdown (+19 / Warden Lv.20 -> +22), 16 nodes, 3 loadouts, & AFG3 codec', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 200;
  s.u3.perks.grid_expand_5 = 1; // 5x5

  // Cryo regime: 3 Cryo Cores (-12 Heat) -> Idle/Farm Forge, Dust, WardenXP, HP bonuses (0% Echo bonus, -ATK)
  placeU3GridNode(s, 0, 'cryo_core');
  placeU3GridNode(s, 1, 'cryo_core');
  placeU3GridNode(s, 2, 'cryo_core');
  const cryoEv = evaluateU3Grid(s);
  assert.equal(cryoEv.netHeat, -12);
  assert.equal(cryoEv.thermalRegime, 'cryo');
  assert.equal(cryoEv.isMeltdown, false);
  assert.ok(cryoEv.forgeMult > 1.4 && cryoEv.dustMult > 2.0 && cryoEv.wardenXpMult > 1.3 && cryoEv.hpMult > 2.0);
  saveU3GridLoadout(s, 'farm');

  // Temperate regime (|H| <= 2, peaking at H = 0): Echo Harvest (+65% Echoes + balanced stats)
  placeU3GridNode(s, 3, 'pyro_furnace');
  placeU3GridNode(s, 4, 'pyro_furnace');
  placeU3GridNode(s, 5, 'pyro_furnace'); // -12 + 12 = 0 Heat!
  const tempEv = evaluateU3Grid(s);
  assert.equal(tempEv.netHeat, 0);
  assert.equal(tempEv.thermalRegime, 'temperate');
  assert.ok(tempEv.echoMult >= 1.60, 'Temperate H=0 must grant highest Echo Harvest bonus (+65%)');
  saveU3GridLoadout(s, 'harvest');

  // Pyro regime & Meltdown at +19 Heat
  s.u3.grid.cells.fill(null);
  placeU3GridNode(s, 0, 'pyro_furnace'); // +4
  placeU3GridNode(s, 1, 'pyro_furnace'); // +4
  placeU3GridNode(s, 2, 'pyro_furnace'); // +4
  placeU3GridNode(s, 3, 'pyro_furnace'); // +4 -> +16 Pyro (safe!)
  const pyroSafe = evaluateU3Grid(s);
  assert.equal(pyroSafe.netHeat, 16);
  assert.equal(pyroSafe.thermalRegime, 'pyro');
  assert.equal(pyroSafe.isMeltdown, false);
  assert.ok(pyroSafe.overkillBonus >= 2 && pyroSafe.attackSpeedMult > 1.2 && pyroSafe.superBossDmgMult > 1.2);
  assert.ok(pyroSafe.echoMult < 0.75, 'Pyro must penalize Sovereign Echoes so Push != Harvest');

  // Push to +19 Heat -> Meltdown at Warden Lv.0 (limit +19)
  placeU3GridNode(s, 5, 'resonance_anchor'); // +3 -> +19 (MELTDOWN!)
  const melt0 = evaluateU3Grid(s);
  assert.equal(melt0.netHeat, 19);
  assert.equal(melt0.isMeltdown, true);
  assert.equal(melt0.thermalRegime, 'meltdown');
  assert.ok(melt0.atkMult < pyroSafe.atkMult);

  // Warden Lv.20 expands Meltdown threshold to +22 -> +19 is now safe Pyro!
  s.u3.warden.level = 20;
  const melt20 = evaluateU3Grid(s);
  assert.equal(melt20.meltdownLimit, 22);
  assert.equal(melt20.isMeltdown, false);
  assert.equal(melt20.thermalRegime, 'pyro');

  // Blueprint AFG3 round-trip & Loadout switch (no free passive Push cloning)
  const bp = encodeU3GridBlueprint(s);
  assert.ok(bp.startsWith('AFG3:5:'));
  loadU3GridLoadout(s, 'farm');
  assert.equal(evaluateU3Grid(s).thermalRegime, 'cryo');
  loadU3GridLoadout(s, 'harvest');
  assert.equal(evaluateU3Grid(s).thermalRegime, 'temperate');
  const imp = importU3GridBlueprint(s, bp);
  assert.equal(imp.ok, true);
  assert.equal(imp.placed, 5);
  assert.equal(evaluateU3Grid(s).netHeat, 19);
});

test('Sovereign Expanse: per-zone banked Echoes (r=1.08), 6 coprime bosses, Super-Bosses, Overkill, progressive perks, & Ascension telemetry', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);

  // 6 Boss Archetypes are coprime with 5 & 25
  const modsAt25 = [25, 50, 75, 100, 125, 150].map((z) => getU3BossArchetype(z).id);
  assert.equal(new Set(modsAt25).size, 6, 'All 6 boss archetypes must appear across 6 consecutive Super-Bosses');
  assert.equal(getU3SuperBoss(25).id, 'sb_025');
  assert.equal(getU3SuperBoss(300).id, 'sb_300');

  // Progressive perk visibility hides far-future perks at Z1
  const visZ1 = getVisibleU3Perks(s);
  assert.ok(visZ1.some((p) => p.id === 'forge_power'));
  assert.ok(!visZ1.some((p) => p.id === 'eternal_crown'), 'Far-future Crown perks must stay hidden at Z1');

  // Bank per-zone Echoes from Z15 -> Z25 with overpowered Constructs
  s.u3.aether = 1e30;
  s.u3.perks.combat_power = 25;
  s.u3.perks.overkill_surge = 10;
  buildU3Constructs(s, 30);
  tick(s, 60);
  assert.ok(s.u3.rift.maxZoneRun >= 25, `Expected Z25+ clear, got Z${s.u3.rift.maxZoneRun}`);
  assert.equal(s.u3.superBossesCleared.sb_025, true, 'Super-Boss Z25 first-clear should unlock');
  const bankedBeforeSwap = s.u3.ascension.bankedEchoes;
  assert.ok(bankedBeforeSwap > 0, 'Should bank Sovereign Echoes on Z15+ boss clears');

  // Swapping to an Echo-boosted grid AFTER clearing zones does NOT retroactively inflate bankedEchoes!
  placeU3GridNode(s, 0, 'cryo_core');
  placeU3GridNode(s, 1, 'cryo_core');
  assert.equal(s.u3.ascension.bankedEchoes, bankedBeforeSwap, 'Banked Echoes must be immutable after zone clear');

  // Sovereign Ascension claims bankedEchoes & records telemetry
  const claimed = doSovereignAscension(s);
  assert.equal(claimed, bankedBeforeSwap);
  assert.equal(s.u3.ascension.echoes, bankedBeforeSwap);
  assert.equal(s.u3.ascension.bankedEchoes, 0);
  assert.equal(s.telemetry.pastCycles.echoes.length, 1);
  assert.equal(buyU3Perk(s, 'forge_power'), true);
});

test('Prism Conduit & Stellar Astrolabe: 100% O(1) live-vs-offline parity, Eclipse Interference penalty, <=1.25x speed cap, & presets', () => {
  const makeU3 = () => {
    const s = createInitialState(1000);
    s.transcendence.omegaCleared = true;
    enterUniverse2(s);
    s.u2.reckoning.trueOmegaCleared = true;
    enterUniverse3(s);
    s.u3.rift.maxZoneAll = 100; // unlocks both Conduit (Z30) & Astrolabe (Z65)
    s.lastTickAt = 1000;
    placeU3ConduitTile(s, 0, 'extractor');
    placeU3ConduitTile(s, 1, 'condenser');
    placeU3ConduitTile(s, 2, 'chiller');
    placeU3ConduitTile(s, 3, 'refractor');
    setU3AstrolabeRing(s, 0, { body: 'solar_core', gear: 'g1', startSlot: 0 });
    setU3AstrolabeRing(s, 1, { body: 'gravity_well', gear: 'g2', startSlot: 6 }); // dynamic transit (g1 vs g2)
    setU3AstrolabeRing(s, 2, { body: 'void_singularity', gear: 'g3', startSlot: 0 }); // dynamic transit (g3)
    return s;
  };

  // 1. Live 1s ticks (3600s) vs single 1h offline jump -> exact O(1) parity!
  const live = makeU3();
  const offline = makeU3();
  for (let i = 0; i < 3600; i++) tickU3(live, 1);
  applyU3OfflineProgress(offline, 1000 + 3600 * 1000);

  const lRatio = offline.u3.conduit.lumens / Math.max(1e-9, live.u3.conduit.lumens);
  const hRatio = offline.u3.astrolabe.harmonics / Math.max(1e-9, live.u3.astrolabe.harmonics);
  assert.ok(Math.abs(lRatio - 1) < 1e-6, `Conduit live/offline drift: ${lRatio}`);
  assert.ok(Math.abs(hRatio - 1) < 1e-6, `Astrolabe live/offline drift: ${hRatio}`);

  // 2. Dynamic-transit rule: same-gear locked rings produce ZERO Syzygy/Trine/Opposition pulses!
  const lockedTest = makeU3();
  setU3AstrolabeRing(lockedTest, 0, { body: 'solar_core', gear: 'g1', startSlot: 0 });
  setU3AstrolabeRing(lockedTest, 1, { body: 'gravity_well', gear: 'g1', startSlot: 0 });
  setU3AstrolabeRing(lockedTest, 2, { body: 'void_singularity', gear: 'g1', startSlot: 0 });
  const evLocked = evaluateU3Astrolabe(lockedTest);
  assert.equal(evLocked.syzygyCount, 0, 'Co-moving same-gear rings must produce 0 Syzygy pulses');
  assert.equal(evLocked.trineCount, 0);
  assert.equal(evLocked.oppositionCount, 0);

  // 3. Solar + Lunar dynamic 0° Eclipse Interference penalty (distinct gears g1 vs g3)
  const noEclipse = evaluateU3Astrolabe(live);
  assert.equal(noEclipse.eclipseCount, 0);
  setU3AstrolabeRing(live, 2, { body: 'lunar_prism', gear: 'g3', startSlot: 0 }); // crosses solar_core (g1) at 0°!
  const withEclipse = evaluateU3Astrolabe(live);
  assert.ok(withEclipse.eclipseCount > 0, 'Solar Core + Lunar Prism dynamic 0° transit must trigger Eclipse Interference');
  assert.ok(withEclipse.harmonicsPerHr < noEclipse.harmonicsPerHr, 'Eclipse Interference must reduce Harmonics/hr');

  // 3. Hard <= 1.25x minigame speed cap (and zero heat coupling!)
  live.u3.perks.conduit_speed_1 = 5;
  live.u3.perks.astrolabe_speed_1 = 5;
  live.u3.warden.level = 40;
  assert.ok(getU3ConduitSpeedMult(live.u3) <= 1.25 + 1e-9, 'Conduit speed must be hard-capped at 1.25x');
  assert.ok(getU3AstrolabeSpeedMult(live.u3) <= 1.25 + 1e-9, 'Astrolabe speed must be hard-capped at 1.25x');

  // 4. AFC3 & AFA3 preset round-trip + Core/Crown purchases
  const cPreset = encodeU3ConduitPreset(live);
  assert.ok(cPreset.startsWith('AFC3:4x3:'));
  assert.equal(importU3ConduitPreset(offline, cPreset).ok, true);
  const aPreset = encodeU3AstrolabePreset(live);
  assert.ok(aPreset.startsWith('AFA3:3:'));
  assert.equal(importU3AstrolabePreset(offline, aPreset).ok, true);
  live.u3.conduit.lumens = 1e6;
  live.u3.astrolabe.harmonics = 1e6;
  assert.equal(buyU3ConduitCore(live, 'core_forge'), true);
  assert.equal(buyU3AstrolabeCrown(live, 'crown_combat'), true);
});

test('computeU3Multipliers().breakdown exact product parity across forge, atk, hp, dust, and echo', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 180;
  s.u3.perks.forge_power = 5;
  s.u3.perks.combat_power = 4;
  s.u3.perks.echo_amplifier = 3;
  s.u3.perks.dust_harvester = 2;
  s.u3.armaments.edge = 6;
  s.u3.armaments.aegis = 5;
  s.u3.armaments.siphon = 4;
  s.u3.armaments.capacitor = 3;
  s.u3.chassisTier = 3;
  s.u3.warden.level = 16;
  s.u3.conduit.cores.core_forge = 2;
  s.u3.conduit.cores.core_combat = 2;
  s.u3.astrolabe.crowns.crown_echo = 2;
  s.u3.superBossesCleared.sb_025 = true;
  s.u3.superBossesCleared.sb_150 = true;
  placeU3GridNode(s, 0, 'pyro_furnace');
  placeU3GridNode(s, 1, 'echo_collector');

  const m = computeU3Multipliers(s);
  const prod = (arr) => arr.reduce((a, x) => a * x.value, 1.0);
  const relErr = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));

  assert.ok(relErr(prod(m.breakdown.forge), m.forgeMult) < 1e-12, 'forge breakdown product mismatch');
  assert.ok(relErr(prod(m.breakdown.atk), m.atkMult) < 1e-12, 'atk breakdown product mismatch');
  assert.ok(relErr(prod(m.breakdown.hp), m.hpMult) < 1e-12, 'hp breakdown product mismatch');
  assert.ok(relErr(prod(m.breakdown.dust), m.dustMult) < 1e-12, 'dust breakdown product mismatch');
  assert.ok(relErr(prod(m.breakdown.echo), m.echoMult) < 1e-12, 'echo breakdown product mismatch');
});

test('Immediate Relic Nebula exit resets to Cell 1 with fresh full enemy HP across all 3 Continua', () => {
  // 1. First Continuum
  const s1 = createInitialState(1000);
  s1.milestones.riftUnlocked = true;
  s1.rift.constructs = 5;
  s1.rift.zone = 12;
  s1.rift.cell = 7;
  assert.equal(setSector(s1, 'nebula'), 'applied');
  s1.rift.enemyHp = s1.rift.enemyMaxHp * 0.4;
  assert.equal(setSector(s1, 'core'), 'applied');
  assert.equal(s1.rift.sector, 'core');
  assert.equal(s1.rift.pendingSector, null);
  assert.equal(s1.rift.cell, 1);
  assert.equal(s1.rift.enemyHp, s1.rift.enemyMaxHp);

  // 2. Shattered Continuum
  const s2 = createInitialState(1000);
  s2.transcendence.omegaCleared = true;
  enterUniverse2(s2);
  s2.u2.rift.constructs = 5;
  s2.u2.rift.zone = 18;
  s2.u2.rift.cell = 11;
  assert.equal(setU2Sector(s2, 'nebula'), 'applied');
  s2.u2.rift.enemyHp = s2.u2.rift.enemyMaxHp * 0.3;
  assert.equal(setU2Sector(s2, 'breach'), 'applied');
  assert.equal(s2.u2.rift.sector, 'breach');
  assert.equal(s2.u2.rift.pendingSector, null);
  assert.equal(s2.u2.rift.cell, 1);
  assert.equal(s2.u2.rift.enemyHp, s2.u2.rift.enemyMaxHp);

  // 3. Sovereign Expanse
  const s3 = createInitialState(1000);
  s3.transcendence.omegaCleared = true;
  enterUniverse2(s3);
  s3.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s3);
  s3.u3.rift.constructs = 5;
  s3.u3.rift.zone = 22;
  s3.u3.rift.cell = 14;
  assert.equal(setU3Sector(s3, 'nebula'), 'applied');
  s3.u3.rift.enemyHp = s3.u3.rift.enemyMaxHp * 0.25;
  assert.equal(setU3Sector(s3, 'core'), 'applied');
  assert.equal(s3.u3.rift.sector, 'core');
  assert.equal(s3.u3.rift.pendingSector, null);
  assert.equal(s3.u3.rift.cell, 1);
  assert.equal(s3.u3.rift.enemyHp, s3.u3.rift.enemyMaxHp);
});

test('Drop, Boss XP, and Boss Mechanics breakdown helpers match live combat formulas across all 3 Continua', () => {
  // 1. First Continuum (Relic Shards)
  const s1 = createInitialState(1000);
  s1.milestones.riftUnlocked = true;
  s1.rift.zone = 25;
  s1.rift.cell = CONFIG.BALANCE.cellsPerZone; // Boss
  const m1 = computeMultipliers(s1);
  const bd1 = getRelicDropBreakdown(s1, m1);
  const expectedRelic = (1 + 25 * 0.7) * 3.5 * m1.lootMult;
  assert.ok(Math.abs(bd1.total - expectedRelic) < 1e-9, 'First Continuum Relic breakdown must match live drop');
  assert.equal(bd1.isBoss, true);
  assert.ok(bd1.rows.length >= 3);

  // 2. Shattered Continuum (Void Dust + Sentinel Boss XP + Boss Traits)
  const s2 = createInitialState(1000);
  s2.transcendence.omegaCleared = true;
  enterUniverse2(s2);
  s2.u2.rift.zone = 52;
  s2.u2.rift.cell = U2_CONFIG.U2_BALANCE.cellsPerZone;
  s2.u2.rift.maxZoneRun = 51;
  const m2 = computeU2Multipliers(s2);
  const bd2 = getU2DropBreakdown(s2, m2);
  const e2 = getU2EnemyStats(s2);
  const expectedDust2 =
    (1.5 + Math.pow(52, 1.45) * 0.40) *
    Math.pow(1.075, 52 - 40) *
    3.5 *
    (e2.archetype?.lootMult || 1) *
    m2.dustMult;
  const expectedXp2 = getU2SentinelBossXp(s2, 52, m2) * (e2.archetype?.xpMult || 1);
  assert.ok(Math.abs(bd2.dust.total - expectedDust2) / expectedDust2 < 1e-12, 'U2 Dust breakdown mismatch');
  assert.ok(Math.abs(bd2.sentinelXp.total - expectedXp2) / expectedXp2 < 1e-12, 'U2 Sentinel XP breakdown mismatch');
  assert.equal(bd2.sentinelXp.firstClearAvailable, true);
  assert.ok(bd2.bossTraits.name.length > 0);

  // 3. Sovereign Expanse (Sovereign Dust + Banked Echoes + Warden XP + Boss/Super-Boss Traits)
  const s3 = createInitialState(1000);
  s3.transcendence.omegaCleared = true;
  enterUniverse2(s3);
  s3.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s3);
  s3.u3.rift.zone = 75; // Super-Boss Orryx (thorns + regen)
  s3.u3.rift.cell = U3_CONFIG.U3_BALANCE.cellsPerZone;
  s3.u3.rift.lastEchoZone = 74;
  const m3 = computeU3Multipliers(s3);
  const bd3 = getU3DropBreakdown(s3, m3);
  const expectedDust3 = Math.max(1, Math.floor(Math.pow(1.22, 74) * 12 * m3.dustMult));
  assert.equal(bd3.dust.total, expectedDust3, 'U3 Dust breakdown must match live floor drop');
  assert.equal(bd3.echoes.total, getU3ZoneEchoReward(s3, 75, m3), 'U3 Echo breakdown must match getU3ZoneEchoReward');
  assert.equal(bd3.echoes.alreadyBanked, false);
  assert.ok(Math.abs(bd3.wardenXp.total - getU3WardenBossXp(s3, 75, m3)) < 1e-9, 'U3 Warden XP breakdown mismatch');
  assert.equal(bd3.wardenXp.firstClearAvailable, true);
  assert.ok(bd3.bossTraits.superBossName.includes('Orryx'), 'Z75 must surface Super-Boss Orryx');
  assert.ok(bd3.bossTraits.thornsPct > 0 && bd3.bossTraits.regenPct > 0, 'Z75 Super-Boss must expose thorns & regen');
});

test('swapU3GridCells and swapU3ConduitCells swap tiles cleanly and preserve Conduit tile levels', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 40;

  // 1. Sovereign Circuit swapU3GridCells
  assert.equal(placeU3GridNode(s, 0, 'pyro_furnace'), true);
  assert.equal(placeU3GridNode(s, 1, 'cryo_core'), true);
  assert.equal(swapU3GridCells(s, 0, 1), true);
  assert.equal(s.u3.grid.cells[0], 'cryo_core');
  assert.equal(s.u3.grid.cells[1], 'pyro_furnace');
  assert.equal(swapU3GridCells(s, 1, 5), true); // move to empty cell
  assert.equal(s.u3.grid.cells[1], null);
  assert.equal(s.u3.grid.cells[5], 'pyro_furnace');
  assert.equal(swapU3GridCells(s, 0, 0), false);
  assert.equal(swapU3GridCells(s, -1, 2), false);

  // 2. Harmonic Prism Conduit swapU3ConduitCells (preserves tile levels!)
  assert.equal(placeU3ConduitTile(s, 0, 'extractor'), true);
  assert.equal(placeU3ConduitTile(s, 2, 'condenser'), true);
  s.u3.conduit.levels[0] = 5;
  s.u3.conduit.levels[2] = 3;
  assert.equal(swapU3ConduitCells(s, 0, 2), true);
  assert.equal(s.u3.conduit.cells[0], 'condenser');
  assert.equal(s.u3.conduit.levels[0], 3);
  assert.equal(s.u3.conduit.cells[2], 'extractor');
  assert.equal(s.u3.conduit.levels[2], 5);
  // Swap to empty cell moves both tile and level cleanly
  assert.equal(swapU3ConduitCells(s, 2, 7), true);
  assert.equal(s.u3.conduit.cells[2], null);
  assert.equal(s.u3.conduit.levels[2], 0);
  assert.equal(s.u3.conduit.cells[7], 'extractor');
  assert.equal(s.u3.conduit.levels[7], 5);
  // Bounds checks
  assert.equal(swapU3ConduitCells(s, 0, 0), false);
  assert.equal(swapU3ConduitCells(s, 0, 99), false);
});

test('Sovereign Expanse engine parity: independent autoDeploy toggle, buyAllU3ArmamentsMax, & setU3AutoNebulaZone', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);

  // 1. Independent autoForge vs autoDeploy toggles (both gated on auto_forge perk)
  s.u3.perks.auto_forge = 1;
  s.u3.aether = 1e8;
  s.u3.automation.autoForge = true;
  s.u3.automation.autoDeploy = false;
  tickU3(s, 1);
  assert.ok(s.u3.tiers[0].bought > 0, 'autoForge ON should buy Forge tiers');
  assert.equal(s.u3.rift.constructs, 0, 'autoDeploy OFF must NOT deploy constructs');

  s.u3.automation.autoForge = false;
  s.u3.automation.autoDeploy = true;
  const tiersBefore = s.u3.tiers[0].bought;
  s.u3.aether = 1e8;
  tickU3(s, 1);
  assert.equal(s.u3.tiers[0].bought, tiersBefore, 'autoForge OFF must NOT buy Forge tiers');
  assert.ok(s.u3.rift.constructs > 0, 'autoDeploy ON should deploy constructs');

  // Legacy v7 save without autoDeploy defaults to true
  const legacyV7 = structuredClone(s);
  delete legacyV7.u3.automation.autoDeploy;
  const merged = migrateSaveState(legacyV7);
  assert.equal(merged.u3.automation.autoDeploy, true, 'existing v7 save should default autoDeploy to true');

  // 2. buyU3ArmamentMax & buyAllU3ArmamentsMax
  s.u3.aether = 1e12;
  s.u3.dust = 1e6;
  const edgeBought = buyU3ArmamentMax(s, 'edge', 3);
  assert.equal(edgeBought, 3);
  assert.equal(s.u3.armaments.edge, 3);
  const allBought = buyAllU3ArmamentsMax(s, 10);
  assert.equal(allBought, 10);

  // 3. setU3AutoNebulaZone
  s.u3.rift.zone = 10;
  assert.equal(setU3AutoNebulaZone(s, 10), 10);
  assert.equal(s.u3.rift.sector, 'nebula', 'setU3AutoNebulaZone at current zone should enter nebula immediately');
  assert.equal(setU3AutoNebulaZone(s, 0), 0);
});

test('Exploit fixes: Construct HP clamps on Stance/Discipline/Grid swap (U2 & U3) and Conduit overwrite refunds Lumens & resets Lv.1', () => {
  // 1. U3 Construct HP overflow exploit fix
  const s3 = createInitialState(1000);
  s3.transcendence.omegaCleared = true;
  enterUniverse2(s3);
  s3.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s3);
  s3.u3.rift.constructs = 10;
  setU3WardenDiscipline(s3, 'aegis_bearer');
  setU3Stance(s3, 'bastion');
  const tankMaxHp = getU3ConstructStats(s3).maxHp;
  s3.u3.rift.constructHp = tankMaxHp;

  setU3WardenDiscipline(s3, 'executioner');
  setU3Stance(s3, 'vanguard');
  const glassMaxHp = getU3ConstructStats(s3).maxHp;
  assert.ok(glassMaxHp < tankMaxHp, 'Executioner + Vanguard must have lower Max HP than Aegis-Bearer + Bastion');
  assert.ok(s3.u3.rift.constructHp <= glassMaxHp + 1e-9, 'Swapping Stance/Discipline must clamp constructHp immediately');

  // Grid loadout swap clamp on next tickU3
  placeU3GridNode(s3, 0, 'cryo_core');
  placeU3GridNode(s3, 1, 'cryo_core');
  const cryoMaxHp = getU3ConstructStats(s3).maxHp;
  s3.u3.rift.constructHp = cryoMaxHp;
  placeU3GridNode(s3, 0, 'pyro_furnace');
  placeU3GridNode(s3, 1, 'pyro_furnace');
  tickU3(s3, 0.1);
  assert.ok(s3.u3.rift.constructHp <= getU3ConstructStats(s3).maxHp + 1e-9, 'Grid swap must clamp constructHp on tickU3');

  // U2 Construct HP clamp parity
  const s2 = createInitialState(1000);
  s2.transcendence.omegaCleared = true;
  enterUniverse2(s2);
  s2.u2.rift.constructs = 10;
  setU2SentinelStance(s2, 'bulwark');
  const u2TankHp = getU2ConstructStats(s2).maxHp;
  s2.u2.rift.constructHp = u2TankHp;
  setU2SentinelStance(s2, 'reaper');
  assert.ok(s2.u2.rift.constructHp <= getU2ConstructStats(s2).maxHp + 1e-9, 'U2 Sentinel stance swap must clamp constructHp');

  // 2. Conduit tile overwrite / clear / preset import refund & Lv.1 reset
  s3.u3.rift.maxZoneAll = 40;
  s3.u3.conduit.lumens = 10000;
  s3.u3.conduit.totalLumens = 10000;
  placeU3ConduitTile(s3, 0, 'extractor');
  let expectedSpent = 0;
  for (let lv = 1; lv < 5; lv++) {
    expectedSpent += getU3ConduitTileCost('extractor', lv);
    assert.equal(upgradeU3ConduitTile(s3, 0), true);
  }
  assert.equal(s3.u3.conduit.levels[0], 5);
  assert.equal(getU3ConduitTileRefund('extractor', 5), expectedSpent);
  assert.equal(s3.u3.conduit.lumens, 10000 - expectedSpent);

  // Overwrite Lv.5 extractor with sink -> resets to Lv.1 and refunds exact spent Lumens (no totalLumens inflation!)
  assert.equal(placeU3ConduitTile(s3, 0, 'sink'), true);
  assert.equal(s3.u3.conduit.cells[0], 'sink');
  assert.equal(s3.u3.conduit.levels[0], 1);
  assert.equal(s3.u3.conduit.lumens, 10000);
  assert.equal(s3.u3.conduit.totalLumens, 10000);

  // Upgrade sink to Lv.3, then clear cell -> refunds exact sink spend
  let sinkSpent = 0;
  for (let lv = 1; lv < 3; lv++) {
    sinkSpent += getU3ConduitTileCost('sink', lv);
    assert.equal(upgradeU3ConduitTile(s3, 0), true);
  }
  assert.equal(placeU3ConduitTile(s3, 0, null), true);
  assert.equal(s3.u3.conduit.cells[0], null);
  assert.equal(s3.u3.conduit.levels[0], 0);
  assert.equal(s3.u3.conduit.lumens, 10000);

  // Upgrade extractor at cell 0 to Lv.4, import preset with condenser at cell 0 -> refunds & resets to Lv.1
  placeU3ConduitTile(s3, 0, 'extractor');
  for (let lv = 1; lv < 4; lv++) assert.equal(upgradeU3ConduitTile(s3, 0), true);
  assert.equal(s3.u3.conduit.levels[0], 4);
  const imp = importU3ConduitPreset(s3, 'AFC3:4x3:condenser,,,,,,,,,,,');
  assert.equal(imp.ok, true);
  assert.equal(s3.u3.conduit.cells[0], 'condenser');
  assert.equal(s3.u3.conduit.levels[0], 1);
  assert.equal(s3.u3.conduit.lumens, 10000);
  assert.equal(s3.u3.conduit.totalLumens, 10000);
});

test('Continuum Adapter Registry (CONTINUUM_ADAPTERS) implements all ADAPTER_REQUIRED_KEYS for [1, 2, 3] and fails loud on unknown universe', async () => {
  const {
    ADAPTER_REQUIRED_KEYS,
    CONTINUUM_ADAPTERS,
    getContinuumAdapter,
  } = await import('../src/ui/continuumAdapters.mjs');

  assert.ok(Array.isArray(ADAPTER_REQUIRED_KEYS) && ADAPTER_REQUIRED_KEYS.length >= 30);
  for (const u of [1, 2, 3]) {
    const adapter = getContinuumAdapter({ universe: u });
    assert.equal(adapter, CONTINUUM_ADAPTERS[u]);
    for (const key of ADAPTER_REQUIRED_KEYS) {
      assert.equal(typeof adapter[key], 'function', `CONTINUUM_ADAPTERS[${u}].${key} must be a function`);
    }
  }
  assert.throws(() => getContinuumAdapter({ universe: 99 }), /Unknown continuum|adapter/i);
});

test('Adversarial Probe 1: HP & Enemy-HP bounds across all Stance/Discipline/Loadout/Sector swaps (U1, U2, U3)', () => {
  // U1: Stance swap clamps constructHp; switching to nebula on 1-HP enemy resets enemyHp to full
  const s1 = createInitialState(1000);
  s1.milestones.riftUnlocked = true;
  s1.rift.constructs = 10;
  setStance(s1, 'bastion');
  s1.rift.constructHp = getConstructStats(s1).maxHp;
  setStance(s1, 'vanguard');
  assert.ok(s1.rift.constructHp >= 0 && s1.rift.constructHp <= getConstructStats(s1).maxHp + 1e-9);
  s1.rift.zone = 8;
  s1.rift.cell = 5;
  s1.rift.enemyHp = 1;
  assert.equal(setSector(s1, 'nebula'), 'applied');
  assert.equal(s1.rift.enemyHp, s1.rift.enemyMaxHp, 'U1 nebula swap must reset damaged enemyHp to full');

  // U2: Stance + Sentinel stance swaps clamp constructHp; nebula swap resets enemyHp
  const s2 = createInitialState(1000);
  s2.transcendence.omegaCleared = true;
  enterUniverse2(s2);
  s2.u2.rift.constructs = 10;
  setU2Stance(s2, 'bastion');
  setU2SentinelStance(s2, 'bulwark');
  s2.u2.rift.constructHp = getU2ConstructStats(s2).maxHp;
  setU2Stance(s2, 'vanguard');
  setU2SentinelStance(s2, 'reaper');
  assert.ok(s2.u2.rift.constructHp >= 0 && s2.u2.rift.constructHp <= getU2ConstructStats(s2).maxHp + 1e-9);
  s2.u2.rift.zone = 12;
  s2.u2.rift.cell = 7;
  s2.u2.rift.enemyHp = 1;
  assert.equal(setU2Sector(s2, 'nebula'), 'applied');
  assert.equal(s2.u2.rift.enemyHp, s2.u2.rift.enemyMaxHp, 'U2 nebula swap must reset damaged enemyHp to full');

  // U3: Stance + Discipline + Loadout swaps clamp constructHp; nebula swap resets enemyHp
  const s3 = createInitialState(1000);
  s3.transcendence.omegaCleared = true;
  enterUniverse2(s3);
  s3.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s3);
  s3.u3.rift.constructs = 10;
  setU3Stance(s3, 'bastion');
  setU3WardenDiscipline(s3, 'aegis_bearer');
  s3.u3.rift.constructHp = getU3ConstructStats(s3).maxHp;
  setU3Stance(s3, 'vanguard');
  setU3WardenDiscipline(s3, 'executioner');
  assert.ok(s3.u3.rift.constructHp >= 0 && s3.u3.rift.constructHp <= getU3ConstructStats(s3).maxHp + 1e-9);
  s3.u3.rift.zone = 15;
  s3.u3.rift.cell = 10;
  s3.u3.rift.enemyHp = 1;
  assert.equal(setU3Sector(s3, 'nebula'), 'applied');
  assert.equal(s3.u3.rift.enemyHp, s3.u3.rift.enemyMaxHp, 'U3 nebula swap must reset damaged enemyHp to full');
});

test('Adversarial Probe 2: 200-step Conduit fuzz conservation (Lumens & totalLumens strictly invariant)', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  // Locked before Zone 30
  assert.equal(importU3ConduitPreset(s, 'AFC3:4x3:extractor,,,,,,,,,,,').ok, false, 'Conduit preset import must reject before Z30');

  s.u3.rift.maxZoneAll = 40; // 4x3 chamber (12 cells)
  const startLumens = 1e9;
  s.u3.conduit.lumens = startLumens;
  s.u3.conduit.totalLumens = startLumens;
  const tileIds = Object.keys(U3_CONFIG.U3_CONDUIT_TILES);
  let seed = 424242;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const boardSpend = () => {
    let sum = 0;
    for (let i = 0; i < 30; i++) {
      const tid = s.u3.conduit.cells[i];
      const lv = s.u3.conduit.levels[i] || 0;
      if (tid && lv > 1) sum += getU3ConduitTileRefund(tid, lv);
    }
    return sum;
  };

  for (let step = 0; step < 200; step++) {
    const op = rand();
    const idx = Math.floor(rand() * 12);
    if (op < 0.25) {
      placeU3ConduitTile(s, idx, tileIds[Math.floor(rand() * tileIds.length)]);
    } else if (op < 0.55) {
      upgradeU3ConduitTile(s, idx);
    } else if (op < 0.75) {
      swapU3ConduitCells(s, idx, Math.floor(rand() * 12));
    } else if (op < 0.88) {
      placeU3ConduitTile(s, idx, null);
    } else {
      // Oversized 6x5 preset imported into 4x3 chamber must still conserve Lumens!
      const bigTokens = Array.from({ length: 30 }, () => tileIds[Math.floor(rand() * tileIds.length)]);
      importU3ConduitPreset(s, `AFC3:6x5:${bigTokens.join(',')}`);
    }
    const spent = boardSpend();
    assert.equal(startLumens - s.u3.conduit.lumens, spent, `Step ${step}: Lumens conservation violated`);
    assert.equal(s.u3.conduit.totalLumens, startLumens, `Step ${step}: totalLumens must never inflate from refunds`);
  }
});

test('Adversarial Probe 3: Astrolabe sanitization (unique bodies, locked rings, invalid gears, co-moving 0 pulses)', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  // Locked before Zone 65
  assert.equal(importU3AstrolabePreset(s, 'AFA3:3:solar_core/g1/0,void_singularity/g2/0,aether_lens/g3/0').ok, false);

  s.u3.rift.maxZoneAll = 70; // 3 rings unlocked
  // Smuggle locked ring 4, duplicate bodies, invalid gear & negative slot
  assert.equal(setU3AstrolabeRing(s, 4, { body: 'solar_core', gear: 'g1', startSlot: 0 }), false, 'Locked ring must reject');
  const imp = importU3AstrolabePreset(s, 'AFA3:6:solar_core/g99/-5,solar_core/g2/2,void_singularity/g2/2,aether_lens/g3/3,pendulum/g4/4,chrono_anchor/g5/5');
  assert.equal(imp.ok, true);
  assert.equal(s.u3.astrolabe.rings[0].body, 'solar_core');
  assert.equal(s.u3.astrolabe.rings[0].gear, 'g1', 'Invalid gear must fallback to g1');
  assert.equal(s.u3.astrolabe.rings[0].startSlot, 7, 'Negative slot must wrap mod 12');
  assert.equal(s.u3.astrolabe.rings[1].body, null, 'Duplicate body in preset must be stripped');

  // Unlock 6 rings, place solar_core on ring 4, then import a 3-ring preset with solar_core on ring 0 -> ring 4 cleared!
  s.u3.superBossesCleared.sb_075 = true;
  s.u3.superBossesCleared.sb_150 = true;
  s.u3.superBossesCleared.sb_250 = true;
  setU3AstrolabeRing(s, 4, { body: 'solar_core', gear: 'g5', startSlot: 0 });
  importU3AstrolabePreset(s, 'AFA3:3:solar_core/g1/0,void_singularity/g1/0,aether_lens/g1/0');
  const activeBodies = s.u3.astrolabe.rings.slice(0, 6).map((r) => r.body).filter(Boolean);
  assert.equal(new Set(activeBodies).size, activeBodies.length, 'Outer ring duplicate body must be cleared on smaller preset import');

  // Co-moving rings with identical gear (g1) produce ZERO dynamic alignments!
  for (let i = 3; i < 6; i++) setU3AstrolabeRing(s, i, { body: null });
  const ev = evaluateU3Astrolabe(s.u3);
  assert.equal(ev.syzygyCount + ev.trineCount + ev.oppositionCount + ev.eclipseCount, 0, 'Co-moving same-gear rings must produce 0 alignments');
});

test('Adversarial Probe 4: Grid blueprint/loadout caps & Sovereign Trial restriction enforcement', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 5; // Only cryo_core & pyro_furnace unlocked, 4x4 grid

  // Try smuggling locked void_monolith & exceeding maxCopies via blueprint
  const smuggle = importU3GridBlueprint(s, 'AFG3:7:' + Array(49).fill('void_monolith').join(','));
  assert.equal(smuggle.ok, true);
  assert.equal(smuggle.placed, 0, 'Locked nodes must never be smuggled via AFG3 blueprint');
  const spam = importU3GridBlueprint(s, 'AFG3:4:' + Array(16).fill('pyro_furnace').join(','));
  assert.equal(spam.placed, U3_CONFIG.U3_GRID_NODES.pyro_furnace.maxCopies, 'AFG3 import must strictly enforce maxCopies');

  // Trial restrictions: t_prism_trial (4x4 cap & Overdrive disabled)
  s.u3.rift.maxZoneAll = 250;
  s.u3.perks.grid_expand_5 = 1;
  s.u3.perks.grid_expand_6 = 1;
  s.u3.perks.grid_expand_7 = 1;
  placeU3GridNode(s, 48, 'pyro_furnace'); // 7x7 corner cell
  saveU3GridLoadout(s, 'push');
  s.u3.overdrive.bankSeconds = 300;
  assert.equal(startU3Trial(s, 't_prism_trial'), true);
  loadU3GridLoadout(s, 'push');
  assert.equal(evaluateU3Grid(s.u3).dim, 4, 't_prism_trial must cap evaluated grid to 4x4 even after loading 7x7 loadout');
  assert.equal(toggleU3Overdrive(s), false, 't_prism_trial must forbid Overdrive');

  // t_unarmed_expanse (Armaments disabled)
  assert.equal(startU3Trial(s, 't_unarmed_expanse'), true);
  s.u3.aether = 1e20;
  s.u3.dust = 1e10;
  assert.equal(buyU3Armament(s, 'edge'), false, 't_unarmed_expanse must forbid buying Armaments');
  assert.equal(buyAllU3ArmamentsMax(s, 10), 0);

  // t_minimal_chassis (Chassis locked at Mk.I & Discipline disabled)
  assert.equal(startU3Trial(s, 't_minimal_chassis'), true);
  s.u3.aether = 1e30;
  assert.equal(upgradeU3Chassis(s), false, 't_minimal_chassis must block Aether spend on upgradeU3Chassis');
  assert.equal(s.u3.chassisTier, 1);
  assert.equal(computeU3Multipliers(s).chassis.tier, 1);
});

test('Adversarial Probe 5: Per-zone Echoes & Boss XP anti-double-claim in Relic Nebula & locked Perks', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);

  // Locked perk cannot be bought even with infinite Echoes
  s.u3.ascension.echoes = 1e50;
  assert.equal(buyU3Perk(s, 'eternal_crown'), false, 'Locked Sovereign Perk must reject purchase');

  // Clearing enemies in Relic Nebula at Zone 25 must NEVER bank Echoes or award Warden Boss XP
  s.u3.rift.zone = 25;
  s.u3.rift.cell = 20;
  s.u3.rift.constructs = 25;
  s.u3.perks.combat_power = 20;
  setU3Sector(s, 'nebula');
  const echoesBefore = s.u3.ascension.bankedEchoes;
  const xpBefore = s.u3.warden.totalXp;
  tickU3(s, 60);
  assert.equal(s.u3.ascension.bankedEchoes, echoesBefore, 'Relic Nebula loops must NEVER bank Sovereign Echoes');
  assert.equal(s.u3.warden.totalXp, xpBefore, 'Relic Nebula loops must NEVER award Warden Boss XP');

  // Core clear of Zone 25 banks Echoes & awards XP once; Ascension resets cleanly with zero double-claim
  setU3Sector(s, 'core');
  tickU3(s, 30);
  assert.ok(s.u3.ascension.bankedEchoes > echoesBefore, 'Core Zone 25 clear should bank Sovereign Echoes');
  assert.ok(s.u3.warden.totalXp > xpBefore, 'Core Zone 25 clear should award Warden Boss XP');
  const banked = s.u3.ascension.bankedEchoes;
  const gained = doSovereignAscension(s);
  assert.equal(gained, banked);
  assert.equal(s.u3.ascension.bankedEchoes, 0);
  assert.equal(doSovereignAscension(s), 0, 'Immediate second Ascension must yield 0 (zero double-claim)');
});

test('Multi-Zone Overkill cascades >= 3 zones crediting Echoes/XP and Momentum Leap caps at 50% of Highest Zone', () => {
  // 1. Multi-Zone Overkill cascade across 5 zones on a single massive strike (Z16 -> Z21)
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 100;
  s.u3.rift.zone = 16;
  s.u3.rift.cell = 10;
  s.u3.rift.constructs = 40;
  s.u3.perks.combat_power = 40;
  s.u3.perks.overkill_surge = 12;
  s.u3.perks.multi_overkill = 4; // maxZonesThisHit = 5
  s.u3.perks.zone_skip_1 = 0; // isolate pure Multi-Zone Overkill
  const m = computeU3Multipliers(s);
  const expectedEchoes =
    getU3ZoneEchoReward(s, 16, m) +
    getU3ZoneEchoReward(s, 17, m) +
    getU3ZoneEchoReward(s, 18, m) +
    getU3ZoneEchoReward(s, 19, m) +
    getU3ZoneEchoReward(s, 20, m);

  // Advance exactly 1 swing (dt = 1 / attackSpeed)
  tickU3(s, 1 / m.attackSpeed + 0.001);
  assert.equal(s.u3.rift.zone, 21, 'Single massive strike with multi_overkill=4 should cascade 5 zones (Z16 -> Z21)');
  assert.equal(s.u3.ascension.bankedEchoes, expectedEchoes, 'Every cascaded zone (Z16..Z20) must credit Sovereign Echoes');
  for (let z = 16; z <= 20; z++) {
    assert.equal(s.u3.rift.bossClearedZonesRun[z], true, `Cascaded Zone ${z} must credit Warden Boss XP`);
  }

  // 2. Multi-Zone Overkill halts cleanly before an uncleared Super-Boss (Z25)
  s.u3.rift.zone = 23;
  s.u3.rift.cell = 10;
  s.u3.superBossesCleared.sb_025 = false;
  tickU3(s, 1 / m.attackSpeed + 0.001);
  assert.equal(s.u3.rift.zone, 25, 'Cascade must halt at uncleared Super-Boss Z25');
  assert.equal(s.u3.rift.cell, 1);

  // 3. Multi-Zone Overkill halts cleanly at autoNebulaZone
  s.u3.rift.zone = 10;
  s.u3.rift.cell = 10;
  setU3AutoNebulaZone(s, 12);
  tickU3(s, 1 / m.attackSpeed + 0.001);
  assert.equal(s.u3.rift.zone, 12, 'Cascade must halt at configured autoNebulaZone');
  assert.equal(s.u3.rift.sector, 'nebula');
  setU3AutoNebulaZone(s, 0);
  setU3Sector(s, 'core');

  // 4. Momentum Leap (zone_skip_1) skips below floor(maxZoneAll / 2) and does NOT skip at/above 50%
  const sLeap = createInitialState(1000);
  sLeap.transcendence.omegaCleared = true;
  enterUniverse2(sLeap);
  sLeap.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(sLeap);
  sLeap.u3.rift.maxZoneAll = 40; // 50% cap = Zone 20
  sLeap.u3.rift.constructs = 40;
  sLeap.u3.perks.combat_power = 40;
  sLeap.u3.perks.overkill_surge = 0;
  sLeap.u3.perks.multi_overkill = 0;
  sLeap.u3.perks.zone_skip_1 = 4; // +4 bonus skip
  const mL = computeU3Multipliers(sLeap);

  // Below 50% cap (Z10 Boss -> Z15, +1 base +4 leap = +5)
  sLeap.u3.rift.zone = 10;
  sLeap.u3.rift.cell = 20;
  tickU3(sLeap, 1 / mL.attackSpeed + 0.001);
  assert.equal(sLeap.u3.rift.zone, 15, 'Momentum Leap must skip +4 zones below 50% of Highest Zone');

  // Near 50% cap (Z18 Boss -> clamped to Z20, never overshooting floor(40/2) = 20)
  sLeap.u3.rift.zone = 18;
  sLeap.u3.rift.cell = 20;
  tickU3(sLeap, 1 / mL.attackSpeed + 0.001);
  assert.equal(sLeap.u3.rift.zone, 20, 'Momentum Leap must clamp cleanly at 50% of Highest Zone (Z20)');

  // At/above 50% cap (Z20 Boss -> Z21 only, NO skip!)
  sLeap.u3.rift.zone = 20;
  sLeap.u3.rift.cell = 20;
  tickU3(sLeap, 1 / mL.attackSpeed + 0.001);
  assert.equal(sLeap.u3.rift.zone, 21, 'Momentum Leap must NOT skip at or above 50% of Highest Zone');
});

test('Sovereign Circuit (4x4->7x7) and Prism Conduit (4x3->6x5) preserve (row, col) coordinates & tile levels on expansion', () => {
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 250;
  s.u3.ascension.echoes = 1e30;
  s.u3.superBossesCleared.sb_050 = true;
  s.u3.superBossesCleared.sb_100 = true;
  s.u3.superBossesCleared.sb_200 = true;

  // 1. Sovereign Circuit 4x4 -> 5x5 -> 6x6 -> 7x7 remaps active cells AND all 3 saved loadouts
  // Place cryo_core at (r=1, c=2) -> idx 6 in 4x4, and pyro_furnace at (r=3, c=3) -> idx 15 in 4x4
  placeU3GridNode(s, 1 * 4 + 2, 'cryo_core');
  placeU3GridNode(s, 3 * 4 + 3, 'pyro_furnace');
  saveU3GridLoadout(s, 'push');
  saveU3GridLoadout(s, 'farm');
  saveU3GridLoadout(s, 'harvest');

  for (const [perkId, dim] of [
    ['grid_expand_5', 5],
    ['grid_expand_6', 6],
    ['grid_expand_7', 7],
  ]) {
    assert.equal(buyU3Perk(s, perkId), true, `Should purchase ${perkId}`);
    assert.equal(s.u3.grid.cells[1 * dim + 2], 'cryo_core', `Active grid must preserve (1,2) at ${dim}x${dim}`);
    assert.equal(s.u3.grid.cells[3 * dim + 3], 'pyro_furnace', `Active grid must preserve (3,3) at ${dim}x${dim}`);
    for (const lname of ['push', 'farm', 'harvest']) {
      assert.equal(s.u3.grid.loadouts[lname][1 * dim + 2], 'cryo_core', `Loadout ${lname} must preserve (1,2) at ${dim}x${dim}`);
      assert.equal(s.u3.grid.loadouts[lname][3 * dim + 3], 'pyro_furnace', `Loadout ${lname} must preserve (3,3) at ${dim}x${dim}`);
    }
  }

  // 2. Prism Conduit 4x3 -> 5x4 -> 6x4 -> 6x5 via actual Super-Boss clears preserves (r, c) AND tile levels
  const sc = createInitialState(1000);
  sc.transcendence.omegaCleared = true;
  enterUniverse2(sc);
  sc.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(sc);
  sc.u3.rift.maxZoneAll = 40;
  sc.u3.rift.constructs = 50;
  sc.u3.perks.combat_power = 55;
  sc.u3.perks.wall_breaker_1 = 25;
  sc.u3.perks.wall_breaker_2 = 25;
  sc.u3.perks.wall_breaker_3 = 25;
  sc.u3.perks.wall_breaker_4 = 25;
  sc.u3.perks.crown_harmony = 20;
  sc.u3.perks.sovereign_apotheosis = 15;
  sc.u3.perks.eternal_crown = 10;

  // In 4x3 chamber: place extractor at (r=1, c=2) -> idx 6 (Lv.4) and sink at (r=2, c=3) -> idx 11 (Lv.3)
  placeU3ConduitTile(sc, 1 * 4 + 2, 'extractor');
  sc.u3.conduit.levels[1 * 4 + 2] = 4;
  placeU3ConduitTile(sc, 2 * 4 + 3, 'sink');
  sc.u3.conduit.levels[2 * 4 + 3] = 3;

  for (const [sbZone, expCols] of [
    [50, 5],  // sb_050: 4x3 -> 5x4
    [125, 6], // sb_125: 5x4 -> 6x4
    [200, 6], // sb_200: 6x4 -> 6x5
  ]) {
    sc.u3.rift.zone = sbZone;
    sc.u3.rift.cell = 20;
    tickU3(sc, 5);
    assert.equal(sc.u3.conduit.cells[1 * expCols + 2], 'extractor', `Conduit must preserve (1,2) after Z${sbZone} Super-Boss`);
    assert.equal(sc.u3.conduit.levels[1 * expCols + 2], 4, `Conduit must preserve (1,2) level after Z${sbZone} Super-Boss`);
    assert.equal(sc.u3.conduit.cells[2 * expCols + 3], 'sink', `Conduit must preserve (2,3) after Z${sbZone} Super-Boss`);
    assert.equal(sc.u3.conduit.levels[2 * expCols + 3], 3, `Conduit must preserve (2,3) level after Z${sbZone} Super-Boss`);
  }
});

test('BigNum arithmetic, formatting, Sovereign Expanse 1e450 end-to-end, AF7 round-trip, & legacy v7 numeric save compatibility', () => {
  // 1. Core BigNum arithmetic & edge cases beyond JS float64 (1.79e308)
  const sum = bnAdd(bnPow10(500), bnPow10(499));
  assert.equal(sum.e, 500);
  assert.ok(Math.abs(sum.m - 1.1) < 1e-12, `Expected 1.1e500, got ${sum.m}e${sum.e}`);

  const prod = bnMul(bnPow10(1000), bnPow10(2000));
  assert.equal(prod.e, 3000);
  assert.ok(Math.abs(prod.m - 1.0) < 1e-12);

  assert.ok(Math.abs(bnLog10(bnPow10(5000)) - 5000) < 1e-9);
  assert.equal(bnIsFinite(bnPow10(5000)), true);
  assert.equal(bnToNumber(bnPow10(5000)), Infinity);

  const diff = bnSub(bn('5.5e450'), bn('5e449'));
  assert.equal(diff.e, 450);
  assert.ok(Math.abs(diff.m - 5.0) < 1e-12);

  const quot = bnDiv(bn('6e900'), bn('3e450'));
  assert.equal(quot.e, 450);
  assert.ok(Math.abs(quot.m - 2.0) < 1e-12);

  // formatNumber across standard, scientific, and engineering notations at e >= 308
  assert.equal(formatNumber(bn('1.234e450'), 'standard', 2), '1.23e450');
  assert.equal(formatNumber(bn('1.234e450'), 'scientific', 2), '1.23e450');
  assert.equal(formatNumber(bn('1.234e450'), 'engineering', 2), '1.23e450');
  assert.equal(formatNumber(bn('1.234e449'), 'engineering', 2), '123.40e447');
  assert.equal(formatNumber(bn(12500), 'standard', 2), '12.50K');

  // O(1) geometric-series solver accuracy at 1e450
  const bulk = bnCalcMaxAffordable(bn('1e450'), 1000, Infinity, 10, 1.35, 100);
  assert.equal(bulk.count, 100);
  assert.ok(bnIsFinite(bulk.totalCost) && bnGt(bulk.totalCost, 0));

  // Compact serializer: finite JS Number below 1e300, compact string at/above 1e300
  assert.equal(typeof bnSerialize(bn(1.25e42)), 'number');
  assert.equal(typeof bnSerialize(bn('1.234567e450')), 'string');
  assert.equal(bnDeserialize(bnSerialize(bn('1.234567e450'))).e, 450);

  // 2. End-to-end Sovereign Expanse at 1e450 Aether (Tiers, Constructs, Armaments, Chassis, Tick, Offline)
  const s = createInitialState(1000);
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.rift.maxZoneAll = 260;
  s.u3.aether = bn('1e450');
  s.u3.totalAetherRun = bn('1e450');
  s.u3.totalAetherAll = bn('1e450');
  s.u3.dust = 1e20;
  s.u3.perks.forge_power = 40;

  assert.ok(buyMaxU3Tiers(s) > 0, 'buyMaxU3Tiers must buy tiers at 1e450 Aether');
  assert.ok(isBn(getU3TierCost(s, 0)) && bnIsFinite(getU3TierCost(s, 0)));
  assert.ok(isBn(getU3TierBulkCost(s, 0, 10)) && bnIsFinite(getU3TierBulkCost(s, 0, 10)));
  assert.ok(buildU3Constructs(s, 'max') > 0, 'buildU3Constructs must build at 1e450 Aether');
  assert.ok(isBn(getU3ConstructCost(s)) && bnIsFinite(getU3ConstructCost(s)));
  assert.equal(buyU3Armament(s, 'edge'), true, 'buyU3Armament must work at 1e450 Aether');
  assert.equal(upgradeU3Chassis(s), true, 'upgradeU3Chassis must work at 1e450 Aether');

  // Seed massive Tier 0 amount beyond 1e308 and tick live + offline
  s.u3.tiers[0].amount = bn('5e440');
  s.u3.tiers[1].amount = bn('2e430');
  const rateBefore = getU3AetherPerSec(s);
  assert.ok(isBn(rateBefore) && bnIsFinite(rateBefore) && rateBefore.e > 440);
  tickU3(s, 30);
  assert.ok(isBn(s.u3.aether) && bnIsFinite(s.u3.aether) && s.u3.aether.e >= 450, 'Live tickU3 must never clamp or overflow to Infinity/NaN');
  assert.ok(bnIsFinite(s.u3.tiers[0].amount), 'Cascading tier amount must stay finite BigNum');

  // Offline progress at 1e450+
  s.lastTickAt = 1000;
  const off = applyU3OfflineProgress(s, 1000 + 3600 * 1000);
  assert.ok(isBn(off.aetherGained) && bnIsFinite(off.aetherGained), 'Offline aetherGained must be finite BigNum');

  // 3. AF7 export/import round-trip at 1e450+ Aether & save progress comparison
  const encoded = encodeSave(s);
  assert.ok(encoded.startsWith('AF7:'), 'Save format must stay AF7 (zero SAVE_VERSION bump)');
  const decoded = decodeSave(encoded);
  assert.ok(isBn(decoded.u3.aether) && bnIsFinite(decoded.u3.aether) && decoded.u3.aether.e >= 450);
  assert.equal(bnCmp(decoded.u3.aether, s.u3.aether) === 0 || Math.abs(bnLog10(decoded.u3.aether) - bnLog10(s.u3.aether)) < 1e-5, true);
  assert.ok(isBn(decoded.u3.tiers[0].amount) && decoded.u3.tiers[0].amount.e >= 440);

  // compareSaveProgress distinguishes 1e450 vs 1e440 cleanly
  const lower = decodeSave(encoded);
  lower.u3.totalAetherAll = bn('1e440');
  assert.equal(compareSaveProgress(decoded, lower), 1, 'compareSaveProgress must rank 1e450 above 1e440');
  assert.equal(compareSaveProgress(lower, decoded), -1, 'compareSaveProgress must rank 1e440 below 1e450');

  // 4. Legacy numeric v7 save (including 1e300 numeric Aether & Tier amounts) migrates cleanly
  const legacyV7 = {
    version: 7,
    universe: 3,
    u3: {
      aether: 1e300,
      totalAetherRun: 1e300,
      totalAetherAll: 1e300,
      tiers: [{ amount: 5e250, bought: 1200 }],
      rift: { zone: 280, maxZoneAll: 295, constructs: 1100 },
    },
  };
  const ported = migrateSaveState(legacyV7);
  assert.ok(isBn(ported.u3.aether) && ported.u3.aether.e === 300, 'Legacy numeric 1e300 v7 save must port to BigNum 1e300');
  assert.ok(isBn(ported.u3.tiers[0].amount) && ported.u3.tiers[0].amount.e === 250);
  assert.equal(ported.u3.tiers[0].bought, 1200);
});

test('Free independent 3-Continuum switcher (U1 <-> U2 <-> U3): Day-1 access, frozen inactive state, dual storage, & zero false Save Clash', () => {
  // 1. Day-1 free switching U1 -> U2 -> U3 -> U1 with zero cross-part gates
  const s = createInitialState(1000);
  assert.equal(s.universe, 1);
  assert.equal(s.u2, null);
  assert.equal(s.u3, null);
  assert.equal(switchContinuum(s, 99), false, 'Invalid universe id must return false');

  // Make progress in U1
  s.aether = 500;
  s.totalAetherRun = 500;
  s.totalAetherAll = 500;
  assert.equal(buyTier(s, 0, 1) > 0, true);
  tick(s, 30);
  const u1AetherSnap = s.aether;
  const u1RunTimeSnap = s.runTime;
  const u1Tier0AmtSnap = s.tiers[0].amount;

  // Switch freely to U2 on Day 1 (without omegaCleared!)
  assert.equal(switchContinuum(s, 2), true);
  assert.equal(s.universe, 2);
  assert.ok(s.u2 && typeof s.u2 === 'object', 'switchContinuum(s, 2) must lazy-initialize u2');
  s.u2.aether = 1000;
  s.u2.totalAetherRun = 1000;
  s.u2.totalAetherAll = 1000;
  s.u2.tiers[0].amount = 5;
  s.u2.tiers[0].bought = 5;
  tick(s, 60);
  s.lastTickAt = 1000;
  applyOfflineProgress(s, 1000 + 3600 * 1000);
  assert.ok(s.u2.aether > 1000, 'Active U2 must advance on live tick & offline progress');
  assert.equal(s.aether, u1AetherSnap, 'Inactive U1 aether must remain 100% frozen while in U2');
  assert.equal(s.runTime, u1RunTimeSnap, 'Inactive U1 runTime must remain 100% frozen while in U2');
  assert.equal(s.tiers[0].amount, u1Tier0AmtSnap, 'Inactive U1 tiers must remain 100% frozen while in U2');

  const u2AetherSnap = s.u2.aether;
  const u2RunTimeSnap = s.u2.runTime;

  // Switch freely to U3 on Day 1 (without trueOmegaCleared!)
  assert.equal(switchContinuum(s, 3), true);
  assert.equal(s.universe, 3);
  assert.ok(s.u3 && typeof s.u3 === 'object', 'switchContinuum(s, 3) must lazy-initialize u3');
  s.u3.aether = bn(5000);
  s.u3.totalAetherRun = bn(5000);
  s.u3.totalAetherAll = bn(5000);
  assert.ok(buyU3Tier(s, 0, 5) > 0);
  tick(s, 60);
  s.lastTickAt = 1000;
  applyOfflineProgress(s, 1000 + 3600 * 1000);
  assert.ok(bnGt(s.u3.aether, 5000), 'Active U3 must advance on live tick & offline progress');
  assert.equal(s.aether, u1AetherSnap, 'Inactive U1 must stay 100% frozen while in U3');
  assert.equal(s.u2.aether, u2AetherSnap, 'Inactive U2 must stay 100% frozen while in U3');
  assert.equal(s.u2.runTime, u2RunTimeSnap, 'Inactive U2 runTime must stay 100% frozen while in U3');

  const u3AetherSnap = s.u3.aether;
  const u3RunTimeSnap = s.u3.runTime;

  // 2. Full AF7 export/import preserves ALL 3 Continua; activeOnly stays compact
  const fullEncoded = encodeSave(s);
  const activeOnlyEncoded = encodeSave(s, { activeOnly: true });
  assert.ok(fullEncoded.startsWith('AF7:'));
  assert.ok(activeOnlyEncoded.length < fullEncoded.length, 'activeOnly cookie encoding must be strictly smaller than full 3-Continuum save');
  assert.ok(activeOnlyEncoded.length < 10000, `activeOnly cookie encoding must stay < 10000 bytes, got ${activeOnlyEncoded.length}`);

  const decodedFull = decodeSave(fullEncoded);
  assert.equal(decodedFull.universe, 3);
  assert.equal(decodedFull.aether, u1AetherSnap, 'Full AF7 round-trip must preserve U1');
  assert.equal(decodedFull.u2.aether, u2AetherSnap, 'Full AF7 round-trip must preserve U2');
  assert.equal(bnCmp(decodedFull.u3.aether, u3AetherSnap), 0, 'Full AF7 round-trip must preserve U3');

  // 3. Switching U3 -> U1 triggers ZERO false Save Clash and persists all 3 Continua in localStorage while cookie stays compact
  const prevDoc = globalThis.document;
  const prevLS = globalThis.localStorage;
  const mockDoc = createMockDocument();
  const lsMap = new Map();
  const mockLS = {
    getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
    setItem: (k, v) => lsMap.set(k, String(v)),
    removeItem: (k) => lsMap.delete(k),
    clear: () => lsMap.clear(),
  };
  globalThis.document = mockDoc;
  globalThis.localStorage = mockLS;
  try {
    const sess = createSaveSession();
    const saveU3 = saveToCookies(s, mockDoc, { session: sess });
    assert.equal(saveU3.ok, true);
    assert.equal(saveU3.clash, false);

    // Switch U3 -> U1 and save immediately: ZERO false Save Clash!
    const beforeSwitch = decodeSave(fullEncoded);
    assert.equal(switchContinuum(s, 1), true);
    assert.equal(compareSaveProgress(s, beforeSwitch), 0, 'Switching U3 -> U1 must NOT look like a progress regression');
    assert.equal(isSaveRegression(s, beforeSwitch), false);
    const saveU1 = saveToCookies(s, mockDoc, { session: sess });
    assert.equal(saveU1.ok, true, 'Saving immediately after U3 -> U1 switch must succeed');
    assert.equal(saveU1.clash, false, 'Saving immediately after U3 -> U1 switch must NOT trigger Save Clash');
    assert.ok(saveU1.bytes < saveU1.fullBytes, 'Cookie bytes must be active-only while localStorage holds full 3-Continuum save');

    // Reload prefers full localStorage save with all 3 Continua intact
    const reloaded = loadFromCookies(mockDoc, { session: sess });
    assert.equal(reloaded.storage, 'localStorage');
    assert.equal(reloaded.state.universe, 1);
    assert.equal(reloaded.state.aether, u1AetherSnap);
    assert.equal(reloaded.state.u2.aether, u2AetherSnap);
    assert.equal(bnCmp(reloaded.state.u3.aether, u3AetherSnap), 0);
    assert.equal(reloaded.state.u3.runTime, u3RunTimeSnap);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLS;
  }

  // 4. Switching back to U1 from an older compacted U3 save (tiers: []) initializes fresh U1 without touching u3
  const compactedU3 = decodeSave(activeOnlyEncoded);
  compactedU3.tiers = [];
  assert.equal(switchContinuum(compactedU3, 1), true);
  assert.equal(compactedU3.universe, 1);
  assert.equal(compactedU3.tiers.length, CONFIG.FORGE_TIERS.length, 'Compacted U3 save switching to U1 must restore full U1 tiers');
  assert.equal(bnCmp(compactedU3.u3.aether, u3AetherSnap), 0, 'Restoring U1 must leave u3 completely untouched');
});

test('Part 4 (The Axiom Citadel): 4-Continuum isolation, 6x6/8x8 grids, Row-Clear Rewards, linear caps, 6 lethal bosses, & AF7 save', () => {
  // 1. Day-1 switch to U4, completely frozen U1/U2/U3
  const s = createInitialState(1000);
  s.aether = 250;
  switchContinuum(s, 2);
  s.u2.aether = 500;
  switchContinuum(s, 3);
  s.u3.aether = bn(750);
  assert.equal(switchContinuum(s, 4), true);
  assert.equal(s.universe, 4);
  assert.ok(s.u4 && typeof s.u4 === 'object');

  s.u4.aether = 500;
  assert.ok(buyU4Tier(s, 0, 5) > 0);
  assert.ok(buildU4Constructs(s, 3) > 0);
  tick(s, 60);
  assert.equal(s.aether, 250, 'U1 must stay 100% frozen while U4 ticks');
  assert.equal(s.u2.aether, 500, 'U2 must stay 100% frozen while U4 ticks');
  assert.equal(bnCmp(s.u3.aether, bn(750)), 0, 'U3 must stay 100% frozen while U4 ticks');

  // 2. Square Zone Grids: 6x6 (36) standard, 8x8 (64) Super-Boss
  assert.equal(getU4ZoneGridSize(1), 6);
  assert.equal(getU4ZoneCellCount(1), 36);
  assert.equal(getU4ZoneGridSize(20), 8);
  assert.equal(getU4ZoneCellCount(20), 64);

  // 3. Deterministic Row-Clear Rewards (zero RNG) & NO Anomaly Breach
  assert.deepEqual(getU4RowReward(15, 2), getU4RowReward(15, 2));
  assert.equal(setU4Sector(s, 'breach'), false, 'Part 4 must strictly forbid Anomaly Breach');
  assert.equal(setU4Sector(s, 'nebula'), 'applied');
  assert.equal(setU4Sector(s, 'core'), 'applied');

  // 4. Hard caps: Attack Speed <= 1.60/s, Overkill Ceiling = floor(min(0.50, 0.05*SB)*highestZone), Overkill Cells from Challenges ONLY
  s.u4.armaments.chrono_servo = 20;
  s.u4.perks.kinetic_tempo = 10;
  const mCap = computeU4Multipliers(s);
  assert.ok(mCap.attackSpeed <= 1.600001, `Attack speed must hard-cap at 1.6/s, got ${mCap.attackSpeed}`);
  assert.equal(getU4OverkillCells(s.u4), 0, 'Overkill Cells must be 0 with 0 Challenges completed');
  s.u4.challenges.completed.c_iron_axiom = true;
  s.u4.challenges.completed.c_silent_manifold = true;
  assert.equal(getU4OverkillCells(s.u4), 2);
  s.u4.rift.maxZoneAll = 200;
  assert.equal(getU4OverkillMaxZone(s.u4), 0, '0 Super-Bosses -> 0% Overkill Ceiling');
  s.u4.superBossesCleared.sb_020 = true;
  s.u4.superBossesCleared.sb_040 = true;
  assert.equal(getU4OverkillMaxZone(s.u4), 20, '2 Super-Bosses -> 10% of Z200 = Z20');
  for (const sb of U4_CONFIG.U4_SUPER_BOSSES) s.u4.superBossesCleared[sb.id] = true;
  assert.equal(getU4OverkillMaxZone(s.u4), 100, '12 Super-Bosses -> capped at 50% of Z200 = Z100');

  // 5. All 6 Lethal Boss Archetypes rotate cleanly & Super-Bosses combine 2-3 mechanics
  const seenArchs = new Set();
  for (let z = 1; z <= 6; z++) seenArchs.add(getU4BossArchetype(z).id);
  assert.equal(seenArchs.size, 6, 'All 6 lethal boss archetypes must rotate across Z1..Z6');
  const sb200 = getU4EnemyStats(s, 200, 64);
  assert.ok(sb200.superBoss && sb200.gravityDrainPct > 0 && sb200.burstPeriod > 0 && sb200.armorMeltPerHit > 0);

  // 6. computeU4Multipliers().breakdown exact product parity
  const m = computeU4Multipliers(s);
  const prod = (arr) => arr.reduce((a, f) => a * f.value, 1.0);
  assert.ok(Math.abs(prod(m.breakdown.forge) - m.forgeMult) / m.forgeMult < 1e-9);
  assert.ok(Math.abs(prod(m.breakdown.atk) - m.atkMult) / m.atkMult < 1e-9);
  assert.ok(Math.abs(prod(m.breakdown.hp) - m.hpMult) / m.hpMult < 1e-9);
  assert.ok(Math.abs(prod(m.breakdown.shards) - m.shardMult) / m.shardMult < 1e-9);
  assert.ok(Math.abs(prod(m.breakdown.rowReward) - m.rowRewardMult) / m.rowRewardMult < 1e-9);

  // 7. Full 4-Continuum AF7 round-trip + U4 -> U1 zero false Save Clash + Copy Guardrail
  const enc = encodeSave(s);
  assert.ok(enc.startsWith('AF7:'));
  const dec = decodeSave(enc);
  assert.equal(dec.universe, 4);
  assert.equal(dec.aether, 250);
  assert.equal(dec.u2.aether, 500);
  assert.equal(bnCmp(dec.u3.aether, bn(750)), 0);
  assert.equal(dec.u4.rift.maxZoneAll, 200);

  switchContinuum(s, 1);
  assert.equal(isSaveRegression(s, dec), false, 'Switching U4 -> U1 must NOT trigger false Save Clash');

  // Strict non-decreasing unlockZone on U4_GRID_NODES & zero banned jargon in Part 4 config
  let prevZ = 0;
  for (const n of Object.values(U4_CONFIG.U4_GRID_NODES)) {
    assert.ok(n.unlockZone >= prevZ, `U4_GRID_NODES ${n.id} unlockZone ${n.unlockZone} < ${prevZ}`);
    prevZ = n.unlockZone;
    assert.ok(n.desc && n.desc.length > 5);
    assert.ok(!/\b(U1|U2|U3|U4|Universe|90-day|3-month)\b/i.test(n.desc), `Banned term in U4 node ${n.id}: ${n.desc}`);
  }
});

test('Part 4 Spatial Minigames: Flux Manifold (13x13 DAG + Bridge + Inventory), Tessellation Vault (Polyominoes + O(1) Offline), & Axiom Circuit Grid', () => {
  const s = createInitialState(1000);
  switchContinuum(s, 4);
  s.u4.rift.maxZoneAll = 220;
  for (const sb of U4_CONFIG.U4_SUPER_BOSSES) s.u4.superBossesCleared[sb.id] = true;

  // 1. Flux Manifold: single South-only Source (6,6) -> (7,6) [N->S] -> (8,6) [N->E] -> (8,7) [W->E] -> Vanguard Sink (8,8)
  assert.equal(placeU4ManifoldPipe(s, 7 * 13 + 6, 'amp_straight', 0), true); // 1.10x (N->S)
  assert.equal(placeU4ManifoldPipe(s, 8 * 13 + 6, 'elbow_ccw', 0), true);    // 1.0x (N->E)
  assert.equal(placeU4ManifoldPipe(s, 8 * 13 + 7, 'straight', 3), true);     // 1.0x (W->E)
  // Place Resonance Node orthogonally adjacent to BOTH (7,6) and (8,7) at (7,7) -> 1.12x * 1.12x aura!
  assert.equal(placeU4ManifoldPipe(s, 7 * 13 + 7, 'resonance_node', 0), true);
  // Confirm North of Source (5,6) receives 0 flow (strictly South-only Source exit!)
  assert.equal(placeU4ManifoldPipe(s, 5 * 13 + 6, 'straight', 2), true);
  const mf = evaluateU4Manifold(s.u4, 1.0);
  assert.equal(mf.cellFlow[5 * 13 + 6], 0, 'North of Source (5,6) must receive 0 flow (South-only Source)');
  const expectedFlow = 1.0 * 1.05 * 1.06 * 1.06;
  assert.ok(Math.abs(mf.sinks.vanguard_sink.flowIn - expectedFlow) < 1e-9, `Expected ${expectedFlow} flow into Vanguard Sink, got ${mf.sinks.vanguard_sink.flowIn}`);
  // AFM4 round-trip preserves exact flow
  const mfCode = encodeU4ManifoldBlueprint(s.u4);
  assert.ok(mfCode.startsWith('AFM4:'));
  const mfImp = importU4ManifoldBlueprint(s, mfCode);
  assert.equal(mfImp.ok, true);
  assert.ok(Math.abs(evaluateU4Manifold(s.u4, 1.0).sinks.vanguard_sink.flowIn - expectedFlow) < 1e-9);

  // 1b. True Open-Port Splitting / Leakage & Kahn's Cycle Blocking:
  const sLeak = createInitialState(1000);
  switchContinuum(sLeak, 4);
  sLeak.u4.rift.maxZoneAll = 220;
  for (const sb of U4_CONFIG.U4_SUPER_BOSSES) sLeak.u4.superBossesCleared[sb.id] = true;
  // Case A: 1-in booster_t (1.32x, rot=0 -> N->E,W) at (7,6) with W dangling, E -> (7,7) [W->S] -> (8,7) [N->E] -> Vanguard Sink (8,8)
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 6, 'booster_t', 0), true);
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 7, 'elbow_cw', 3), true);
  assert.equal(placeU4ManifoldPipe(sLeak, 8 * 13 + 7, 'elbow_ccw', 0), true);
  const mfLeakA = evaluateU4Manifold(sLeak.u4, 1.0);
  assert.ok(Math.abs(mfLeakA.sinks.vanguard_sink.flowIn - 0.575) < 1e-9, `Expected 50% leaked flow (0.575), got ${mfLeakA.sinks.vanguard_sink.flowIn}`);
  assert.equal(mfLeakA.cellLeakedPorts[7 * 13 + 6], 1, '1-in T-Splitter with 1 dangling outPort must report 1 leaked port');
  assert.ok(Math.abs(mfLeakA.cellLeaked[7 * 13 + 6] - 0.575) < 1e-9, `Expected 0.575 leaked flow, got ${mfLeakA.cellLeaked[7 * 13 + 6]}`);

  // Case B: Symmetric Split-Merge around Source -> merge_condenser (1.48x, rot=2 -> W,E->N) at (5,6) -> Forge Sink (4,4), 0% leak
  sLeak.u4.manifold.cells.fill(null);
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 6, 't_split', 0), true);         // N -> E, W
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 5, 'elbow_cw', 1), true);        // E -> N
  assert.equal(placeU4ManifoldPipe(sLeak, 6 * 13 + 5, 'straight', 2), true);        // S -> N
  assert.equal(placeU4ManifoldPipe(sLeak, 5 * 13 + 5, 'elbow_cw', 2), true);        // S -> E
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 7, 'elbow_ccw', 3), true);       // W -> N
  assert.equal(placeU4ManifoldPipe(sLeak, 6 * 13 + 7, 'straight', 2), true);        // S -> N
  assert.equal(placeU4ManifoldPipe(sLeak, 5 * 13 + 7, 'elbow_ccw', 2), true);       // S -> W
  assert.equal(placeU4ManifoldPipe(sLeak, 5 * 13 + 6, 'merge_condenser', 2), true); // W, E -> N (1.48x)
  assert.equal(placeU4ManifoldPipe(sLeak, 4 * 13 + 6, 'elbow_ccw', 2), true);       // S -> W
  assert.equal(placeU4ManifoldPipe(sLeak, 4 * 13 + 5, 'straight', 1), true);        // E -> W -> Forge Sink (4,4)
  const mfLeakB = evaluateU4Manifold(sLeak.u4, 1.0);
  assert.ok(Math.abs(mfLeakB.sinks.forge_sink.flowIn - 1.25) < 1e-9, `Expected 0% leak merged flow (1.25), got ${mfLeakB.sinks.forge_sink.flowIn}`);
  assert.equal(mfLeakB.cellLeakedPorts[5 * 13 + 6], 0, '2-in -> 1-out merge_condenser must have 0 leaked ports');
  assert.equal(mfLeakB.cellLeaked[5 * 13 + 6], 0, '2-in -> 1-out merge_condenser must leak 0 flow');

  // Case C: Directed cycle blocked by Kahn's topological sort (cellInCycle === 1, cellFlow === 0)
  sLeak.u4.manifold.cells.fill(null);
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 6, 'wall_hugger', 1), true); // E, N -> S
  assert.equal(placeU4ManifoldPipe(sLeak, 8 * 13 + 6, 'elbow_ccw', 0), true);   // N -> E
  assert.equal(placeU4ManifoldPipe(sLeak, 8 * 13 + 7, 'elbow_ccw', 3), true);   // W -> N
  assert.equal(placeU4ManifoldPipe(sLeak, 7 * 13 + 7, 'elbow_ccw', 2), true);   // S -> W (closes cycle!)
  const mfCycle = evaluateU4Manifold(sLeak.u4, 1.0);
  assert.equal(mfCycle.cellInCycle[7 * 13 + 6], 1, 'Directed cycle entry must be flagged in cellInCycle');
  assert.equal(mfCycle.cellFlow[7 * 13 + 6], 0, 'Directed cycle must remain unpowered');

  // 1c. Boss & Super-Boss HP Zone-Scaling: Z240 Super-Boss HP factor >> Z20 Super-Boss HP factor (prevents 1-shot pushovers)
  const sb20Mob = getU4EnemyStats(s, 20, 1).maxHp;
  const sb20Boss = getU4EnemyStats(s, 20, 64).maxHp;
  const sb240Mob = getU4EnemyStats(s, 240, 1).maxHp;
  const sb240Boss = getU4EnemyStats(s, 240, 64).maxHp;
  const sb20Ratio = sb20Boss / sb20Mob;
  const sb240Ratio = sb240Boss / sb240Mob;
  assert.ok(sb240Ratio > sb20Ratio * 100, `Expected Z240 Super-Boss HP factor (${sb240Ratio.toFixed(1)}x) >> Z20 (${sb20Ratio.toFixed(1)}x)`);
  const reg25Ratio = getU4EnemyStats(s, 25, 36).maxHp / getU4EnemyStats(s, 25, 1).maxHp;
  const reg239Ratio = getU4EnemyStats(s, 239, 36).maxHp / getU4EnemyStats(s, 239, 1).maxHp;
  assert.ok(reg239Ratio > reg25Ratio * 20, `Expected Z239 Regular Boss HP factor (${reg239Ratio.toFixed(1)}x) >> Z25 (${reg25Ratio.toFixed(1)}x)`);

  // 2. Tessellation Vault: chamfered corner rejection, zero overlap, Cradle pocket synergy, O(1) live-vs-offline parity
  assert.equal(placeU4VaultPlate(s, 'bar_a', 0, 0, 0), false, 'Chamfered corner (0,0) must reject placement');
  assert.equal(placeU4VaultPlate(s, 'core_a', 1, 1, 0), true, 'Valid interior 2x2 Core placement');
  assert.equal(placeU4VaultPlate(s, 'bar_a', 1, 1, 0), false, 'Overlapping plate must be rejected');
  assert.equal(placeU4VaultPlate(s, 'bar_a', 0, 1, 0), true, 'Flush top-wall 1x3 Bar placement');
  const vEv = evaluateU4Vault(s.u4, 1.0);
  assert.ok(vEv.totalScore > 20 && vEv.essencePerHr > 0);
  const vCode = encodeU4VaultBlueprint(s.u4);
  assert.ok(vCode.startsWith('AFV4:'));
  assert.equal(importU4VaultBlueprint(s, vCode).ok, true);

  // O(1) live-vs-offline Vault Essence parity (300s)
  const sLive = decodeSave(encodeSave(s));
  const sOff = decodeSave(encodeSave(s));
  for (let i = 0; i < 300; i++) tickU4(sLive, 1);
  sOff.lastTickAt = 1000;
  applyU4OfflineProgress(sOff, 1000 + 300 * 1000);
  assert.ok(Math.abs(sLive.u4.vault.essence - sOff.u4.vault.essence) < 1e-6, 'Vault Essence must have 100% O(1) live-vs-offline parity');

  // Chamber Expansion (Stage 1 -> 2 -> 3 -> 4) must preserve all existing placements in-place with zero Essence/hr wipe!
  s.u4.vault.essence = 1e9;
  const beforeExpand = s.u4.vault.placements.map((p) => ({ ...p }));
  for (let nextStage = 2; nextStage <= 4; nextStage++) {
    assert.equal(expandU4VaultStage(s), true, `Expected expandU4VaultStage to succeed for Stage ${nextStage}`);
    assert.equal(s.u4.vault.stage, nextStage);
    assert.deepEqual(
      s.u4.vault.placements.map((p) => ({ plateId: p.plateId, r: p.r, c: p.c, rot: p.rot })),
      beforeExpand.map((p) => ({ plateId: p.plateId, r: p.r, c: p.c, rot: p.rot })),
      `Stage ${nextStage} expansion must preserve all existing polyomino placements in-place`
    );
    assert.ok(evaluateU4Vault(s.u4, 1.0).essencePerHr > 0, `Stage ${nextStage} expansion must keep Essence/hr > 0`);
  }

  // 3. Axiom Circuit Grid: Thermal Inverter flips north neighbor heat, Perimeter Anchor & Knight Relay boost, AFG4 round-trip
  assert.equal(placeU4GridNode(s, 0 * 4 + 1, 'pyro_igniter'), true);     // +4 Heat at (0,1)
  assert.equal(placeU4GridNode(s, 1 * 4 + 1, 'thermal_inverter'), true); // flips (0,1) to -4 Heat!
  const gEv = evaluateU4Grid(s.u4);
  assert.equal(gEv.cellHeats[0 * 4 + 1], -4, 'Thermal Inverter must flip north neighbor heat sign (+4 -> -4)');
  assert.equal(gEv.netHeat, -4);
  const gCode = encodeU4GridBlueprint(s.u4);
  assert.ok(gCode.startsWith('AFG4:'));
  assert.equal(importU4GridBlueprint(s, gCode).ok, true);
});

test('U4 Wiki Blueprint Quality Gate: 0 off-rim anchors, 0 row-0 inverters, 0 dead nodes, 0 meltdowns, and exact AFG4 sync', () => {
  const LINK_DEPENDENT = new Set([
    'perimeter_anchor',
    'diagonal_lens',
    'parity_conduit',
    'knight_relay',
    'row_harmonizer',
    'thermal_inverter',
  ]);
  const u4Grids = [];
  for (const topic of WIKI_TOPICS) {
    for (const sec of topic.sections || []) {
      for (const bp of sec.circuits || sec.blueprints || []) {
        if (bp.universe === 4 && Array.isArray(bp.cells) && bp.dim) u4Grids.push(bp);
      }
    }
  }
  assert.ok(u4Grids.length >= 12, `Expected >= 12 U4 wiki grid blueprints, found ${u4Grids.length}`);

  for (const bp of u4Grids) {
    const dim = bp.dim;
    assert.equal(bp.cells.length, dim * dim, `${bp.id}: cells.length mismatch`);
    assert.equal(
      bp.blueprint,
      `AFG4:${dim}:${bp.cells.map((c) => c || '').join(',')}`,
      `${bp.id}: blueprint string out of sync with cells array`
    );

    const perks = {
      grid_expand_5_u4: dim >= 5 ? 1 : 0,
      grid_expand_6_u4: dim >= 6 ? 1 : 0,
      grid_expand_7_u4: dim >= 7 ? 1 : 0,
    };
    const u4 = {
      perks,
      rift: { maxZoneAll: 240 },
      warden: { level: bp.wardenLevel || 30 },
      grid: { cells: bp.cells },
    };
    const ev = evaluateU4Grid(u4, { manifoldSinkSum: 4.0, vaultScore: 250 });
    assert.equal(ev.isMeltdown, false, `${bp.id}: must not Meltdown (netHeat=${ev.netHeat})`);

    const activeFrom = new Set(ev.links.map((l) => l.from));
    const counts = {};
    for (let i = 0; i < dim * dim; i++) {
      const id = bp.cells[i];
      if (!id) continue;
      const def = U4_CONFIG.U4_GRID_NODES[id];
      assert.ok(def, `${bp.id}: unknown node "${id}"`);
      counts[id] = (counts[id] || 0) + 1;
      assert.ok(counts[id] <= def.maxCopies, `${bp.id}: "${id}" exceeds maxCopies (${counts[id]} > ${def.maxCopies})`);

      const r = Math.floor(i / dim);
      const c = i % dim;
      if (id === 'perimeter_anchor') {
        assert.ok(
          r === 0 || r === dim - 1 || c === 0 || c === dim - 1,
          `${bp.id}: perimeter_anchor at interior cell (${r},${c})`
        );
      }
      if (id === 'thermal_inverter') {
        assert.ok(r > 0, `${bp.id}: thermal_inverter on row 0 at (${r},${c})`);
      }
      if (LINK_DEPENDENT.has(id)) {
        assert.ok(activeFrom.has(i), `${bp.id}: dead ${id} with 0 outgoing links at (${r},${c})`);
      }
    }
  }
});

test('Warden & Sentinel XP Per-Reset Telemetry (U2 any prestige, U3 Ascension, U4 Realignment) + Per Hr / Cumulative', () => {
  // 1. U1 has no Sentinel/Warden XP cycle
  const u1 = createInitialState();
  assert.equal(getXpCycleMetric(u1), null);
  assert.equal(u1.settings.graphRateMode, 'hr');

  // 2. U2 Sentinel XP archives & resets on ANY prestige (Void Collapse, Astral Fracture, Singularity Reckoning)
  const u2 = createInitialState();
  switchContinuum(u2, 2);
  u2.u2.sentinel.runXp = 3600;
  tickTelemetryCycles(u2, 3600);
  recordZoneClear(u2, 10, { universe: 2, layer: 'void_shards', runSec: 3600, pendingByLayer: [50, 0, 0], runXp: 3600 });
  const u2Metric = getXpCycleMetric(u2);
  assert.equal(u2Metric.layer, 'xp_u2');
  assert.equal(u2Metric.shortLabel, 'Sentinel XP');
  assert.equal(u2Metric.pending, 3600);
  assert.equal(Math.round(u2Metric.perHr), 3600);

  // Extract both Per Hr and Cumulative across both Time and Zones X-axes
  const hrTime = extractCycleSeries(u2Metric.currentCycle, 'prestige_hr', 'time', true);
  const cumSub = extractCycleSeries(u2Metric.currentCycle, 'prestige', 'sub', true);
  assert.equal(hrTime.length, 1);
  assert.equal(hrTime[0].x, 60); // 3600s = 60 min
  assert.equal(Math.round(hrTime[0].y), 3600);
  assert.equal(cumSub[0].x, 10); // Zone 10
  assert.equal(cumSub[0].y, 3600);

  // Void Collapse archives XP cycle #1
  recordPrestigeRun(u2, { universe: 2, layer: 'void_shards', runSec: 3600, maxZone: 10, reward: 50, pendingByLayer: [50, 0, 0], runXp: 3600 });
  assert.equal(u2.telemetry.pastCycles.xp_u2.length, 1);
  assert.equal(u2.telemetry.pastCycles.xp_u2[0].reward, 3600);
  assert.equal(u2.telemetry.currentCycles.xp_u2.points.length, 0);

  // Astral Fracture archives XP cycle #2
  u2.u2.sentinel.runXp = 7200;
  tickTelemetryCycles(u2, 1800);
  recordZoneClear(u2, 50, { universe: 2, layer: 'prisms', runSec: 1800, pendingByLayer: [100, 10, 0], runXp: 7200 });
  recordPrestigeRun(u2, { universe: 2, layer: 'prisms', runSec: 1800, maxZone: 50, reward: 10, pendingByLayer: [100, 10, 0], runXp: 7200 });
  assert.equal(u2.telemetry.pastCycles.xp_u2.length, 2);
  assert.equal(u2.telemetry.pastCycles.xp_u2[1].reward, 7200);
  assert.equal(Math.round(u2.telemetry.pastCycles.xp_u2[1].perHr), 14400);

  // Singularity Reckoning archives XP cycle #3
  u2.u2.sentinel.runXp = 18000;
  tickTelemetryCycles(u2, 3600);
  recordZoneClear(u2, 120, { universe: 2, layer: 'pearls', runSec: 3600, pendingByLayer: [500, 50, 5], runXp: 18000 });
  recordPrestigeRun(u2, { universe: 2, layer: 'pearls', runSec: 3600, maxZone: 120, reward: 5, pendingByLayer: [500, 50, 5], runXp: 18000 });
  assert.equal(u2.telemetry.pastCycles.xp_u2.length, 3);
  assert.equal(u2.telemetry.pastCycles.xp_u2[2].reward, 18000);
  assert.equal(u2.telemetry.currentCycles.xp_u2.points.length, 0);

  // 3. U3 Sovereign Warden XP archives & resets on Sovereign Ascension
  const u3 = createInitialState();
  switchContinuum(u3, 3);
  u3.u3.warden.runXp = 5400;
  tickTelemetryCycles(u3, 1800);
  recordZoneClear(u3, 25, { universe: 3, layer: 'echoes', runSec: 1800, pendingByLayer: [20], runXp: 5400 });
  assert.equal(getXpCycleMetric(u3).layer, 'xp_u3');
  assert.equal(Math.round(getXpCycleMetric(u3).perHr), 10800);
  recordPrestigeRun(u3, { universe: 3, layer: 'echoes', runSec: 1800, maxZone: 25, reward: 20, pendingByLayer: [20], runXp: 5400 });
  assert.equal(u3.telemetry.pastCycles.xp_u3.length, 1);
  assert.equal(u3.telemetry.pastCycles.xp_u3[0].reward, 5400);

  // 4. U4 Axiom Warden XP + U4 getCycleMetricForLayer resolves axiom_shards properly
  const u4 = createInitialState();
  switchContinuum(u4, 4);
  u4.u4.warden.runXp = 9000;
  u4.u4.realignment.bankedShards = 120;
  tickTelemetryCycles(u4, 3600);
  recordZoneClear(u4, 30, { universe: 4, layer: 'axiom_shards', runSec: 3600, pendingByLayer: [120], runXp: 9000 });
  const u4PrestigeMetric = getCycleMetricForLayer(u4, 'auto');
  assert.equal(u4PrestigeMetric.layer, 'axiom_shards');
  assert.equal(u4PrestigeMetric.label, 'Axiom Shards');
  const u4XpMetric = getXpCycleMetric(u4);
  assert.equal(u4XpMetric.layer, 'xp_u4');
  assert.equal(u4XpMetric.pending, 9000);
  recordPrestigeRun(u4, { universe: 4, layer: 'axiom_shards', runSec: 3600, maxZone: 30, reward: 120, pendingByLayer: [120], runXp: 9000 });
  assert.equal(u4.telemetry.pastCycles.xp_u4.length, 1);
  assert.equal(u4.telemetry.pastCycles.xp_u4[0].reward, 9000);
});

test('U4 Smart Perk recommender (buy vs save, hard caps), persistent Show Maxed/Smart Hints settings, & post-Z120 scaling', () => {
  // 1. Default settings & save/load round-trip persistence
  const s = createInitialState();
  assert.equal(s.settings.u3ShowMaxedPerks, true);
  assert.equal(s.settings.u4ShowMaxedPerks, true);
  assert.equal(s.settings.u4SmartPerks, false);

  switchContinuum(s, 4);
  s.settings.u3ShowMaxedPerks = false;
  s.settings.u4ShowMaxedPerks = false;
  s.settings.u4SmartPerks = true;
  const decoded = decodeSave(encodeSave(s));
  assert.equal(decoded.settings.u3ShowMaxedPerks, false);
  assert.equal(decoded.settings.u4ShowMaxedPerks, false);
  assert.equal(decoded.settings.u4SmartPerks, true);

  // 2. Smart Perk recommender: 0 Shards targets Auto-Forge & Deploy first, then Shard Resonance (2000 Shards)
  const fresh = createInitialState();
  switchContinuum(fresh, 4);
  const rec0 = getU4SmartPerkRecommendation(fresh, null, { actionIntervalMin: 30, includeAutoVault: true });
  assert.equal(rec0.buyId, null);
  assert.equal(rec0.saveId, 'auto_forge_u4');
  fresh.u4.perks.auto_forge_u4 = 1;
  fresh.u4.perks.war_doctrine = 2;
  fresh.u4.perks.citadel_fortitude = 2;
  const rec1 = getU4SmartPerkRecommendation(fresh, null, { actionIntervalMin: 30, includeAutoVault: true });
  assert.equal(rec1.buyId, null);
  assert.equal(rec1.saveId, 'shard_resonance');

  // 3. Lookahead saving: with 18.5K Shards and sb_020 cleared, recommends saving for Circuit Matrix 5x5 (30K)
  fresh.u4.rift.maxZoneAll = 22;
  fresh.u4.superBossesCleared.sb_020 = true;
  fresh.u4.realignment.shards = 18500;
  fresh.u4.perks.axiom_forge_amp = 10;
  fresh.u4.perks.war_doctrine = 12;
  fresh.u4.perks.citadel_fortitude = 12;
  fresh.u4.perks.shard_resonance = 10;
  fresh.u4.perks.dust_extraction = 10;
  fresh.u4.perks.row_mastery = 8;
  fresh.u4.perks.boss_tactics = 5;
  fresh.u4.perks.ward_discipline = 3;
  fresh.u4.perks.kinetic_tempo = 2;
  fresh.u4.perks.warden_mentorship = 4;
  fresh.u4.perks.vault_attunement = 4;
  fresh.u4.perks.auto_forge_u4 = 1;
  fresh.u4.perks.auto_armaments_u4 = 1;
  fresh.u4.perks.auto_chassis_u4 = 1;
  const recSave = getU4SmartPerkRecommendation(fresh, null, { actionIntervalMin: 30, includeAutoVault: true, topN: 5 });
  assert.equal(recSave.saving, true);
  assert.equal(recSave.saveId, 'grid_expand_5_u4');
  assert.equal(recSave.buyId, null);
  assert.equal(recSave.ranked.length, 5);
  assert.equal(recSave.ranked[0].id, 'grid_expand_5_u4');
  assert.equal(recSave.ranked[0].rank, 1);
  for (let i = 1; i < recSave.ranked.length; i++) {
    assert.ok(recSave.ranked[i - 1].roi >= recSave.ranked[i].roi);
  }

  // 4. Post-Z120 enemy scaling stays strictly monotonic across all band boundaries (Z120 -> Z155 -> Z190 -> Z220 -> Z240)
  const zones = [100, 120, 121, 155, 156, 190, 191, 220, 221, 240];
  let prevHp = 0;
  let prevAtk = 0;
  for (const z of zones) {
    const es = getU4EnemyStats(fresh, z, 1);
    assert.ok(es.maxHp > prevHp && Number.isFinite(es.maxHp), `Z${z} HP must strictly increase`);
    assert.ok(es.attack > prevAtk && Number.isFinite(es.attack), `Z${z} ATK must strictly increase`);
    prevHp = es.maxHp;
    prevAtk = es.attack;
  }

  // 5. Smart Auto-Perks & Smart Auto-Vault inside tickU4:
  //    - Auto-Perks holds Shards when saving for Circuit Matrix 5x5 instead of buying cheaper Seeded Forge
  fresh.u4.perks.auto_perks_u4 = 1;
  fresh.u4.automation.autoPerks = true;
  fresh.u4.automation.autoPerkMaxPct = 100;
  const shardsBefore = fresh.u4.realignment.shards;
  tickU4(fresh, 1);
  assert.equal(fresh.u4.perks.starting_aether || 0, 0, 'Smart Auto-Perks should hold Shards instead of buying cheaper Seeded Forge');
  assert.equal(fresh.u4.realignment.shards, shardsBefore);

  //    - Auto-Vault buys highest-ROI Vault Mint (90 Essence) instead of cheaper Vault Kiln (55 Essence)
  const vState = createInitialState();
  switchContinuum(vState, 4);
  vState.u4.rift.maxZoneAll = 35;
  vState.u4.perks.auto_vault_u4 = 1;
  vState.u4.automation.autoVault = true;
  vState.u4.vault.essence = 100;
  tickU4(vState, 1);
  assert.equal(vState.u4.vault.blessings.vb_shards, 1, 'Smart Auto-Vault should buy Vault Mint (90) over cheaper Vault Kiln (55)');
  assert.equal(vState.u4.vault.blessings.vb_forge, 0);
});

test('time advancement invariants: backwards clock skew, 7-day offline cap, and medium-gap tick parity across all 4 Continua', () => {
  // 1. Backwards clock jump (e.g. NTP adjustment) produces 0 elapsed time and no NaN across U1..U4
  for (const u of [1, 2, 3, 4]) {
    const s = createInitialState(100_000);
    if (u > 1) switchContinuum(s, u);
    s.lastTickAt = 100_000;
    const report = applyOfflineProgress(s, 50_000); // 50s backwards
    const elapsed = report.elapsedSec ?? report.elapsed ?? 0;
    assert.equal(elapsed, 0, `U${u} backwards clock jump should report 0 elapsedSec`);
    assert.equal(s.lastTickAt, 50_000, `U${u} lastTickAt should sync to current wall clock`);
  }

  // 2. Forward jump > 7 days caps cleanly at 7 days (604800s) with finite resources
  const capState = createInitialState(1000);
  capState.aether = 100;
  buyTier(capState, 0, 5);
  capState.lastTickAt = 1000;
  const capReport = applyOfflineProgress(capState, 1000 + 30 * 86400 * 1000); // 30 days
  assert.equal(capReport.elapsedSec, 86400 * 7, 'Offline progress must cap at 7 days');
  assert.ok(Number.isFinite(capState.aether) && capState.aether > 0);

  // 3. Medium-gap single tick(state, 25) matches 25x 1s ticks closely and keeps Overdrive active
  const live = createInitialState(1000);
  live.aether = 100;
  buyTier(live, 0, 5);
  live.overdrive.bankSeconds = 60;
  live.overdrive.active = true;
  const jump = createInitialState(1000);
  jump.aether = 100;
  buyTier(jump, 0, 5);
  jump.overdrive.bankSeconds = 60;
  jump.overdrive.active = true;

  for (let i = 0; i < 25; i++) tick(live, 1);
  tick(jump, 25);

  const relDiff = Math.abs(jump.aether - live.aether) / Math.max(1, live.aether);
  assert.ok(relDiff < 0.05, `25s catch-up tick should stay within 5% of 1s live ticks (relDiff=${relDiff.toFixed(4)})`);
  assert.equal(jump.overdrive.active, true, 'Short catch-up tick should keep Overdrive active while bank remains');
  assert.ok(jump.overdrive.bankSeconds < 60 && jump.overdrive.bankSeconds > 30, 'Overdrive bank should drain proportionally');
});

test('Parameterized [U1, U2, U3, U4] offline combat parity contract: no 400-swing throttling & respawn continuation', () => {
  const cases = [
    {
      u: 1,
      setup(s) {
        s.milestones.riftUnlocked = true;
        s.rift.constructs = 1000;
        s.rift.sector = 'nebula';
        s.focus.levels.probing = 60; // high attackSpeed
        s.rift.kills = 0;
      },
      getSpeed: (s) => computeMultipliers(s).attackSpeed,
      getRift: (s) => s.rift,
    },
    {
      u: 2,
      setup(s) {
        switchContinuum(s, 2);
        s.u2.rift.constructs = 1000;
        s.u2.rift.sector = 'nebula';
        s.u2.focus.levels.probing = 60;
        s.u2.rift.kills = 0;
      },
      getSpeed: (s) => computeU2Multipliers(s).attackSpeed,
      getRift: (s) => s.u2.rift,
    },
    {
      u: 3,
      setup(s) {
        switchContinuum(s, 3);
        s.u3.rift.constructs = 1000;
        s.u3.rift.sector = 'nebula';
        s.u3.armaments.thrusters = 30;
        s.u3.armaments.plasma_blade = 50;
        s.u3.rift.kills = 0;
      },
      getSpeed: (s) => computeU3Multipliers(s).attackSpeed,
      getRift: (s) => s.u3.rift,
    },
    {
      u: 4,
      setup(s) {
        switchContinuum(s, 4);
        s.u4.rift.constructs = 1000;
        s.u4.rift.sector = 'nebula';
        s.u4.armaments.chrono_servo = 30; // hits 1.6/s cap
        s.u4.armaments.kinetic_edge = 50;
        s.u4.rift.kills = 0;
      },
      getSpeed: (s) => computeU4Multipliers(s).attackSpeed,
      getRift: (s) => s.u4.rift,
    },
  ];

  for (const c of cases) {
    // A. 8-hour offline parity (no 400-swing per-substep throttling, no accumulator backlog)
    const sOff = createInitialState(1000);
    c.setup(sOff);
    sOff.lastTickAt = 1000;
    const speed = c.getSpeed(sOff);
    assert.ok(speed >= 1.5, `U${c.u} test setup should have attackSpeed >= 1.5, got ${speed}`);
    applyOfflineProgress(sOff, 1000 + 28_800_000); // 8 hours
    const rOff = c.getRift(sOff);
    const expectedKills = Math.floor(28_800 * speed);
    assert.ok(
      rOff.kills >= expectedKills * 0.95,
      `U${c.u} 8h offline should execute >= 95% of ~${expectedKills} kills (not 24,000 capped), got ${rOff.kills}`
    );
    assert.ok(
      rOff.attackAccumulator < 1.0,
      `U${c.u} attackAccumulator should not retain unspent backlog, got ${rOff.attackAccumulator}`
    );

    // B. Respawn timer (2s) inside a 5s step must continue fighting for the remaining 3s
    const sResp = createInitialState(1000);
    c.setup(sResp);
    const rResp = c.getRift(sResp);
    rResp.respawnTimer = 2.0;
    rResp.kills = 0;
    tick(sResp, 5.0);
    assert.equal(rResp.respawnTimer, 0, `U${c.u} respawnTimer should clear after 5s step`);
    assert.ok(
      rResp.kills >= Math.floor(3.0 * speed) - 1,
      `U${c.u} should execute ~${Math.floor(3.0 * speed)} kills in remaining 3s after 2s respawn, got ${rResp.kills}`
    );
  }
});

test('Shared combatLoop.mjs & gridShared.mjs primitives: edge cases, HP clamping, sector queueing, and (row, col) remapping', async () => {
  const {
    runSubstepped,
    consumeRespawnTimer,
    consumeAttackSwings,
    clampConstructHp,
    applyStanceChange,
    applySectorChange,
    applyAutoNebulaZone,
    computeOfflineWindow,
  } = await import('../src/engine/combatLoop.mjs');
  const {
    remapSquareGridCells,
    remapGridAndLoadouts,
    swapSquareGridCells,
    saveSquareGridLoadout,
    encodeSquareGridBlueprint,
  } = await import('../src/engine/gridShared.mjs');

  // 1. runSubstepped sums to exact dt and ignores invalid dt
  let sum = 0;
  let steps = 0;
  runSubstepped(28_800, (dt) => { sum += dt; steps++; });
  assert.equal(steps, 60);
  assert.ok(Math.abs(sum - 28_800) < 1e-6);
  let badCalled = 0;
  runSubstepped(0, () => badCalled++);
  runSubstepped(-10, () => badCalled++);
  runSubstepped(NaN, () => badCalled++);
  assert.equal(badCalled, 0);

  // 2. consumeRespawnTimer & consumeAttackSwings
  const rift = { respawnTimer: 2.5, attackAccumulator: 0, constructHp: 500, sector: 'core', pendingSector: null, cell: 5, constructs: 10, enemyHp: 50, enemyMaxHp: 100, zone: 10 };
  let respawned = 0;
  assert.equal(consumeRespawnTimer(rift, 1.0, () => respawned++), 0);
  assert.equal(rift.respawnTimer, 1.5);
  assert.equal(respawned, 0);
  const rem = consumeRespawnTimer(rift, 4.0, () => respawned++);
  assert.equal(rem, 2.5);
  assert.equal(rift.respawnTimer, 0);
  assert.equal(respawned, 1);
  assert.equal(consumeAttackSwings(rift, 10, 1.6), 16);
  assert.ok(rift.attackAccumulator < 1e-9);

  // 3. clampConstructHp, applyStanceChange, applySectorChange, applyAutoNebulaZone
  clampConstructHp(rift, 200);
  assert.equal(rift.constructHp, 200);
  assert.equal(applyStanceChange(rift, 'invalid', [{ id: 'balanced' }], () => 100), false);
  assert.equal(applyStanceChange(rift, 'balanced', [{ id: 'balanced' }], () => 100), true);
  assert.equal(rift.constructHp, 100);
  // Mid-fight swap to 'breach' queues; swap to 'nebula' applies immediately; leaving 'nebula' resets cell to 1 & refreshes enemy HP
  assert.equal(applySectorChange(rift, 'breach', { validSectorIds: ['core', 'nebula', 'breach'] }), 'queued');
  assert.equal(rift.pendingSector, 'breach');
  assert.equal(applySectorChange(rift, 'nebula', { validSectorIds: ['core', 'nebula', 'breach'], getEnemyStats: () => ({ maxHp: 250 }) }), 'applied');
  assert.equal(rift.sector, 'nebula');
  assert.equal(rift.enemyHp, 250);
  assert.equal(applySectorChange(rift, 'core', { validSectorIds: ['core', 'nebula', 'breach'], getEnemyStats: () => ({ maxHp: 300 }) }), 'applied');
  assert.equal(rift.cell, 1);
  assert.equal(rift.enemyHp, 300);
  // Auto-Nebula triggers immediate switch when zone >= target
  let switchedTo = null;
  assert.equal(applyAutoNebulaZone(rift, 8, (id) => { switchedTo = id; }), 8);
  assert.equal(switchedTo, 'nebula');

  // 4. computeOfflineWindow across backwards skew, below-threshold, and 7-day cap
  const wState = { lastTickAt: 100_000 };
  assert.deepEqual(computeOfflineWindow(wState, 90_000, { minSec: 2, maxDays: 7 }), { elapsedSec: 0, belowThreshold: true });
  assert.equal(wState.lastTickAt, 90_000);
  assert.deepEqual(computeOfflineWindow(wState, 90_000 + 30 * 86400_000, { minSec: 2, maxDays: 7 }), { elapsedSec: 86400 * 7, belowThreshold: false });

  // 5. All 4 Continua offline reports expose elapsedSec consistently & U4 rejects 'breach'
  for (const u of [1, 2, 3, 4]) {
    const st = createInitialState(1000);
    if (u > 1) switchContinuum(st, u);
    st.lastTickAt = 1000;
    const rep = applyOfflineProgress(st, 1000 + 60_000);
    assert.equal(rep.elapsedSec, 60, `U${u} applyOfflineProgress must return elapsedSec=60`);
  }

  // 6. gridShared.mjs: remap, swap, loadout save, blueprint encode
  const g = { cells: ['a', null, 'b', null, 'c', null, null, null, null], loadouts: { push: ['a', null, null, null, null, null, null, null, null] }, activeLoadout: 'push' };
  remapGridAndLoadouts(g, 3, 5, 25);
  assert.equal(g.cells.length, 25);
  assert.equal(g.cells[0], 'a'); // (0,0)
  assert.equal(g.cells[2], 'b'); // (0,2)
  assert.equal(g.cells[6], 'c'); // (1,1) -> 1*5+1 = 6
  assert.equal(g.loadouts.push[0], 'a');
  assert.equal(swapSquareGridCells(g.cells, 0, 1, 5), true);
  assert.equal(g.cells[1], 'a');
  assert.equal(swapSquareGridCells(g.cells, 0, 0, 5), false);
  assert.equal(swapSquareGridCells(g.cells, -1, 2, 5), false);
  assert.equal(swapSquareGridCells(g.cells, 0, 25, 5), false);
  assert.equal(saveSquareGridLoadout(g, 'push', 25), true);
  assert.equal(g.loadouts.push[1], 'a');
  assert.equal(saveSquareGridLoadout(g, 'nonexistent', 25), false);
  assert.equal(encodeSquareGridBlueprint('AFG1', ['a', 'bad', null, 'b'], 2, '-', { a: true, b: true }), 'AFG1:2:a,-,-,b');
  assert.equal(remapSquareGridCells(['x', null, null, 'y'], 2, 3, 9)[4], 'y'); // (1,1) -> 1*3+1 = 4
});


