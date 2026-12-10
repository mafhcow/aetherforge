import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/engine/state.mjs';
import {
  tick,
  clickAether,
  buyTier,
  allocateFocus,
  buildConstructs,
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
} from '../src/engine/engine.mjs';
import { evaluateGrid } from '../src/engine/grid.mjs';
import { ETERNITY_MILESTONES } from '../src/engine/config.mjs';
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
  assert.ok(exported.startsWith('AF5:'));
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

test('legacy v1, v2, v3, and v4 save states migrate forward to v5 without data loss', () => {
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
  assert.equal(migratedV1.version, 5);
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
  assert.equal(migratedV2.version, 5);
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
  assert.equal(migratedV3.version, 5);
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
  assert.equal(migratedV4.version, 5);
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

test('rift sector mid-fight swap queues pendingSector until zone clear or respawn', () => {
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.rift.constructs = 12;

  // Fresh cell 1 full HP: applies immediately
  assert.equal(setSector(s, 'breach'), 'applied');
  assert.equal(s.rift.sector, 'breach');
  assert.equal(s.rift.pendingSector, null);
  const breachHp = s.rift.enemyMaxHp;

  // Mid-fight (damaged enemy): swapping to nebula must queue and NOT shrink enemy HP
  s.rift.enemyHp = breachHp * 0.5;
  assert.equal(setSector(s, 'nebula'), 'queued');
  assert.equal(s.rift.sector, 'breach');
  assert.equal(s.rift.pendingSector, 'nebula');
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

  // Queued sector activates cleanly on squad respawn
  s.rift.cell = 5;
  s.rift.enemyHp = 50;
  assert.equal(setSector(s, 'nebula'), 'queued');
  s.rift.constructHp = 0;
  s.rift.respawnTimer = 1.0;
  tick(s, 2);
  assert.equal(s.rift.sector, 'nebula', 'Queued Nebula sector should activate on squad respawn');
  assert.equal(s.rift.pendingSector, null);
});

test('queuing Relic Nebula stays on current Zone and Auto-Nebula switches on arrival & persists', () => {
  // 1. Queuing nebula mid-zone stays on Zone X after killing Zone X's Boss
  const s = createInitialState(1000);
  s.milestones.riftUnlocked = true;
  s.rift.constructs = 25;
  s.rift.sector = 'core';
  s.rift.zone = 2;
  s.rift.cell = 15;
  s.rift.enemyMaxHp = 100;
  s.rift.enemyHp = 50;

  assert.equal(setSector(s, 'nebula'), 'queued');
  tick(s, 10);
  assert.equal(s.rift.maxZoneRun, 2, 'Cleared Zone 2 should be credited to maxZoneRun');
  assert.equal(s.rift.maxZoneAll, 2, 'Cleared Zone 2 should be credited to maxZoneAll');
  assert.equal(s.rift.zone, 2, 'Queuing Relic Nebula should stay on Zone 2 instead of advancing to Zone 3');
  assert.equal(s.rift.sector, 'nebula', 'Relic Nebula should activate after Zone 2 Boss dies');
  assert.equal(s.rift.pendingSector, null);

  // 2. Auto-Nebula at Zone 3 pushes Zones 1->2 in Core, auto-switches at Zone 3, loops Zone 3, and persists across Collapse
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
