/**
 * Part 4 — The Axiom Citadel UI Renderers.
 * Strict Rule: NEVER overwrite interactive button containers with .innerHTML
 * on the 50ms tick loop. Build DOM lazily once and patch in-place.
 */

import { GAME_VERSION, RIFT_STANCES, RIFT_SECTORS } from '../engine/config.mjs';
import {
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
  U4_MANIFOLD_SIZE,
  U4_MANIFOLD_CENTER,
  U4_MANIFOLD_RINGS,
  U4_MANIFOLD_SINKS,
  U4_MANIFOLD_PIPES,
  U4_VAULT_STAGES,
  U4_VAULT_PLATES,
  U4_VAULT_BLESSINGS,
} from '../engine/u4Config.mjs';
import {
  getU4GridDimension,
  getU4NodeMaxCopies,
  evaluateU4Grid,
} from '../engine/u4Grid.mjs';
import {
  getU4ManifoldRadius,
  isU4ManifoldCellPlayable,
  isU4ManifoldWall,
  getU4ManifoldSinkAt,
  normalizeU4PipeId,
  getU4PipePorts,
  getU4PipeDirections,
  getU4ManifoldInventory,
  getU4ManifoldUsedCounts,
  evaluateU4Manifold,
} from '../engine/u4Manifold.mjs';
import {
  isU4VaultUnlocked,
  getU4VaultStageDef,
  isU4VaultCellValid,
  getRotatedPlateCells,
  getUnlockedU4VaultPlates,
  canPlaceU4VaultPlate,
  evaluateU4Vault,
  getU4VaultBlessingCap,
  getU4VaultBlessingCost,
  canExpandU4VaultStage,
} from '../engine/u4Vault.mjs';
import {
  getU4CurrentPhase,
  getU4SuperBoss,
  getU4BossArchetype,
  getU4ZoneGridSize,
  getU4ZoneCellCount,
  getU4OverkillMaxZone,
  getU4OverkillCells,
  getU4RowReward,
  getU4WardenXpRequired,
  getU4WardenBossXp,
  getVisibleU4Perks,
  getU4PerkCost,
  getU4SmartPerkRecommendation,
  computeU4Multipliers,
  isU4TierUnlocked,
  getU4TierCost,
  getU4TierProduction,
  getU4AetherPerSec,
  getU4ConstructCost,
  getU4ArmamentCost,
  getU4ConstructStats,
  getU4EnemyStats,
  getU4ZoneShardReward,
  getU4DropBreakdown,
  canAxiomRealign,
} from '../engine/u4Engine.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { renderSaveBadge, renderStatsAnalytics } from './renderers.mjs';
import { buildResonanceGridBoard, renderCellHeat, renderGridSummaryBoxes } from './gridShared.mjs';

const $ = (id) => document.getElementById(id);

function fmt(state, val, dec = 2) {
  return formatNumber(val, state.settings?.notation || 'standard', dec);
}

function setTip(el, title, body, formula = '') {
  if (!el) return;
  if (el.hasAttribute('title')) el.removeAttribute('title');
  el.dataset.tipTitle = title || '';
  el.dataset.tipBody = body || '';
  if (formula) el.dataset.tipFormula = formula;
  else delete el.dataset.tipFormula;
}

function calcMaxAffordable(currency, curLvl, maxLvl, costFn, cap = 100) {
  let rem = currency;
  let lvl = curLvl;
  let count = 0;
  let total = 0;
  while (lvl < maxLvl && count < cap) {
    const c = costFn(lvl);
    if (!Number.isFinite(c) || c <= 0 || rem < c) break;
    rem -= c;
    total += c;
    lvl++;
    count++;
  }
  return { count, total };
}

function calcMaxU4Armament(state, armId) {
  const u4 = state.u4;
  const cfg = U4_ARMAMENTS.find((a) => a.id === armId);
  if (!u4 || !cfg || u4.challenges?.active === 'c_iron_axiom') return 0;
  let lv = u4.armaments[armId] || 0;
  let remA = u4.aether;
  let remD = u4.dust;
  let count = 0;
  const orig = u4.armaments[armId];
  while (lv < cfg.maxLevel && count < 100) {
    u4.armaments[armId] = lv;
    const c = getU4ArmamentCost(state, armId);
    if (!Number.isFinite(c.aether) || remA < c.aether || remD < c.dust) break;
    remA -= c.aether;
    remD -= c.dust;
    lv++;
    count++;
  }
  u4.armaments[armId] = orig;
  return count;
}

function formatUnlockReq(req) {
  if (!req || req.type === 'always') return '';
  if (req.type === 'zone') return `Z${req.value}`;
  if (req.type === 'superBoss') {
    const sb = U4_SUPER_BOSSES.find((s) => s.id === req.value);
    return sb ? `SB Z${sb.zone}` : req.value;
  }
  return '';
}

const u4Dom = {
  autoBuilt: false,
  autoNodes: {},
  tiersBuilt: false,
  tierNodes: {},
  overviewBuilt: false,
  overviewNodes: {},
  zoneGridSize: 0,
  zoneGridCells: [],
  zoneRowBadges: [],
  stanceBuilt: false,
  stanceNodes: {},
  sectorBuilt: false,
  sectorNodes: {},
  expWardenDiscBuilt: false,
  expWardenDiscNodes: {},
  armamentsBuilt: false,
  armamentNodes: {},
  autoArmBuilt: false,
  autoArmNodes: {},
  chassisBuilt: false,
  chassisNodes: {},
  wardenDiscBuilt: false,
  wardenDiscNodes: {},
  wardenTraitsBuilt: false,
  wardenTraitNodes: {},
  gridDim: 0,
  gridCells: [],
  lastSynergySig: '',
  paletteBuilt: false,
  paletteNodes: {},
  perksBuilt: false,
  perkNodes: {},
  challengesBuilt: false,
  challengeNodes: {},
  manifoldBuilt: false,
  manifoldCells: [],
  manifoldSinksBuilt: false,
  manifoldSinkNodes: {},
  manifoldPaletteBuilt: false,
  manifoldPaletteNodes: {},
  lastManifoldSvgSig: '',
  vaultDim: 0,
  vaultCells: [],
  vaultPaletteBuilt: false,
  vaultPaletteNodes: {},
  vaultBlessingsBuilt: false,
  vaultBlessingNodes: {},
  lastVaultSvgSig: '',
  statsBuilt: false,
  statValNodes: [],
  lastSbBoxSig: '',
  lastSbBannerSig: '',
  lastLogSig: '',
  lastCbSig: '',
  lastAutoPerkPctSynced: null,
  lastAutoNebulaSynced: null,
  lastFarmUntilSynced: null,
  lastHarvestAtSynced: null,
};

export function resetU4DomCache() {
  u4Dom.autoBuilt = false;
  u4Dom.tiersBuilt = false;
  u4Dom.overviewBuilt = false;
  u4Dom.zoneGridSize = 0;
  u4Dom.stanceBuilt = false;
  u4Dom.sectorBuilt = false;
  u4Dom.expWardenDiscBuilt = false;
  u4Dom.armamentsBuilt = false;
  u4Dom.autoArmBuilt = false;
  u4Dom.chassisBuilt = false;
  u4Dom.wardenDiscBuilt = false;
  u4Dom.wardenTraitsBuilt = false;
  u4Dom.gridDim = 0;
  u4Dom.lastSynergySig = '';
  u4Dom.paletteBuilt = false;
  u4Dom.perksBuilt = false;
  u4Dom.challengesBuilt = false;
  u4Dom.manifoldBuilt = false;
  u4Dom.manifoldSinksBuilt = false;
  u4Dom.manifoldPaletteBuilt = false;
  u4Dom.lastManifoldSvgSig = '';
  u4Dom.vaultDim = 0;
  u4Dom.vaultPaletteBuilt = false;
  u4Dom.vaultBlessingsBuilt = false;
  u4Dom.lastVaultSvgSig = '';
  u4Dom.statsBuilt = false;
  u4Dom.statValNodes = [];
  u4Dom.lastSbBoxSig = '';
  u4Dom.lastSbBannerSig = '';
  u4Dom.lastLogSig = '';
  u4Dom.lastCbSig = '';
  u4Dom.lastAutoPerkPctSynced = null;
  u4Dom.lastAutoNebulaSynced = null;
  u4Dom.lastFarmUntilSynced = null;
  u4Dom.lastHarvestAtSynced = null;
}

const U4_AUTO_SPECS = [
  { key: 'autoForge', label: 'Auto-Forge', perk: 'auto_forge_u4', desc: 'Automatically purchases Axiom Forge Tiers.' },
  { key: 'autoDeploy', label: 'Auto-Deploy', perk: 'auto_forge_u4', desc: 'Automatically deploys Citadel Constructs.' },
  { key: 'autoArmaments', label: 'Auto-Armaments', perk: 'auto_armaments_u4', desc: 'Automatically upgrades Axiom Armaments using your chosen priority.' },
  { key: 'autoChassis', label: 'Auto-Chassis', perk: 'auto_chassis_u4', desc: 'Automatically evolves Construct Chassis when affordable.' },
  { key: 'autoPerks', label: 'Auto-Perks', perk: 'auto_perks_u4', desc: 'Automatically buys Axiom Perks by smart ROI within your % Shard budget (holds Shards for higher-ROI perks).' },
  { key: 'autoVault', label: 'Auto-Vault', perk: 'auto_vault_u4', desc: 'Automatically buys Vault Blessings by smart ROI (holds Essence for higher-ROI blessings & unlocked Vault Stage expansions).' },
];

export function renderU4Header(state, ctx = {}) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const phase = getU4CurrentPhase(u4);

  $('game-version').textContent = `v${GAME_VERSION}`;
  $('phase-label').textContent = `Phase ${phase.roman} · ${phase.name}`;

  const aetherPerSec = getU4AetherPerSec(state, mults);
  $('hdr-aether').textContent = fmt(state, u4.aether);
  $('hdr-aether-rate').textContent = `+${fmt(state, aetherPerSec)}/s`;

  // Hide U1, U2, U3 resource pills
  for (const id of [
    'hdr-shards-pill',
    'hdr-chronons-pill',
    'hdr-eternity-pill',
    'hdr-cores-pill',
    'hdr-u2-dust-pill',
    'hdr-u2-void-pill',
    'hdr-u2-prism-pill',
    'hdr-u2-pearl-pill',
    'hdr-u3-dust-pill',
    'hdr-u3-echo-pill',
    'hdr-u3-lumens-pill',
    'hdr-u3-harmonics-pill',
  ]) {
    $(id)?.classList.add('hidden');
  }

  // Show Zone + U4 pills
  const totalCells = getU4ZoneCellCount(u4.rift.zone);
  const gSize = getU4ZoneGridSize(u4.rift.zone);
  $('hdr-zone-pill')?.classList.remove('hidden');
  $('hdr-zone').textContent = `Z${u4.rift.zone} · ${u4.rift.cell}/${totalCells}`;
  $('hdr-relics').textContent = `${gSize}×${gSize} · Best Z${u4.rift.maxZoneAll}`;

  $('hdr-u4-dust-pill')?.classList.remove('hidden');
  $('hdr-u4-dust').textContent = fmt(state, u4.dust, 0);
  $('hdr-u4-dust-sub').textContent = `${fmt(state, mults.dustMult, 2)}× Dust`;

  $('hdr-u4-shards-pill')?.classList.remove('hidden');
  $('hdr-u4-shards').textContent = fmt(state, u4.realignment.shards, 0);
  $('hdr-u4-shards-banked').textContent = `+${fmt(state, u4.realignment.bankedShards, 0)} banked`;

  const vaultUnl = isU4VaultUnlocked(state);
  $('hdr-u4-essence-pill')?.classList.toggle('hidden', !vaultUnl);
  if (vaultUnl) {
    $('hdr-u4-essence').textContent = fmt(state, u4.vault.essence, 1);
    $('hdr-u4-essence-rate').textContent = `+${fmt(state, mults.vault.essencePerHr, 1)}/hr`;
  }

  // Overdrive button
  const odBtn = $('btn-overdrive');
  const odLocked = u4.challenges?.active === 'c_narrow_matrix';
  odBtn.disabled = odLocked || (u4.overdrive.bankSeconds < 1 && !u4.overdrive.active);
  odBtn.classList.remove('unavailable');
  odBtn.classList.toggle('active', Boolean(u4.overdrive.active && !odLocked));
  $('od-label').textContent = odLocked
    ? 'Overdrive (Locked)'
    : u4.overdrive.active
      ? `Overdrive ON (${Math.floor(u4.overdrive.bankSeconds)}s)`
      : `Overdrive (${Math.floor(u4.overdrive.bankSeconds)}s)`;
  setTip(
    odBtn,
    'Temporal Overdrive (Hotkey: O)',
    odLocked
      ? 'Overdrive is disabled during the Trial of the Narrow Matrix.'
      : `Multiplies Axiom Forge and Construct Attack by ${U4_BALANCE.overdriveMult}× while active.`,
    `Bank: ${Math.floor(u4.overdrive.bankSeconds)}s / ${U4_BALANCE.baseOverdriveCap}s (+${U4_BALANCE.baseOverdriveGenPerSec}/s)`
  );

  // Goal Banner
  const nextSb = U4_SUPER_BOSSES.find((sb) => !u4.superBossesCleared?.[sb.id]);
  let goalText = `Phase ${phase.roman} · ${phase.name} — Best Zone ${u4.rift.maxZoneAll} / ${U4_BALANCE.maxZone}`;
  if (u4.realignment.citadelCleared) {
    goalText = `⟐ Axiom Crown Conquered (Z240)! Endless Citadel Mode Active · Best Zone: Z${u4.rift.maxZoneAll}`;
  } else if (u4.rift.maxZoneAll < U4_BALANCE.shardStartZone) {
    goalText = `Next Goal: Clear Zone ${U4_BALANCE.shardStartZone} to begin banking Axiom Shards & unlock The Tessellation Vault (Best: Z${u4.rift.maxZoneAll})`;
  } else if (nextSb) {
    goalText = `Next Super-Boss: Z${nextSb.zone} ${nextSb.name} — ${nextSb.rewardDesc}`;
  }
  $('goal-banner-text').textContent = goalText;

  // Active Challenge banner
  const chBanner = $('challenge-banner');
  if (u4.challenges?.active) {
    const ch = U4_CHALLENGES.find((c) => c.id === u4.challenges.active);
    chBanner.classList.remove('hidden');
    $('challenge-banner-text').textContent = `Active Trial: ${ch?.name || u4.challenges.active} — Goal: Clear Zone ${ch?.goalZone || '?'} (Best: Z${u4.rift.maxZoneRun})`;
  } else {
    chBanner.classList.add('hidden');
  }

  renderSaveBadge(ctx.lastSaveAt, ctx.lastSaveStorage, ctx.saveClash, state.settings?.notation || 'standard');
}

export function renderU4AutomationStrip(state) {
  const strip = $('automation-strip');
  const host = $('auto-strip-pills');
  if (!strip || !host) return;
  if (!u4Dom.autoBuilt) {
    host.innerHTML = '';
    u4Dom.autoNodes = {};
    for (const sp of U4_AUTO_SPECS) {
      const btn = document.createElement('button');
      btn.className = 'auto-pill hidden';
      btn.dataset.u4AutoStrip = sp.key;
      btn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
      host.appendChild(btn);
      u4Dom.autoNodes[sp.key] = { btn, text: btn.querySelector('.auto-pill-text') };
    }
    u4Dom.autoBuilt = true;
  }
  const u4 = state.u4;
  let anyVis = false;
  for (const sp of U4_AUTO_SPECS) {
    const owned = (u4.perks?.[sp.perk] || 0) > 0;
    const refs = u4Dom.autoNodes[sp.key];
    refs.btn.classList.toggle('hidden', !owned);
    if (!owned) continue;
    anyVis = true;
    const on = u4.automation[sp.key] !== false;
    refs.btn.classList.toggle('on', on);
    refs.btn.classList.toggle('off', !on);
    refs.text.textContent = `${sp.label}: ${on ? 'ON' : 'OFF'}`;
    setTip(refs.btn, sp.label, sp.desc, `Status: ${on ? 'Active (click to pause)' : 'Paused (click to resume)'}`);
  }
  strip.classList.toggle('hidden', !anyVis);
}

export function renderU4Tabs(state, activeTab) {
  const u4 = state.u4;
  const vaultUnl = isU4VaultUnlocked(state);

  $('tab-btn-rift')?.classList.remove('hidden');
  $('tab-btn-grid')?.classList.remove('hidden');
  $('tab-btn-conduit')?.classList.add('hidden');
  $('tab-btn-astrolabe')?.classList.add('hidden');
  $('tab-btn-manifold')?.classList.remove('hidden');
  $('tab-btn-vault')?.classList.toggle('hidden', !vaultUnl);
  $('tab-btn-prestige')?.classList.remove('hidden');
  if ($('tab-btn-prestige')) $('tab-btn-prestige').textContent = '⟐ Realignment';

  // Rift subtabs
  $('rift-subtabs')?.classList.remove('hidden');
  $('subtab-rift-expeditions')?.classList.remove('hidden');
  $('subtab-rift-incubators')?.classList.add('hidden');
  $('subtab-rift-sentinel')?.classList.add('hidden');
  $('subtab-rift-warden')?.classList.add('hidden');
  $('subtab-rift-u4_warden')?.classList.remove('hidden');

  // Hide redundant single-pill prestige subtab strip
  $('prestige-subtabs')?.classList.add('hidden');
  for (const id of [
    'subtab-prestige-collapse',
    'subtab-prestige-convergence',
    'subtab-prestige-eternity',
    'subtab-prestige-transcendence',
    'subtab-prestige-u2_void',
    'subtab-prestige-u2_fracture',
    'subtab-prestige-u2_reckoning',
    'subtab-prestige-u3_ascension',
  ]) {
    $(id)?.classList.add('hidden');
  }
  $('subtab-prestige-u4_realignment')?.classList.remove('hidden');

  // Hide legacy prestige subpanels and show U4 Realignment when on prestige tab
  for (const id of [
    'subpanel-prestige-collapse',
    'subpanel-prestige-convergence',
    'subpanel-prestige-eternity',
    'subpanel-prestige-transcendence',
    'subpanel-prestige-u2_void',
    'subpanel-prestige-u2_fracture',
    'subpanel-prestige-u2_reckoning',
    'subpanel-prestige-u3_ascension',
  ]) {
    $(id)?.classList.remove('active');
  }
  if (activeTab === 'prestige') {
    $('subpanel-prestige-u4_realignment')?.classList.add('active');
  }

  // Update tab badges
  const prBadge = $('tab-btn-prestige');
  if (prBadge) {
    prBadge.classList.toggle('has-ready', canAxiomRealign(state));
  }
}

export function renderU4Forge(state, buyMode = '1') {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);

  $('focus-card')?.classList.add('hidden');
  $('u3-forge-overview-card')?.classList.add('hidden');
  $('u4-forge-overview-card')?.classList.remove('hidden');

  const forgeSub = $('forge-conduits-sub');
  if (forgeSub) {
    forgeSub.textContent = 'Cascading tiers: each tier manufactures the tier below it. Every 25 bought boosts tier output (1.08×).';
  }
  const baseClick = U4_BALANCE.baseClickAether || 5;
  const clickGain = baseClick * mults.forgeMult;
  const gatherEl = $('gather-amount');
  if (gatherEl) gatherEl.textContent = `+${fmt(state, clickGain)} Axiom Aether`;
  setTip(
    $('btn-gather'),
    'Condense Axiom Aether (Hotkey: Space)',
    'Manually synthesize raw Axiom Aether scaled by your live Axiom Forge multiplier.',
    `Gain: +${fmt(state, clickGain)} Axiom Aether (${baseClick} × ${fmt(state, mults.forgeMult, 2)}× Forge)`
  );

  const buyGroup = $('buy-mode-group');
  if (buyGroup) {
    for (const el of buyGroup.querySelectorAll('[data-buy]')) {
      el.classList.toggle('active', el.dataset.buy === buyMode);
    }
  }

  if (!u4Dom.tiersBuilt) {
    const host = $('tiers-list');
    host.innerHTML = '';
    u4Dom.tierNodes = {};
    for (const tier of U4_TIERS) {
      const row = document.createElement('div');
      row.className = 'tier-row';
      row.innerHTML = `
        <div>
          <div class="tier-top">
            <span class="tier-tag">${tier.short}</span>
            <span class="tier-name">${tier.name}</span>
            <span class="muted tier-counts"></span>
          </div>
          <div class="tier-meta">
            <span class="tier-desc"></span>
            <span class="tier-prod"></span>
          </div>
          <div class="tier-milestone-bar"><div class="tier-milestone-fill"></div></div>
        </div>
        <button class="btn-primary btn-buy-tier" data-tier-buy="${tier.id}"></button>
      `;
      host.appendChild(row);
      u4Dom.tierNodes[tier.id] = {
        row,
        counts: row.querySelector('.tier-counts'),
        desc: row.querySelector('.tier-desc'),
        prod: row.querySelector('.tier-prod'),
        barWrap: row.querySelector('.tier-milestone-bar'),
        barFill: row.querySelector('.tier-milestone-fill'),
        btn: row.querySelector('[data-tier-buy]'),
      };
    }
    u4Dom.tiersBuilt = true;
  }

  let lockedShown = 0;
  let anyAff = false;
  for (const tier of U4_TIERS) {
    const refs = u4Dom.tierNodes[tier.id];
    const unl = isU4TierUnlocked(state, tier.id);
    if (!unl) {
      if (lockedShown >= 2) {
        refs.row.classList.add('hidden');
        continue;
      }
      lockedShown++;
      refs.row.classList.remove('hidden');
      refs.counts.textContent = '';
      refs.desc.textContent = `Clear Citadel Zone ${tier.unlockZone}`;
      refs.prod.textContent = '';
      refs.barWrap.classList.add('hidden');
      refs.btn.disabled = true;
      refs.btn.textContent = 'Locked';
      setTip(refs.row, `${tier.short} · ${tier.name} — Locked`, tier.desc || '', `Clear Citadel Zone ${tier.unlockZone} to unlock.`);
      continue;
    }

    refs.row.classList.remove('hidden');
    refs.barWrap.classList.remove('hidden');
    const t = u4.tiers[tier.id];
    const cost1 = getU4TierCost(state, tier.id);
    if (u4.aether >= cost1) anyAff = true;
    const msCount = Math.floor(t.bought / tier.milestoneStep);
    const prog = t.bought % tier.milestoneStep;
    const msMult = Math.pow(tier.milestoneMult, msCount);
    const prod = getU4TierProduction(state, tier.id, mults);
    const targetName = tier.id === 0 ? 'Aether/s' : `${U4_TIERS[tier.id - 1].short}/s`;
    refs.counts.textContent = `×${fmt(state, t.amount, 1)} (${t.bought} bought · ${fmt(state, msMult, 2)}×)`;
    refs.desc.textContent = tier.desc ? `${tier.desc} ` : '';
    refs.prod.textContent = `+${fmt(state, prod)} ${targetName}`;
    refs.barFill.style.width = `${(prog / tier.milestoneStep) * 100}%`;

    let affordable = false;
    let label = '';
    if (buyMode === 'max') {
      const mInfo = calcMaxAffordable(u4.aether, t.bought, Infinity, (b) => tier.baseCost * Math.pow(tier.costScale, b), 100);
      affordable = mInfo.count > 0;
      label = mInfo.count > 0 ? `Buy Max (+${mInfo.count}) · ${fmt(state, mInfo.total)}` : `Buy Max (${fmt(state, cost1)})`;
    } else {
      const qty = buyMode === '10' ? 10 : 1;
      let totalCost = 0;
      for (let k = 0; k < qty; k++) totalCost += tier.baseCost * Math.pow(tier.costScale, t.bought + k);
      affordable = u4.aether >= totalCost;
      label = `Buy ×${qty} (${fmt(state, totalCost)})`;
    }
    refs.btn.disabled = !affordable;
    refs.btn.textContent = label;
    setTip(
      refs.row,
      `${tier.short} · ${tier.name}`,
      tier.desc || '',
      `Output: +${fmt(state, prod)} ${targetName} · Next milestone: ${prog}/${tier.milestoneStep} (${tier.milestoneMult}×) · Cost scale: ${tier.costScale}×`
    );
  }
  const buyAllBtn = $('btn-buy-all');
  if (buyAllBtn) buyAllBtn.disabled = !anyAff;

  // Overview card
  const phase = getU4CurrentPhase(u4);
  $('u4-overview-phase-sub').textContent = `Phase ${phase.roman} · ${phase.name} (Zones ${phase.minZone}–${phase.maxZone})`;
  $('u4-overview-realign-badge').textContent = `${u4.realignment.count} ${u4.realignment.count === 1 ? 'Realignment' : 'Realignments'}`;

  if (!u4Dom.overviewBuilt) {
    const host = $('u4-overview-stats');
    host.innerHTML = '';
    const keys = [
      ['forge', 'Axiom Forge'],
      ['atk', 'Construct ATK'],
      ['hp', 'Construct HP'],
      ['shards', 'Axiom Shards'],
      ['dust', 'Void Dust'],
      ['warden', 'Axiom Warden'],
    ];
    for (const [k, label] of keys) {
      const pill = document.createElement('div');
      pill.className = 'u3-ov-pill';
      pill.innerHTML = `<span class="muted">${label}</span><strong>1.00×</strong>`;
      host.appendChild(pill);
      u4Dom.overviewNodes[k] = pill.querySelector('strong');
    }
    u4Dom.overviewBuilt = true;
  }
  u4Dom.overviewNodes.forge.textContent = `${fmt(state, mults.forgeMult)}×`;
  u4Dom.overviewNodes.atk.textContent = `${fmt(state, mults.atkMult)}×`;
  u4Dom.overviewNodes.hp.textContent = `${fmt(state, mults.hpMult)}×`;
  u4Dom.overviewNodes.shards.textContent = `${fmt(state, mults.shardMult)}×`;
  u4Dom.overviewNodes.dust.textContent = `${fmt(state, mults.dustMult)}×`;
  u4Dom.overviewNodes.warden.textContent = `Lv.${u4.warden.level} (${fmt(state, mults.warden.base ?? 1, 2)}×)`;

  const ru = u4.rowUpgrades || {};
  const rowUpgEl = $('u4-row-upgrades-summary');
  if (rowUpgEl) {
    const gPct = ((ru.grid || 0) * 25).toFixed(1).replace(/\.0$/, '');
    const sPct = ((ru.sink || 0) * 25).toFixed(2).replace(/\.?0+$/, '');
    rowUpgEl.textContent = `In-Run Row Upgrades: +${Math.round((ru.forge || 0) * 100)}% Forge · +${Math.round((ru.atk || 0) * 100)}% ATK · +${Math.round((ru.hp || 0) * 100)}% HP · +${gPct}% Circuit · +${sPct}% Sink · +${Math.round((ru.dust || 0) * 100)}% Dust`;
  }

  const formatSbScale = (sb) => {
    const hpTotal = U4_BALANCE.superBossHpMult * sb.hpMult * Math.pow(U4_BALANCE.superBossHpZoneGrowth, Math.max(0, sb.zone - 40));
    const atkTotal = U4_BALANCE.superBossAtkMult * sb.atkMult;
    return `${fmt(state, hpTotal, hpTotal >= 100 ? 0 : 1)}× HP / ${atkTotal.toFixed(2)}× ATK`;
  };

  const nextSb = U4_SUPER_BOSSES.find((sb) => !u4.superBossesCleared?.[sb.id]);
  const sbBox = $('u4-next-sb-box');
  if (sbBox) {
    const sbBoxSig = nextSb ? nextSb.id : 'all_cleared';
    if (sbBoxSig !== u4Dom.lastSbBoxSig) {
      u4Dom.lastSbBoxSig = sbBoxSig;
      if (nextSb) {
        const sbArchStr = (nextSb.archetypes || []).map((id) => {
          const a = U4_BOSS_ARCHETYPES.find((x) => x.id === id);
          return a ? `${a.name} (${a.tag})` : id;
        }).join(' + ');
        sbBox.innerHTML = `<strong>Next Super-Boss — Zone ${nextSb.zone}: ${nextSb.name}</strong><br/><span class="muted">${sbArchStr} · ${formatSbScale(nextSb)}</span><br/><span style="color:#6ee7b7;">Reward: ${nextSb.rewardDesc}</span>`;
      } else {
        sbBox.innerHTML = `<strong>⟐ All 12 Citadel Super-Bosses Defeated!</strong><br/><span class="muted">You have conquered The Axiom Crown (Z240)! Bonus Citadel push extends up to Zone 260.</span>`;
      }
    }
  }
}

function getRowRewardShortTag(rw) {
  switch (rw.type) {
    case 'axiom_cache': return '⟐ Shards';
    case 'aether_cache': return '✦ Aether';
    case 'dust_cache': return '✧ Dust';
    case 'upg_forge': return '+4% Frg';
    case 'upg_atk': return '+4% ATK';
    case 'upg_hp': return '+4% HP';
    case 'upg_grid': return '+0.5% Grd';
    case 'upg_sink': return '+0.75% Snk';
    case 'upg_dust': return '+4% Dst';
    default: return rw.label;
  }
}

export function renderU4Rift(state) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const cStats = getU4ConstructStats(state, mults);
  const eStats = getU4EnemyStats(state);
  const gSize = getU4ZoneGridSize(u4.rift.zone);
  const totalCells = gSize * gSize;

  // Toggle U1/U2/U3 vs U4 Rift sections
  $('u2-rift-extras')?.classList.add('hidden');
  $('u2-modulators-card')?.classList.add('hidden');
  $('rift-hazard-banner')?.classList.add('hidden');
  $('u3-superboss-banner')?.classList.add('hidden');
  $('u2-expedition-aura-section')?.classList.add('hidden');
  $('u3-expedition-warden-section')?.classList.add('hidden');
  $('u4-expedition-warden-section')?.classList.remove('hidden');
  $('relic-list')?.closest('.card')?.classList.add('hidden');
  $('u3-rift-right-card')?.classList.add('hidden');
  $('u4-rift-right-card')?.classList.remove('hidden');
  $('rift-cells')?.classList.add('hidden');
  $('u4-zone-grid-wrap')?.classList.remove('hidden');

  $('rift-zone-title').textContent = `Citadel Zone ${u4.rift.zone} (${gSize}×${gSize} · Cell ${u4.rift.cell}/${totalCells})`;
  const nextZoneShards = getU4ZoneShardReward(state, u4.rift.zone, mults);
  $('rift-zone-sub').textContent =
    u4.rift.zone >= U4_BALANCE.shardStartZone
      ? `Clearing Zone ${u4.rift.zone} Boss banks +${fmt(state, nextZoneShards, 0)} Axiom Shards! Every row grants a deterministic reward.`
      : `Clear Zone ${U4_BALANCE.shardStartZone} Boss to begin banking Axiom Shards per Zone & unlock The Tessellation Vault.`;
  $('rift-max-zone').textContent = `Best: Z${u4.rift.maxZoneRun} (Ever: Z${u4.rift.maxZoneAll})`;

  // Super-Boss Banner (fixed 54px 2-line clamp + hover tooltip for Δ0px stability)
  const sbBanner = $('u4-superboss-banner');
  const zoneSb = getU4SuperBoss(u4.rift.zone);
  const formatSbTraits = (sb) => {
    const names = (sb.archetypes || []).map((id) => {
      const a = U4_BOSS_ARCHETYPES.find((x) => x.id === id);
      return a ? `${a.name} (${a.tag})` : id;
    });
    const hpTotal = U4_BALANCE.superBossHpMult * sb.hpMult * Math.pow(U4_BALANCE.superBossHpZoneGrowth, Math.max(0, sb.zone - 40));
    const atkTotal = U4_BALANCE.superBossAtkMult * sb.atkMult;
    return `${names.join(' + ')} · ${fmt(state, hpTotal, hpTotal >= 100 ? 0 : 1)}× HP / ${atkTotal.toFixed(2)}× ATK`;
  };
  if (sbBanner) {
    sbBanner.classList.remove('hidden');
    if (zoneSb) {
      const traits = formatSbTraits(zoneSb);
      sbBanner.classList.toggle('active-sb', eStats.isBoss);
      const bannerSig = `sb:${zoneSb.zone}:${gSize}`;
      if (bannerSig !== u4Dom.lastSbBannerSig) {
        u4Dom.lastSbBannerSig = bannerSig;
        sbBanner.innerHTML = `<div class="u3-sb-text"><strong>⟐ SUPER-BOSS ZONE ${zoneSb.zone} (${gSize}×${gSize}): ${zoneSb.name}</strong> · ${traits} <span style="color:#6ee7b7;">(${zoneSb.rewardDesc})</span></div>`;
      }
      setTip(sbBanner, `⟐ Super-Boss Zone ${zoneSb.zone}: ${zoneSb.name}`, traits, `Reward: ${zoneSb.rewardDesc}`);
    } else {
      const nextSb = U4_SUPER_BOSSES.find((s) => s.zone > u4.rift.zone);
      sbBanner.classList.remove('active-sb');
      const bannerSig = nextSb ? `next:${nextSb.zone}:${u4.rift.zone}` : 'endless';
      if (bannerSig !== u4Dom.lastSbBannerSig) {
        u4Dom.lastSbBannerSig = bannerSig;
        sbBanner.innerHTML = nextSb
          ? `<div class="u3-sb-text">Next Super-Boss in <strong>${nextSb.zone - u4.rift.zone} zones</strong>: <strong>Z${nextSb.zone} ${nextSb.name}</strong> — <span class="muted">${nextSb.rewardDesc}</span></div>`
          : `<div class="u3-sb-text"><strong>⟐ Beyond the Axiom Crown</strong> — Post-victory Citadel scaling active (up to Zone 260)!</div>`;
      }
      if (nextSb) {
        setTip(sbBanner, `Upcoming Super-Boss — Zone ${nextSb.zone}: ${nextSb.name}`, formatSbTraits(nextSb), `Reward: ${nextSb.rewardDesc}`);
      } else {
        setTip(sbBanner, '⟐ Beyond the Axiom Crown', 'All 12 Citadel Super-Bosses defeated. Post-victory Citadel scaling extends up to Zone 260.');
      }
    }
  }

  // Build pure 2D Square Zone Grid (6x6 standard / 8x8 Super-Boss) with subtle Row-Clear Reward icon inside each row's last cell
  const ROW_REWARD_ICON = {
    axiom_cache: '❖',
    aether_cache: '⚡',
    dust_cache: '✦',
    upg_forge: '⚡',
    upg_atk: '⚔',
    upg_hp: '🛡',
    upg_grid: '◈',
    upg_sink: '⬡',
    upg_dust: '✦',
  };
  if (u4Dom.zoneGridSize !== gSize) {
    const host = $('u4-zone-grid');
    host.innerHTML = '';
    host.className = `u4-zone-grid size-${gSize}`;
    u4Dom.zoneGridCells = [];
    u4Dom.zoneRowEndCells = [];
    for (let r = 0; r < gSize; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'u4-zone-row';
      rowEl.style.gridTemplateColumns = `repeat(${gSize}, minmax(0, 1fr))`;
      for (let c = 0; c < gSize; c++) {
        const cellNum = r * gSize + c + 1;
        const isRowEnd = c === gSize - 1;
        const isBossCell = cellNum === totalCells;
        const cellEl = document.createElement('div');
        cellEl.className = `zone-cell u4-zcell${isBossCell ? ' boss' : ''}${isRowEnd ? ' u4-row-reward-cell u4-zrow-reward' : ''}`;
        cellEl.textContent = isBossCell ? '★' : String(cellNum);
        rowEl.appendChild(cellEl);
        u4Dom.zoneGridCells.push(cellEl);
        if (isRowEnd) u4Dom.zoneRowEndCells.push(cellEl);
      }
      host.appendChild(rowEl);
    }
    u4Dom.zoneGridSize = gSize;
  }

  const overkilledSet = new Set(Array.isArray(u4.rift.overkilledCells) ? u4.rift.overkilledCells : []);
  for (let i = 0; i < totalCells; i++) {
    const cellNum = i + 1;
    const el = u4Dom.zoneGridCells[i];
    const isCleared = cellNum < u4.rift.cell;
    el.classList.toggle('cleared', isCleared);
    el.classList.toggle('overkilled', isCleared && overkilledSet.has(cellNum));
    el.classList.toggle('current', cellNum === u4.rift.cell);
  }
  for (let r = 0; r < gSize; r++) {
    const rw = getU4RowReward(u4.rift.zone, r);
    const cleared = Boolean(u4.rift.clearedRowsRun?.[`${u4.rift.zone}:${r}`]);
    const cellEl = u4Dom.zoneRowEndCells[r];
    const isBossRow = r === gSize - 1;
    const icon = isBossRow ? '★' : (ROW_REWARD_ICON[rw.type] || '✦');
    cellEl.dataset.rowReward = rw.type;
    cellEl.classList.toggle('claimed', cleared);
    cellEl.classList.toggle('type-axiom', rw.type === 'axiom_cache');
    cellEl.textContent = icon;
    const isCache = rw.type === 'aether_cache' || rw.type === 'dust_cache' || rw.type === 'axiom_cache';
    const effRowMult = rw.type === 'axiom_cache' ? Math.min(4.0, mults.rowRewardMult || 1) : (mults.rowRewardMult || 1);
    const rowMultMeta = isCache
      ? `Row Cache Mult: ${fmt(state, effRowMult, 2)}×${rw.type === 'axiom_cache' && (mults.rowRewardMult || 1) > 4 ? ' (capped at 4×)' : ''}`
      : 'Fixed in-run upgrade (not scaled by Row Cache mult)';
    setTip(
      cellEl,
      `${isBossRow ? 'Boss & ' : ''}Row ${r + 1} Reward: ${rw.label}${cleared ? ' (Claimed)' : ''}`,
      rw.desc,
      `Deterministic per (Zone ${u4.rift.zone}, Row ${r + 1}) · ${rowMultMeta}`
    );
  }

  // Combatants
  $('rift-construct-count').textContent = String(u4.rift.constructs);
  $('rift-construct-atk').textContent = `${fmt(state, cStats.attack)} ATK · ${mults.attackSpeed.toFixed(2)}/s`;
  const cPct = cStats.maxHp > 0 ? Math.max(0, Math.min(100, (u4.rift.constructHp / cStats.maxHp) * 100)) : 0;
  $('rift-construct-hp-bar').style.width = `${cPct}%`;
  $('rift-construct-hp-text').textContent = `${fmt(state, u4.rift.constructHp)} / ${fmt(state, cStats.maxHp)} HP`;

  const zoneArch = eStats.archetype || getU4BossArchetype(u4.rift.zone);
  const sbTag = eStats.superBoss ? `⟐ ${eStats.superBoss.name}` : `★ Z${u4.rift.zone} Boss · ${zoneArch.name}`;
  $('rift-enemy-name').textContent = eStats.isBoss ? sbTag : `Citadel Sentinel #${u4.rift.cell}`;
  $('rift-enemy-atk').textContent = `${fmt(state, eStats.attack)} ATK`;
  const ePct = u4.rift.enemyMaxHp > 0 ? Math.max(0, Math.min(100, (u4.rift.enemyHp / u4.rift.enemyMaxHp) * 100)) : 0;
  $('rift-enemy-hp-bar').style.width = `${ePct}%`;
  const barrierStr = u4.rift.enemyBarrier > 0 ? ` (+${fmt(state, u4.rift.enemyBarrier)} Shield)` : '';
  $('rift-enemy-hp-text').textContent = `${fmt(state, u4.rift.enemyHp)} / ${fmt(state, u4.rift.enemyMaxHp)} HP${barrierStr}`;

  // Lethal Boss Archetype Row (single-line Δ0px)
  const archRow = $('u2-boss-archetype-row');
  const archBadge = $('u2-boss-archetype-badge');
  if (archRow && archBadge) {
    archRow.classList.remove('hidden');
    const archList = eStats.activeArchs?.length
      ? eStats.activeArchs
      : zoneSb?.archetypes?.length
        ? zoneSb.archetypes.map((id) => U4_BOSS_ARCHETYPES.find((a) => a.id === id)).filter(Boolean)
        : [zoneArch];
    const safeArchList = archList.length ? archList : [zoneArch];
    const traitsStr = safeArchList.map((a) => a.name).join(' + ');
    archBadge.className = `badge u2-arch-badge ${eStats.isBoss ? 'active' : 'preview'} arch-${zoneArch.id}`;
    archBadge.textContent = eStats.isBoss
      ? `⚔ ${traitsStr}`
      : `Z${u4.rift.zone} Boss: ⚔ ${traitsStr}${safeArchList.length === 1 ? ` (${zoneArch.tag})` : ''}`;
    const tipParts = safeArchList.map((a) => `${a.name} (${a.tag}): ${a.desc}`);
    const bossHpTot = zoneSb
      ? U4_BALANCE.superBossHpMult * zoneSb.hpMult * Math.pow(U4_BALANCE.superBossHpZoneGrowth, Math.max(0, zoneSb.zone - 40))
      : U4_BALANCE.bossHpMult * zoneArch.hpMult * Math.pow(U4_BALANCE.bossHpZoneGrowth, Math.max(0, u4.rift.zone - 25));
    const bossAtkTot = zoneSb
      ? U4_BALANCE.superBossAtkMult * zoneSb.atkMult
      : U4_BALANCE.bossAtkMult * zoneArch.atkMult;
    setTip(
      archBadge,
      zoneSb ? `Super-Boss Mechanics: ${zoneSb.name}` : `Lethal Boss Archetype: ${zoneArch.name}`,
      tipParts.join(' | '),
      `Total Boss Mult: ${fmt(state, bossHpTot, bossHpTot >= 100 ? 0 : 1)}× HP · ${bossAtkTot.toFixed(2)}× ATK · ${zoneSb ? `Traits: ${safeArchList.map((a) => a.tag).join(' + ')}` : `Trait: ${zoneArch.tag}`}`
    );
  }

  $('rift-status-badge').textContent =
    u4.rift.constructs === 0 ? 'DEPLOY' : u4.rift.respawnTimer > 0 ? `REFORM ${u4.rift.respawnTimer.toFixed(1)}s` : 'ENGAGED';

  // Stances
  if (!u4Dom.stanceBuilt) {
    const host = $('stance-grid');
    host.innerHTML = '';
    u4Dom.stanceNodes = {};
    for (const st of RIFT_STANCES) {
      const btn = document.createElement('button');
      btn.className = 'chip stance-btn';
      btn.dataset.stance = st.id;
      btn.textContent = st.name;
      setTip(btn, `Squad Stance: ${st.name}`, st.desc);
      host.appendChild(btn);
      u4Dom.stanceNodes[st.id] = btn;
    }
    u4Dom.stanceBuilt = true;
  }
  for (const st of RIFT_STANCES) {
    u4Dom.stanceNodes[st.id]?.classList.toggle('active', u4.rift.stance === st.id);
  }

  // Expedition Panel Axiom Warden Discipline Switcher
  if (!u4Dom.expWardenDiscBuilt) {
    const host = $('u4-expedition-warden-grid');
    if (host) {
      host.innerHTML = '';
      u4Dom.expWardenDiscNodes = {};
      for (const d of U4_WARDEN_DISCIPLINES) {
        const btn = document.createElement('button');
        btn.className = 'chip u2-aura-btn';
        btn.dataset.u4WardenDisc = d.id;
        btn.innerHTML = `<span class="u2-aura-name">${d.name}</span><span class="u2-aura-sub">${d.desc}</span>`;
        setTip(btn, `Axiom Warden Discipline: ${d.name}`, d.desc);
        host.appendChild(btn);
        u4Dom.expWardenDiscNodes[d.id] = btn;
      }
      u4Dom.expWardenDiscBuilt = true;
    }
  }
  const curWardenDisc = u4.warden?.discipline || 'vanguard_marshal';
  for (const d of U4_WARDEN_DISCIPLINES) {
    u4Dom.expWardenDiscNodes[d.id]?.classList.toggle('active', curWardenDisc === d.id);
  }

  // Sectors — STRICTLY Core Corridor & Relic Nebula ONLY (NO Anomaly Breach in Part 4!)
  const u4Sectors = RIFT_SECTORS.filter((s) => s.id === 'core' || s.id === 'nebula');
  if (!u4Dom.sectorBuilt) {
    const host = $('sector-grid');
    host.innerHTML = '';
    u4Dom.sectorNodes = {};
    for (const sec of u4Sectors) {
      const btn = document.createElement('button');
      btn.className = 'chip sector-btn';
      btn.dataset.sector = sec.id;
      btn.textContent = sec.name;
      host.appendChild(btn);
      u4Dom.sectorNodes[sec.id] = btn;
    }
    u4Dom.sectorBuilt = true;
  }
  const curSec = u4.rift.sector || 'core';
  const pendSec = u4.rift.pendingSector || null;
  for (const sec of u4Sectors) {
    const btn = u4Dom.sectorNodes[sec.id];
    const isAct = sec.id === curSec;
    const isQ = Boolean(pendSec && pendSec === sec.id && !isAct);
    btn.classList.toggle('active', isAct);
    btn.classList.toggle('queued', isQ);
    btn.textContent = isQ ? `${sec.name} (Next)` : sec.name;
    setTip(
      btn,
      `Citadel Route: ${sec.name}${isQ ? ' (Queued)' : ''}`,
      isQ
        ? `Queued for next Zone clear or squad respawn. ${sec.desc}${sec.id === 'nebula' ? ' Does not grant Row-Clear Rewards.' : ''}`
        : sec.id === 'nebula'
          ? `${sec.desc} Switches immediately (refreshes current enemy). Does not grant Row-Clear Rewards.`
          : sec.desc,
      `Enemies: ${sec.hpMult}× HP / ${sec.atkMult}× ATK · Loot: ${sec.lootMult}× · No Anomaly Breach in Axiom Citadel`
    );
  }

  // Auto-Nebula Target Zone
  $('auto-nebula-row')?.classList.remove('hidden');
  const autoNeb = u4.rift.autoNebulaZone || 0;
  const autoNebIn = $('input-auto-nebula');
  if (autoNebIn && autoNeb !== u4Dom.lastAutoNebulaSynced) {
    u4Dom.lastAutoNebulaSynced = autoNeb;
    if (document.activeElement !== autoNebIn) autoNebIn.value = autoNeb > 0 ? String(autoNeb) : '';
  }
  const autoNebStatus = $('auto-nebula-status');
  if (autoNebStatus) {
    autoNebStatus.textContent = autoNeb > 0 ? `Active: Z${autoNeb}` : 'Off';
    autoNebStatus.className = `badge ${autoNeb > 0 ? '' : 'amber'}`;
  }
  const autoNebClear = $('btn-auto-nebula-clear');
  if (autoNebClear) autoNebClear.disabled = autoNeb <= 0;
  setTip(
    $('auto-nebula-row'),
    'Auto-Nebula Target Zone',
    'Automatically switches to Relic Nebula upon reaching this Zone (persists across Realignments).',
    autoNeb > 0 ? `Currently set to Zone ${autoNeb}` : 'Currently Off (enter a Zone number and click Set)'
  );

  // Deploy Construct (+1 & Max) with live Now -> Next tooltips
  const cCost = getU4ConstructCost(state);
  $('btn-build-construct').disabled = u4.aether < cCost;
  $('construct-cost').textContent = fmt(state, cCost);
  $('btn-build-construct-max').disabled = u4.aether < cCost;

  const curN = u4.rift.constructs || 0;
  const synPer = U4_BALANCE.constructSynergyPerUnit;
  const sqFactor = (k) => k * (1 + synPer * k);
  const curF = sqFactor(curN);
  const nxt1F = sqFactor(curN + 1);
  const curStance = RIFT_STANCES.find((s) => s.id === u4.rift.stance) || RIFT_STANCES[0];
  const perFAtk = curF > 0 ? cStats.attack / curF : U4_BALANCE.constructBaseAtk * mults.atkMult * curStance.atkMult;
  const perFHp = curF > 0 ? cStats.maxHp / curF : U4_BALANCE.constructBaseHp * mults.hpMult * curStance.defMult;
  const pct1 = curF > 0 ? ((nxt1F / curF - 1) * 100).toFixed(1) : '∞';
  const deployDesc = `Deploys Citadel Constructs. Quadratic squad synergy: n × (1 + ${synPer} × n).`;
  setTip(
    $('btn-build-construct'),
    'Deploy Citadel Construct (+1)',
    deployDesc,
    `Squad: ${curN} → ${curN + 1} · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFAtk * nxt1F)} (+${pct1}%) · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFHp * nxt1F)} (+${pct1}%) · Cost: ${fmt(state, cCost)} Aether`
  );

  const maxInfo = calcMaxAffordable(u4.aether, curN, Infinity, (n) => U4_BALANCE.constructBaseCostAether * Math.pow(U4_BALANCE.constructCostScale, n), 50);
  const nxtMF = sqFactor(curN + maxInfo.count);
  setTip(
    $('btn-build-construct-max'),
    'Deploy Max Citadel Constructs',
    deployDesc,
    maxInfo.count > 0
      ? `Squad: ${curN} → ${curN + maxInfo.count} (+${maxInfo.count}) · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFAtk * nxtMF)} · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFHp * nxtMF)} · Total: ${fmt(state, maxInfo.total)} Aether`
      : `Need ${fmt(state, cCost)} Aether for next Construct (Have: ${fmt(state, u4.aether)})`
  );

  // 10 Linear Axiom Armaments
  $('u4-arm-dust-badge').textContent = `${fmt(state, u4.dust, 0)} Dust`;
  const hasAutoArm = (u4.perks?.auto_armaments_u4 || 0) > 0;
  const autoArmBar = $('u4-auto-arm-bar');
  if (autoArmBar) {
    autoArmBar.classList.toggle('hidden', !hasAutoArm);
    if (hasAutoArm && !u4Dom.autoArmBuilt) {
      const host = $('u4-auto-arm-btns');
      host.innerHTML = '';
      u4Dom.autoArmNodes = {};
      for (const m of Object.values(U4_AUTO_ARMAMENT_MODES)) {
        const btn = document.createElement('button');
        btn.className = 'chip';
        btn.dataset.u4ArmMode = m.id;
        btn.textContent = m.label;
        setTip(btn, `Auto-Armament Priority: ${m.label}`, `Automatically upgrades Axiom Armaments in ${m.label} order.`);
        host.appendChild(btn);
        u4Dom.autoArmNodes[m.id] = btn;
      }
      u4Dom.autoArmBuilt = true;
    }
    if (hasAutoArm) {
      for (const m of Object.values(U4_AUTO_ARMAMENT_MODES)) {
        u4Dom.autoArmNodes[m.id]?.classList.toggle('active', (u4.autoArmamentMode || 'balanced') === m.id);
      }
    }
  }

  if (!u4Dom.armamentsBuilt) {
    const host = $('u4-armaments-list');
    host.innerHTML = '';
    u4Dom.armamentNodes = {};
    for (const arm of U4_ARMAMENTS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4><span style="color:${arm.color}">${arm.symbol}</span> ${arm.name} <span class="muted arm-lvl">Lv.0/${arm.maxLevel}</span></h4>
          <p class="muted">${arm.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-shard-upgrade" data-u4-arm="${arm.id}"></button>
          <button class="btn-max-sm" data-u4-arm-max="${arm.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u4Dom.armamentNodes[arm.id] = {
        row,
        lvl: row.querySelector('.arm-lvl'),
        btn: row.querySelector('[data-u4-arm]'),
        btnMax: row.querySelector('[data-u4-arm-max]'),
      };
    }
    u4Dom.armamentsBuilt = true;
  }

  const unarmed = u4.challenges?.active === 'c_iron_axiom';
  let anyArmAff = false;
  for (const arm of U4_ARMAMENTS) {
    const refs = u4Dom.armamentNodes[arm.id];
    const lv = u4.armaments[arm.id] || 0;
    const maxed = lv >= arm.maxLevel;
    const cost = getU4ArmamentCost(state, arm.id);
    const canBuy = !unarmed && !maxed && u4.aether >= cost.aether && u4.dust >= cost.dust;
    if (canBuy) anyArmAff = true;
    const maxCnt = unarmed || maxed ? 0 : calcMaxU4Armament(state, arm.id);
    refs.lvl.textContent = `Lv.${lv}/${arm.maxLevel}`;
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = unarmed ? 'DISABLED' : maxed ? 'MAXED' : `${fmt(state, cost.aether)} A · ${fmt(state, cost.dust, 0)} D`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = maxCnt <= 0;
    refs.btnMax.textContent = maxCnt > 0 ? `Max (+${maxCnt})` : 'Max';

    // Exact linear Rule 5 Now -> Next hover formula
    const nxt = maxed ? lv : lv + 1;
    let formula = '';
    if (arm.stat === 'mit') {
      formula = `Mitigation: ${(lv * arm.perLv * 100).toFixed(1)}% → ${(nxt * arm.perLv * 100).toFixed(1)}% (cap ${(arm.maxLevel * arm.perLv * 100).toFixed(0)}%)`;
    } else if (arm.stat === 'ward') {
      formula = `Reflect/Drain Ward: −${(lv * arm.perLv * 100).toFixed(0)}% → −${(nxt * arm.perLv * 100).toFixed(0)}% (cap −${(arm.maxLevel * arm.perLv * 100).toFixed(0)}%)`;
    } else if (arm.stat === 'spd') {
      formula = `Attack Speed Bonus: +${(lv * arm.perLv).toFixed(2)}/s → +${(nxt * arm.perLv).toFixed(2)}/s (hard cap ${U4_BALANCE.attackSpeedCap.toFixed(2)}/s)`;
    } else if (arm.stat === 'crit') {
      formula = `Crit: ${Math.min(60, lv * 2)}% (${(1.8 + lv * 0.05).toFixed(2)}×) → ${Math.min(60, nxt * 2)}% (${(1.8 + nxt * 0.05).toFixed(2)}×)`;
    } else if (arm.stat === 'atk' || arm.stat === 'hp') {
      const armEff = (mults.manifold?.armamentMult || 1) * (1 + (u4.perks?.armament_craft || 0) * 0.20);
      const effPerLv = arm.perLv * armEff;
      formula = `Multiplier: ${(1 + lv * effPerLv).toFixed(2)}× → ${(1 + nxt * effPerLv).toFixed(2)}× (+${(effPerLv * 100).toFixed(1)}%/lv${armEff > 1.001 ? ` · ${armEff.toFixed(2)}× Arm Eff` : ''})`;
    } else {
      formula = `Multiplier: ${(1 + lv * arm.perLv).toFixed(2)}× → ${(1 + nxt * arm.perLv).toFixed(2)}× (+${Math.round(arm.perLv * 100)}%/lv)`;
    }
    const costLine = maxed ? 'MAXED' : `Cost: ${fmt(state, cost.aether)} Aether + ${fmt(state, cost.dust, 0)} Dust`;
    setTip(refs.row, `${arm.name} (Lv.${lv}/${arm.maxLevel})`, arm.desc, `${formula} · ${costLine}`);
  }
  const armBuyAllBtn = $('btn-u4-arm-buy-all');
  if (armBuyAllBtn) armBuyAllBtn.disabled = !anyArmAff;

  // Overkill Ceiling (Super-Bosses) & Overkill Cells (Challenges ONLY) + 6 Chassis
  const okMaxZ = getU4OverkillMaxZone(u4);
  const okCells = getU4OverkillCells(u4);
  const sbCount = Object.values(u4.superBossesCleared || {}).filter(Boolean).length;
  const okPct = Math.min(50, sbCount * 5);
  const okEl = $('u4-overkill-readout');
  if (okEl) {
    okEl.textContent = `Overkill: ${okCells}/5 cells (Challenges) · Zone Ceiling: Z${okMaxZ} (≤ 50% Best Zone)`;
    setTip(
      okEl,
      'Citadel Overkill Ceiling & Cells',
      'Overkill only triggers on zones up to your Overkill Ceiling and spills strictly within the current zone. Each unique Named Super-Boss defeated raises the ceiling by +5% of your Best Zone (capped at 50% at 10 Super-Bosses). Overkill Cells (+1 each, max 5) are earned solely from Citadel Trials.',
      `Ceiling = floor(min(50%, 5% × ${sbCount} SB = ${okPct}%) × Z${u4.rift.maxZoneAll || 1}) = Z${okMaxZ} · Cells: ${okCells}/5`
    );
  }
  const chTier = u4.chassisTier || 1;
  const nextCh = U4_CHASSIS.find((c) => c.tier === chTier + 1);
  const chLocked = u4.challenges?.active === 'c_apex_citadel';
  const upChBtn = $('btn-u4-upgrade-chassis');
  if (upChBtn) {
    if (!nextCh) {
      upChBtn.disabled = true;
      upChBtn.textContent = 'Max Chassis (Mk.VI)';
      setTip(upChBtn, 'Construct Chassis Maxed', 'Your Citadel Constructs are running the Mk.VI Crown Sovereign frame.');
    } else if (chLocked) {
      upChBtn.disabled = true;
      upChBtn.textContent = 'DISABLED (Apex Trial)';
      setTip(upChBtn, `${nextCh.name} — Disabled`, 'Chassis is locked to Mk.I during Trial of the Apex Citadel.', `Requires Z${nextCh.unlockZone} · Cost: ${fmt(state, nextCh.costAether)} Aether`);
    } else {
      const canCh = (u4.rift.maxZoneAll || 1) >= nextCh.unlockZone && u4.aether >= nextCh.costAether;
      const curCh = U4_CHASSIS.find((c) => c.tier === chTier) || U4_CHASSIS[0];
      upChBtn.disabled = !canCh;
      upChBtn.textContent = `Evolve ${nextCh.name.split(' ')[0]} (${fmt(state, nextCh.costAether)} Aether)`;
      setTip(
        upChBtn,
        `Evolve Chassis → ${nextCh.name}`,
        nextCh.desc,
        `ATK/HP: ${curCh.atkMult.toFixed(1)}× → ${nextCh.atkMult.toFixed(1)}× · Shards: ${curCh.shardMult.toFixed(2)}× → ${nextCh.shardMult.toFixed(2)}× · Requires Z${nextCh.unlockZone} · Cost: ${fmt(state, nextCh.costAether)} Aether`
      );
    }
  }

  if (!u4Dom.chassisBuilt) {
    const host = $('u4-chassis-list');
    host.innerHTML = '';
    u4Dom.chassisNodes = {};
    for (const ch of U4_CHASSIS) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div><strong>${ch.name}</strong><p class="muted">${ch.desc}</p></div><span class="badge ch-badge"></span>`;
      host.appendChild(row);
      u4Dom.chassisNodes[ch.tier] = { row, badge: row.querySelector('.ch-badge') };
    }
    u4Dom.chassisBuilt = true;
  }
  for (const ch of U4_CHASSIS) {
    const refs = u4Dom.chassisNodes[ch.tier];
    const active = chTier >= ch.tier;
    refs.row.classList.toggle('unlocked', active);
    refs.badge.className = `badge ${active ? '' : 'amber'}`;
    refs.badge.textContent = active ? 'ACTIVE' : `Z${ch.unlockZone} · ${fmt(state, ch.costAether)} Aether`;
    setTip(
      refs.row,
      ch.name,
      ch.desc,
      active ? 'Currently Active' : `Unlock: Citadel Zone ${ch.unlockZone} · Cost: ${fmt(state, ch.costAether)} Aether`
    );
  }
}

export function renderU4Warden(state) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const w = u4.warden;
  const reqXp = getU4WardenXpRequired(w.level);
  const bossXp = getU4WardenBossXp(state, u4.rift.zone, mults);
  const pct = Math.min(100, (w.xp / Math.max(1, reqXp)) * 100);

  $('u4-warden-lvl-badge').textContent = `Lv.${w.level}`;
  $('u4-warden-power-badge').textContent = `${fmt(state, mults.warden.base ?? 1, 2)}× Warden Power`;
  setTip(
    $('u4-warden-power-badge'),
    `Axiom Warden Power (Lv.${w.level})`,
    `Permanent multiplier to Forge, Construct ATK & HP: 1 + 0.30 × level.`,
    `Now: ${(1 + w.level * 0.30).toFixed(2)}× → Lv.${w.level + 1}: ${(1 + (w.level + 1) * 0.30).toFixed(2)}×`
  );
  $('u4-warden-boss-xp').textContent = u4.rift.bossClearedZonesRun?.[u4.rift.zone]
    ? `Zone ${u4.rift.zone} Boss XP: Claimed this run`
    : `Zone ${u4.rift.zone} Boss XP: +${fmt(state, bossXp, 0)}`;
  $('u4-warden-xp-text').textContent = `${fmt(state, w.xp, 0)} / ${fmt(state, reqXp, 0)} XP (${pct.toFixed(1)}%)`;
  $('u4-warden-xp-bar').style.width = `${pct.toFixed(1)}%`;
  $('u4-warden-total-xp').textContent = `Total XP: ${fmt(state, w.totalXp, 0)}`;

  const curDisc = U4_WARDEN_DISCIPLINES.find((d) => d.id === w.discipline) || U4_WARDEN_DISCIPLINES[0];
  $('u4-warden-disc-badge').textContent = curDisc.name;

  if (!u4Dom.wardenDiscBuilt) {
    const host = $('u4-warden-disc-grid');
    host.innerHTML = '';
    u4Dom.wardenDiscNodes = {};
    for (const d of U4_WARDEN_DISCIPLINES) {
      const btn = document.createElement('button');
      btn.className = 'chip u2-aura-btn';
      btn.dataset.u4WardenDisc = d.id;
      btn.innerHTML = `<span class="u2-aura-name">${d.name}</span><span class="u2-aura-sub">${d.desc}</span>`;
      setTip(btn, `Axiom Warden Discipline: ${d.name}`, d.desc);
      host.appendChild(btn);
      u4Dom.wardenDiscNodes[d.id] = btn;
    }
    u4Dom.wardenDiscBuilt = true;
  }
  for (const d of U4_WARDEN_DISCIPLINES) {
    u4Dom.wardenDiscNodes[d.id]?.classList.toggle('active', w.discipline === d.id);
  }

  if (!u4Dom.wardenTraitsBuilt) {
    const host = $('u4-warden-traits-list');
    host.innerHTML = '';
    u4Dom.wardenTraitNodes = {};
    for (const tr of U4_WARDEN_TRAITS) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div><strong>Lv.${tr.level} — ${tr.title}</strong><p class="muted">${tr.desc}</p></div><span class="badge ms-badge"></span>`;
      host.appendChild(row);
      u4Dom.wardenTraitNodes[tr.level] = { row, badge: row.querySelector('.ms-badge') };
    }
    u4Dom.wardenTraitsBuilt = true;
  }
  for (const tr of U4_WARDEN_TRAITS) {
    const refs = u4Dom.wardenTraitNodes[tr.level];
    const unl = w.level >= tr.level;
    refs.row.classList.toggle('unlocked', unl);
    refs.badge.className = `badge ${unl ? '' : 'amber'}`;
    refs.badge.textContent = unl ? 'ACTIVE' : `Lv.${tr.level}`;
  }
}

export function invalidateU4GridSynergy() {
  u4Dom.lastSynergySig = '';
}

function renderU4GridTraces(state, g, dim, hoveredCell) {
  const svgEl = $('grid-synergy-svg');
  const wrapEl = $('resonance-grid-wrap');
  if (!svgEl || !wrapEl) return;
  const gridTraces = state.settings?.gridTraces === 'off' ? 'off' : state.settings?.gridTraces === 'hover' ? 'hover' : 'subtle';
  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

  const rawLinks = Array.isArray(g.links) ? g.links : [];
  const beams = rawLinks.map((l) => ({ from: l.from, to: l.to, kind: l.type || 'amp' }));

  const effHover = hoveredCell !== null && hoveredCell >= 0 && hoveredCell < dim * dim && state.u4.grid.cells[hoveredCell] ? hoveredCell : null;
  const sig = `u4|${dim}|${effHover}|${gridTraces}|${Math.round(wrapRect.width)}x${Math.round(wrapRect.height)}|${beams.map((b) => `${b.kind}:${b.from}>${b.to}`).join(',')}`;
  if (sig === u4Dom.lastSynergySig) return;
  u4Dom.lastSynergySig = sig;

  if (gridTraces === 'off' || (gridTraces === 'hover' && effHover === null)) {
    svgEl.innerHTML = '';
    return;
  }

  const COLORS = {
    amp: '#14b8a6',
    knight: '#c084fc',
    diag: '#f472b6',
    invert: '#f43f5e',
    parity: '#fbbf24',
    row: '#34d399',
  };

  const centers = u4Dom.gridCells.map((c) => {
    const r = c.btn.getBoundingClientRect();
    return { x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2, w: r.width };
  });
  const inset = Math.max(10, (centers[0]?.w || 50) * 0.25);

  const defs = `<defs>${Object.entries(COLORS)
    .map(([k, col]) => `<marker id="u4-arrow-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${col}" /></marker>`)
    .join('')}</defs>`;

  const linesHtml = beams
    .filter((b) => effHover === null || b.from === effHover || b.to === effHover)
    .map((b) => {
      const a = centers[b.from];
      const c = centers[b.to];
      if (!a || !c) return '';
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return '';
      const ux = dx / dist;
      const uy = dy / dist;
      const col = COLORS[b.kind] || COLORS.amp;
      const markerKey = COLORS[b.kind] ? b.kind : 'amp';
      const active = effHover !== null && (b.from === effHover || b.to === effHover);
      return `<line class="synergy-beam beam-${markerKey} ${active ? 'active' : 'subtle'}" x1="${(a.x + ux * inset).toFixed(1)}" y1="${(a.y + uy * inset).toFixed(1)}" x2="${(c.x - ux * inset).toFixed(1)}" y2="${(c.y - uy * inset).toFixed(1)}" stroke="${col}" stroke-width="${active ? 2.4 : 1.5}" marker-end="url(#u4-arrow-${markerKey})" />`;
    })
    .join('');

  svgEl.setAttribute('viewBox', `0 0 ${wrapRect.width.toFixed(1)} ${wrapRect.height.toFixed(1)}`);
  svgEl.innerHTML = defs + linesHtml;
}

export function renderU4Grid(state, selectedNodeId = null, hoveredCell = null) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const g = mults.grid;
  const dim = g.dim;

  $('grid-parallel-badge')?.classList.add('hidden');
  $('grid-parallel-3-badge')?.classList.add('hidden');
  $('loadout-bar')?.classList.add('hidden');
  $('u3-thermal-gauge')?.classList.remove('hidden');
  $('u3-loadout-bar')?.classList.remove('hidden');

  const gridTraces = state.settings?.gridTraces === 'off' ? 'off' : state.settings?.gridTraces === 'hover' ? 'hover' : 'subtle';
  const tracesBtn = $('btn-grid-traces');
  if (tracesBtn) {
    tracesBtn.textContent = gridTraces === 'subtle' ? 'Traces: Subtle' : gridTraces === 'hover' ? 'Traces: Hover' : 'Traces: Off';
    tracesBtn.classList.toggle('active', gridTraces === 'subtle');
  }

  const legendEl = $('grid-synergy-legend');
  if (legendEl && legendEl.dataset.mode !== 'u4') {
    legendEl.dataset.mode = 'u4';
    legendEl.innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:#14b8a6"></span>⚓ Anchor</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#c084fc"></span>♞ Knight</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#f472b6"></span>✕ Diag</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#f43f5e"></span>⇄ Invert</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#fbbf24"></span>▦ Parity</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#34d399"></span>☰ Row</span>
    `;
  }

  $('grid-title').textContent = `${dim}×${dim} Axiom Circuit`;
  const palSub = $('grid-palette-sub');
  if (palSub) palSub.textContent = 'Defeat Citadel Zone Bosses to discover new Nodes. Expand from 4×4 to 5×5, 6×6 & 7×7 via Axiom Perks!';
  const clrGridBtn = $('btn-grid-clear');
  if (clrGridBtn) clrGridBtn.disabled = !u4.grid.cells.slice(0, dim * dim).some(Boolean);
  $('grid-anomaly-label').textContent =
    '3-Regime Thermal Circuit: Cryo (≤ −4) = Farm · Temperate (H = 0) = Best Shard Harvest · Pyro (≥ +4) = Push Combat!';

  // Symmetric Thermal Gauge (0 Heat dead-center at 50.0%)
  const regime = g.regime || g.thermalRegime || 'temperate';
  const clampedHeat = Math.max(U4_BALANCE.thermalMin, Math.min(U4_BALANCE.thermalMax, g.netHeat));
  const tBadge = $('grid-thermal-badge');
  tBadge.className = `badge ${g.isMeltdown ? 'rose' : regime === 'cryo' ? '' : regime === 'pyro' ? 'amber' : 'purple'}`;
  tBadge.textContent = `Net Heat: ${g.netHeat >= 0 ? '+' : ''}${g.netHeat} (Meltdown >= +${g.meltdownLimit})`;

  const halfSpan = Math.max(Math.abs(U4_BALANCE.thermalMin), g.meltdownLimit + 2);
  const normPct = Math.max(0, Math.min(100, ((g.netHeat + halfSpan) / (2 * halfSpan)) * 100));
  const zeroPct = 50;
  const marker = $('u3-tg-marker');
  const fill = $('u3-tg-fill');
  if (marker) marker.style.left = `${normPct.toFixed(1)}%`;
  if (fill) {
    fill.style.left = `${Math.min(zeroPct, normPct).toFixed(1)}%`;
    fill.style.width = `${Math.abs(normPct - zeroPct).toFixed(1)}%`;
    fill.style.background = g.isMeltdown
      ? '#f43f5e'
      : regime === 'cryo'
        ? 'linear-gradient(90deg, #0ea5e9, #38bdf8)'
        : regime === 'pyro'
          ? 'linear-gradient(90deg, #f59e0b, #f97316)'
          : 'linear-gradient(90deg, #10b981, #34d399)';
  }
  $('u3-tg-status').textContent = g.isMeltdown
    ? `⚠ MELTDOWN (+${g.netHeat} Heat)`
    : g.netHeat === 0
      ? `⚖ Temperate Harvest (0 Heat)`
      : regime === 'cryo'
        ? `❄ Cryo Farm (${g.netHeat} Heat)`
        : regime === 'pyro'
          ? `🔥 Pyro Push (+${g.netHeat} Heat)`
          : g.netHeat > 0
            ? `🔥 Mild Pyro (+${g.netHeat} Heat)`
            : `❄ Mild Cryo (${g.netHeat} Heat)`;

  $('u3-tg-effects').textContent = g.isMeltdown
    ? `Penalty: ${U4_BALANCE.meltdownPenalty}× Forge, ATK, HP, Dust, Shards & Row Caches! Add Cryo Siphons or Thermal Inverters.`
    : clampedHeat > 0
      ? `Pyro Push (+${clampedHeat}${g.netHeat > U4_BALANCE.thermalMax ? `, capped at +${U4_BALANCE.thermalMax}` : ''}): +${Math.round(clampedHeat * 5)}% ATK · +${(clampedHeat * 2.5).toFixed(1)}% Forge`
      : clampedHeat < 0
        ? `Cryo Farm (${clampedHeat}): +${Math.round(-clampedHeat * 5)}% Dust · +${Math.round(-clampedHeat * 3)}% Forge · +${Math.round(-clampedHeat * 2)}% HP`
        : `Temperate Harvest (0 Heat): +50% Axiom Shards · +25% Row-Clear Caches`;

  setTip(
    $('u3-thermal-gauge'),
    '3-Regime Axiom Thermal Polarity',
    'Cryo (H < 0, up to −18) boosts Dust, Forge & HP. Exact Temperate (H = 0) grants +50% Axiom Shards & +25% Row-Clear Caches. Pyro (H > 0, capped at +18) boosts ATK & Forge.',
    `Net Heat: ${g.netHeat >= 0 ? '+' : ''}${g.netHeat} · Meltdown at >= +${g.meltdownLimit} (${U4_BALANCE.meltdownPenalty}× all Circuit outputs)`
  );

  // Loadout buttons (shared #u3-loadout-bar with Push/Farm/Harvest)
  for (const name of ['push', 'farm', 'harvest']) {
    const btn = document.querySelector(`[data-u3-loadout-load="${name}"]`);
    if (btn) btn.classList.toggle('active', u4.grid.activeLoadout === name);
  }
  const harvSaveBtn = document.querySelector('[data-u3-loadout-save="harvest"]');
  if (harvSaveBtn) harvSaveBtn.title = 'Save current circuit to Shard Harvest';
  const copyBpBtn = $('btn-u3-grid-copy-bp');
  if (copyBpBtn) copyBpBtn.title = 'Copy current circuit as an AFG4 blueprint';
  const impBpBtn = $('btn-u3-grid-paste-bp');
  if (impBpBtn) impBpBtn.title = 'Paste an AFG4 circuit blueprint';
  const autoLoadBar = $('u3-auto-loadout-bar');
  const hasAutoLoad = (u4.perks?.auto_loadout_u4 || 0) > 0;
  if (autoLoadBar) {
    autoLoadBar.classList.toggle('hidden', !hasAutoLoad);
    if (hasAutoLoad) {
      const al = u4.grid.autoLoadout || { enabled: false, farmUntilZone: 0, harvestAtZone: 0 };
      const tBtn = $('btn-u3-auto-loadout-toggle');
      tBtn.classList.toggle('active', Boolean(al.enabled));
      tBtn.textContent = `Auto-Swap: ${al.enabled ? 'ON' : 'OFF'}`;
      const fInp = $('input-u3-farm-until');
      if (fInp && al.farmUntilZone !== u4Dom.lastFarmUntilSynced) {
        u4Dom.lastFarmUntilSynced = al.farmUntilZone;
        if (document.activeElement !== fInp) fInp.value = String(al.farmUntilZone || 0);
      }
      const hInp = $('input-u3-harvest-at');
      if (hInp && al.harvestAtZone !== u4Dom.lastHarvestAtSynced) {
        u4Dom.lastHarvestAtSynced = al.harvestAtZone;
        if (document.activeElement !== hInp) hInp.value = String(al.harvestAtZone || 0);
      }
    }
  }

  // Unified Shared Grid Board (`gridShared.mjs`)
  const gridEl = $('resonance-grid');
  if (u4Dom.gridDim !== dim) {
    u4Dom.gridDim = dim;
    u4Dom.gridCells = buildResonanceGridBoard(gridEl, dim);
    u4Dom.lastSynergySig = '';
  }

  for (let i = 0; i < dim * dim; i++) {
    const nid = u4.grid.cells[i];
    const node = nid ? U4_GRID_NODES[nid] : null;
    const refs = u4Dom.gridCells[i];
    const pwr = g.cellMults?.[i] || 0;
    const effHeat = node ? (g.cellHeats?.[i] ?? node.heat ?? 0) : null;
    refs.btn.classList.toggle('filled', Boolean(node));
    refs.btn.draggable = Boolean(node);
    refs.btn.style.borderColor = node ? node.color : '';
    if (node) {
      const sym = node.symbol || node.short || '?';
      renderCellHeat(refs.heat, effHeat);
      refs.power.textContent = pwr > 0 ? `×${(pwr + 1e-9).toFixed(1)}` : '';
      refs.sym.textContent = sym;
      refs.sym.style.color = node.color;
      refs.name.textContent = node.name.split(' ')[0];
      setTip(
        refs.btn,
        `${sym} ${node.name} (Slot #${i + 1})`,
        `${node.desc} Right-click to clear.`,
        `Effective Heat: ${effHeat >= 0 ? `+${effHeat}` : effHeat} · Power: ×${pwr.toFixed(2)}`
      );
    } else {
      renderCellHeat(refs.heat, null);
      refs.power.textContent = '';
      refs.sym.textContent = '';
      refs.sym.style.color = '';
      refs.name.textContent = selectedNodeId ? '+ Place' : 'Empty';
      setTip(refs.btn, `Empty Axiom Slot #${i + 1}`, 'Select or drag an Axiom Circuit Node here.');
    }
  }

  renderU4GridTraces(state, g, dim, hoveredCell);

  // Unified Persistent .stat-box Summary (reflects live amplified Circuit multipliers)
  const gForgeEff = mults.breakdown?.forge?.[0]?.value ?? g.forgeMult;
  const gAtkEff = mults.breakdown?.atk?.[0]?.value ?? g.atkMult;
  const gHpEff = mults.breakdown?.hp?.[0]?.value ?? g.hpMult;
  const gDustEff = mults.breakdown?.dust?.[0]?.value ?? g.dustMult;
  const gShardEff = mults.breakdown?.shards?.[0]?.value ?? g.shardMult;
  const gRowEff = mults.breakdown?.rowReward?.[0]?.value ?? g.rowRewardMult;
  renderGridSummaryBoxes($('grid-summary'), [
    { key: 'u4-forge', label: 'Axiom Forge', value: `${fmt(state, gForgeEff, 2)}×`, color: 'var(--cyan)' },
    { key: 'u4-combat', label: 'Construct ATK / HP', value: `${fmt(state, gAtkEff, 2)}× / ${fmt(state, gHpEff, 2)}×`, color: 'var(--amber)' },
    { key: 'u4-dust', label: 'Void Dust', value: `${fmt(state, gDustEff, 2)}×`, color: 'var(--rose)' },
    { key: 'u4-shards', label: 'Axiom Shards', value: `${fmt(state, gShardEff, 2)}×`, color: '#34d399' },
    { key: 'u4-row', label: 'Row-Clear Caches', value: `${fmt(state, gRowEff, 2)}×`, color: '#c084fc' },
    { key: 'u4-heat', label: 'Thermal Regime', value: `${g.netHeat >= 0 ? '+' : ''}${g.netHeat} (${regime.toUpperCase()})` },
  ]);

  // Palette (persistent DOM, progressive disclosure <= 2 locked nodes)
  if (!u4Dom.paletteBuilt) {
    const pal = $('node-palette');
    pal.innerHTML = '';
    u4Dom.paletteNodes = {};
    for (const node of Object.values(U4_GRID_NODES)) {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.dataset.nodeId = node.id;
      btn.draggable = true;
      const sym = node.symbol || node.short || '?';
      btn.innerHTML = `
        <div>
          <div><strong style="color:${node.color}">${sym} ${node.name}</strong> <span class="muted small">[Heat ${node.heat >= 0 ? '+' : ''}${node.heat}]</span></div>
          <div class="muted">${node.desc}</div>
        </div>
        <span class="badge pal-badge"></span>
      `;
      pal.appendChild(btn);
      u4Dom.paletteNodes[node.id] = { btn, badge: btn.querySelector('.pal-badge') };
    }
    u4Dom.paletteBuilt = true;
  }

  const placedCounts = {};
  for (let i = 0; i < dim * dim; i++) {
    const id = u4.grid.cells[i];
    if (id) placedCounts[id] = (placedCounts[id] || 0) + 1;
  }
  const unlockedSet = new Set(u4.grid.unlockedNodes || []);
  let lockedShown = 0;
  for (const node of Object.values(U4_GRID_NODES)) {
    const refs = u4Dom.paletteNodes[node.id];
    const unl = unlockedSet.has(node.id) || (u4.rift.maxZoneAll || 1) >= node.unlockZone;
    if (!unl) {
      if (lockedShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedShown++;
    }
    refs.btn.classList.remove('hidden');
    const placed = placedCounts[node.id] || 0;
    const cap = getU4NodeMaxCopies(node.id);
    refs.btn.classList.toggle('locked', !unl);
    refs.btn.classList.toggle('selected', selectedNodeId === node.id);
    refs.btn.disabled = !unl;
    refs.btn.draggable = unl;
    refs.badge.textContent = unl ? `${placed}/${cap}` : `Z${node.unlockZone}`;
    const sym = node.symbol || node.short || '?';
    setTip(refs.btn, `${sym} ${node.name}`, node.desc, unl ? `Placed: ${placed}/${cap} · Heat: ${node.heat >= 0 ? '+' : ''}${node.heat}` : `Unlocks at Citadel Zone ${node.unlockZone}`);
  }
}

// ============================================================================
// MINIGAME 1: THE FLUX MANIFOLD (13x13 INTERACTIVE SVG PIPE BOARD)
// ============================================================================

const MF_PIPE_META = {
  straight:        { tag: 'N→S 100%',        zone: 1 },
  elbow_ccw:       { tag: 'CCW Bend',        zone: 1 },
  elbow_cw:        { tag: 'CW Bend',         zone: 1 },
  t_split:         { tag: '1→2 Split',       zone: 1 },
  t_merge:         { tag: '2→1 Merge',       zone: 1 },
  cross_split:     { tag: '1→3 Split',       zone: 1 },
  cross_merge:     { tag: '2→2 Mixer',       zone: 1 },
  amp_straight:    { tag: '×1.05 N→S',       zone: 1 },
  prism_elbow:     { tag: '×1.06 CCW Bend',  zone: 1 },
  wall_hugger:     { tag: '×1.18 Side-Mrg',  zone: 8,   unlockLabel: 'Z8' },
  corner_turbine:  { tag: '×1.10 CW / Str',  zone: 12,  unlockLabel: 'Z12' },
  booster_t:       { tag: '×1.15 1→2 T',     zone: 15,  unlockLabel: 'Z15' },
  momentum_tube:   { tag: 'Up to ×1.12',     zone: 18,  unlockLabel: 'Z18' },
  dual_bridge:     { tag: '×1.08 Overpass',  zone: 30,  unlockLabel: 'Z30' },
  open_air_relay:  { tag: '×1.20 1→3 Diag',  zone: 25,  unlockLabel: 'Z25' },
  overdrive_cross: { tag: '×1.22 2→2 Cross', zone: 40,  unlockLabel: 'Z40' },
  merge_condenser: { tag: '×1.25 2→1 T',     zone: 60,  unlockLabel: 'Z60 SB' },
  resonance_node:  { tag: '+6% Adj Aura',    zone: 100, unlockLabel: 'Z100 SB' },
  diagonal_harm:   { tag: '+5% Diag Aura',   zone: 140, unlockLabel: 'Z140 SB' },
};

const MF_PIPES_ORDERED = Object.values(U4_MANIFOLD_PIPES).sort(
  (a, b) => (MF_PIPE_META[a.id]?.zone || 999) - (MF_PIPE_META[b.id]?.zone || 999)
);

function getManifoldFlowColor(flow, def, powered) {
  if (!powered) return '#334155';
  if (flow >= 2.5) return '#f472b6';
  if (flow >= 1.6) return '#fbbf24';
  if (flow >= 1.0) return '#34d399';
  if (flow >= 0.5) return '#2dd4bf';
  return '#38bdf8';
}

function buildManifoldPipeSvg(pipeId, rot, cx, cy, S, { powered = false, flow = 0, isIcon = false } = {}) {
  const normId = normalizeU4PipeId(pipeId);
  const def = normId ? U4_MANIFOLD_PIPES[normId] : null;
  if (!def) return '';
  const half = S / 2;
  const ports = getU4PipePorts(normId, rot);
  const pipeDirs = getU4PipeDirections(normId, rot);
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const out = [];

  const drawOutArrows = (outPortList) => {
    const fillOp = powered || isIcon ? '0.94' : '0.62';
    for (const d of outPortList) {
      const [dx, dy] = dirs[d];
      const px = -dy;
      const py = dx;
      const ax = cx + dx * half * 0.62;
      const ay = cy + dy * half * 0.62;
      const tipX = (ax + dx * 2.5).toFixed(1);
      const tipY = (ay + dy * 2.5).toFixed(1);
      const lwX = (ax - dx * 1.9 + px * 2.5).toFixed(1);
      const lwY = (ay - dy * 1.9 + py * 2.5).toFixed(1);
      const nX = (ax - dx * 0.6).toFixed(1);
      const nY = (ay - dy * 0.6).toFixed(1);
      const rwX = (ax - dx * 1.9 - px * 2.5).toFixed(1);
      const rwY = (ay - dy * 1.9 - py * 2.5).toFixed(1);
      out.push(`<polygon points="${tipX},${tipY} ${lwX},${lwY} ${nX},${nY} ${rwX},${rwY}" fill="#f8fafc" fill-opacity="${fillOp}" stroke="#020617" stroke-width="0.85" stroke-linejoin="round" />`);
    }
  };

  // Aura tiles (no flow, radiant faceted crystal + directional pips)
  if (def.cat === 'aura') {
    const isDiag = pipeId === 'diagonal_harm';
    const col = def.color;
    out.push(`<circle cx="${cx}" cy="${cy}" r="${(half * 0.78).toFixed(1)}" fill="${col}" fill-opacity="0.10" stroke="${col}" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.85" />`);
    out.push(`<circle cx="${cx}" cy="${cy}" r="${(half * 0.44).toFixed(1)}" fill="#0f172a" stroke="#475569" stroke-width="1.2" />`);
    const rOuter = half * 0.34;
    if (isDiag) {
      const d = rOuter * 0.75;
      out.push(`<polygon points="${cx - d},${cy - d} ${cx + d},${cy - d} ${cx + d},${cy + d} ${cx - d},${cy + d}" fill="${col}" stroke="#fdf4ff" stroke-width="0.7" />`);
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        out.push(`<circle cx="${(cx + dx * half * 0.62).toFixed(1)}" cy="${(cy + dy * half * 0.62).toFixed(1)}" r="1.4" fill="${col}" />`);
      }
    } else {
      out.push(`<polygon points="${cx},${cy - rOuter} ${cx + rOuter},${cy} ${cx},${cy + rOuter} ${cx - rOuter},${cy}" fill="${col}" stroke="#f5f3ff" stroke-width="0.7" />`);
      for (const [dx, dy] of dirs) {
        out.push(`<circle cx="${(cx + dx * half * 0.65).toFixed(1)}" cy="${(cy + dy * half * 0.65).toFixed(1)}" r="1.4" fill="${col}" />`);
      }
    }
    return out.join('');
  }

  const coreCol = isIcon
    ? (def.cat === 'routing' ? '#64748b' : def.color)
    : getManifoldFlowColor(flow, def, powered);
  const coreW = isIcon
    ? 3.6
    : (powered ? Math.min(5.2, 2.8 + Math.log10(1 + flow) * 2.0) : 2.8);

  // Dual-Bridge Overpass: distinct underpass (N-S) + elevated bridge arch (E-W)
  if (def.cat === 'bridge') {
    // Underpass N-S
    out.push(`<line x1="${cx}" y1="${cy - half}" x2="${cx}" y2="${cy + half}" stroke="#0f172a" stroke-width="9.2" stroke-linecap="butt" />`);
    out.push(`<line x1="${cx}" y1="${cy - half}" x2="${cx}" y2="${cy + half}" stroke="#475569" stroke-width="6.8" stroke-linecap="butt" />`);
    out.push(`<line x1="${cx}" y1="${cy - half}" x2="${cx}" y2="${cy + half}" stroke="${coreCol}" stroke-width="${coreW.toFixed(1)}" stroke-linecap="butt" opacity="${powered || isIcon ? '0.92' : '0.45'}" />`);
    // Shadow gap + Elevated Overpass E-W
    out.push(`<line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="#020617" stroke-width="11.2" stroke-linecap="butt" />`);
    out.push(`<line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="#64748b" stroke-width="7.4" stroke-linecap="butt" />`);
    out.push(`<line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="${coreCol}" stroke-width="${coreW.toFixed(1)}" stroke-linecap="butt" opacity="${powered || isIcon ? '0.98' : '0.55'}" />`);
    if (powered || isIcon) {
      out.push(`<line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="#ccfbf1" stroke-width="1.1" opacity="0.7" />`);
    }
    out.push(`<rect x="${(cx - 3.6).toFixed(1)}" y="${(cy - 3.6).toFixed(1)}" width="7.2" height="7.2" rx="1.6" fill="#0f172a" stroke="${def.color}" stroke-width="1.4" />`);
    drawOutArrows(pipeDirs.outPorts);
    return out.join('');
  }

  // Compute connected port indices
  const openDirs = [];
  for (let d = 0; d < 4; d++) {
    if (ports[d]) openDirs.push(d);
  }

  // Smooth curved path for 90-degree elbows, clean lines for straight/T/cross
  const isElbow = openDirs.length === 2 && ((openDirs[0] + 2) % 4 !== openDirs[1]);
  let geomPath = '';
  let gemX = cx;
  let gemY = cy;
  if (isElbow) {
    const [dx1, dy1] = dirs[openDirs[0]];
    const [dx2, dy2] = dirs[openDirs[1]];
    const p1x = cx + dx1 * half;
    const p1y = cy + dy1 * half;
    const p2x = cx + dx2 * half;
    const p2y = cy + dy2 * half;
    geomPath = `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
    // True quadratic Bezier midpoint (t = 0.5) so gem sits dead-center ON the curved pipe!
    gemX = 0.25 * p1x + 0.5 * cx + 0.25 * p2x;
    gemY = 0.25 * p1y + 0.5 * cy + 0.25 * p2y;
  } else {
    geomPath = openDirs.map((d) => {
      const [dx, dy] = dirs[d];
      return `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${(cx + dx * half).toFixed(1)} ${(cy + dy * half).toFixed(1)}`;
    }).join(' ');
  }

  if (geomPath) {
    // Layer 1: Dark metallic outer casing + steel rim
    out.push(`<path d="${geomPath}" fill="none" stroke="#0f172a" stroke-width="9.4" stroke-linecap="butt" stroke-linejoin="round" />`);
    out.push(`<path d="${geomPath}" fill="none" stroke="#475569" stroke-width="7.0" stroke-linecap="butt" stroke-linejoin="round" />`);
    // Layer 2: Inner luminous Aether core
    out.push(`<path d="${geomPath}" fill="none" stroke="${coreCol}" stroke-width="${coreW.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="${powered || isIcon ? '0.95' : '0.45'}" />`);
    if (powered) {
      const specCol = flow >= 9.0 ? '#fdf4ff' : '#e0f2fe';
      out.push(`<path d="${geomPath}" fill="none" stroke="${specCol}" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round" opacity="0.7" />`);
    }
  }

  // Layer 3: Category-coded center collar / gem badge (placed at true Bezier midpoint for bends!)
  const gx = gemX.toFixed(1);
  const gy = gemY.toFixed(1);
  if (def.cat === 'multiplier') {
    out.push(`<circle cx="${gx}" cy="${gy}" r="4.3" fill="#0f172a" stroke="${def.color}" stroke-width="1.6" />`);
    out.push(`<circle cx="${gx}" cy="${gy}" r="1.7" fill="${powered || isIcon ? '#e0f2fe' : def.color}" />`);
  } else if (def.cat === 'conditional') {
    const r = 4.4;
    out.push(`<polygon points="${gx},${(gemY - r).toFixed(1)} ${(gemX + r).toFixed(1)},${gy} ${gx},${(gemY + r).toFixed(1)} ${(gemX - r).toFixed(1)},${gy}" fill="${def.color}" stroke="#0f172a" stroke-width="1.3" />`);
    out.push(`<circle cx="${gx}" cy="${gy}" r="1.35" fill="#fef3c7" opacity="${powered || isIcon ? '0.95' : '0.55'}" />`);
  } else if (openDirs.length >= 3) {
    // Junction hub collar for T / Cross routing pipes
    out.push(`<circle cx="${gx}" cy="${gy}" r="3.4" fill="#1e293b" stroke="#64748b" stroke-width="1.1" />`);
    if (powered) out.push(`<circle cx="${gx}" cy="${gy}" r="1.5" fill="${coreCol}" />`);
  }

  // Layer 4: Crisp baked-in directional arrowheads on every outPort
  drawOutArrows(pipeDirs.outPorts);

  return out.join('');
}

export function updateManifoldDragGhost(dragState, clientX = null, clientY = null) {
  let ghost = document.getElementById('u4-mf-drag-ghost');
  if (!dragState?.moved) {
    if (ghost) ghost.classList.add('hidden');
    return;
  }
  if (!ghost) {
    ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ghost.id = 'u4-mf-drag-ghost';
    ghost.setAttribute('class', 'u4-mf-drag-ghost');
    ghost.setAttribute('viewBox', '0 0 30 30');
    ghost.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ghost);
  }
  ghost.classList.remove('hidden');
  if (clientX !== null && clientY !== null) {
    ghost.style.left = `${clientX}px`;
    ghost.style.top = `${clientY}px`;
  }
  const normRot = ((dragState.rot % 4) + 4) % 4;
  const sig = `${dragState.pipeId}:${normRot}`;
  if (ghost.dataset.sig !== sig) {
    ghost.dataset.sig = sig;
    ghost.innerHTML = buildManifoldPipeSvg(dragState.pipeId, normRot, 15, 15, 30, { powered: true, flow: 1.8, isIcon: true });
  }
}

export function renderU4Manifold(state, selectedPipeId = 'straight', pipeRot = 0, dragState = null) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const ev = mults.manifold;
  const rad = ev.radius;
  const inv = getU4ManifoldInventory(u4);
  const used = getU4ManifoldUsedCounts(u4);
  const isDragging = Boolean(dragState?.moved);
  const activePipeId = isDragging ? dragState.pipeId : selectedPipeId;
  const activeRot = isDragging ? dragState.rot : pipeRot;
  const normRot = ((activeRot % 4) + 4) % 4;

  const nextRing = U4_MANIFOLD_RINGS.find((r) => r.radius > rad);
  $('u4-manifold-ring-badge').textContent = `${ev.dim}×${ev.dim} Ring (r=${rad})`;
  $('u4-manifold-total-badge').textContent = `+${Math.round(ev.totalSinkBonusSum * 100)}% Sink Total`;
  $('u4-manifold-sub').textContent = nextRing
    ? `Route South flow from Source (6,6) into (7,6) and split out to fixed Sinks. Zero pipe levelling — next Ring (${nextRing.dim}×${nextRing.dim}) unlocks by defeating the Zone ${nextRing.unlockZone} Super-Boss.`
    : `Full 13×13 Manifold unlocked! Split & merge from the single South Source trunk across all 10 Sinks.`;
  $('u4-manifold-rot-label').textContent = `Rot: ${normRot * 90}° (R)`;

  // Active Selected Pipe Preview (40x40 live rotated SVG + name/tag/stock)
  const prevPipe = U4_MANIFOLD_PIPES[activePipeId] || U4_MANIFOLD_PIPES.straight;
  const prevMeta = MF_PIPE_META[prevPipe.id] || { tag: '' };
  const prevOwned = inv[prevPipe.id] || 0;
  const prevAvail = Math.max(0, prevOwned - (used[prevPipe.id] || 0));
  const prevSvg = $('u4-manifold-preview-svg');
  const mfPrevSig = `${prevPipe.id}:${normRot}`;
  if (prevSvg && u4Dom.lastManifoldPrevSig !== mfPrevSig) {
    u4Dom.lastManifoldPrevSig = mfPrevSig;
    prevSvg.innerHTML = buildManifoldPipeSvg(prevPipe.id, normRot, 15, 15, 30, { powered: true, flow: 1.8, isIcon: true });
  }
  const mfPrevName = $('u4-manifold-preview-name');
  if (mfPrevName) mfPrevName.textContent = prevPipe.name;
  const mfPrevSub = $('u4-manifold-preview-sub');
  if (mfPrevSub) mfPrevSub.textContent = `${prevMeta.tag} · Rot ${normRot * 90}° (R)`;
  const mfPrevBadge = $('u4-manifold-preview-badge');
  if (mfPrevBadge) mfPrevBadge.textContent = `${prevAvail}/${prevOwned}`;

  // Build 13x13 interactive cell button overlay once
  if (!u4Dom.manifoldBuilt) {
    const gridEl = $('u4-manifold-grid');
    gridEl.innerHTML = '';
    u4Dom.manifoldCells = [];
    for (let r = 0; r < U4_MANIFOLD_SIZE; r++) {
      for (let c = 0; c < U4_MANIFOLD_SIZE; c++) {
        const idx = r * U4_MANIFOLD_SIZE + c;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'u4-mf-cell';
        btn.dataset.mfCell = String(idx);
        btn.innerHTML = `<span class="u4-mf-sink-ico"></span><span class="u4-mf-tag"></span>`;
        gridEl.appendChild(btn);
        u4Dom.manifoldCells.push({
          btn,
          ico: btn.querySelector('.u4-mf-sink-ico'),
          tag: btn.querySelector('.u4-mf-tag'),
        });
      }
    }
    u4Dom.manifoldBuilt = true;
  }

  for (let r = 0; r < U4_MANIFOLD_SIZE; r++) {
    for (let c = 0; c < U4_MANIFOLD_SIZE; c++) {
      const idx = r * U4_MANIFOLD_SIZE + c;
      const refs = u4Dom.manifoldCells[idx];
      const playable = isU4ManifoldCellPlayable(u4, r, c);
      const isSource = r === U4_MANIFOLD_CENTER && c === U4_MANIFOLD_CENTER;
      const isWall = isU4ManifoldWall(r, c);
      const sink = getU4ManifoldSinkAt(r, c);
      const placed = u4.manifold.cells[idx];
      const normPlacedId = normalizeU4PipeId(placed?.id);
      const pipe = normPlacedId ? U4_MANIFOLD_PIPES[normPlacedId] : null;
      const flow = ev.cellFlow[idx] || 0;
      const sInfo = sink ? ev.sinks[sink.id] : null;
      const fillRatio = sInfo?.fillRatio || 0;

      const nonInteractive = !playable || isSource || isWall || Boolean(sink);
      const isLifted = isDragging && dragState.source === 'board' && dragState.origIdx === idx;
      const isDragTarget = isDragging && dragState.hoverIdx === idx;
      const dragTargetValid = isDragTarget && !nonInteractive;
      refs.btn.classList.toggle('mf-locked', !playable);
      refs.btn.classList.toggle('mf-source', isSource);
      refs.btn.classList.toggle('mf-wall', isWall);
      refs.btn.classList.toggle('mf-sink', Boolean(sink));
      refs.btn.classList.toggle('mf-sink-partial', Boolean(sink && playable && fillRatio > 0.005 && fillRatio < 0.999));
      refs.btn.classList.toggle('mf-sink-full', Boolean(sink && playable && fillRatio >= 0.999));
      refs.btn.classList.toggle('mf-filled', Boolean(pipe));
      refs.btn.classList.toggle('mf-powered', flow > 0.001);
      refs.btn.classList.toggle('mf-lifted', Boolean(isLifted));
      refs.btn.classList.toggle('mf-ghost-ok', Boolean(isDragTarget && dragTargetValid));
      refs.btn.classList.toggle('mf-ghost-bad', Boolean(isDragTarget && !dragTargetValid));
      refs.btn.disabled = false;
      if (nonInteractive) refs.btn.setAttribute('aria-disabled', 'true');
      else refs.btn.removeAttribute('aria-disabled');

      if (isSource) {
        refs.ico.textContent = '';
        refs.tag.textContent = '';
        setTip(refs.btn, 'Central Flux Source (6,6)', 'Emits F = 1.0 flow strictly South (Down) into (7,6). All branches must split and amplify from this single trunk!');
      } else if (isWall) {
        refs.ico.textContent = '';
        refs.tag.textContent = '';
        setTip(refs.btn, 'Citadel Wall', 'Impassable stone chokepoint. Adjacent Wall-Hugger T conduits gain 1.18× flow!');
      } else if (sink) {
        refs.ico.textContent = playable ? (sink.icon || '❖') : '';
        refs.tag.textContent = playable ? `${Math.round(fillRatio * 100)}%` : '🔒';
        const col = !playable ? '#64748b' : fillRatio >= 0.999 ? '#6ee7b7' : fillRatio > 0.005 ? '#fde68a' : '#cbd5e1';
        refs.ico.style.color = col;
        refs.tag.style.color = col;
        const sinkBonusLabel = sink.id === 'aegis_sink'
          ? `+${Math.round((ev.aegisMitBonus || 0) * 100)}% Mit / -${((ev.aegisWardBonus || 0) * 100).toFixed(1).replace(/\.0$/, '')}% Ward`
          : `+${Math.round((sInfo?.bonus || 0) * 100)}%`;
        setTip(
          refs.btn,
          `${sink.icon ? `${sink.icon} ` : ''}${sink.name} (${playable ? 'Unlocked' : `Ring r=${sink.ringRadius}`})`,
          sink.desc,
          playable
            ? `Flow: ${(sInfo?.flowIn || 0).toFixed(2)} / ${sink.flowCap.toFixed(1)} → ${sinkBonusLabel}`
            : `Unlocks with ${sink.ringRadius * 2 + 1}×${sink.ringRadius * 2 + 1} Ring`
        );
      } else if (pipe) {
        refs.ico.textContent = '';
        refs.tag.textContent = '';
        refs.tag.style.color = '';
        const fIn = ev.cellFlowIn?.[idx] || 0;
        const pMult = flow > 0.001 ? (ev.cellPipeMult?.[idx] || pipe.baseMult || pipe.mult || 1) : (pipe.baseMult || pipe.mult || 1);
        const aMult = ev.auraMult?.[idx] || 1;
        let condText = '';
        if (pipe.cat === 'conditional') {
          let activeCond = false;
          if (pipe.id === 'wall_hugger') {
            for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
              if (!isU4ManifoldCellPlayable(u4, r + dr, c + dc) || isU4ManifoldWall(r + dr, c + dc)) { activeCond = true; break; }
            }
          } else if (pipe.id === 'open_air_relay') {
            let openCnt = 0;
            for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
              const nr = r + dr, nc = c + dc;
              if (!isU4ManifoldCellPlayable(u4, nr, nc)) continue;
              const ni = nr * U4_MANIFOLD_SIZE + nc;
              if (!(nr === U4_MANIFOLD_CENTER && nc === U4_MANIFOLD_CENTER) && !isU4ManifoldWall(nr, nc) && !getU4ManifoldSinkAt(nr, nc) && !u4.manifold.cells[ni]?.id) openCnt++;
            }
            activeCond = openCnt >= 2;
          } else if (pipe.id === 'merge_condenser') {
            const inEdges = (ev.flowEdges || []).filter((fe) => fe.to === idx).length;
            activeCond = inEdges >= 2;
          } else if (pipe.id === 'corner_turbine') {
            const straightIds = new Set(['straight', 'amp_straight', 'momentum_tube']);
            activeCond = (ev.flowEdges || []).some((fe) => fe.to === idx && straightIds.has(u4.manifold.cells[fe.from]?.id));
          } else if (pipe.id === 'momentum_tube') {
            activeCond = flow > 0.001 && pMult > (pipe.baseMult || 1) + 1e-6;
          }
          const activeMultVal = pipe.id === 'momentum_tube' ? pMult : pipe.mult;
          condText = ` · Condition: ${activeCond ? `ACTIVE (×${activeMultVal.toFixed(2)})` : `Inactive (×${(pipe.baseMult || 1).toFixed(2)})`}`;
        }
        const leakedPorts = ev.cellLeakedPorts?.[idx] || 0;
        const leakedFlow = ev.cellLeaked?.[idx] || 0;
        const leakPct = flow > 0.001 && leakedFlow > 0 ? Math.round((leakedFlow / flow) * 100) : 0;
        const leakText = leakedPorts > 0 && flow > 0.001
          ? ` · ⚠ Leaking ${leakPct}% via ${leakedPorts} open port${leakedPorts > 1 ? 's' : ''}`
          : '';
        const cycleText = ev.cellInCycle?.[idx] ? ' · ⚠ Cycle Blocked' : '';
        setTip(
          refs.btn,
          `${pipe.name} (Rot ${((placed.rot || 0) % 4) * 90}°)`,
          `${pipe.desc} Click to rotate 90°, right-click to remove.`,
          pipe.cat === 'aura'
            ? `Aura Bonus: +${Math.round((pipe.auraBonus || 0) * 100)}% to ${pipe.id === 'diagonal_harm' ? 'diagonal' : 'adjacent'} pipes`
            : `Flow In: ${fIn.toFixed(2)} → Out: ${flow.toFixed(2)} · Pipe ×${pMult.toFixed(2)} · Aura ×${aMult.toFixed(2)}${condText}${leakText}${cycleText}`
        );
      } else {
        refs.ico.textContent = '';
        refs.tag.textContent = '';
        refs.tag.style.color = '';
        setTip(
          refs.btn,
          playable ? `Manifold Cell (${r},${c})` : 'Locked Outer Ring',
          playable
            ? 'Click to place the selected pipe here. Press R to rotate placement.'
            : 'Expand Manifold Ring by defeating Named Super-Bosses (Z20, Z60, Z120, Z180).'
        );
      }
    }
  }

  // Render Modron-Core layered SVG board (active ring frame, radiant source, pipes & sink bars)
  const svgEl = $('u4-manifold-svg');
  const svgSig = `${rad}|${u4.manifold.cells.map((p) => (p ? `${p.id}:${p.rot}` : '')).join(',')}|${ev.totalSinkBonusSum.toFixed(3)}`;
  if (svgEl && svgSig !== u4Dom.lastManifoldSvgSig) {
    u4Dom.lastManifoldSvgSig = svgSig;
    const S = 30;
    const parts = [
      `<defs>
        <radialGradient id="mf-source-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ecfeff" />
          <stop offset="45%" stop-color="#34d399" />
          <stop offset="100%" stop-color="#059669" stop-opacity="0.15" />
        </radialGradient>
      </defs>`,
    ];

    // 1. Placed pipes (2-layer metallic casing + luminous Aether core + category badge)
    for (let r = 0; r < U4_MANIFOLD_SIZE; r++) {
      for (let c = 0; c < U4_MANIFOLD_SIZE; c++) {
        const idx = r * U4_MANIFOLD_SIZE + c;
        const placed = u4.manifold.cells[idx];
        if (!placed || !U4_MANIFOLD_PIPES[placed.id]) continue;
        const cx = c * S + S / 2;
        const cy = r * S + S / 2;
        const flow = ev.cellFlow[idx] || 0;
        parts.push(buildManifoldPipeSvg(placed.id, placed.rot, cx, cy, S, { powered: flow > 0.001, flow }));
      }
    }

    // 1b. Crisp directional flow chevrons at cell-boundary midpoints of every active flow edge
    const seenEdges = new Set();
    for (const fe of (ev.flowEdges || [])) {
      if (!fe || fe.flow <= 0.001) continue;
      const eKey = `${fe.from}>${fe.to}`;
      if (seenEdges.has(eKey)) continue;
      seenEdges.add(eKey);
      const r1 = Math.floor(fe.from / U4_MANIFOLD_SIZE);
      const c1 = fe.from % U4_MANIFOLD_SIZE;
      const r2 = Math.floor(fe.to / U4_MANIFOLD_SIZE);
      const c2 = fe.to % U4_MANIFOLD_SIZE;
      const ux = Math.sign(c2 - c1);
      const uy = Math.sign(r2 - r1);
      if (ux === 0 && uy === 0) continue;
      const px = -uy;
      const py = ux;
      const mx = ((c1 + c2) * 0.5 + 0.5) * S;
      const my = ((r1 + r2) * 0.5 + 0.5) * S;
      const tipX = (mx + ux * 3.1).toFixed(1);
      const tipY = (my + uy * 3.1).toFixed(1);
      const lwX = (mx - ux * 2.2 + px * 3.0).toFixed(1);
      const lwY = (my - uy * 2.2 + py * 3.0).toFixed(1);
      const nX = (mx - ux * 0.7).toFixed(1);
      const nY = (my - uy * 0.7).toFixed(1);
      const rwX = (mx - ux * 2.2 - px * 3.0).toFixed(1);
      const rwY = (my - uy * 2.2 - py * 3.0).toFixed(1);
      parts.push(`<polygon class="mf-flow-chevron" points="${tipX},${tipY} ${lwX},${lwY} ${nX},${nY} ${rwX},${rwY}" fill="#f8fafc" fill-opacity="0.92" stroke="#020617" stroke-width="0.95" stroke-linejoin="round" />`);
    }

    // 2. Radiant Central Flux Source (6,6) — single South (Down) exit stub
    const scx = U4_MANIFOLD_CENTER * S + S / 2;
    const scy = U4_MANIFOLD_CENTER * S + S / 2;
    for (const [dx, dy] of [[0, 1]]) {
      const x2 = scx + dx * (S / 2);
      const y2 = scy + dy * (S / 2);
      parts.push(`<line x1="${scx}" y1="${scy}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="9.4" />`);
      parts.push(`<line x1="${scx}" y1="${scy}" x2="${x2}" y2="${y2}" stroke="#10b981" stroke-width="4.2" />`);
      parts.push(`<line x1="${scx}" y1="${scy}" x2="${x2}" y2="${y2}" stroke="#a7f3d0" stroke-width="1.3" />`);
    }
    parts.push(`<circle cx="${scx}" cy="${scy}" r="11.5" fill="#064e3b" stroke="#34d399" stroke-width="1.8" />`);
    parts.push(`<circle cx="${scx}" cy="${scy}" r="8.2" fill="url(#mf-source-grad)" stroke="#6ee7b7" stroke-width="1.1" />`);
    parts.push(`<circle cx="${scx}" cy="${scy}" r="2.8" fill="#ecfeff" />`);

    // 3. Sink mini progress gauge bars inside unlocked Sink cells
    for (const sink of U4_MANIFOLD_SINKS) {
      const sInfo = ev.sinks[sink.id];
      if (!sInfo?.unlocked) continue;
      const pct = Math.min(1, Math.max(0, sInfo.fillRatio || 0));
      const x = sink.c * S + 3;
      const y = sink.r * S + S - 5;
      const w = S - 6;
      const barCol = pct >= 0.999 ? '#34d399' : '#fbbf24';
      parts.push(`<rect x="${x}" y="${y}" width="${w}" height="2.6" rx="1.2" fill="rgba(15,23,42,0.85)" />`);
      if (pct > 0.005) {
        parts.push(`<rect x="${x}" y="${y}" width="${(w * pct).toFixed(1)}" height="2.6" rx="1.2" fill="${barCol}" />`);
      }
    }

    // 4. Crisp glowing Active Ring Boundary Frame (clearly highlights 5x5 -> 13x13 expansion!)
    const bMin = (U4_MANIFOLD_CENTER - rad) * S;
    const bSize = (rad * 2 + 1) * S;
    parts.push(`<rect x="${bMin + 1}" y="${bMin + 1}" width="${bSize - 2}" height="${bSize - 2}" fill="none" stroke="#22d3ee" stroke-width="2" stroke-opacity="0.82" rx="3" />`);
    parts.push(`<rect x="${bMin + 3}" y="${bMin + 3}" width="${bSize - 6}" height="${bSize - 6}" fill="none" stroke="#34d399" stroke-width="0.8" stroke-opacity="0.35" stroke-dasharray="4 4" rx="2" />`);

    svgEl.innerHTML = parts.join('');
  }

  // 10 Fixed Sinks live fill bar list
  if (!u4Dom.manifoldSinksBuilt) {
    const host = $('u4-manifold-sinks-list');
    host.innerHTML = '';
    u4Dom.manifoldSinkNodes = {};
    for (const s of U4_MANIFOLD_SINKS) {
      const card = document.createElement('div');
      card.className = 'u4-sink-card';
      card.innerHTML = `
        <div class="u4-sink-head">
          <strong>${s.icon ? `${s.icon} ` : ''}${s.name}</strong>
          <span class="u4-sink-bonus muted">+0%</span>
        </div>
        <div class="u3-core-bar-track"><div class="u3-core-bar-fill u4-sink-fill"></div></div>
        <div class="u4-sink-meta muted small"></div>
      `;
      host.appendChild(card);
      u4Dom.manifoldSinkNodes[s.id] = {
        card,
        bonus: card.querySelector('.u4-sink-bonus'),
        fill: card.querySelector('.u4-sink-fill'),
        meta: card.querySelector('.u4-sink-meta'),
      };
    }
    u4Dom.manifoldSinksBuilt = true;
  }
  for (const s of U4_MANIFOLD_SINKS) {
    const refs = u4Dom.manifoldSinkNodes[s.id];
    const info = ev.sinks[s.id];
    const unl = Boolean(info?.unlocked);
    refs.card.classList.toggle('locked', !unl);
    const pct = Math.min(100, (info?.fillRatio || 0) * 100);
    refs.fill.style.width = `${pct.toFixed(1)}%`;
    refs.bonus.textContent = !unl
      ? `r=${s.ringRadius}`
      : s.id === 'aegis_sink'
        ? `+${Math.round((ev.aegisMitBonus || 0) * 100)}% Mit / -${((ev.aegisWardBonus || 0) * 100).toFixed(1).replace(/\.0$/, '')}% Ward`
        : `+${Math.round((info?.bonus || 0) * 100)}%`;
    refs.meta.textContent = unl
      ? `Flow: ${(info?.flowIn || 0).toFixed(2)} / ${s.flowCap.toFixed(1)} (${pct.toFixed(0)}%)`
      : `Unlocks at ${s.ringRadius * 2 + 1}×${s.ringRadius * 2 + 1} Ring`;
    setTip(refs.card, s.name, s.desc, `Coords: (${s.r},${s.c}) · Cap: ${s.flowCap} flow → Max Base +${Math.round(s.maxBonus * 100)}%`);
  }

  // Sleek 2-Column Visual Pipe Inventory Cards with Progressive Disclosure (<= 2 locked pipes!)
  if (!u4Dom.manifoldPaletteBuilt) {
    const pal = $('u4-manifold-palette');
    pal.innerHTML = '';
    u4Dom.manifoldPaletteNodes = {};
    u4Dom.lastManifoldIconRot = -1;
    for (const p of MF_PIPES_ORDERED) {
      const meta = MF_PIPE_META[p.id] || { tag: '', zone: 1 };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'u4-mf-pipe-card';
      btn.dataset.mfPipe = p.id;
      btn.innerHTML = `
        <svg class="u4-mf-pipe-icon" viewBox="0 0 30 30" aria-hidden="true"></svg>
        <div class="u4-mf-pipe-info">
          <div class="u4-mf-pipe-name">${p.name}</div>
          <div class="u4-mf-pipe-tag">${meta.tag}</div>
        </div>
        <span class="badge mf-inv-badge">0/0</span>
      `;
      pal.appendChild(btn);
      u4Dom.manifoldPaletteNodes[p.id] = {
        btn,
        svg: btn.querySelector('.u4-mf-pipe-icon'),
        badge: btn.querySelector('.mf-inv-badge'),
      };
    }
    u4Dom.manifoldPaletteBuilt = true;
  }

  const rotChanged = u4Dom.lastManifoldIconRot !== normRot;
  if (rotChanged) u4Dom.lastManifoldIconRot = normRot;

  let lockedShown = 0;
  for (const p of MF_PIPES_ORDERED) {
    const refs = u4Dom.manifoldPaletteNodes[p.id];
    const meta = MF_PIPE_META[p.id] || { tag: '', zone: 1 };
    const owned = inv[p.id] || 0;
    const placedCnt = used[p.id] || 0;
    const avail = Math.max(0, owned - placedCnt);
    const unl = owned > 0;

    if (!unl) {
      if (lockedShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedShown++;
    }

    refs.btn.classList.remove('hidden');
    refs.btn.classList.toggle('locked', !unl);
    refs.btn.classList.toggle('selected', unl && selectedPipeId === p.id);
    refs.btn.disabled = false;
    if (!unl) refs.btn.setAttribute('aria-disabled', 'true');
    else refs.btn.removeAttribute('aria-disabled');
    refs.badge.textContent = unl ? `${avail}/${owned}` : (meta.unlockLabel || `Z${meta.zone}`);

    if (rotChanged) {
      refs.svg.innerHTML = buildManifoldPipeSvg(p.id, normRot, 15, 15, 30, { powered: true, flow: 1.5, isIcon: true });
    }

    setTip(
      refs.btn,
      p.name,
      p.desc,
      unl
        ? `Available: ${avail} / ${owned} owned · Rotation: ${normRot * 90}° (deterministic unlocks — zero pipe levelling)`
        : `Unlocks at Citadel ${meta.unlockLabel || `Zone ${meta.zone}`}`
    );
  }
}

// ============================================================================
// MINIGAME 2: THE TESSELLATION VAULT (INTERACTIVE SVG POLYOMINO PACKING)
// ============================================================================

function buildVaultPlateIconSvg(plateId, rot, color) {
  const rel = getRotatedPlateCells(plateId, rot);
  if (!rel.length) return '';
  let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
  for (const [r, c] of rel) {
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const cell = Math.min(7.5, 22 / Math.max(rows, cols));
  const ox = (28 - cols * cell) / 2;
  const oy = (28 - rows * cell) / 2;
  const set = new Set(rel.map(([r, c]) => `${r - minR}:${c - minC}`));
  const fills = [];
  const edges = [];
  for (const [r, c] of rel) {
    const rr = r - minR;
    const cc = c - minC;
    const x = ox + cc * cell;
    const y = oy + rr * cell;
    fills.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" fill="${color}" fill-opacity="0.45" stroke="rgba(255,255,255,0.12)" stroke-width="0.4" />`);
    if (!set.has(`${rr - 1}:${cc}`)) edges.push(`M ${x.toFixed(1)} ${y.toFixed(1)} H ${(x + cell).toFixed(1)}`);
    if (!set.has(`${rr + 1}:${cc}`)) edges.push(`M ${x.toFixed(1)} ${(y + cell).toFixed(1)} H ${(x + cell).toFixed(1)}`);
    if (!set.has(`${rr}:${cc - 1}`)) edges.push(`M ${x.toFixed(1)} ${y.toFixed(1)} V ${(y + cell).toFixed(1)}`);
    if (!set.has(`${rr}:${cc + 1}`)) edges.push(`M ${(x + cell).toFixed(1)} ${y.toFixed(1)} V ${(y + cell).toFixed(1)}`);
  }
  return `${fills.join('')}<path d="${edges.join(' ')}" fill="none" stroke="${color}" stroke-width="1.35" stroke-linecap="square" />`;
}

export function getVaultPlateGrabAnchor(plateId, rot = 0) {
  const rel = getRotatedPlateCells(plateId, rot);
  if (!rel.length) return [0, 0];
  let sr = 0, sc = 0;
  for (const [r, c] of rel) {
    sr += r;
    sc += c;
  }
  const cr = sr / rel.length;
  const cc = sc / rel.length;
  let best = rel[0];
  let bestDist = Infinity;
  for (const cell of rel) {
    const d = (cell[0] - cr) ** 2 + (cell[1] - cc) ** 2;
    if (d < bestDist - 1e-9) {
      bestDist = d;
      best = cell;
    }
  }
  return best;
}

export function renderU4Vault(state, selectedPlateId = null, plateRot = 0, hoveredCell = null, dragState = null) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const ev = mults.vault;
  const stageDef = getU4VaultStageDef(u4);
  const dim = stageDef.dim;
  const activePlateId = dragState?.moved ? dragState.plateId : selectedPlateId;
  const activeRot = dragState?.moved ? dragState.rot : plateRot;
  const normRot = ((activeRot % 4) + 4) % 4;

  $('u4-vault-stage-badge').textContent = `Stage ${stageDef.stage} · ${dim}×${dim} (${stageDef.cells} cells)`;
  $('u4-vault-density-badge').textContent = `Density: ${ev.filledCells}/${ev.totalCells} (${Math.round(ev.density * 100)}%)`;
  $('u4-vault-score-badge').textContent = `Score: ${ev.totalScore.toFixed(1)} · +${fmt(state, ev.essencePerHr, 1)}/hr`;
  $('u4-vault-essence-badge').textContent = `${fmt(state, u4.vault.essence, 1)} Essence`;
  $('u4-vault-rot-label').textContent = `Rot: ${normRot * 90}° (R)`;

  // Active Selected Plate Preview (40x40 live rotated polyomino silhouette + name/cells/synergy)
  const prevPlate = activePlateId ? U4_VAULT_PLATES.find((p) => p.id === activePlateId) : null;
  const vtPrevSvg = $('u4-vault-preview-svg');
  const vtPrevSig = `${prevPlate ? prevPlate.id : 'none'}:${normRot}`;
  if (vtPrevSvg && u4Dom.lastVaultPrevSig !== vtPrevSig) {
    u4Dom.lastVaultPrevSig = vtPrevSig;
    vtPrevSvg.innerHTML = prevPlate ? buildVaultPlateIconSvg(prevPlate.id, normRot, prevPlate.color) : '';
  }
  const vtPrevName = $('u4-vault-preview-name');
  const vtPrevSub = $('u4-vault-preview-sub');
  const vtPrevBadge = $('u4-vault-preview-badge');
  if (prevPlate) {
    const pSc = ev.plateScores[prevPlate.id];
    const isPl = Boolean(pSc);
    if (vtPrevName) {
      vtPrevName.textContent = `${prevPlate.name} (${prevPlate.cells.length}c)`;
      vtPrevName.style.color = prevPlate.color;
    }
    if (vtPrevSub) vtPrevSub.textContent = `${prevPlate.desc.split('.')[0]} · Rot ${normRot * 90}°`;
    if (vtPrevBadge) vtPrevBadge.textContent = isPl ? `Score ${pSc.score.toFixed(1)}` : `Base ${prevPlate.baseScore}`;
  } else {
    if (vtPrevName) {
      vtPrevName.textContent = 'No Plate Selected';
      vtPrevName.style.color = '';
    }
    if (vtPrevSub) vtPrevSub.textContent = `Select a polyomino plate on the right · Rot ${normRot * 90}° (R)`;
    if (vtPrevBadge) vtPrevBadge.textContent = '—';
  }

  // Expand Chamber button (cleanly hidden once Stage 4 is maxed)
  const nextStage = U4_VAULT_STAGES.find((s) => s.stage === stageDef.stage + 1);
  const expBtn = $('btn-u4-vault-expand');
  if (expBtn) {
    if (!nextStage) {
      expBtn.classList.add('hidden');
      expBtn.disabled = true;
    } else {
      expBtn.classList.remove('hidden');
      const canExp = canExpandU4VaultStage(state);
      expBtn.disabled = !canExp;
      expBtn.textContent = `Expand → ${nextStage.dim}×${nextStage.dim} (Z${nextStage.unlockZone} · ${fmt(state, nextStage.costEssence, 0)} Ess)`;
      setTip(
        expBtn,
        `Expand Chamber → Stage ${nextStage.stage} (${nextStage.dim}×${nextStage.dim}, ${nextStage.cells} cells)`,
        nextStage.desc,
        `Requires: Zone ${nextStage.unlockZone} & ${fmt(state, nextStage.costEssence, 0)} Vault Essence`
      );
    }
  }

  // Build interactive cell grid overlay when chamber dim changes
  if (u4Dom.vaultDim !== dim) {
    const gridEl = $('u4-vault-grid');
    gridEl.innerHTML = '';
    gridEl.style.gridTemplateColumns = `repeat(${dim}, minmax(0, 1fr))`;
    gridEl.style.gridTemplateRows = `repeat(${dim}, minmax(0, 1fr))`;
    u4Dom.vaultCells = [];
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'u4-vt-cell';
        btn.dataset.vtR = String(r);
        btn.dataset.vtC = String(c);
        btn.innerHTML = `<span class="u4-vt-lbl"></span>`;
        gridEl.appendChild(btn);
        u4Dom.vaultCells.push({ btn, lbl: btn.querySelector('.u4-vt-lbl') });
      }
    }
    u4Dom.vaultDim = dim;
    u4Dom.lastVaultSvgSig = '';
  }

  const socketMap = new Map();
  for (const s of stageDef.sockets) socketMap.set(`${s.r}:${s.c}`, s.type);

  // Map occupied cells -> plate info + pick ONE clean anchor cell per plate for score display
  const occMap = new Map();
  const anchorCellByPlate = new Map();
  for (const pl of ev.validPlacements) {
    const def = U4_VAULT_PLATES.find((p) => p.id === pl.id);
    if (!def) continue;
    const rel = getRotatedPlateCells(pl.id, pl.rot);
    let sr = 0, sc = 0;
    const absCells = [];
    for (const [dr, dc] of rel) {
      const ar = pl.r + dr;
      const ac = pl.c + dc;
      occMap.set(`${ar}:${ac}`, { pl, def });
      absCells.push([ar, ac]);
      sr += ar;
      sc += ac;
    }
    const cr = sr / rel.length;
    const cc = sc / rel.length;
    let bestKey = `${absCells[0][0]}:${absCells[0][1]}`;
    let bestDist = Infinity;
    for (const [ar, ac] of absCells) {
      const k = `${ar}:${ac}`;
      const sockPenalty = socketMap.has(k) ? 100 : 0;
      const dist = (ar - cr) ** 2 + (ac - cc) ** 2 + sockPenalty;
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = k;
      }
    }
    anchorCellByPlate.set(pl.id, bestKey);
  }

  // Compute ghost placement cells (either during pointer drag OR when hovering a cell with a selected plate)
  const ghostMap = new Map();
  let ghostValid = false;
  const isDragging = Boolean(dragState?.moved);
  if (isDragging && dragState.hoverCell) {
    const anchorR = dragState.hoverCell.r - (dragState.grabDr || 0);
    const anchorC = dragState.hoverCell.c - (dragState.grabDc || 0);
    const rel = getRotatedPlateCells(dragState.plateId, dragState.rot);
    ghostValid = canPlaceU4VaultPlate(u4, dragState.plateId, anchorR, anchorC, dragState.rot, dragState.plateId);
    for (const [dr, dc] of rel) {
      ghostMap.set(`${anchorR + dr}:${anchorC + dc}`, true);
    }
  } else if (!isDragging && selectedPlateId && hoveredCell) {
    const rel = getRotatedPlateCells(selectedPlateId, plateRot);
    const [gDr, gDc] = getVaultPlateGrabAnchor(selectedPlateId, plateRot);
    const anchorR = hoveredCell.r - gDr;
    const anchorC = hoveredCell.c - gDc;
    ghostValid = canPlaceU4VaultPlate(u4, selectedPlateId, anchorR, anchorC, plateRot, selectedPlateId);
    for (const [dr, dc] of rel) {
      ghostMap.set(`${anchorR + dr}:${anchorC + dc}`, true);
    }
  }

  const hoveredPlateId = !isDragging && hoveredCell ? (occMap.get(`${hoveredCell.r}:${hoveredCell.c}`)?.pl?.id || null) : null;

  const SOCKET_SYM = { solar: '☀', bridge: '⟐', crown: '♛' };
  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      const idx = r * dim + c;
      const refs = u4Dom.vaultCells[idx];
      const valid = isU4VaultCellValid(dim, r, c);
      const key = `${r}:${c}`;
      const occ = occMap.get(key);
      const sock = socketMap.get(key);
      const isGhost = ghostMap.has(key);
      const isLifted = isDragging && occ && occ.pl.id === dragState.plateId;

      refs.btn.classList.toggle('vt-chamfer', !valid);
      refs.btn.classList.toggle('vt-occupied', Boolean(occ));
      refs.btn.classList.toggle('vt-lifted', Boolean(isLifted));
      refs.btn.classList.toggle('vt-socket', Boolean(sock));
      refs.btn.classList.toggle('vt-socket-solar', sock === 'solar');
      refs.btn.classList.toggle('vt-socket-bridge', sock === 'bridge');
      refs.btn.classList.toggle('vt-socket-crown', sock === 'crown');
      refs.btn.classList.toggle('vt-ghost-ok', isGhost && ghostValid);
      refs.btn.classList.toggle('vt-ghost-bad', isGhost && !ghostValid);
      refs.btn.disabled = !valid;

      if (!valid) {
        refs.btn.style.background = '';
        refs.btn.style.borderColor = '';
        refs.btn.style.borderWidth = '';
        refs.btn.style.borderStyle = '';
        refs.btn.style.borderRadius = '';
        refs.lbl.textContent = '';
        delete refs.btn.dataset.tipTitle;
      } else if (occ) {
        const pid = occ.pl.id;
        const sameN = occMap.get(`${r - 1}:${c}`)?.pl?.id === pid;
        const sameS = occMap.get(`${r + 1}:${c}`)?.pl?.id === pid;
        const sameW = occMap.get(`${r}:${c - 1}`)?.pl?.id === pid;
        const sameE = occMap.get(`${r}:${c + 1}`)?.pl?.id === pid;

        const col = occ.def.color;
        const innerLine = '1px solid rgba(255, 255, 255, 0.10)';
        const outerLine = `2px solid ${col}`;
        refs.btn.style.background = `linear-gradient(145deg, ${col}58 0%, ${col}36 100%)`;
        refs.btn.style.borderTop = sameN ? innerLine : outerLine;
        refs.btn.style.borderRight = sameE ? innerLine : outerLine;
        refs.btn.style.borderBottom = sameS ? innerLine : outerLine;
        refs.btn.style.borderLeft = sameW ? innerLine : outerLine;
        refs.btn.style.borderRadius = `${(!sameN && !sameW) ? '7px' : '0'} ${(!sameN && !sameE) ? '7px' : '0'} ${(!sameS && !sameE) ? '7px' : '0'} ${(!sameS && !sameW) ? '7px' : '0'}`;

        const sc = ev.plateScores[pid];
        if (sock) {
          refs.lbl.textContent = SOCKET_SYM[sock];
          refs.lbl.className = 'u4-vt-lbl vt-lbl-socket';
          refs.lbl.style.borderColor = '';
        } else if (anchorCellByPlate.get(pid) === key) {
          refs.lbl.textContent = sc ? (sc.score >= 10 ? sc.score.toFixed(0) : sc.score.toFixed(1)) : String(occ.def.baseScore);
          refs.lbl.className = 'u4-vt-lbl vt-lbl-score';
          refs.lbl.style.borderColor = `${col}88`;
        } else {
          refs.lbl.textContent = '';
          refs.lbl.className = 'u4-vt-lbl';
          refs.lbl.style.borderColor = '';
        }

        const reasons = sc?.reasons?.length ? sc.reasons.join(' · ') : 'Base score only';
        setTip(
          refs.btn,
          `${occ.def.name} (Score ${sc ? sc.score.toFixed(1) : occ.def.baseScore})`,
          `${occ.def.desc} Right-click to remove.`,
          `Base ${occ.def.baseScore} × ${(1 + (sc?.bonus || 0)).toFixed(2)} (${reasons})`
        );
      } else {
        refs.btn.style.background = '';
        refs.btn.style.borderTop = '';
        refs.btn.style.borderRight = '';
        refs.btn.style.borderBottom = '';
        refs.btn.style.borderLeft = '';
        refs.btn.style.borderRadius = '';
        refs.lbl.textContent = sock ? SOCKET_SYM[sock] : '';
        refs.lbl.className = sock ? 'u4-vt-lbl vt-lbl-socket' : 'u4-vt-lbl';
        const socketDesc =
          sock === 'solar'
            ? 'Solar Floor Socket: grants +50% score to the plate covering this cell.'
            : sock === 'bridge'
              ? 'Bridge Floor Socket: when covered by a plate, grants +20% aura score to every plate orthogonally adjacent to that covering plate.'
              : sock === 'crown'
                ? 'Crown Floor Socket: grants +100% score to the covering plate ONLY if it has ≥ 5 cells.'
                : 'Select a Polyomino Plate on the right and click here to place (R to rotate).';
        setTip(
          refs.btn,
          sock ? `${sock.toUpperCase()} Floor Socket (${r},${c})` : `Vault Cell (${r},${c})`,
          socketDesc
        );
      }
    }
  }

  // Render crisp dark outer piece grooves + subtle synergy links in SVG
  const svgEl = $('u4-vault-svg');
  const vSig = `${dim}|${hoveredPlateId || ''}|${ev.validPlacements.map((p) => `${p.id}@${p.r},${p.c}:${p.rot}`).join(';')}|${(ev.links || []).map((l) => `${l.from}>${l.to}:${l.kind}`).join(',')}`;
  if (svgEl && vSig !== u4Dom.lastVaultSvgSig) {
    u4Dom.lastVaultSvgSig = vSig;
    const S = 100 / dim;
    const parts = [];
    const centroids = {};

    // 1. Dark outer perimeter seam between distinct polyominoes so every piece silhouette pops
    const darkGrooves = [];
    for (const pl of ev.validPlacements) {
      const rel = getRotatedPlateCells(pl.id, pl.rot);
      let sr = 0, sc = 0;
      const pSet = new Set(rel.map(([dr, dc]) => `${pl.r + dr}:${pl.c + dc}`));
      for (const [dr, dc] of rel) {
        const ar = pl.r + dr;
        const ac = pl.c + dc;
        sr += ar;
        sc += ac;
        const x = ac * S;
        const y = ar * S;
        if (!pSet.has(`${ar - 1}:${ac}`)) darkGrooves.push(`M ${x.toFixed(2)} ${y.toFixed(2)} H ${(x + S).toFixed(2)}`);
        if (!pSet.has(`${ar + 1}:${ac}`)) darkGrooves.push(`M ${x.toFixed(2)} ${(y + S).toFixed(2)} H ${(x + S).toFixed(2)}`);
        if (!pSet.has(`${ar}:${ac - 1}`)) darkGrooves.push(`M ${x.toFixed(2)} ${y.toFixed(2)} V ${(y + S).toFixed(2)}`);
        if (!pSet.has(`${ar}:${ac + 1}`)) darkGrooves.push(`M ${(x + S).toFixed(2)} ${y.toFixed(2)} V ${(y + S).toFixed(2)}`);
      }
      centroids[pl.id] = { x: (sc / rel.length + 0.5) * S, y: (sr / rel.length + 0.5) * S };
    }
    if (darkGrooves.length) {
      parts.push(`<path d="${darkGrooves.join(' ')}" fill="none" stroke="#020617" stroke-width="1.6" stroke-linecap="square" opacity="0.95" />`);
    }

    // 2. Clean resting mosaic: show deduplicated directional/mutual synergy lines ONLY when hovering a placed plate!
    if (hoveredPlateId) {
      const VT_COLS = { cross: '#c084fc', cradle: '#facc15', adj: '#34d399' };
      parts.unshift(
        `<defs>${Object.entries(VT_COLS)
          .map(([k, col]) => `<marker id="vt-arr-${k}" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${col}" /></marker>`)
          .join('')}</defs>`
      );
      const pairMap = new Map();
      for (const l of (ev.links || [])) {
        if (l.from !== hoveredPlateId && l.to !== hoveredPlateId) continue;
        const pKey = l.from < l.to ? `${l.from}|${l.to}` : `${l.to}|${l.from}`;
        const kindKey = l.kind === 'cross' ? 'cross' : l.kind === 'cradle' ? 'cradle' : 'adj';
        const existing = pairMap.get(pKey);
        if (!existing) {
          pairMap.set(pKey, { from: l.from, to: l.to, kind: kindKey, mutual: false });
        } else {
          if (existing.from !== l.from || existing.to !== l.to) existing.mutual = true;
          if (kindKey === 'cross' || (kindKey === 'cradle' && existing.kind === 'adj')) existing.kind = kindKey;
        }
      }
      for (const p of pairMap.values()) {
        const a = centroids[p.from];
        const b = centroids[p.to];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.5) continue;
        const ux = dx / dist;
        const uy = dy / dist;
        const inset = Math.min(S * 0.32, dist * 0.24);
        const col = VT_COLS[p.kind];
        const startAttr = p.mutual ? ` marker-start="url(#vt-arr-${p.kind})"` : '';
        parts.push(`<line x1="${(a.x + ux * inset).toFixed(1)}" y1="${(a.y + uy * inset).toFixed(1)}" x2="${(b.x - ux * inset).toFixed(1)}" y2="${(b.y - uy * inset).toFixed(1)}" stroke="${col}" stroke-width="1.45" stroke-dasharray="2.4 1.6" stroke-linecap="round" opacity="0.92"${startAttr} marker-end="url(#vt-arr-${p.kind})" />`);
      }
    }

    svgEl.setAttribute('viewBox', '0 0 100 100');
    svgEl.innerHTML = parts.join('');
  }

  // Sleek 2-Column Visual Polyomino Plate Inventory + Progressive Disclosure (<= 2 locked plates!)
  const VT_KIND_TAG = {
    bar: '+25%/wall',
    core: '+60% on Socket',
    crook_l: '+40%/nook adj',
    crook_j: '+40%/nook adj',
    wedge: '+30%/neighbor',
    zigzag: '+25%/neighbor',
    cradle: '+90% pocket',
    cross: '+30% aura (≥2 edges)',
    staircase: '+20%/sock·wall (≤6)',
  };
  const unlockedPlates = new Set(getUnlockedU4VaultPlates(u4).map((p) => p.id));
  const placedIds = new Set(ev.validPlacements.map((p) => p.id));
  if (!u4Dom.vaultPaletteBuilt) {
    const pal = $('u4-vault-palette');
    pal.innerHTML = '';
    u4Dom.vaultPaletteNodes = {};
    u4Dom.lastVaultIconRot = -1;
    for (const pl of U4_VAULT_PLATES) {
      const fnTag = VT_KIND_TAG[pl.kind] || `Base ${pl.baseScore}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'u4-mf-pipe-card u4-vt-plate-card';
      btn.dataset.vtPlate = pl.id;
      btn.innerHTML = `
        <svg class="u4-mf-pipe-icon" viewBox="0 0 28 28" aria-hidden="true"></svg>
        <div class="u4-mf-pipe-info">
          <div class="u4-mf-pipe-name" style="color:${pl.color}">${pl.name}</div>
          <div class="u4-mf-pipe-tag">${pl.cells.length}c · ${fnTag}</div>
        </div>
        <span class="badge vt-pl-badge"></span>
      `;
      pal.appendChild(btn);
      u4Dom.vaultPaletteNodes[pl.id] = {
        btn,
        svg: btn.querySelector('.u4-mf-pipe-icon'),
        badge: btn.querySelector('.vt-pl-badge'),
      };
    }
    u4Dom.vaultPaletteBuilt = true;
  }

  const vtRotChanged = u4Dom.lastVaultIconRot !== normRot;
  if (vtRotChanged) u4Dom.lastVaultIconRot = normRot;

  let lockedPlatesShown = 0;
  for (const pl of U4_VAULT_PLATES) {
    const refs = u4Dom.vaultPaletteNodes[pl.id];
    const unl = unlockedPlates.has(pl.id);
    if (!unl) {
      if (lockedPlatesShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedPlatesShown++;
    }
    refs.btn.classList.remove('hidden');
    const isPlaced = placedIds.has(pl.id);
    const sc = ev.plateScores[pl.id];
    refs.btn.classList.toggle('locked', !unl);
    refs.btn.classList.toggle('selected', unl && selectedPlateId === pl.id);
    refs.btn.classList.toggle('placed', unl && isPlaced);
    refs.btn.disabled = false;
    if (!unl) refs.btn.setAttribute('aria-disabled', 'true');
    else refs.btn.removeAttribute('aria-disabled');
    refs.badge.textContent = !unl ? `Z${pl.unlockZone}` : isPlaced ? `${sc ? sc.score.toFixed(1) : 'Placed'}` : 'Ready';
    if (vtRotChanged) {
      refs.svg.innerHTML = buildVaultPlateIconSvg(pl.id, normRot, pl.color);
    }
    setTip(
      refs.btn,
      `${pl.name} (${pl.cells.length} cells)`,
      pl.desc,
      !unl
        ? `Unlocks at Citadel Zone ${pl.unlockZone}`
        : isPlaced
          ? `Placed — Live Score: ${sc ? sc.score.toFixed(1) : pl.baseScore}`
          : `Base Score: ${pl.baseScore} · Rotation: ${normRot * 90}° · Click to select, R to rotate`
    );
  }

  // 6 Zone-Gated Linear Vault Blessings (Rule 5 Now -> Next hover formulas!)
  const bCap = getU4VaultBlessingCap(u4);
  const masteryMult = 1 + (u4.perks?.vault_mastery || 0) * 0.22;
  if (!u4Dom.vaultBlessingsBuilt) {
    const host = $('u4-vault-blessings-list');
    host.innerHTML = '';
    u4Dom.vaultBlessingNodes = {};
    for (const b of U4_VAULT_BLESSINGS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${b.name} <span class="muted up-lvl">Lv.0/${bCap}</span></h4>
          <p class="muted">${b.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-shard-upgrade" data-u4-vault-blessing="${b.id}"></button>
          <button class="btn-max-sm" data-u4-vault-blessing-max="${b.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u4Dom.vaultBlessingNodes[b.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        btn: row.querySelector('[data-u4-vault-blessing]'),
        btnMax: row.querySelector('[data-u4-vault-blessing-max]'),
      };
    }
    u4Dom.vaultBlessingsBuilt = true;
  }
  for (const b of U4_VAULT_BLESSINGS) {
    const refs = u4Dom.vaultBlessingNodes[b.id];
    const lv = u4.vault.blessings[b.id] || 0;
    const maxed = lv >= bCap;
    const cost = getU4VaultBlessingCost(b.id, lv);
    const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u4.vault.essence, lv, bCap, (l) => getU4VaultBlessingCost(b.id, l));
    refs.lvl.textContent = `Lv.${lv}/${bCap}`;
    refs.btn.disabled = maxed || u4.vault.essence < cost;
    refs.btn.textContent = maxed ? 'CAPPED' : `${fmt(state, cost, 0)} Essence`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = mInfo.count <= 0;
    refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';

    const nxt = maxed ? lv : lv + 1;
    const curM = 1 + lv * b.perLv * masteryMult;
    const nxtM = 1 + nxt * b.perLv * masteryMult;
    setTip(
      refs.row,
      `${b.name} (Lv.${lv}/${bCap})`,
      b.desc,
      `Multiplier: ${curM.toFixed(2)}× → ${nxtM.toFixed(2)}× (Cap scales with Highest Zone: ${bCap}) · ${maxed ? 'Capped' : `Cost: ${fmt(state, cost, 0)} Essence`}`
    );
  }
}

// ============================================================================
// PRESTIGE: AXIOM REALIGNMENT (36 LINEAR PERKS + 5 CHALLENGES)
// ============================================================================

function formatU4PerkTipFormula(state, pk, lv, cost, maxed) {
  const costStr = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Axiom Shards`;
  if (pk.maxLevel <= 1) return costStr;
  const nxt = maxed ? lv : lv + 1;
  let detail = '';
  if (pk.id === 'starting_aether') {
    const aNow = lv > 0 ? 100 * Math.pow(10, lv) : 10;
    const aNxt = 100 * Math.pow(10, nxt);
    detail = `Start Aether: ${fmt(state, aNow)} → ${fmt(state, aNxt)} (100 × 10^lv)`;
  } else if (pk.id === 'ward_discipline') {
    detail = `Reflect/Drain Ward: −${(lv * pk.perLv * 100).toFixed(1)}% → −${(nxt * pk.perLv * 100).toFixed(1)}%`;
  } else if (pk.id === 'kinetic_tempo') {
    detail = `Attack Speed Bonus: +${(lv * pk.perLv).toFixed(2)}/s → +${(nxt * pk.perLv).toFixed(2)}/s (hard cap ${U4_BALANCE.attackSpeedCap.toFixed(2)}/s)`;
  } else if (pk.id === 'crown_resonance') {
    detail = `Shards: ${(1 + lv * 0.15).toFixed(2)}× → ${(1 + nxt * 0.15).toFixed(2)}× · ATK/HP: ${(1 + lv * 0.45).toFixed(2)}× → ${(1 + nxt * 0.45).toFixed(2)}×`;
  } else if (pk.id === 'axiom_apotheosis') {
    detail = `ATK/HP/Forge: ${(1 + lv * 0.75).toFixed(2)}× → ${(1 + nxt * 0.75).toFixed(2)}× · Shards: ${(1 + lv * 0.12).toFixed(2)}× → ${(1 + nxt * 0.12).toFixed(2)}×`;
  } else {
    const curM = 1 + lv * pk.perLv;
    const nxtM = 1 + nxt * pk.perLv;
    detail = `Multiplier: ${curM.toFixed(2)}× → ${nxtM.toFixed(2)}× (+${(pk.perLv * 100).toFixed(0)}%/lv)`;
  }
  return `${detail} · ${costStr}`;
}

export function renderU4Realignment(state, showMaxed = true, smartPerks = false) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const ready = canAxiomRealign(state);

  $('u4-victory-banner')?.classList.toggle('hidden', !u4.realignment.citadelCleared);
  $('u4-realign-reward').textContent = fmt(state, u4.realignment.bankedShards, 0);
  $('btn-u4-realign').disabled = !ready;
  const nextZoneShards = getU4ZoneShardReward(state, Math.max(U4_BALANCE.shardStartZone, u4.rift.zone), mults);
  $('u4-realign-req').textContent = ready
    ? `Banked: +${fmt(state, u4.realignment.bankedShards, 0)} Shards · Next Z${Math.max(U4_BALANCE.shardStartZone, u4.rift.zone)} Boss: +${fmt(state, nextZoneShards, 0)}`
    : `Clear Zone ${U4_BALANCE.shardStartZone} Boss to bank +${fmt(state, nextZoneShards, 0)} Axiom Shards`;
  $('u4-shards-avail').textContent = `${fmt(state, u4.realignment.shards, 0)} Shards`;
  $('u4-realign-count-badge').textContent = `${u4.realignment.count} ${u4.realignment.count === 1 ? 'Realignment' : 'Realignments'}`;
  $('btn-u4-show-maxed').textContent = `Show Maxed: ${showMaxed ? 'ON' : 'OFF'}`;
  const smartBtn = $('btn-u4-smart-perks');
  if (smartBtn) {
    smartBtn.textContent = `Smart Hints: ${smartPerks ? 'ON' : 'OFF'}`;
    smartBtn.classList.toggle('accent', smartPerks);
    setTip(
      smartBtn,
      'Smart Perk Hints',
      'Highlights the Top 5 highest-ROI Axiom Perks (#1 primary, #2–#5 alternatives) to buy now (green) or save Shards toward (amber), accounting for independent buckets, Shard compounding, Flux Manifold→Grid/Armament/Vault leverage, and hard caps.',
      smartPerks ? 'Status: ON (saved across refresh)' : 'Status: OFF (default)'
    );
  }

  setTip(
    $('btn-u4-realign'),
    'Axiom Realignment (Per-Zone Banked Shards)',
    `Every Zone Boss clear at Z${U4_BALANCE.shardStartZone}+ immediately banks floor(${U4_BALANCE.shardBase} × ${U4_BALANCE.shardZoneGrowth}^(Z - ${U4_BALANCE.shardStartZone}) × shardMult).`,
    `Shard Mult: ${fmt(state, mults.shardMult, 2)}× · Banked: +${fmt(state, u4.realignment.bankedShards, 0)}`
  );

  // Auto-Perks % cap
  const apRow = $('u4-auto-perk-pct-row');
  const hasAutoPerks = (u4.perks?.auto_perks_u4 || 0) > 0;
  if (apRow) {
    apRow.classList.toggle('hidden', !hasAutoPerks);
    const pct = u4.automation?.autoPerkMaxPct ?? 100;
    const inp = $('input-u4-auto-perk-pct');
    if (inp && pct !== u4Dom.lastAutoPerkPctSynced) {
      u4Dom.lastAutoPerkPctSynced = pct;
      if (document.activeElement !== inp) inp.value = String(pct);
    }
    const on = Boolean(u4.automation?.autoPerks);
    const stEl = $('u4-auto-perk-pct-status');
    if (stEl) {
      stEl.textContent = on ? `<= ${pct}%` : 'Paused';
      stEl.className = `badge ${on ? 'amber' : 'rose'}`;
    }
  }

  // 36 Progressive Linear Axiom Perks
  if (!u4Dom.perksBuilt) {
    const host = $('u4-perks-list');
    host.innerHTML = '';
    u4Dom.perkNodes = {};
    for (const pk of U4_PERKS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const reqStr = formatUnlockReq(pk.unlockReq);
      row.innerHTML = `
        <div>
          <h4>${pk.name} <span class="muted up-lvl">Lv.0/${pk.maxLevel}</span>${reqStr ? `<span class="u3-perk-req-badge">${reqStr}</span>` : ''}<span class="perk-rec-badge hidden"></span></h4>
          <p class="muted">${pk.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-eternity-up" data-u4-perk="${pk.id}"></button>
          ${pk.maxLevel > 1 ? `<button class="btn-max-sm" data-u4-perk-max="${pk.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      u4Dom.perkNodes[pk.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        recBadge: row.querySelector('.perk-rec-badge'),
        btn: row.querySelector('[data-u4-perk]'),
        btnMax: row.querySelector('[data-u4-perk-max]'),
      };
    }
    u4Dom.perksBuilt = true;
  }

  const visibleList = getVisibleU4Perks(state);
  const visibleIds = new Set(visibleList.map((p) => p.id));
  const hiddenCount = U4_PERKS.length - visibleList.length;
  $('u4-perks-sub').textContent =
    hiddenCount > 0
      ? `Showing ${visibleList.length}/${U4_PERKS.length} discovered Perks (${hiddenCount} more reveal via Zones & Super-Bosses).`
      : `All ${U4_PERKS.length} Axiom Perks discovered!`;

  const smartRec = smartPerks
    ? getU4SmartPerkRecommendation(state, mults, { actionIntervalMin: 30, includeAutoVault: true, topN: 5 })
    : null;
  const rankedById = smartRec ? new Map(smartRec.ranked.map((r) => [r.id, r])) : null;

  for (const pk of U4_PERKS) {
    const refs = u4Dom.perkNodes[pk.id];
    const lv = u4.perks[pk.id] || 0;
    const maxed = lv >= pk.maxLevel;
    const show = visibleIds.has(pk.id) && (showMaxed || !maxed);
    refs.row.classList.toggle('hidden', !show);
    if (!show) continue;
    const cost = getU4PerkCost(pk.id, lv);
    refs.lvl.textContent = `Lv.${lv}/${pk.maxLevel}`;
    refs.btn.disabled = maxed || u4.realignment.shards < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Shards`;
    if (refs.btnMax) {
      const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u4.realignment.shards, lv, pk.maxLevel, (l) => getU4PerkCost(pk.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = mInfo.count <= 0;
      refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    }

    const rec = !maxed && rankedById ? rankedById.get(pk.id) : null;
    const isPrimary = Boolean(rec && rec.rank === 1);
    const isAlt = Boolean(rec && rec.rank > 1);
    refs.row.classList.toggle('perk-rec-buy', Boolean(isPrimary && rec.affordable));
    refs.row.classList.toggle('perk-rec-save', Boolean(isPrimary && !rec.affordable));
    refs.row.classList.toggle('perk-rec-buy-alt', Boolean(isAlt && rec.affordable));
    refs.row.classList.toggle('perk-rec-save-alt', Boolean(isAlt && !rec.affordable));
    if (refs.recBadge) {
      if (rec) {
        if (rec.affordable) {
          refs.recBadge.textContent = rec.rank === 1 ? '★ #1 Recommended' : `#${rec.rank} Buy`;
          refs.recBadge.className = `perk-rec-badge buy${rec.rank > 1 ? ' alt' : ''}`;
        } else {
          const pct = cost > 0 ? Math.min(99, Math.floor((u4.realignment.shards / cost) * 100)) : 0;
          const pctStr = pct > 0 ? ` (${pct}%)` : '';
          refs.recBadge.textContent = rec.rank === 1 ? `★ #1 Save${pctStr}` : `#${rec.rank} Save${pctStr}`;
          refs.recBadge.className = `perk-rec-badge save${rec.rank > 1 ? ' alt' : ''}`;
        }
      } else {
        refs.recBadge.textContent = '';
        refs.recBadge.className = 'perk-rec-badge hidden';
      }
    }

    setTip(refs.row, `${pk.name} (Lv.${lv}/${pk.maxLevel})`, pk.desc, formatU4PerkTipFormula(state, pk, lv, cost, maxed));
  }

  // 5 Citadel Challenges (Sole source of Overkill Cells!)
  if (!u4Dom.challengesBuilt) {
    const host = $('u4-challenges-list');
    host.innerHTML = '';
    u4Dom.challengeNodes = {};
    for (const ch of U4_CHALLENGES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${ch.name} <span class="badge chal-done"></span></h4>
          <p class="muted">${ch.desc}</p>
          <p class="muted small" style="color:#6ee7b7;">Reward: ${ch.rewardDesc}</p>
        </div>
        <button class="btn-primary" data-u4-challenge="${ch.id}">Start Trial</button>
      `;
      host.appendChild(row);
      u4Dom.challengeNodes[ch.id] = {
        row,
        done: row.querySelector('.chal-done'),
        btn: row.querySelector('[data-u4-challenge]'),
      };
    }
    u4Dom.challengesBuilt = true;
  }
  let lockedTrialsShown = 0;
  for (const ch of U4_CHALLENGES) {
    const refs = u4Dom.challengeNodes[ch.id];
    const unl = (u4.rift.maxZoneAll || 1) >= ch.unlockZone;
    const comp = Boolean(u4.challenges?.completed?.[ch.id]);
    const isAct = u4.challenges?.active === ch.id;
    const locked = !unl && !comp && !isAct;
    if (locked) {
      if (lockedTrialsShown >= 1) {
        refs.row.classList.add('hidden');
        continue;
      }
      lockedTrialsShown++;
    }
    refs.row.classList.remove('hidden');
    refs.row.classList.toggle('locked', locked);
    refs.row.classList.toggle('completed', comp);
    refs.row.classList.toggle('active', isAct);
    refs.done.textContent = isAct ? 'ACTIVE' : comp ? 'COMPLETED' : locked ? `Unlocks Z${ch.unlockZone}` : `Goal Z${ch.goalZone}`;
    refs.btn.disabled = isAct || locked;
    refs.btn.textContent = isAct ? 'In Progress' : locked ? `Locked (Z${ch.unlockZone})` : comp ? 'Replay' : 'Start Trial';
    setTip(
      refs.row,
      `${ch.name}${locked ? ` (Locked — Z${ch.unlockZone})` : ''}`,
      ch.desc,
      locked
        ? `Unlocks at Citadel Zone ${ch.unlockZone} · Reward: ${ch.rewardDesc}`
        : `Goal: Clear Zone ${ch.goalZone} · Reward: ${ch.rewardDesc}`
    );
  }
}

export function renderU4Stats(state) {
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const phase = getU4CurrentPhase(u4);
  const sbCleared = Object.values(u4.superBossesCleared || {}).filter(Boolean).length;
  const chCleared = Object.values(u4.challenges?.completed || {}).filter(Boolean).length;

  const items = [
    ['Current Phase', `Phase ${phase.roman} · ${phase.name}`],
    ['Citadel Play Time', formatDuration(u4.playTime)],
    ['Current Run Time', formatDuration(u4.runTime)],
    ['Highest Zone (Ever)', `Z${u4.rift.maxZoneAll} / ${U4_BALANCE.maxZone}`],
    ['Super-Bosses Cleared', `${sbCleared} / ${U4_SUPER_BOSSES.length}`],
    ['Citadel Trials Cleared', `${chCleared} / ${U4_CHALLENGES.length} (${chCleared} OK Cells)`],
    ['Axiom Realignments', String(u4.realignment.count)],
    ['Total Axiom Shards', fmt(state, u4.realignment.totalShards, 0)],
    ['Axiom Warden Level', `Lv.${u4.warden.level} (${fmt(state, mults.warden.base ?? 1, 2)}×)`],
    ['Flux Manifold Bonus', `+${Math.round(mults.manifold.totalSinkBonusSum * 100)}% (${mults.manifold.dim}×${mults.manifold.dim})`],
    ['Tessellation Vault', `Stage ${u4.vault.stage} · Score ${mults.vault.totalScore.toFixed(1)} (+${fmt(state, mults.vault.essencePerHr, 1)}/hr)`],
    ['Lifetime Axiom Aether', fmt(state, u4.totalAetherAll)],
  ];

  if (!u4Dom.statsBuilt || u4Dom.statValNodes.length !== items.length) {
    const host = $('stats-grid');
    host.innerHTML = '';
    u4Dom.statValNodes = items.map(([l]) => {
      const box = document.createElement('div');
      box.className = 'stat-box';
      box.innerHTML = `<div class="label">${l}</div><div class="val"></div>`;
      host.appendChild(box);
      return box.querySelector('.val');
    });
    u4Dom.statsBuilt = true;
  }
  items.forEach(([, v], i) => {
    if (u4Dom.statValNodes[i].textContent !== v) u4Dom.statValNodes[i].textContent = v;
  });

  const curNot = state.settings?.notation || 'standard';
  const statsNotGroup = $('stats-notation-group');
  if (statsNotGroup) {
    for (const el of statsNotGroup.querySelectorAll('[data-notation]')) {
      el.classList.toggle('active', el.dataset.notation === curNot);
    }
  }
  const notGroup = $('notation-group');
  if (notGroup) {
    for (const el of notGroup.querySelectorAll('[data-notation]')) {
      el.classList.toggle('active', el.dataset.notation === curNot);
    }
  }

  $('u1-legacy-summary')?.classList.add('hidden');
  renderStatsAnalytics(state);

  const logSig = `${state.log.length}:${state.log[0]?.text || ''}`;
  if (logSig !== u4Dom.lastLogSig) {
    u4Dom.lastLogSig = logSig;
    $('chronicle-list').innerHTML = state.log
      .slice(0, 40)
      .map((entry) => `<div class="chronicle-item"><span class="muted">[${new Date(entry.t).toLocaleTimeString()}]</span> ${entry.text}</div>`)
      .join('');
  }
}

export function renderU4CombatBreakdown(state) {
  const modal = $('combat-breakdown-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  const u4 = state.u4;
  const mults = computeU4Multipliers(state);
  const cStats = getU4ConstructStats(state, mults);
  const eStats = getU4EnemyStats(state);
  const drops = getU4DropBreakdown(state, mults);
  const bd = mults.breakdown || {};

  const sig = `${u4.rift.zone}:${u4.rift.cell}:${u4.rift.constructs}:${u4.rift.stance}:${u4.rift.sector}:${u4.warden.discipline}:${fmt(state, cStats.attack)}:${fmt(state, eStats.maxHp)}`;
  if (sig === u4Dom.lastCbSig) return;
  u4Dom.lastCbSig = sig;

  const bdRow = (label, val, cls = '') =>
    `<div class="breakdown-row ${cls}"><span class="bd-label">${label}</span><span class="bd-val">${val}</span></div>`;
  const bdTotal = (label, val, cls = '') =>
    `<div class="breakdown-row total ${cls}"><span class="bd-label">${label}</span><span class="bd-val">${val}</span></div>`;

  const cTitle = $('cb-construct-title');
  if (cTitle) cTitle.textContent = `Citadel Squad (${u4.rift.constructs}) — ${fmt(state, cStats.attack)} ATK · ${fmt(state, cStats.maxHp)} HP`;
  const eTitle = $('cb-enemy-title');
  if (eTitle) eTitle.textContent = `Citadel Z${u4.rift.zone} (${drops.gridSize}×${drops.gridSize}) Cell ${u4.rift.cell} — ${fmt(state, eStats.maxHp)} HP · ${fmt(state, eStats.attack)} ATK`;

  // 1. Construct Squad ATK & HP Multiplier Sources (#cb-construct-rows)
  const cHost = $('cb-construct-rows');
  if (cHost) {
    const atkArr = Array.isArray(bd.atk) ? bd.atk : [];
    const hpArr = Array.isArray(bd.hp) ? bd.hp : [];
    const atkByLabel = Object.fromEntries(atkArr.map((f) => [f.label, f.value]));
    const hpByLabel = Object.fromEntries(hpArr.map((f) => [f.label, f.value]));
    const allLabels = [];
    for (const f of atkArr) if (!allLabels.includes(f.label)) allLabels.push(f.label);
    for (const f of hpArr) if (!allLabels.includes(f.label)) allLabels.push(f.label);

    const stance = RIFT_STANCES.find((s) => s.id === u4.rift.stance) || RIFT_STANCES[0];
    const cRows = [
      `<div class="bd-cols-hdr"><span>SOURCE</span><span>ATK</span><span>HP</span></div>`,
      `<div class="breakdown-row bd-pair"><span class="bd-label">Stance (${stance.name})</span><span class="bd-val">×${(stance.atkMult || 1).toFixed(2)}</span><span class="bd-val">×${(stance.defMult || 1).toFixed(2)}</span></div>`,
      ...allLabels.map((lbl) => {
        const av = atkByLabel[lbl];
        const hv = hpByLabel[lbl];
        return `<div class="breakdown-row bd-pair"><span class="bd-label">${lbl}</span><span class="bd-val">${av !== undefined ? `×${fmt(state, av, 2)}` : '—'}</span><span class="bd-val">${hv !== undefined ? `×${fmt(state, hv, 2)}` : '—'}</span></div>`;
      }),
      bdRow('Boss / Super-Boss Damage Mult', `×${fmt(state, mults.bossDmgMult || 1, 2)}`),
      bdRow('Barrier / Shield Damage Mult', `×${fmt(state, mults.barrierDmgMult || 1, 2)}`),
      bdTotal('Effective Squad ATK', fmt(state, cStats.attack), 'accent'),
      bdTotal('Effective Squad Max HP', fmt(state, cStats.maxHp), 'accent'),
    ];
    cHost.innerHTML = cRows.join('');
  }

  // 2. Attack Speed, Crit, Mitigation & Overkill (#cb-speed-rows)
  const sHost = $('cb-speed-rows');
  if (sHost) {
    const chronoLv = u4.armaments?.chrono_servo || 0;
    const tempoLv = u4.perks?.kinetic_tempo || 0;
    sHost.innerHTML = [
      bdRow('Base Attack Speed', `${U4_BALANCE.attackSpeedBase.toFixed(2)}/s`),
      bdRow(`Chrono Servo (Lv.${chronoLv})`, `+${(chronoLv * 0.02).toFixed(2)}/s`),
      bdRow(`Kinetic Tempo (Lv.${tempoLv})`, `+${(tempoLv * 0.02).toFixed(2)}/s`),
      bdTotal('Effective Attack Speed', `${mults.attackSpeed.toFixed(2)}/s (Cap ${U4_BALANCE.attackSpeedCap.toFixed(2)}/s)`, 'accent'),
      bdRow('Crit Chance / Mult', `${Math.round(mults.critChance * 100)}% · ${mults.critMult.toFixed(2)}×`),
      bdRow('Damage Mitigation', `${(mults.mitigation * 100).toFixed(1)}%`),
      bdRow('Reflect / Drain Ward', `${(mults.reflectWard * 100).toFixed(1)}%`),
      bdRow('Overkill Ceiling / Cells', `Z${mults.overkillMaxZone} · ${mults.overkillCells}/5 cells`),
    ].join('');
  }

  // 3. Enemy Stat Scaling & Lethal Boss Mechanics (#cb-enemy-rows)
  const eHost = $('cb-enemy-rows');
  if (eHost) {
    const bt = drops.bossTraits || {};
    const sc = eStats.scaling || {};
    const ePair = (label, hpVal, atkVal, cls = '') =>
      `<div class="breakdown-row bd-pair ${cls}"><span class="bd-label">${label}</span><span class="bd-val">${hpVal}</span><span class="bd-val">${atkVal}</span></div>`;

    const eRows = [
      `<div class="bd-cols-hdr"><span>ENEMY STAT SOURCE</span><span>HP</span><span>ATK</span></div>`,
      ePair(`Base Zone ${u4.rift.zone} Scaling`, fmt(state, sc.baseHp ?? eStats.maxHp), fmt(state, sc.baseAtk ?? eStats.attack)),
      ePair(`Cell #${u4.rift.cell}/${sc.cellCount || drops.gridSize * drops.gridSize} Progress`, `×${(sc.cellMult || 1).toFixed(3)}`, '×1.00'),
    ];
    if (eStats.isBoss) {
      const bossLbl = eStats.superBoss ? `Super-Boss (${eStats.superBoss.name})` : `Zone Boss (${eStats.archetype?.name || 'Boss'})`;
      eRows.push(
        ePair(
          `${bossLbl} Base × Arch`,
          `×${fmt(state, (sc.bossBaseHpMult || 1) * (sc.bossArchHpMult || 1), 2)}`,
          `×${fmt(state, sc.bossAtkFactor || 1, 2)}`,
          'warn'
        )
      );
      if ((sc.bossZoneHpScale || 1) > 1.0001) {
        const rampLbl = eStats.superBoss ? `Super-Boss Zone Ramp (Z${u4.rift.zone})` : `Boss Zone Ramp (Z${u4.rift.zone})`;
        eRows.push(ePair(rampLbl, `×${fmt(state, sc.bossZoneHpScale, 2)}`, '×1.00', 'warn'));
      }
    }
    if ((sc.sectorHpMult || 1) !== 1 || (sc.sectorAtkMult || 1) !== 1) {
      eRows.push(
        ePair(
          `Sector (${sc.sectorName || 'Core'})`,
          `×${(sc.sectorHpMult || 1).toFixed(2)}`,
          `×${(sc.sectorAtkMult || 1).toFixed(2)}`
        )
      );
    }
    if ((sc.chAtkMult || 1) > 1) {
      eRows.push(ePair('Challenge (Apex Citadel)', '×1.00', `×${sc.chAtkMult.toFixed(2)}`, 'warn'));
    }
    eRows.push(
      bdTotal('Final Enemy Max HP', `${fmt(state, eStats.maxHp)} HP`, 'warn'),
      bdTotal('Final Enemy ATK', `${fmt(state, eStats.attack)} ATK`, 'warn'),
      `<div class="bd-group-hdr">ACTIVE BOSS &amp; SUPER-BOSS MECHANICS</div>`,
      bdRow('Current Zone Grid', `Citadel Z${u4.rift.zone} (${drops.gridSize}×${drops.gridSize})`),
      bdRow(`Z${u4.rift.zone} Boss Archetype(s)`, (bt.archetypes?.length ? bt.archetypes.join(' + ') : bt.name) || 'Standard', 'warn')
    );
    if ((bt.reflectPct || 0) > 0) eRows.push(bdRow('Mirror Reflect', `${Math.round(bt.reflectPct * 100)}% reflected to Squad`, 'warn'));
    if ((bt.rampPerHit || 0) > 0) eRows.push(bdRow('Ramping Fury', `+${Math.round(bt.rampPerHit * 100)}% ATK per hit`, 'warn'));
    if ((bt.gravityDrainPct || 0) > 0) eRows.push(bdRow('Gravity Drain', `${Math.round(bt.gravityDrainPct * 100)}% Squad Max HP / hit`, 'warn'));
    if ((bt.armorMeltPerHit || 0) > 0) eRows.push(bdRow('Armor Melt', `-${Math.round(bt.armorMeltPerHit * 100)}% Mitigation / hit`, 'warn'));
    if ((bt.barrierPct || 0) > 0) eRows.push(bdRow('Periodic Barrier', `${Math.round(bt.barrierPct * 100)}% Max HP every ${bt.barrierPeriod} hits`, 'warn'));
    if ((bt.burstMult || 1) > 1) eRows.push(bdRow('Executioner Burst', `${bt.burstMult}× ATK every ${bt.burstPeriod} hits`, 'warn'));
    eHost.innerHTML = eRows.join('');
  }

  // 4. Void Dust & Axiom Shard Drops (#cb-loot-rows)
  const lTitle = $('cb-loot-title');
  if (lTitle) lTitle.textContent = 'Void Dust, Axiom Shards & Warden XP';
  const lHost = $('cb-loot-rows');
  if (lHost) {
    const dustArr = Array.isArray(bd.dust) ? bd.dust : [];
    const shardArr = Array.isArray(bd.shards) ? bd.shards : [];
    const sector = RIFT_SECTORS.find((s) => s.id === u4.rift.sector) || RIFT_SECTORS[0];
    const stance = RIFT_STANCES.find((s) => s.id === u4.rift.stance) || RIFT_STANCES[0];
    const shardsUnlocked = u4.rift.zone >= U4_BALANCE.shardStartZone;
    const bossXpClaimed = Boolean(u4.rift.bossClearedZonesRun?.[u4.rift.zone]);
    const lRows = [
      `<div class="bd-group-hdr">VOID DUST DROPS (Z${u4.rift.zone})</div>`,
      bdRow(`Base Zone ${u4.rift.zone} Dust`, `${fmt(state, drops.baseDust ?? 0, 1)} Dust`),
      ...dustArr.map((f) => bdRow(f.label, `×${fmt(state, f.value, 2)}`)),
      bdRow(`Sector / Stance (${sector.name} · ${stance.name})`, `×${((sector.lootMult || 1) * (stance.lootMult || 1)).toFixed(2)}`),
      bdTotal('Expected Void Dust / Kill', `${fmt(state, drops.dustTotal, 0)} Dust`, 'accent'),
      `<div class="bd-group-hdr">ZONE BOSS AXIOM SHARDS</div>`,
      ...(shardsUnlocked
        ? [
            bdRow(`Base Zone ${u4.rift.zone} Shards`, `${fmt(state, drops.baseShards ?? 0, 1)} Shards`),
            ...shardArr.map((f) => bdRow(f.label, `×${fmt(state, f.value, 2)}`)),
            bdTotal(`Z${u4.rift.zone} Boss Banked Shards`, `+${fmt(state, drops.shardTotal, 0)} Shards`, 'accent'),
          ]
        : [bdRow('Eligibility', `Unlocks at Citadel Zone ${U4_BALANCE.shardStartZone}+ Boss`)]),
      `<div class="bd-group-hdr">WARDEN XP &amp; ROW-CLEAR CACHES</div>`,
      bdRow(
        bossXpClaimed ? 'Zone Boss XP (Claimed This Run)' : 'First-Clear Zone Boss XP',
        bossXpClaimed ? '0 XP (already cleared)' : `+${fmt(state, drops.wardenXpTotal, 0)} XP`,
        bossXpClaimed ? '' : 'accent'
      ),
      bdRow('Row-Clear Cache Multiplier', `×${fmt(state, mults.rowRewardMult, 2)}`),
    ];
    lHost.innerHTML = lRows.join('');
  }
}
