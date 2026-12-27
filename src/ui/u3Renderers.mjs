/**
 * Persistent-DOM UI Renderers for The Sovereign Expanse (Phases XIX–XXVI, Zones 1–300).
 * Strict Rule: NEVER overwrite interactive button containers with .innerHTML on the 50ms tick loop.
 * All tooltip numbers/names are derived single-source from u3Config.mjs & engine selectors.
 */

import { RIFT_STANCES, RIFT_SECTORS, GAME_VERSION } from '../engine/config.mjs';
import {
  U3_PHASES,
  U3_BALANCE,
  U3_TIERS,
  U3_BOSS_ARCHETYPES,
  U3_SUPER_BOSSES,
  U3_GRID_NODES,
  U3_ARMAMENTS,
  U3_AUTO_ARMAMENT_MODES,
  U3_CHASSIS,
  U3_WARDEN_DISCIPLINES,
  U3_WARDEN_TRAITS,
  U3_PERKS,
  U3_TRIALS,
  U3_CONDUIT_TILES,
  U3_CONDUIT_CORES,
  U3_ASTROLABE_GEARS,
  U3_ASTROLABE_BODIES,
  U3_ASTROLABE_CROWNS,
} from '../engine/u3Config.mjs';
import {
  getU3GridDimension,
  getU3NodeMaxCopies,
  evaluateU3Grid,
} from '../engine/u3Grid.mjs';
import {
  isU3ConduitUnlocked,
  getU3ConduitDimensions,
  getU3ConduitCoreCost,
  getU3ConduitTileCost,
  evaluateU3Conduit,
} from '../engine/u3Conduit.mjs';
import {
  U3_ASTROLABE_SLOTS,
  isU3AstrolabeUnlocked,
  getU3AstrolabeRingCount,
  getU3AstrolabeCrownCost,
  evaluateU3Astrolabe,
} from '../engine/u3Astrolabe.mjs';
import {
  getU3CurrentPhase,
  getU3WardenXpRequired,
  getU3WardenBossXp,
  isU3PerkUnlocked,
  getVisibleU3Perks,
  getU3PerkCost,
  computeU3Multipliers,
  isU3TierUnlocked,
  getU3TierCost,
  getU3TierBulkCost,
  getU3TierProduction,
  getU3AetherPerSec,
  getU3ConstructCost,
  getU3ArmamentCost,
  getU3BossArchetype,
  getU3SuperBoss,
  getU3ConstructStats,
  getU3EnemyStats,
  getU3ZoneEchoReward,
  getU3DropBreakdown,
  canSovereignAscend,
} from '../engine/u3Engine.mjs';
import {
  BN_ZERO,
  bn,
  bnPow10,
  bnAdd,
  bnSub,
  bnMul,
  bnGte,
  bnLt,
  bnIsFinite,
  bnCalcMaxAffordable,
} from '../engine/bignum.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { renderSaveBadge, renderStatsAnalytics } from './renderers.mjs';
import { buildResonanceGridBoard, renderCellHeat, renderGridSummaryBoxes } from './gridShared.mjs';

const $ = (id) => document.getElementById(id);

function fmt(state, val, dec = 2) {
  return formatNumber(val, state.settings?.notation || 'standard', dec);
}

function setTip(el, title, body, formula = '') {
  if (!el) return;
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

function calcMaxU3Armament(state, armId) {
  const u3 = state.u3;
  const cfg = U3_ARMAMENTS.find((a) => a.id === armId);
  if (!u3 || !cfg || u3.trials?.active === 't_unarmed_expanse') return 0;
  let lv = u3.armaments[armId] || 0;
  let remA = bn(u3.aether);
  let remD = u3.dust;
  let count = 0;
  const orig = u3.armaments[armId];
  while (lv < cfg.maxLevel && count < 100) {
    u3.armaments[armId] = lv;
    const c = getU3ArmamentCost(state, armId);
    if (!bnIsFinite(c.aether) || bnLt(remA, c.aether) || remD < c.dust) break;
    remA = bnSub(remA, c.aether);
    remD -= c.dust;
    lv++;
    count++;
  }
  u3.armaments[armId] = orig;
  return count;
}

function formatUnlockReq(req) {
  if (!req || req.type === 'always') return '';
  if (req.type === 'zone') return `Z${req.value}`;
  if (req.type === 'superBoss') {
    const sb = U3_SUPER_BOSSES.find((s) => s.id === req.value);
    return sb ? `Z${sb.zone} Super-Boss` : req.value;
  }
  if (req.type === 'trial') {
    const tr = U3_TRIALS.find((t) => t.id === req.value);
    return tr ? tr.name.replace('Sovereign Trial: ', '') : req.value;
  }
  if (req.type === 'conduitTier') return `Conduit Cores ${req.value}+`;
  if (req.type === 'astrolabeCrown') return `Astrolabe Crowns ${req.value}+`;
  if (req.type === 'ascensions') return `${req.value}+ Ascension`;
  return '';
}

const u3Dom = {
  autoBuilt: false,
  autoNodes: {},
  tiersBuilt: false,
  tierNodes: [],
  overviewBuilt: false,
  overviewNodes: {},
  riftCellsBuilt: false,
  riftCellNodes: [],
  stanceBuilt: false,
  stanceNodes: {},
  sectorBuilt: false,
  sectorNodes: {},
  armamentsBuilt: false,
  armamentNodes: {},
  autoArmBuilt: false,
  autoArmNodes: {},
  chassisBuilt: false,
  chassisNodes: {},
  wardenDiscBuilt: false,
  wardenDiscNodes: {},
  expWardenDiscBuilt: false,
  expWardenDiscNodes: {},
  wardenTraitsBuilt: false,
  wardenTraitNodes: {},
  gridDim: 0,
  gridCells: [],
  lastSynergySig: '',
  paletteBuilt: false,
  paletteNodes: {},
  perksBuilt: false,
  perkNodes: {},
  trialsBuilt: false,
  trialNodes: {},
  conduitKey: '',
  conduitCells: [],
  lastConduitFlowSig: '',
  conduitPaletteBuilt: false,
  conduitPaletteNodes: {},
  conduitCoresBuilt: false,
  conduitCoreNodes: {},
  astrolabeRingCount: 0,
  astrolabeRingRows: [],
  astrolabeCrownsBuilt: false,
  astrolabeCrownNodes: {},
  astrolabeBodiesRefBuilt: false,
  astrolabeBodyRefNodes: {},
  astrolabeSvgBuilt: false,
  astrolabeSvgRingCount: 0,
  astrolabeSvgNodes: null,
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

export function resetU3DomCache() {
  u3Dom.autoBuilt = false;
  u3Dom.tiersBuilt = false;
  u3Dom.overviewBuilt = false;
  u3Dom.riftCellsBuilt = false;
  u3Dom.stanceBuilt = false;
  u3Dom.sectorBuilt = false;
  u3Dom.armamentsBuilt = false;
  u3Dom.autoArmBuilt = false;
  u3Dom.chassisBuilt = false;
  u3Dom.wardenDiscBuilt = false;
  u3Dom.expWardenDiscBuilt = false;
  u3Dom.wardenTraitsBuilt = false;
  u3Dom.gridDim = 0;
  u3Dom.lastSynergySig = '';
  u3Dom.paletteBuilt = false;
  u3Dom.perksBuilt = false;
  u3Dom.trialsBuilt = false;
  u3Dom.conduitKey = '';
  u3Dom.lastConduitFlowSig = '';
  u3Dom.conduitPaletteBuilt = false;
  u3Dom.conduitCoresBuilt = false;
  u3Dom.astrolabeRingCount = 0;
  u3Dom.astrolabeCrownsBuilt = false;
  u3Dom.astrolabeBodiesRefBuilt = false;
  u3Dom.astrolabeSvgBuilt = false;
  u3Dom.astrolabeSvgRingCount = 0;
  u3Dom.astrolabeSvgNodes = null;
  u3Dom.statsBuilt = false;
  u3Dom.statValNodes = [];
  u3Dom.lastSbBoxSig = '';
  u3Dom.lastSbBannerSig = '';
  u3Dom.lastLogSig = '';
  u3Dom.lastCbSig = '';
  u3Dom.lastAutoPerkPctSynced = null;
  u3Dom.lastAutoNebulaSynced = null;
  u3Dom.lastFarmUntilSynced = null;
  u3Dom.lastHarvestAtSynced = null;
}

const U3_AUTO_SPECS = [
  { key: 'autoForge', label: 'Auto-Forge', perk: 'auto_forge', desc: 'Automatically purchases Sovereign Forge Tiers.' },
  { key: 'autoDeploy', label: 'Auto-Deploy', perk: 'auto_forge', desc: 'Automatically deploys Sovereign Constructs.' },
  { key: 'autoArmaments', label: 'Auto-Armaments', perk: 'auto_armaments', desc: 'Automatically upgrades Sovereign Armaments using your chosen priority.' },
  { key: 'autoChassis', label: 'Auto-Chassis', perk: 'auto_chassis', desc: 'Automatically upgrades Construct Chassis Evolutions when affordable.' },
  { key: 'autoPerks', label: 'Auto-Perks', perk: 'auto_perks', desc: 'Automatically purchases cheapest Sovereign Perks within your % Echo budget.' },
  { key: 'autoConduit', label: 'Auto-Conduit', perk: 'auto_conduit', desc: 'Automatically purchases affordable Harmonic Core upgrades.' },
  { key: 'autoAstrolabe', label: 'Auto-Astrolabe', perk: 'auto_astrolabe', desc: 'Automatically purchases affordable Celestial Crown upgrades.' },
];

export function renderU3Header(state, lastSaveAt, lastSaveStorage = 'cookie', saveClash = null) {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  const phase = getU3CurrentPhase(u3);

  $('game-version').textContent = `v${GAME_VERSION}`;
  $('hdr-u2-badge')?.classList.add('hidden');
  $('hdr-u3-badge')?.classList.remove('hidden');
  $('phase-label').textContent = `Phase ${phase.roman} · ${phase.name}`;

  // Compute Aether/sec from S1 (BigNum-safe)
  const aetherPerSec = getU3AetherPerSec(state, mults);
  $('hdr-aether').textContent = fmt(state, u3.aether);
  $('hdr-aether-rate').textContent = `+${fmt(state, aetherPerSec)}/s`;

  // Hide U1 & U2 pills
  for (const id of [
    'hdr-shards-pill',
    'hdr-chronons-pill',
    'hdr-eternity-pill',
    'hdr-cores-pill',
    'hdr-u2-dust-pill',
    'hdr-u2-void-pill',
    'hdr-u2-prism-pill',
    'hdr-u2-pearl-pill',
  ]) {
    $(id)?.classList.add('hidden');
  }

  // Zone pill
  $('hdr-zone-pill')?.classList.remove('hidden');
  $('hdr-zone').textContent = `Z${u3.rift.zone} · ${u3.rift.cell}/${U3_BALANCE.cellsPerZone}`;
  $('hdr-relics').textContent = `Best Z${u3.rift.maxZoneAll} · OK ${mults.overkillCells}`;

  // Sovereign Dust pill
  $('hdr-u3-dust-pill')?.classList.remove('hidden');
  $('hdr-u3-dust').textContent = fmt(state, u3.dust, 0);
  const totalArm = U3_ARMAMENTS.reduce((s, a) => s + (u3.armaments[a.id] || 0), 0);
  $('hdr-u3-dust-sub').textContent = `Armaments Lv.${totalArm}`;

  // Sovereign Echoes pill
  $('hdr-u3-echo-pill')?.classList.remove('hidden');
  $('hdr-u3-echo').textContent = fmt(state, u3.ascension.echoes, 0);
  $('hdr-u3-echo-next').textContent =
    u3.ascension.bankedEchoes > 0
      ? `+${fmt(state, u3.ascension.bankedEchoes, 0)} banked`
      : `Clear Z${U3_BALANCE.echoStartZone}+`;

  // Lumens pill (Z30+)
  const condUnl = isU3ConduitUnlocked(state);
  $('hdr-u3-lumens-pill')?.classList.toggle('hidden', !condUnl);
  if (condUnl) {
    $('hdr-u3-lumens').textContent = fmt(state, u3.conduit.lumens, 0);
    $('hdr-u3-lumens-rate').textContent = `+${fmt(state, mults.conduit?.lumensPerHr || 0, 1)}/hr`;
  }

  // Harmonics pill (Z65+)
  const astUnl = isU3AstrolabeUnlocked(state);
  $('hdr-u3-harmonics-pill')?.classList.toggle('hidden', !astUnl);
  if (astUnl) {
    $('hdr-u3-harmonics').textContent = fmt(state, u3.astrolabe.harmonics, 0);
    $('hdr-u3-harmonics-rate').textContent = `+${fmt(state, mults.astrolabe?.harmonicsPerHr || 0, 1)}/hr`;
  }

  // Overdrive button
  const odBtn = $('btn-overdrive');
  odBtn.disabled = false;
  const odLocked = u3.trials?.active === 't_prism_trial';
  const odActive = Boolean(u3.overdrive.active && !odLocked);
  const odUnavail = odLocked || (!odActive && u3.overdrive.bankSeconds < 1);
  odBtn.classList.toggle('active', odActive);
  odBtn.classList.toggle('unavailable', odUnavail);
  $('od-label').textContent = odLocked
    ? 'Overdrive: LOCKED'
    : odActive
    ? `OVERDRIVE ${U3_BALANCE.overdriveMult}× (${Math.ceil(u3.overdrive.bankSeconds)}s)`
    : `Overdrive: ${Math.floor(u3.overdrive.bankSeconds)}s / ${U3_BALANCE.baseOverdriveCap}s`;
  setTip(
    odBtn,
    'Temporal Overdrive (Hotkey: O)',
    odLocked
      ? 'Overdrive is disabled during the Fractured Beam Trial.'
      : `Multiplies Sovereign Forge and Construct Attack by ${U3_BALANCE.overdriveMult}× while active.`,
    `Bank: ${Math.floor(u3.overdrive.bankSeconds)}s / ${U3_BALANCE.baseOverdriveCap}s (+${U3_BALANCE.baseOverdriveGenPerSec}/s)`
  );

  // Goal Banner
  const nextSb = U3_SUPER_BOSSES.find((sb) => !u3.superBossesCleared?.[sb.id]);
  let goalText = `Phase ${phase.roman} · ${phase.name} — Best Zone ${u3.rift.maxZoneAll} / ${U3_BALANCE.maxZone}`;
  if (u3.ascension.sovereignCleared) {
    goalText = `♛ Sovereign Apex Conquered (Z300+)! Endless Sovereign Mode Active · Best Zone: Z${u3.rift.maxZoneAll}`;
  } else if (u3.rift.maxZoneAll < U3_BALANCE.echoStartZone) {
    goalText = `Next Goal: Clear Zone ${U3_BALANCE.echoStartZone} to begin banking Sovereign Echoes per Zone Boss (Best: Z${u3.rift.maxZoneAll})`;
  } else if (!condUnl) {
    goalText = `Next Goal: Clear Zone ${U3_BALANCE.conduitUnlockZone} to unlock the Harmonic Prism Conduit (Best: Z${u3.rift.maxZoneAll})`;
  } else if (!astUnl) {
    goalText = `Next Goal: Clear Zone ${U3_BALANCE.astrolabeUnlockZone} to unlock The Stellar Astrolabe (Best: Z${u3.rift.maxZoneAll})`;
  } else if (nextSb) {
    goalText = `Next Super-Boss: Z${nextSb.zone} ${nextSb.name} — ${nextSb.rewardDesc}`;
  }
  $('goal-banner-text').textContent = goalText;

  // Active Trial banner
  const chBanner = $('challenge-banner');
  if (u3.trials?.active) {
    const tr = U3_TRIALS.find((t) => t.id === u3.trials.active);
    chBanner.classList.remove('hidden');
    $('challenge-banner-text').textContent = `Active Trial: ${tr?.name || u3.trials.active} — Goal: Clear Zone ${tr?.goalZone || '?'} (Best: Z${u3.rift.maxZoneRun})`;
  } else {
    chBanner.classList.add('hidden');
  }

  renderSaveBadge(lastSaveAt, lastSaveStorage, saveClash, state.settings?.notation || 'standard');
}

export function renderU3AutomationStrip(state) {
  const strip = $('automation-strip');
  const host = $('auto-strip-pills');
  if (!strip || !host) return;
  if (!u3Dom.autoBuilt) {
    host.innerHTML = '';
    u3Dom.autoNodes = {};
    for (const sp of U3_AUTO_SPECS) {
      const btn = document.createElement('button');
      btn.className = 'auto-pill hidden';
      btn.dataset.u3AutoStrip = sp.key;
      btn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
      host.appendChild(btn);
      u3Dom.autoNodes[sp.key] = { btn, text: btn.querySelector('.auto-pill-text') };
    }
    u3Dom.autoBuilt = true;
  }
  const u3 = state.u3;
  let anyVis = false;
  for (const sp of U3_AUTO_SPECS) {
    const owned = (u3.perks?.[sp.perk] || 0) > 0;
    const refs = u3Dom.autoNodes[sp.key];
    refs.btn.classList.toggle('hidden', !owned);
    if (!owned) continue;
    anyVis = true;
    const on = u3.automation?.[sp.key] !== false;
    refs.btn.classList.toggle('on', on);
    refs.btn.classList.toggle('off', !on);
    refs.text.textContent = `${sp.label}: ${on ? 'ON' : 'OFF'}`;
    setTip(refs.btn, `${sp.label} (${on ? 'ON' : 'OFF'})`, `${sp.desc} Click to toggle.`);
  }
  strip.classList.toggle('hidden', !anyVis);
}

export function renderU3Tabs(state, activeTab) {
  const u3 = state.u3;
  $('tab-btn-rift')?.classList.remove('hidden', 'pulse');
  $('tab-btn-grid')?.classList.remove('hidden');
  $('tab-btn-conduit')?.classList.toggle('hidden', !isU3ConduitUnlocked(state));
  $('tab-btn-astrolabe')?.classList.toggle('hidden', !isU3AstrolabeUnlocked(state));

  const readyAsc = canSovereignAscend(state);
  $('tab-btn-prestige')?.classList.remove('hidden');
  $('tab-btn-prestige').textContent = 'Ascension';
  $('tab-btn-prestige').classList.toggle('pulse', readyAsc && activeTab !== 'prestige');

  // Rift subtabs: hide Incubators & Sentinel, show Sovereign Warden
  $('rift-subtabs')?.classList.remove('hidden');
  $('subtab-rift-incubators')?.classList.add('hidden');
  $('subtab-rift-sentinel')?.classList.add('hidden');
  $('subtab-rift-warden')?.classList.remove('hidden');

  // Prestige subtabs: Sovereign Ascension is the sole Prestige layer — hide redundant single-pill subtab bar
  $('prestige-subtabs')?.classList.add('hidden');
  for (const id of ['collapse', 'convergence', 'eternity', 'transcendence', 'u2_void', 'u2_fracture', 'u2_reckoning']) {
    $(`subtab-prestige-${id}`)?.classList.add('hidden');
  }
  $('subtab-prestige-u3_ascension')?.classList.remove('hidden');
}

export function renderU3Forge(state, buyMode = '1') {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);

  $('focus-card')?.classList.add('hidden');
  $('u3-forge-overview-card')?.classList.remove('hidden');

  const clickGain = U3_BALANCE.baseClickAether * mults.forgeMult;
  $('gather-amount').textContent = `+${fmt(state, clickGain)} Sovereign Aether`;
  for (const el of $('buy-mode-group')?.querySelectorAll('[data-buy]') || []) {
    el.classList.toggle('active', el.dataset.buy === buyMode);
  }

  if (!u3Dom.tiersBuilt) {
    const host = $('tiers-list');
    host.innerHTML = '';
    u3Dom.tierNodes = U3_TIERS.map((tier) => {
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
      return {
        row,
        counts: row.querySelector('.tier-counts'),
        desc: row.querySelector('.tier-desc'),
        prod: row.querySelector('.tier-prod'),
        barWrap: row.querySelector('.tier-milestone-bar'),
        barFill: row.querySelector('.tier-milestone-fill'),
        btn: row.querySelector('[data-tier-buy]'),
      };
    });
    u3Dom.tiersBuilt = true;
  }

  let lockedShown = 0;
  let anyAff = false;
  for (const tier of U3_TIERS) {
    const refs = u3Dom.tierNodes[tier.id];
    const unlocked = isU3TierUnlocked(state, tier.id);
    refs.row.classList.toggle('locked', !unlocked);

    if (!unlocked) {
      if (lockedShown >= 2) {
        refs.row.classList.add('hidden');
        continue;
      }
      lockedShown++;
      refs.row.classList.remove('hidden');
      refs.counts.textContent = '';
      refs.desc.textContent = `Clear Sovereign Zone ${tier.unlockZone}`;
      refs.prod.textContent = '';
      refs.barWrap.classList.add('hidden');
      refs.btn.disabled = true;
      refs.btn.textContent = 'Locked';
      setTip(refs.row, `${tier.short} · ${tier.name} — Locked`, tier.desc, `Clear Sovereign Zone ${tier.unlockZone} to unlock.`);
      continue;
    }

    refs.row.classList.remove('hidden');
    refs.barWrap.classList.remove('hidden');
    const t = u3.tiers[tier.id];
    const cost1 = getU3TierCost(state, tier.id);
    if (bnGte(u3.aether, cost1)) anyAff = true;
    const msCount = Math.floor(t.bought / tier.milestoneStep);
    const prog = t.bought % tier.milestoneStep;
    const msMult = Math.pow(tier.milestoneMult, msCount);
    const prod = getU3TierProduction(state, tier.id, mults);
    const targetName = tier.id === 0 ? 'Aether/s' : `${U3_TIERS[tier.id - 1].short}/s`;
    refs.counts.textContent = `×${fmt(state, t.amount, 1)} (${t.bought} bought · ${fmt(state, msMult, 2)}×)`;
    refs.desc.textContent = `${tier.desc} `;
    refs.prod.textContent = `+${fmt(state, prod)} ${targetName}`;
    refs.barFill.style.width = `${(prog / tier.milestoneStep) * 100}%`;

    let affordable = false;
    let label = '';
    if (buyMode === 'max') {
      const mInfo = bnCalcMaxAffordable(u3.aether, t.bought, Infinity, tier.baseCost, tier.costScale, 100);
      affordable = mInfo.count > 0;
      label = mInfo.count > 0 ? `Buy Max (+${mInfo.count}) · ${fmt(state, mInfo.total)}` : `Buy Max (${fmt(state, cost1)})`;
    } else {
      const qty = buyMode === '10' ? 10 : 1;
      const totalCost = getU3TierBulkCost(state, tier.id, qty);
      affordable = bnGte(u3.aether, totalCost);
      label = `Buy ×${qty} (${fmt(state, totalCost)})`;
    }
    refs.btn.disabled = !affordable;
    refs.btn.textContent = label;
    setTip(
      refs.row,
      `${tier.short} · ${tier.name}`,
      tier.desc,
      `Output: +${fmt(state, prod)} ${targetName} · Next milestone: ${prog}/${tier.milestoneStep} (${tier.milestoneMult}×) · Cost scale: ${tier.costScale}×`
    );
  }
  const buyAllBtn = $('btn-buy-all');
  if (buyAllBtn) buyAllBtn.disabled = !anyAff;

  // Overview card
  const phase = getU3CurrentPhase(u3);
  $('u3-overview-phase-sub').textContent = `Phase ${phase.roman} · ${phase.name} (Zones ${phase.minZone}–${phase.maxZone})`;
  $('u3-overview-asc-badge').textContent = `${u3.ascension.count} ${u3.ascension.count === 1 ? 'Ascension' : 'Ascensions'}`;

  if (!u3Dom.overviewBuilt) {
    const host = $('u3-overview-stats');
    host.innerHTML = '';
    const keys = [
      ['forge', 'Forge Output'],
      ['atk', 'Construct ATK Mult'],
      ['hp', 'Construct HP Mult'],
      ['echo', 'Echo Multiplier'],
      ['dust', 'Dust Multiplier'],
      ['warden', 'Sovereign Warden'],
    ];
    for (const [k, label] of keys) {
      const pill = document.createElement('div');
      pill.className = 'u3-ov-pill';
      pill.innerHTML = `<span class="muted">${label}</span><strong>1.00×</strong>`;
      host.appendChild(pill);
      u3Dom.overviewNodes[k] = pill.querySelector('strong');
    }
    u3Dom.overviewBuilt = true;
  }
  u3Dom.overviewNodes.forge.textContent = `${fmt(state, mults.forgeMult)}×`;
  u3Dom.overviewNodes.atk.textContent = `${fmt(state, mults.atkMult)}×`;
  u3Dom.overviewNodes.hp.textContent = `${fmt(state, mults.hpMult)}×`;
  u3Dom.overviewNodes.echo.textContent = `${fmt(state, mults.echoMult)}×`;
  u3Dom.overviewNodes.dust.textContent = `${fmt(state, mults.dustMult)}×`;
  u3Dom.overviewNodes.warden.textContent = `Lv.${u3.warden.level} (${fmt(state, mults.warden.powerBase)}×)`;

  const nextSb = U3_SUPER_BOSSES.find((sb) => !u3.superBossesCleared?.[sb.id]);
  const sbBox = $('u3-next-sb-box');
  if (sbBox) {
    const sbBoxSig = nextSb ? nextSb.id : 'all_cleared';
    if (sbBoxSig !== u3Dom.lastSbBoxSig) {
      u3Dom.lastSbBoxSig = sbBoxSig;
      if (nextSb) {
        sbBox.innerHTML = `<strong>Next Super-Boss — Zone ${nextSb.zone}: ${nextSb.name}</strong><br/><span class="muted">${nextSb.desc}</span><br/><span style="color:#fde68a;">Reward: ${nextSb.rewardDesc}</span>`;
      } else {
        sbBox.innerHTML = `<strong>♛ All 12 Super-Bosses Defeated!</strong><br/><span class="muted">You have conquered The Sovereign Apex (Z300) and unlocked Endless Sovereign Mode.</span>`;
      }
    }
  }
}

export function renderU3Rift(state) {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  const cStats = getU3ConstructStats(state, mults);
  const eStats = getU3EnemyStats(state);

  // Toggle U1/U2 vs U3 Rift sections
  $('u2-rift-extras')?.classList.add('hidden');
  $('u2-modulators-card')?.classList.add('hidden');
  $('rift-hazard-banner')?.classList.add('hidden');
  $('u2-expedition-aura-section')?.classList.add('hidden');
  $('u3-expedition-warden-section')?.classList.remove('hidden');
  $('relic-list')?.closest('.card')?.classList.add('hidden');
  $('u3-rift-right-card')?.classList.remove('hidden');

  // Build 20-cell progress strip lazily
  if (!u3Dom.riftCellsBuilt || u3Dom.riftCellNodes.length !== U3_BALANCE.cellsPerZone) {
    const host = $('rift-cells');
    host.innerHTML = '';
    u3Dom.riftCellNodes = [];
    for (let c = 1; c <= U3_BALANCE.cellsPerZone; c++) {
      const div = document.createElement('div');
      div.className = `zone-cell${c === U3_BALANCE.cellsPerZone ? ' boss' : ''}`;
      div.textContent = c === U3_BALANCE.cellsPerZone ? '★' : String(c);
      host.appendChild(div);
      u3Dom.riftCellNodes.push(div);
    }
    u3Dom.riftCellsBuilt = true;
  }

  $('rift-zone-title').textContent = `Sovereign Zone ${u3.rift.zone} (Cell ${u3.rift.cell}/${U3_BALANCE.cellsPerZone})`;
  const nextZoneEcho = getU3ZoneEchoReward(state, u3.rift.zone, mults);
  $('rift-zone-sub').textContent =
    u3.rift.zone >= U3_BALANCE.echoStartZone
      ? `Clearing Zone ${u3.rift.zone} Boss banks +${fmt(state, nextZoneEcho, 0)} Sovereign Echoes immediately!`
      : `Clear Zone ${U3_BALANCE.echoStartZone} Boss to begin banking Sovereign Echoes per Zone.`;
  $('rift-max-zone').textContent = `Best: Z${u3.rift.maxZoneRun} (Ever: Z${u3.rift.maxZoneAll})`;

  for (let c = 1; c <= U3_BALANCE.cellsPerZone; c++) {
    const el = u3Dom.riftCellNodes[c - 1];
    el.classList.toggle('cleared', c < u3.rift.cell);
    el.classList.toggle('current', c === u3.rift.cell);
  }

  // Super-Boss Banner (fixed-height 2-line clamp + full hover tooltip for Δ0px layout stability)
  const sbBanner = $('u3-superboss-banner');
  const zoneSb = getU3SuperBoss(u3.rift.zone);
  if (sbBanner) {
    if (zoneSb) {
      sbBanner.classList.remove('hidden');
      sbBanner.classList.toggle('active-sb', eStats.isBoss);
      const bannerSig = `sb:${zoneSb.zone}`;
      if (bannerSig !== u3Dom.lastSbBannerSig) {
        u3Dom.lastSbBannerSig = bannerSig;
        sbBanner.innerHTML = `<div class="u3-sb-text"><strong>♛ SUPER-BOSS ZONE ${zoneSb.zone}: ${zoneSb.name}</strong> · ${zoneSb.desc} <span style="color:#fde68a;">(${zoneSb.rewardDesc})</span></div>`;
      }
      setTip(sbBanner, `♛ Super-Boss Zone ${zoneSb.zone}: ${zoneSb.name}`, zoneSb.desc, `Reward: ${zoneSb.rewardDesc}`);
    } else {
      const nextSb = U3_SUPER_BOSSES.find((s) => s.zone > u3.rift.zone);
      sbBanner.classList.remove('hidden');
      sbBanner.classList.remove('active-sb');
      const bannerSig = nextSb ? `next:${nextSb.zone}:${u3.rift.zone}` : 'endless';
      if (bannerSig !== u3Dom.lastSbBannerSig) {
        u3Dom.lastSbBannerSig = bannerSig;
        sbBanner.innerHTML = nextSb
          ? `<div class="u3-sb-text">Next Super-Boss in <strong>${nextSb.zone - u3.rift.zone} zones</strong>: <strong>Z${nextSb.zone} ${nextSb.name}</strong> — <span class="muted">${nextSb.rewardDesc}</span></div>`
          : `<div class="u3-sb-text"><strong>♛ Beyond the Sovereign Apex</strong> — Endless Sovereign scaling active!</div>`;
      }
      if (nextSb) {
        setTip(sbBanner, `Upcoming Super-Boss — Zone ${nextSb.zone}: ${nextSb.name}`, nextSb.desc, `Reward: ${nextSb.rewardDesc}`);
      } else {
        setTip(sbBanner, '♛ Beyond the Sovereign Apex', 'All 12 Named Super-Bosses defeated. Endless Sovereign scaling is active!');
      }
    }
  }

  // Combatants
  $('rift-construct-count').textContent = String(u3.rift.constructs);
  $('rift-construct-atk').textContent = `${fmt(state, cStats.attack)} ATK · ${mults.attackSpeed.toFixed(2)}/s`;
  const cPct = cStats.maxHp > 0 ? Math.max(0, Math.min(100, (u3.rift.constructHp / cStats.maxHp) * 100)) : 0;
  $('rift-construct-hp-bar').style.width = `${cPct}%`;
  $('rift-construct-hp-text').textContent = `${fmt(state, u3.rift.constructHp)} / ${fmt(state, cStats.maxHp)} HP`;

  const zoneArch = eStats.archetype || getU3BossArchetype(u3.rift.zone);
  const sbTag = eStats.superBoss ? `♛ ${eStats.superBoss.name}` : `★ Z${u3.rift.zone} Boss · ${zoneArch.name}`;
  $('rift-enemy-name').textContent = eStats.isBoss ? sbTag : `Sovereign Sentinel #${u3.rift.cell}`;
  $('rift-enemy-atk').textContent = `${fmt(state, eStats.attack)} ATK`;
  const ePct = u3.rift.enemyMaxHp > 0 ? Math.max(0, Math.min(100, (u3.rift.enemyHp / u3.rift.enemyMaxHp) * 100)) : 0;
  $('rift-enemy-hp-bar').style.width = `${ePct}%`;
  $('rift-enemy-hp-text').textContent = `${fmt(state, u3.rift.enemyHp)} / ${fmt(state, u3.rift.enemyMaxHp)} HP`;

  // Boss Archetype preview row
  const archRow = $('u2-boss-archetype-row');
  const archBadge = $('u2-boss-archetype-badge');
  if (archRow && archBadge) {
    archRow.classList.remove('hidden');
    archBadge.className = `badge u2-arch-badge ${eStats.isBoss ? 'active' : 'preview'} arch-${zoneArch.id}`;
    archBadge.textContent = eStats.isBoss
      ? `Boss Trait: ${zoneArch.name}`
      : `Z${u3.rift.zone} Boss Trait: ${zoneArch.name}`;
    setTip(archBadge, `Boss Archetype: ${zoneArch.name}`, zoneArch.desc, `HP ${zoneArch.hpMult}× · ATK ${zoneArch.atkMult}× · Warden XP ${zoneArch.xpMult}×`);
  }

  $('rift-status-badge').textContent =
    u3.rift.constructs === 0 ? 'DEPLOY' : u3.rift.respawnTimer > 0 ? `REFORM ${u3.rift.respawnTimer.toFixed(1)}s` : 'ENGAGED';

  // Stances & Sectors
  if (!u3Dom.stanceBuilt) {
    const host = $('stance-grid');
    host.innerHTML = '';
    u3Dom.stanceNodes = {};
    for (const st of RIFT_STANCES) {
      const btn = document.createElement('button');
      btn.className = 'chip stance-btn';
      btn.dataset.stance = st.id;
      btn.textContent = st.name;
      setTip(btn, `Squad Stance: ${st.name}`, st.desc);
      host.appendChild(btn);
      u3Dom.stanceNodes[st.id] = btn;
    }
    u3Dom.stanceBuilt = true;
  }
  for (const st of RIFT_STANCES) {
    u3Dom.stanceNodes[st.id]?.classList.toggle('active', u3.rift.stance === st.id);
  }

  // Expedition Panel Sovereign Warden Discipline quick-switcher (matches U2 Sentinel Aura UX)
  if (!u3Dom.expWardenDiscBuilt) {
    const host = $('u3-expedition-warden-grid');
    if (host) {
      host.innerHTML = '';
      u3Dom.expWardenDiscNodes = {};
      for (const d of U3_WARDEN_DISCIPLINES) {
        const btn = document.createElement('button');
        btn.className = 'chip u2-aura-btn';
        btn.dataset.u3WardenDisc = d.id;
        btn.innerHTML = `<span class="u2-aura-name">${d.name}</span><span class="u2-aura-sub">${d.desc}</span>`;
        setTip(btn, `Warden Discipline: ${d.name}`, d.desc);
        host.appendChild(btn);
        u3Dom.expWardenDiscNodes[d.id] = btn;
      }
      u3Dom.expWardenDiscBuilt = true;
    }
  }
  const discLocked = u3.trials?.active === 't_minimal_chassis';
  const expWardenStatus = $('u3-exp-warden-status');
  if (expWardenStatus) expWardenStatus.textContent = discLocked ? '— DISABLED (Mk.I Crucible Trial)' : '';
  const curWardenDisc = u3.warden?.discipline || 'executioner';
  for (const d of U3_WARDEN_DISCIPLINES) {
    const btn = u3Dom.expWardenDiscNodes[d.id];
    if (!btn) continue;
    btn.classList.toggle('active', curWardenDisc === d.id);
    btn.disabled = discLocked;
  }

  if (!u3Dom.sectorBuilt) {
    const host = $('sector-grid');
    host.innerHTML = '';
    u3Dom.sectorNodes = {};
    for (const sec of RIFT_SECTORS) {
      const btn = document.createElement('button');
      btn.className = 'chip sector-btn';
      btn.dataset.sector = sec.id;
      btn.textContent = sec.name;
      host.appendChild(btn);
      u3Dom.sectorNodes[sec.id] = btn;
    }
    u3Dom.sectorBuilt = true;
  }
  const curSec = u3.rift.sector || 'core';
  const pendSec = u3.rift.pendingSector || null;
  for (const sec of RIFT_SECTORS) {
    const btn = u3Dom.sectorNodes[sec.id];
    const isAct = sec.id === curSec;
    const isQ = Boolean(pendSec && pendSec === sec.id && !isAct);
    btn.classList.toggle('active', isAct);
    btn.classList.toggle('queued', isQ);
    btn.textContent = isQ ? `${sec.name} (Next)` : sec.name;
    setTip(
      btn,
      `Rift Sector: ${sec.name}${isQ ? ' (Queued)' : ''}`,
      isQ
        ? `Queued for next Zone clear or squad respawn. ${sec.desc}`
        : sec.id === 'nebula'
          ? `${sec.desc} Switches immediately (refreshes current enemy).`
          : sec.desc,
      `Enemies: ${sec.hpMult}× HP / ${sec.atkMult}× ATK · Loot: ${sec.lootMult}× · Zone Skip: +${sec.zoneSkip} · Overdrive: ${sec.odMult}×`
    );
  }
  $('auto-nebula-row')?.classList.remove('hidden');
  const autoNeb = u3.rift.autoNebulaZone || 0;
  const autoNebIn = $('input-auto-nebula');
  if (autoNebIn && autoNeb !== u3Dom.lastAutoNebulaSynced) {
    u3Dom.lastAutoNebulaSynced = autoNeb;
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
    'Automatically switches to Relic Nebula upon reaching this Zone (persists across Ascensions). Manual switches to Relic Nebula apply immediately and refresh the current enemy.',
    autoNeb > 0 ? `Currently set to Zone ${autoNeb}` : 'Currently Off (enter a Zone number and click Set)'
  );

  // Deploy Construct button + rich Now -> Next ATK/HP tooltips
  const cCost = getU3ConstructCost(state);
  $('btn-build-construct').disabled = bnLt(u3.aether, cCost);
  $('construct-cost').textContent = fmt(state, cCost);
  $('btn-build-construct-max').disabled = bnLt(u3.aether, cCost);

  const curN = u3.rift.constructs || 0;
  const synPer = U3_BALANCE.constructSynergyPerUnit;
  const lateStart = U3_BALANCE.constructLateStart;
  const lateScale = U3_BALANCE.constructLateScale;
  const u3SquadFactor = (k) => k * (1 + synPer * k) * Math.pow(lateScale, Math.max(0, k - lateStart));
  const curFactor = u3SquadFactor(curN);
  const next1Factor = u3SquadFactor(curN + 1);
  const curStance = RIFT_STANCES.find((s) => s.id === u3.rift.stance) || RIFT_STANCES[0];
  const perFactorAtk = curFactor > 0 ? cStats.attack / curFactor : U3_BALANCE.constructBaseAtk * mults.atkMult * curStance.atkMult;
  const perFactorHp = curFactor > 0 ? cStats.maxHp / curFactor : U3_BALANCE.constructBaseHp * mults.hpMult * curStance.defMult;
  const nxt1Atk = perFactorAtk * next1Factor;
  const nxt1Hp = perFactorHp * next1Factor;
  const pct1 = curFactor > 0 ? ((next1Factor / curFactor - 1) * 100).toFixed(1) : '∞';
  const deployDesc = `Squad power scales super-linearly via n × (1 + ${synPer} × n), plus ${lateScale}× per unit past ${lateStart}.`;
  setTip(
    $('btn-build-construct'),
    'Deploy Sovereign Construct (+1)',
    deployDesc,
    `Squad: ${curN} → ${curN + 1} · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, nxt1Atk)} (+${pct1}%) · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, nxt1Hp)} (+${pct1}%) · Cost: ${fmt(state, cCost)} Aether`
  );

  let maxK = 0;
  let maxCostTotal = BN_ZERO;
  let remA = bn(u3.aether);
  let simCost = bn(cCost);
  while (maxK < 50 && bnIsFinite(simCost) && simCost.m > 0 && bnGte(remA, simCost)) {
    remA = bnSub(remA, simCost);
    maxCostTotal = bnAdd(maxCostTotal, simCost);
    maxK++;
    simCost = bnMul(simCost, U3_BALANCE.constructCostScale);
  }
  const nxtMaxFactor = u3SquadFactor(curN + maxK);
  const pctMax = curFactor > 0 && maxK > 0 ? ((nxtMaxFactor / curFactor - 1) * 100).toFixed(1) : '∞';
  setTip(
    $('btn-build-construct-max'),
    'Deploy Max Sovereign Constructs',
    deployDesc,
    maxK > 0
      ? `Squad: ${curN} → ${curN + maxK} (+${maxK}) · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFactorAtk * nxtMaxFactor)} (+${pctMax}%) · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFactorHp * nxtMaxFactor)} (+${pctMax}%) · Total: ${fmt(state, maxCostTotal)} Aether`
      : `Need ${fmt(state, cCost)} Aether for next Construct (Have: ${fmt(state, u3.aether)})`
  );

  // Sovereign Armaments
  $('u3-arm-dust-badge').textContent = `${fmt(state, u3.dust, 0)} Dust`;
  const hasAutoArm = (u3.perks?.auto_armaments || 0) > 0;
  const autoArmBar = $('u3-auto-arm-bar');
  if (autoArmBar) {
    autoArmBar.classList.toggle('hidden', !hasAutoArm);
    if (hasAutoArm && !u3Dom.autoArmBuilt) {
      const host = $('u3-auto-arm-btns');
      host.innerHTML = '';
      u3Dom.autoArmNodes = {};
      const nameMap = Object.fromEntries(U3_ARMAMENTS.map((a) => [a.id, a.name]));
      for (const m of Object.values(U3_AUTO_ARMAMENT_MODES)) {
        const btn = document.createElement('button');
        btn.className = 'chip';
        btn.dataset.u3ArmMode = m.id;
        btn.textContent = m.label;
        const names = m.armamentIds.map((id) => nameMap[id] || id).join(', ');
        setTip(
          btn,
          `Auto-Armament Priority: ${m.label}`,
          m.strategy === 'cheapest'
            ? `Upgrades the cheapest affordable Armament across all ${m.armamentIds.length} Sovereign Armaments (${names}).`
            : `Prioritizes ${names} in order whenever affordable.`
        );
        host.appendChild(btn);
        u3Dom.autoArmNodes[m.id] = btn;
      }
      u3Dom.autoArmBuilt = true;
    }
    if (hasAutoArm) {
      for (const m of Object.values(U3_AUTO_ARMAMENT_MODES)) {
        u3Dom.autoArmNodes[m.id]?.classList.toggle('active', (u3.autoArmamentMode || 'balanced') === m.id);
      }
    }
  }

  if (!u3Dom.armamentsBuilt) {
    const host = $('u3-armaments-list');
    host.innerHTML = '';
    u3Dom.armamentNodes = {};
    for (const arm of U3_ARMAMENTS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4><span style="color:${arm.color}">${arm.symbol}</span> ${arm.name} <span class="muted arm-lvl">Lv.0</span></h4>
          <p class="muted">${arm.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-shard-upgrade" data-u3-arm="${arm.id}"></button>
          <button class="btn-max-sm" data-u3-arm-max="${arm.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u3Dom.armamentNodes[arm.id] = {
        row,
        lvl: row.querySelector('.arm-lvl'),
        btn: row.querySelector('[data-u3-arm]'),
        btnMax: row.querySelector('[data-u3-arm-max]'),
      };
    }
    u3Dom.armamentsBuilt = true;
  }

  const unarmed = u3.trials?.active === 't_unarmed_expanse';
  const armExp = u3.trials?.completed?.t_unarmed_expanse ? 1.35 : 1.0;
  const wardenLv = u3.warden?.level || 0;
  const chTier = u3.chassisTier || 1;
  const expTag = armExp > 1 ? '^1.35' : '';
  let anyArmAff = false;
  for (const arm of U3_ARMAMENTS) {
    const refs = u3Dom.armamentNodes[arm.id];
    const lv = u3.armaments[arm.id] || 0;
    const maxed = lv >= arm.maxLevel;
    const cost = getU3ArmamentCost(state, arm.id);
    const canBuy = !unarmed && !maxed && bnGte(u3.aether, cost.aether) && u3.dust >= cost.dust;
    if (canBuy) anyArmAff = true;
    const maxCnt = unarmed || maxed ? 0 : calcMaxU3Armament(state, arm.id);
    refs.lvl.textContent = arm.maxLevel < Infinity ? `Lv.${lv}/${arm.maxLevel}` : `Lv.${lv}`;
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = unarmed ? 'DISABLED' : maxed ? 'MAXED' : `${fmt(state, cost.aether)} A · ${fmt(state, cost.dust, 0)} D`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = maxCnt <= 0;
    refs.btnMax.textContent = maxCnt > 0 ? `Max (+${maxCnt})` : 'Max';

    const nxtLv = maxed ? lv : lv + 1;
    let formulaLine = '';
    if (arm.id === 'edge') {
      const curA = lv > 0 ? Math.pow((1 + 0.22 * lv) * Math.pow(1.07, lv), armExp) : 1;
      const nxtA = Math.pow((1 + 0.22 * nxtLv) * Math.pow(1.07, nxtLv), armExp);
      formulaLine = `ATK = ((1 + 0.22×lv) × 1.07^lv)${expTag} · Now: ${fmt(state, curA, 2)}× → Next: ${fmt(state, nxtA, 2)}×`;
    } else if (arm.id === 'aegis') {
      const curH = lv > 0 ? Math.pow((1 + 0.24 * lv) * Math.pow(1.075, lv), armExp) : 1;
      const nxtH = Math.pow((1 + 0.24 * nxtLv) * Math.pow(1.075, nxtLv), armExp);
      const wMit = wardenLv >= 35 ? 0.10 : 0;
      const curM = Math.min(0.55, (lv / (lv + 25)) * 0.45 + wMit) * 100;
      const nxtM = Math.min(0.55, (nxtLv / (nxtLv + 25)) * 0.45 + wMit) * 100;
      formulaLine = `Mitigation = (lv / (lv + 25)) × 45% (+10% at Warden Lv.35, 55% cap) · HP: ${fmt(state, curH, 2)}× → ${fmt(state, nxtH, 2)}× · Mit: ${curM.toFixed(1)}% → ${nxtM.toFixed(1)}%`;
    } else if (arm.id === 'thrusters') {
      const gSpd = mults.grid?.attackSpeedMult || 1;
      const curS = (1 + 1.80 * (1 - Math.exp(-lv / 18))) * gSpd;
      const nxtS = (1 + 1.80 * (1 - Math.exp(-nxtLv / 18))) * gSpd;
      const curC = Math.min(60, lv * 2);
      const nxtC = Math.min(60, nxtLv * 2);
      const cMult = chTier >= 5 ? 3.5 : 2.5;
      formulaLine = `AtkSpd = (1 + 1.80×(1 − e^(−lv/18))) · Crit = min(60%, 2%×lv) @ ${cMult}× · Now: ${curS.toFixed(2)}/s (${curC}%) → Next: ${nxtS.toFixed(2)}/s (${nxtC}%)`;
    } else if (arm.id === 'siphon') {
      const curD = Math.pow(1.10, lv);
      const nxtD = Math.pow(1.10, nxtLv);
      const shredCap = chTier >= 4 ? 63 : 48;
      formulaLine = `Dust = 1.10^lv · Armor Shred = +4%/hit (cap ${shredCap}%${chTier >= 4 ? ' w/ Mk.IV' : ', 63% at Mk.IV'}) · Now: ${fmt(state, curD, 2)}× → Next: ${fmt(state, nxtD, 2)}×`;
    } else if (arm.id === 'capacitor') {
      const curE = Math.pow(1.035, lv);
      const nxtE = Math.pow(1.035, nxtLv);
      formulaLine = `Echoes = 1.035^lv · Overkill Carry = +1%/lv · Now: ${fmt(state, curE, 2)}× (+${lv}% carry) → Next: ${fmt(state, nxtE, 2)}× (+${nxtLv}% carry)`;
    }
    const costLine = maxed ? 'MAXED' : `Cost: ${fmt(state, cost.aether)} Aether + ${fmt(state, cost.dust, 0)} Dust`;
    setTip(refs.row, `${arm.symbol} ${arm.name} (Lv.${lv})`, arm.desc, `${formulaLine} · ${costLine}`);
  }
  const armBuyAllBtn = $('btn-u3-arm-buy-all');
  if (armBuyAllBtn) armBuyAllBtn.disabled = !anyArmAff;

  // Overkill & Chassis
  $('u3-overkill-readout').textContent = `Overkill: ${mults.overkillCells} cells · ${Math.round(mults.overkillCarry * 100)}% carry${mults.multiZoneOverkillCap > 0 ? ` · +${mults.multiZoneOverkillCap} Multi-Zone` : ''}${mults.zoneSkipBonus > 0 ? ` · +${mults.zoneSkipBonus} Skip` : ''}`;
  const nextCh = U3_CHASSIS.find((c) => c.tier === chTier + 1);
  const minimalTrial = u3.trials?.active === 't_minimal_chassis';
  const upChBtn = $('btn-u3-upgrade-chassis');
  if (upChBtn) {
    if (!nextCh) {
      upChBtn.disabled = true;
      upChBtn.textContent = 'Max Chassis (Mk.V)';
      setTip(upChBtn, 'Construct Chassis Maxed', 'Your Sovereign Constructs are running the Mk.V Sovereign Frame.');
    } else if (minimalTrial) {
      upChBtn.disabled = true;
      upChBtn.textContent = `DISABLED (Mk.I Trial)`;
      setTip(upChBtn, `${nextCh.name} — Disabled`, 'Chassis Evolutions are locked to Mk.I during the Mk.I Crucible Trial.', `Requires Z${nextCh.unlockZone} · Cost: ${fmt(state, nextCh.costAether)} Sovereign Aether`);
    } else {
      const canCh = (u3.rift.maxZoneAll || 1) >= nextCh.unlockZone && bnGte(u3.aether, nextCh.costAether);
      upChBtn.disabled = !canCh;
      upChBtn.textContent = `Evolve ${nextCh.name.split(' ')[0]} (${fmt(state, nextCh.costAether)} Aether)`;
      setTip(
        upChBtn,
        `Evolve Construct Chassis → ${nextCh.name}`,
        nextCh.desc,
        `Requires: Sovereign Zone ${nextCh.unlockZone} · Cost: ${fmt(state, nextCh.costAether)} Sovereign Aether`
      );
    }
  }

  if (!u3Dom.chassisBuilt) {
    const host = $('u3-chassis-list');
    host.innerHTML = '';
    u3Dom.chassisNodes = {};
    for (const ch of U3_CHASSIS) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div><strong>${ch.name}</strong><p class="muted">${ch.desc}</p></div><span class="badge ch-badge"></span>`;
      host.appendChild(row);
      u3Dom.chassisNodes[ch.id] = { row, badge: row.querySelector('.ch-badge') };
    }
    u3Dom.chassisBuilt = true;
  }
  for (const ch of U3_CHASSIS) {
    const refs = u3Dom.chassisNodes[ch.id];
    const active = chTier >= ch.tier;
    refs.row.classList.toggle('unlocked', active);
    refs.badge.className = `badge ${active ? '' : 'amber'}`;
    refs.badge.textContent = active ? 'ACTIVE' : `Z${ch.unlockZone} · ${fmt(state, ch.costAether)} Aether`;
    setTip(
      refs.row,
      ch.name,
      ch.desc,
      active ? 'Currently Active' : `Unlock: Sovereign Zone ${ch.unlockZone} · Cost: ${fmt(state, ch.costAether)} Sovereign Aether`
    );
  }
}

export function renderU3Warden(state) {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  const w = u3.warden;
  const reqXp = getU3WardenXpRequired(w.level);
  const bossXp = getU3WardenBossXp(state, u3.rift.zone, mults);
  const pct = Math.min(100, (w.xp / Math.max(1, reqXp)) * 100);

  $('u3-warden-lvl-badge').textContent = `Lv.${w.level}`;
  $('u3-warden-power-badge').textContent = `${fmt(state, mults.warden.powerBase, 2)}× Forge & Combat`;
  setTip(
    $('u3-warden-power-badge'),
    `Sovereign Warden Power (Lv.${w.level})`,
    `Base permanent multiplier to Sovereign Forge Output, Construct ATK, and Construct HP: ${U3_BALANCE.wardenPowerPerLevel}^level (plus unlocked Milestone Traits & Trial rewards).`,
    `Now: ${fmt(state, mults.warden.powerBase, 2)}× → Lv.${w.level + 1}: ${fmt(state, Math.pow(U3_BALANCE.wardenPowerPerLevel, w.level + 1), 2)}×`
  );
  $('u3-warden-boss-xp').textContent = u3.rift.bossClearedZonesRun?.[u3.rift.zone]
    ? `Zone ${u3.rift.zone} Boss XP: Claimed this run`
    : `Zone ${u3.rift.zone} Boss XP: +${fmt(state, bossXp, 0)}`;
  setTip(
    $('u3-warden-boss-xp'),
    'Sovereign Warden Boss XP',
    `Awarded on the first Boss clear of each Zone per Ascension: ${U3_BALANCE.wardenXpBase} × ${U3_BALANCE.wardenXpZoneGrowth}^(Z - 1) × Boss Archetype XP × Warden XP Mult.`,
    `Warden XP Mult: ${fmt(state, mults.wardenXpMult, 2)}×`
  );
  $('u3-warden-xp-text').textContent = `${fmt(state, w.xp, 0)} / ${fmt(state, reqXp, 0)} XP (${pct.toFixed(1)}%)`;
  $('u3-warden-xp-bar').style.width = `${pct.toFixed(1)}%`;
  $('u3-warden-total-xp').textContent = `Total XP: ${fmt(state, w.totalXp, 0)}`;

  const curDisc = U3_WARDEN_DISCIPLINES.find((d) => d.id === w.discipline) || U3_WARDEN_DISCIPLINES[0];
  $('u3-warden-disc-badge').textContent = curDisc.name;

  if (!u3Dom.wardenDiscBuilt) {
    const host = $('u3-warden-disc-grid');
    host.innerHTML = '';
    u3Dom.wardenDiscNodes = {};
    for (const d of U3_WARDEN_DISCIPLINES) {
      const btn = document.createElement('button');
      btn.className = 'chip u2-aura-btn';
      btn.dataset.u3WardenDisc = d.id;
      btn.innerHTML = `<span class="u2-aura-name">${d.name}</span><span class="u2-aura-sub">${d.desc}</span>`;
      setTip(btn, `Warden Discipline: ${d.name}`, d.desc);
      host.appendChild(btn);
      u3Dom.wardenDiscNodes[d.id] = btn;
    }
    u3Dom.wardenDiscBuilt = true;
  }
  for (const d of U3_WARDEN_DISCIPLINES) {
    u3Dom.wardenDiscNodes[d.id]?.classList.toggle('active', w.discipline === d.id);
  }

  if (!u3Dom.wardenTraitsBuilt) {
    const host = $('u3-warden-traits-list');
    host.innerHTML = '';
    u3Dom.wardenTraitNodes = {};
    for (const tr of U3_WARDEN_TRAITS) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div><strong>${tr.title}</strong><p class="muted">${tr.desc}</p></div><span class="badge ms-badge"></span>`;
      host.appendChild(row);
      u3Dom.wardenTraitNodes[tr.id] = { row, badge: row.querySelector('.ms-badge') };
    }
    u3Dom.wardenTraitsBuilt = true;
  }
  for (const tr of U3_WARDEN_TRAITS) {
    const refs = u3Dom.wardenTraitNodes[tr.id];
    const unl = w.level >= tr.level;
    refs.row.classList.toggle('unlocked', unl);
    refs.badge.className = `badge ${unl ? '' : 'amber'}`;
    refs.badge.textContent = unl ? 'UNLOCKED' : `Lv.${tr.level}`;
  }
}

export function invalidateU3GridSynergy() {
  u3Dom.lastSynergySig = '';
}

function renderU3GridTraces(state, g, dim, hoveredCell = null) {
  const wrapEl = $('resonance-grid-wrap');
  const svgEl = $('grid-synergy-svg');
  if (!wrapEl || !svgEl) return;
  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

  const u3 = state.u3;
  const links = g.links || {};
  const gridTraces = state.settings?.gridTraces === 'off' ? 'off' : state.settings?.gridTraces === 'hover' ? 'hover' : 'subtle';
  const effHover = hoveredCell !== null && hoveredCell >= 0 && hoveredCell < dim * dim && Boolean(u3.grid.cells[hoveredCell]) ? hoveredCell : null;
  const sig = `u3|${dim}|${effHover}|${gridTraces}|${Math.round(wrapRect.width)}x${Math.round(wrapRect.height)}|${JSON.stringify(links)}`;
  if (sig === u3Dom.lastSynergySig) return;
  u3Dom.lastSynergySig = sig;

  const allFocus = ['dimmed', 'focus-source', 'focus-amp-target', 'focus-diag-target', 'focus-line-target', 'focus-mirror-src', 'focus-thaw-target', 'focus-invert-target'];
  if (effHover === null) {
    for (let i = 0; i < dim * dim; i++) {
      const refs = u3Dom.gridCells[i];
      if (!refs) continue;
      refs.btn.classList.remove(...allFocus);
      refs.relTag.className = 'cell-rel-tag hidden';
      refs.relTag.textContent = '';
    }
  } else {
    const rel = new Map();
    const setRel = (idx, fCls, txt, tCls, prio) => {
      const p = rel.get(idx);
      if (!p || prio > p.prio) rel.set(idx, { fCls, txt, tCls, prio });
    };
    for (const l of links.amp || []) {
      if (l.from === effHover) setRel(l.to, 'focus-amp-target', 'NEXUS', 'rel-amp', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-amp-target', 'AMP', 'rel-amp', 2);
    }
    for (const l of links.diag || []) {
      if (l.from === effHover) setRel(l.to, 'focus-diag-target', 'DIAG', 'rel-diag', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-diag-target', 'DIAG', 'rel-diag', 2);
    }
    for (const l of links.relay || []) {
      if (l.from === effHover) setRel(l.to, 'focus-line-target', 'RELAY', 'rel-line', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-line-target', 'RELAY', 'rel-line', 2);
    }
    for (const l of links.beam || []) {
      if (l.from === effHover) setRel(l.to, 'focus-diag-target', 'BEAM', 'rel-diag', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-diag-target', 'BEAM', 'rel-diag', 2);
    }
    for (const l of links.dup || []) {
      if (l.from === effHover) setRel(l.to, 'focus-mirror-src', 'COPIED', 'rel-mirror', 4);
      else if (l.to === effHover) setRel(l.from, 'focus-mirror-src', 'COPIES', 'rel-mirror', 4);
    }
    for (const l of links.invert || []) {
      if (l.from === effHover) setRel(l.to, 'focus-invert-target', 'INVERT', 'rel-invert', 5);
      else if (l.to === effHover) setRel(l.from, 'focus-invert-target', 'INVERTS', 'rel-invert', 5);
    }
    for (const l of links.valve || []) {
      if (l.from === effHover) setRel(l.to, 'focus-thaw-target', 'VALVE', 'rel-thaw', 4);
      else if (l.to === effHover) setRel(l.from, 'focus-thaw-target', 'VALVE', 'rel-thaw', 4);
    }
    for (let i = 0; i < dim * dim; i++) {
      const refs = u3Dom.gridCells[i];
      if (!refs) continue;
      refs.btn.classList.remove(...allFocus);
      if (i === effHover) {
        refs.btn.classList.add('focus-source');
        refs.relTag.className = 'cell-rel-tag hidden';
      } else if (rel.has(i)) {
        const r = rel.get(i);
        refs.btn.classList.add(r.fCls);
        refs.relTag.className = `cell-rel-tag ${r.tCls}`;
        refs.relTag.textContent = r.txt;
      } else {
        refs.btn.classList.add('dimmed');
        refs.relTag.className = 'cell-rel-tag hidden';
      }
    }
  }

  const beams = [];
  if (gridTraces !== 'off') {
    const pushLinks = (arr, kind) => {
      for (const l of arr || []) {
        if (effHover !== null) {
          if (l.from === effHover || l.to === effHover) beams.push({ from: l.from, to: l.to, kind, active: true });
        } else if (gridTraces === 'subtle') {
          beams.push({ from: l.from, to: l.to, kind, active: false });
        }
      }
    };
    pushLinks(links.amp, 'amp');
    pushLinks(links.diag, 'diag');
    pushLinks(links.relay, 'relay');
    pushLinks(links.beam, 'beam');
    pushLinks(links.dup, 'dup');
    pushLinks(links.invert, 'invert');
    pushLinks(links.valve, 'valve');
  }

  if (beams.length === 0) {
    svgEl.innerHTML = '';
    return;
  }

  const centers = [];
  let cellSize = 60;
  for (let i = 0; i < dim * dim; i++) {
    const r = u3Dom.gridCells[i].btn.getBoundingClientRect();
    if (i === 0 && r.width > 0) cellSize = r.width;
    centers.push({ x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 });
  }
  const pairSet = new Set(beams.map((b) => `${b.from}:${b.to}`));
  const COLORS = {
    amp: '#c084fc',
    diag: '#f472b6',
    relay: '#34d399',
    beam: '#facc15',
    dup: '#818cf8',
    invert: '#f43f5e',
    valve: '#22d3ee',
  };
  const defs = `<defs>${Object.entries(COLORS).map(([k, c]) => `<marker id="u3-arrow-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${c}" /></marker>`).join('')}</defs>`;
  const inset = Math.max(10, cellSize * 0.28);
  const linesHtml = beams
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
      const perp = pairSet.has(`${b.to}:${b.from}`) ? 4.0 : 0;
      const ox = -uy * perp;
      const oy = ux * perp;
      return `<line class="synergy-beam beam-${b.kind} ${b.active ? 'active' : 'subtle'}" x1="${(a.x + ux * inset + ox).toFixed(1)}" y1="${(a.y + uy * inset + oy).toFixed(1)}" x2="${(c.x - ux * inset + ox).toFixed(1)}" y2="${(c.y - uy * inset + oy).toFixed(1)}" stroke="${COLORS[b.kind]}" stroke-width="${b.active ? 2.4 : 1.5}" marker-end="url(#u3-arrow-${b.kind})" />`;
    })
    .join('');

  svgEl.setAttribute('viewBox', `0 0 ${wrapRect.width.toFixed(1)} ${wrapRect.height.toFixed(1)}`);
  svgEl.innerHTML = defs + linesHtml;
}

export function renderU3Grid(state, selectedNodeId = null, hoveredCell = null) {
  const u3 = state.u3;
  const g = evaluateU3Grid(u3);
  const dim = g.dim;

  // Show U3 thermal gauge & loadouts, hide U1/U2 bars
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
  if (legendEl && legendEl.dataset.mode !== 'u3') {
    legendEl.dataset.mode = 'u3';
    legendEl.innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:#c084fc"></span>◎ Nexus</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#f472b6"></span>✕ Diag</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#34d399"></span>∿ Relay</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#facc15"></span>⇒ Beam</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#818cf8"></span>⧉ Dup</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#f43f5e"></span>⇄ Invert</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#22d3ee"></span>⚖ Valve</span>
    `;
  }

  $('grid-title').textContent = `${dim}×${dim} Sovereign Circuit`;
  const palSub = $('grid-palette-sub');
  if (palSub) palSub.textContent = 'Defeat Sovereign Zone Bosses to discover new Nodes. Expand to 4×4, 5×5, 6×6 & 7×7 via Ascension!';
  const clrGridBtn = $('btn-grid-clear');
  if (clrGridBtn) clrGridBtn.disabled = !u3.grid.cells.slice(0, dim * dim).some(Boolean);
  $('grid-anomaly-label').textContent =
    '3-Regime Thermal Circuit: Cryo (-3..-18) = Idle/Farm · Temperate (-2..+2) = Best Echo Harvest · Pyro (+3..+18) = Push Combat!';

  // Thermal badge + continuous gauge
  const tBadge = $('grid-thermal-badge');
  tBadge.className = `badge ${g.isMeltdown ? 'rose' : g.thermalRegime === 'cryo' ? '' : g.thermalRegime === 'pyro' ? 'amber' : 'purple'}`;
  tBadge.textContent = `Net Heat: ${g.netHeat >= 0 ? '+' : ''}${g.netHeat} (Meltdown >= +${g.meltdownLimit})`;

  const halfSpan = Math.max(Math.abs(U3_BALANCE.thermalMin), g.meltdownLimit + 2);
  const minH = -halfSpan;
  const maxH = halfSpan;
  const normPct = Math.max(0, Math.min(100, ((g.netHeat - minH) / (maxH - minH)) * 100));
  const zeroPct = 50;
  const marker = $('u3-tg-marker');
  const fill = $('u3-tg-fill');
  if (marker) marker.style.left = `${normPct.toFixed(1)}%`;
  if (fill) {
    const left = Math.min(zeroPct, normPct);
    const width = Math.abs(normPct - zeroPct);
    fill.style.left = `${left.toFixed(1)}%`;
    fill.style.width = `${width.toFixed(1)}%`;
    fill.style.background = g.isMeltdown
      ? '#f43f5e'
      : g.thermalRegime === 'cryo'
      ? 'linear-gradient(90deg, #0ea5e9, #38bdf8)'
      : g.thermalRegime === 'pyro'
      ? 'linear-gradient(90deg, #f59e0b, #f97316)'
      : 'linear-gradient(90deg, #10b981, #34d399)';
  }
  $('u3-tg-status').textContent = g.isMeltdown
    ? `⚠ MELTDOWN (+${g.netHeat} Heat)`
    : g.thermalRegime === 'cryo'
    ? `❄ Cryo Idle/Farm (${g.netHeat} Heat)`
    : g.thermalRegime === 'pyro'
    ? `🔥 Pyro Push (+${g.netHeat} Heat)`
    : `⚖ Temperate Harvest (${g.netHeat >= 0 ? '+' : ''}${g.netHeat} Heat)`;

  const thermalScale = (1 + (u3.perks?.thermal_amp || 0) * 0.15) * (u3.superBossesCleared?.sb_175 ? 1.25 : 1.0);
  const cryoTrialMult = u3.trials?.completed?.t_cold_iron ? 1.30 : 1.0;
  const maxCryo = Math.abs(U3_BALANCE.thermalMin);
  const coldIronPen = u3.trials?.active === 't_cold_iron' && g.netHeat > 0 ? ' · ⚠ Cold Iron: 0.25× ATK!' : '';

  if (g.isMeltdown) {
    $('u3-tg-effects').textContent = `Penalty: ${U3_BALANCE.meltdownPenalty}× Forge, Construct ATK & HP! Add Cryo Cores or Thermal Valves.${coldIronPen}`;
  } else if (g.thermalRegime === 'pyro') {
    const clampedPyro = Math.min(g.meltdownLimit - 1, g.netHeat);
    const f = clampedPyro / U3_BALANCE.thermalMax;
    const atkP = Math.round(f * U3_BALANCE.pyroAtkMax * thermalScale * 100);
    const spdP = Math.round(Math.min(1.2, f) * U3_BALANCE.pyroSpeedMax * 100);
    const sbP = Math.round(f * U3_BALANCE.pyroSuperBossMax * thermalScale * 100);
    const echoPen = Math.round(Math.min(1, f) * U3_BALANCE.pyroEchoPenaltyMax * 100);
    const dustPen = Math.round(Math.min(1, f) * U3_BALANCE.pyroDustPenaltyMax * 100);
    $('u3-tg-effects').textContent =
      `Pyro Push: +${atkP}% ATK · +${spdP}% Spd · +${sbP}% Super-Boss · +${g.overkillBonus} OK · -${echoPen}% Echoes · -${dustPen}% Dust${coldIronPen}`;
  } else if (g.thermalRegime === 'cryo') {
    const f = Math.min(maxCryo, -g.netHeat) / maxCryo;
    const fgP = Math.round(f * U3_BALANCE.cryoForgeMax * thermalScale * cryoTrialMult * 100);
    const duP = Math.round(f * U3_BALANCE.cryoDustMax * thermalScale * cryoTrialMult * 100);
    const wxP = Math.round(f * U3_BALANCE.cryoWardenXpMax * thermalScale * cryoTrialMult * 100);
    const hpP = Math.round(f * U3_BALANCE.cryoHpMax * thermalScale * cryoTrialMult * 100);
    const atkPen = Math.round(f * U3_BALANCE.cryoAtkPenaltyMax * 100);
    $('u3-tg-effects').textContent =
      `Cryo Idle/Farm: +${fgP}% Forge · +${duP}% Dust · +${wxP}% Warden XP · +${hpP}% HP · -${atkPen}% ATK`;
  } else {
    const tFactor = 1 - Math.abs(g.netHeat) * 0.20;
    const echoP = Math.round(tFactor * U3_BALANCE.tempEchoMax * thermalScale * 100);
    const cmbP = Math.round(tFactor * U3_BALANCE.tempCombatMax * thermalScale * 100);
    const fgP = Math.round(tFactor * U3_BALANCE.tempForgeDustMax * thermalScale * 100);
    $('u3-tg-effects').textContent =
      `Temperate Harvest: +${echoP}% Echoes · +${cmbP}% ATK/HP · +${fgP}% Forge/Dust${coldIronPen}`;
  }
  setTip(
    $('u3-thermal-gauge'),
    '3-Regime Thermal Polarity',
    `Cryo (-3..-18): Idle/Farm (+${Math.round(U3_BALANCE.cryoForgeMax * 100)}% Forge/Dust, +${Math.round(U3_BALANCE.cryoWardenXpMax * 100)}% Warden XP, +${Math.round(U3_BALANCE.cryoHpMax * 100)}% HP, -${Math.round(U3_BALANCE.cryoAtkPenaltyMax * 100)}% ATK). Temperate (-2..+2, peaks at 0): Best Echo Harvest (+${Math.round(U3_BALANCE.tempEchoMax * 100)}% Echoes, +${Math.round(U3_BALANCE.tempCombatMax * 100)}% ATK/HP, +${Math.round(U3_BALANCE.tempForgeDustMax * 100)}% Forge/Dust). Pyro (+3..+18): Push (+${Math.round(U3_BALANCE.pyroAtkMax * 100)}% ATK, +${Math.round(U3_BALANCE.pyroSpeedMax * 100)}% AtkSpd, +${Math.round(U3_BALANCE.pyroSuperBossMax * 100)}% Super-Boss, +3 OK, -${Math.round(U3_BALANCE.pyroEchoPenaltyMax * 100)}% Echoes).`,
    `Thermal Scale: ${thermalScale.toFixed(2)}× · Meltdown at >= +${g.meltdownLimit}`
  );

  // Loadout buttons
  for (const name of ['push', 'farm', 'harvest']) {
    const btn = document.querySelector(`[data-u3-loadout-load="${name}"]`);
    if (btn) btn.classList.toggle('active', u3.grid.activeLoadout === name);
  }
  const harvSaveBtn = document.querySelector('[data-u3-loadout-save="harvest"]');
  if (harvSaveBtn) harvSaveBtn.title = 'Save current circuit to Echo Harvest';
  const copyBpBtn = $('btn-u3-grid-copy-bp');
  if (copyBpBtn) copyBpBtn.title = 'Copy current circuit as an AFG3 blueprint';
  const pasteBpBtn = $('btn-u3-grid-paste-bp');
  if (pasteBpBtn) pasteBpBtn.title = 'Paste an AFG3 circuit blueprint';

  // Auto-Loadout Swap bar (unlocked by auto_loadout perk)
  const autoLoadBar = $('u3-auto-loadout-bar');
  const hasAutoLoad = (u3.perks?.auto_loadout || 0) > 0;
  if (autoLoadBar) {
    autoLoadBar.classList.toggle('hidden', !hasAutoLoad);
    if (hasAutoLoad) {
      const al = u3.grid.autoLoadout || { enabled: false, farmUntilZone: 0, harvestAtZone: 0 };
      const tBtn = $('btn-u3-auto-loadout-toggle');
      tBtn.classList.toggle('active', Boolean(al.enabled));
      tBtn.textContent = `Auto-Swap: ${al.enabled ? 'ON' : 'OFF'}`;
      const fInp = $('input-u3-farm-until');
      if (fInp && al.farmUntilZone !== u3Dom.lastFarmUntilSynced) {
        u3Dom.lastFarmUntilSynced = al.farmUntilZone;
        if (document.activeElement !== fInp) fInp.value = String(al.farmUntilZone || 0);
      }
      const hInp = $('input-u3-harvest-at');
      if (hInp && al.harvestAtZone !== u3Dom.lastHarvestAtSynced) {
        u3Dom.lastHarvestAtSynced = al.harvestAtZone;
        if (document.activeElement !== hInp) hInp.value = String(al.harvestAtZone || 0);
      }
    }
  }

  // Build grid cells lazily when dim changes (shared unified DOM anatomy across all 3 Continua)
  const gridEl = $('resonance-grid');
  if (u3Dom.gridDim !== dim) {
    u3Dom.gridDim = dim;
    u3Dom.gridCells = buildResonanceGridBoard(gridEl, dim);
    u3Dom.lastSynergySig = '';
  }

  for (let i = 0; i < dim * dim; i++) {
    const nid = u3.grid.cells[i];
    const node = nid ? U3_GRID_NODES[nid] : null;
    const refs = u3Dom.gridCells[i];
    const pwr = g.cellMults?.[i] || 0;
    const effHeat = node ? (g.cellHeats?.[i] ?? node.heat ?? 0) : null;
    refs.btn.classList.toggle('filled', Boolean(node));
    refs.btn.draggable = Boolean(node);
    refs.btn.style.borderColor = node ? node.color : '';
    if (node) {
      renderCellHeat(refs.heat, effHeat);
      refs.power.textContent = pwr > 0 ? `×${(pwr + 1e-9).toFixed(1)}` : '';
      refs.sym.textContent = node.symbol;
      refs.sym.style.color = node.color;
      refs.name.textContent = node.name.split(' ')[0];
      setTip(
        refs.btn,
        `${node.symbol} ${node.name} (Slot #${i + 1})`,
        `${node.desc} Right-click to clear.`,
        `Effective Heat: ${effHeat >= 0 ? `+${effHeat}` : effHeat} · Power: ×${pwr.toFixed(2)}`
      );
    } else {
      renderCellHeat(refs.heat, null);
      refs.power.textContent = '';
      refs.sym.textContent = '';
      refs.sym.style.color = '';
      refs.name.textContent = selectedNodeId ? '+ Place' : 'Empty';
      setTip(refs.btn, `Empty Sovereign Slot #${i + 1}`, 'Select or drag a Sovereign Resonance Node here.');
    }
  }

  renderU3GridTraces(state, g, dim, hoveredCell);

  // Unified persistent .stat-box Summary (zero 50ms .innerHTML thrashing)
  renderGridSummaryBoxes($('grid-summary'), [
    { key: 'u3-forge', label: 'Sovereign Forge', value: `${fmt(state, g.forgeMult, 2)}×`, color: 'var(--cyan)' },
    { key: 'u3-combat', label: 'Construct ATK / HP', value: `${fmt(state, g.atkMult, 2)}× / ${fmt(state, g.hpMult, 2)}×`, color: 'var(--amber)' },
    { key: 'u3-dust', label: 'Sovereign Dust', value: `${fmt(state, g.dustMult, 2)}×`, color: 'var(--rose)' },
    { key: 'u3-echo', label: 'Sovereign Echoes', value: `${fmt(state, g.echoMult, 2)}×`, color: '#c084fc' },
    { key: 'u3-warden', label: 'Warden XP', value: `${fmt(state, g.wardenXpMult, 2)}×`, color: '#818cf8' },
    { key: 'u3-heat', label: 'Thermal Regime', value: `${g.netHeat >= 0 ? '+' : ''}${g.netHeat} (${g.thermalRegime.toUpperCase()})` },
  ]);

  // Palette (persistent DOM)
  if (!u3Dom.paletteBuilt) {
    const pal = $('node-palette');
    pal.innerHTML = '';
    u3Dom.paletteNodes = {};
    for (const node of Object.values(U3_GRID_NODES)) {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.dataset.nodeId = node.id;
      btn.draggable = true;
      btn.innerHTML = `
        <div>
          <div><strong style="color:${node.color}">${node.symbol} ${node.name}</strong> <span class="muted small">[Heat ${node.heat >= 0 ? '+' : ''}${node.heat}]</span></div>
          <div class="muted">${node.desc}</div>
        </div>
        <span class="badge pal-badge"></span>
      `;
      pal.appendChild(btn);
      u3Dom.paletteNodes[node.id] = { btn, badge: btn.querySelector('.pal-badge') };
    }
    u3Dom.paletteBuilt = true;
  }

  const placedCounts = {};
  for (let i = 0; i < dim * dim; i++) {
    const id = u3.grid.cells[i];
    if (id) placedCounts[id] = (placedCounts[id] || 0) + 1;
  }
  const unlockedSet = new Set(u3.grid.unlockedNodes || []);
  let lockedNodesShown = 0;
  for (const node of Object.values(U3_GRID_NODES)) {
    const refs = u3Dom.paletteNodes[node.id];
    const unl = unlockedSet.has(node.id) || (u3.rift.maxZoneAll || 1) >= node.unlockZone;
    if (!unl) {
      if (lockedNodesShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedNodesShown++;
    }
    refs.btn.classList.remove('hidden');
    const placed = placedCounts[node.id] || 0;
    const cap = getU3NodeMaxCopies(u3, node.id);
    refs.btn.classList.toggle('locked', !unl);
    refs.btn.classList.toggle('selected', selectedNodeId === node.id);
    refs.btn.disabled = !unl;
    refs.btn.draggable = unl;
    refs.badge.textContent = unl ? `${placed}/${cap}` : `Z${node.unlockZone}`;
    setTip(refs.btn, `${node.symbol} ${node.name}`, node.desc, unl ? `Placed: ${placed}/${cap} · Heat: ${node.heat >= 0 ? '+' : ''}${node.heat}` : `Unlocks at Zone ${node.unlockZone}`);
  }
}

const U3_WALL_BREAKER_POWER = {
  wall_breaker_1: 1.85,
  wall_breaker_2: 2.10,
  wall_breaker_3: 2.40,
  wall_breaker_4: 2.85,
};

function formatU3PerkTipFormula(state, pk, lv, cost, maxed) {
  const u3 = state.u3;
  const costStr = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Sovereign Echoes`;
  if (pk.maxLevel <= 1) return costStr;

  const nxt = maxed ? lv : lv + 1;
  const powPair = (base, label) => `${label}: ${fmt(state, Math.pow(base, lv), 2)}× → ${fmt(state, Math.pow(base, nxt), 2)}×`;
  const linPair = (step, label) => `${label}: ${(1 + lv * step).toFixed(2)}× → ${(1 + nxt * step).toFixed(2)}×`;
  const wSpd = (u3.warden?.level || 0) >= 25 ? 0.10 : 0;
  const cap = U3_BALANCE.minigameSpeedCap;

  let detail = '';
  switch (pk.id) {
    case 'forge_power':
      detail = powPair(2.25, 'Forge');
      break;
    case 'combat_power':
      detail = powPair(2.20, 'Construct Power');
      break;
    case 'echo_amplifier':
      detail = powPair(1.38, 'Echoes');
      break;
    case 'dust_harvester':
      detail = powPair(1.75, 'Dust');
      break;
    case 'overkill_surge':
      detail = `Overkill: +${lv} → +${nxt} cells · Carry: +${lv * 8}% → +${nxt * 8}%`;
      break;
    case 'warden_xp_boost':
      detail = linPair(0.45, 'Warden XP');
      break;
    case 'start_aether': {
      const aNow = lv > 0 ? bnPow10(4 + 2 * lv) : bn(10);
      const aNxt = bnPow10(4 + 2 * nxt);
      detail = `Start Aether: ${fmt(state, aNow)} → ${fmt(state, aNxt)} (10^(4+2×lv))`;
      break;
    }
    case 'conduit_efficiency':
      detail = powPair(1.65, 'Lumens');
      break;
    case 'conduit_speed_1':
    case 'astrolabe_speed_1': {
      const sNow = Math.min(cap, 1 + lv * 0.03 + wSpd);
      const sNxt = Math.min(cap, 1 + nxt * 0.03 + wSpd);
      detail = `Speed: ${sNow.toFixed(2)}× → ${sNxt.toFixed(2)}× (cap ${cap.toFixed(2)}×)`;
      break;
    }
    case 'zone_skip_1':
      detail = `Zone Skip: +${lv} → +${nxt} (up to 50% of Highest Zone)`;
      break;
    case 'astrolabe_harmony':
      detail = powPair(1.70, 'Harmonics');
      break;
    case 'multi_overkill':
      detail = `Multi-Zone Cascade: +${lv} → +${nxt} Zones`;
      break;
    case 'armament_mastery': {
      const rNow = Math.min(0.06, lv * 0.005);
      const rNxt = Math.min(0.06, nxt * 0.005);
      detail = `Cost Scale: −${rNow.toFixed(3)} → −${rNxt.toFixed(3)} (−0.005/lv, cap −0.060, floors 1.14×/1.12×) · ${powPair(1.45, 'Power')}`;
      break;
    }
    case 'syzygy_amp':
      detail = `Alignment: +${lv * 20}% → +${nxt * 20}% · ${powPair(1.50, 'Forge')}`;
      break;
    case 'thermal_amp':
      detail = linPair(0.15, 'Thermal Scaling');
      break;
    case 'echo_singularity':
      detail = powPair(1.55, 'Echoes');
      break;
    case 'circuit_mastery':
      detail = linPair(0.15, 'Circuit Strength');
      break;
    case 'crown_harmony':
      detail = `${powPair(2.80, 'Forge')} · ${powPair(2.60, 'Power')}`;
      break;
    case 'zenith_echo':
      detail = `${powPair(1.80, 'Echoes')} · ${powPair(2.00, 'Warden XP')}`;
      break;
    case 'sovereign_apotheosis':
      detail = powPair(3.50, 'Forge & Power');
      break;
    case 'eternal_crown':
      detail = `${powPair(5.00, 'Power')} · ${powPair(2.25, 'Echoes')}`;
      break;
    case 'wall_breaker_1':
    case 'wall_breaker_2':
    case 'wall_breaker_3':
    case 'wall_breaker_4': {
      const walls = U3_BALANCE.walls.filter((w) => w.perkId === pk.id);
      const wallParts = walls.map((w) => {
        const endZ = w.start + w.width - 1;
        const baseNow = Math.max(w.floor, w.extra - lv * w.breakStep);
        const baseNext = Math.max(w.floor, w.extra - nxt * w.breakStep);
        const stepStr = w.breakStep < 0.01 ? w.breakStep.toFixed(3) : w.breakStep.toFixed(2);
        return `Z${w.start}–${endZ}: ${baseNow.toFixed(3)}× → ${baseNext.toFixed(3)}×/Z (−${stepStr}/lv, floor ${w.floor.toFixed(2)}×)`;
      });
      const pBase = U3_WALL_BREAKER_POWER[pk.id];
      detail = `${wallParts.join(' · ')} · ${powPair(pBase, 'Power')}`;
      break;
    }
    default:
      detail = `Lv.${lv} → Lv.${nxt}`;
      break;
  }
  return `${detail} · ${costStr}`;
}

export function renderU3Ascension(state, showMaxed = true) {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  const ready = canSovereignAscend(state);

  $('u3-victory-banner')?.classList.toggle('hidden', !u3.ascension.sovereignCleared);
  $('u3-ascend-reward').textContent = fmt(state, u3.ascension.bankedEchoes, 0);
  $('btn-u3-ascend').disabled = !ready;
  const nextZoneEcho = getU3ZoneEchoReward(state, Math.max(U3_BALANCE.echoStartZone, u3.rift.zone), mults);
  $('u3-ascend-req').textContent = ready
    ? `Banked: +${fmt(state, u3.ascension.bankedEchoes, 0)} Echoes · Next Z${Math.max(U3_BALANCE.echoStartZone, u3.rift.zone)} Boss: +${fmt(state, nextZoneEcho, 0)}`
    : `Clear Zone ${U3_BALANCE.echoStartZone} Boss to bank +${fmt(state, nextZoneEcho, 0)} Sovereign Echoes`;
  $('u3-echoes-avail').textContent = `${fmt(state, u3.ascension.echoes, 0)} Echoes`;
  $('u3-ascension-count-badge').textContent = `${u3.ascension.count} ${u3.ascension.count === 1 ? 'Ascension' : 'Ascensions'}`;
  $('btn-u3-show-maxed').textContent = `Show Maxed: ${showMaxed ? 'ON' : 'OFF'}`;

  const ascTipTitle = 'Per-Zone Banked Sovereign Echoes';
  const ascTipBody = `Every Zone Boss clear at Z${U3_BALANCE.echoStartZone}+ immediately banks floor(${U3_BALANCE.echoBase} × ${U3_BALANCE.echoZoneGrowth}^(Z - ${U3_BALANCE.echoStartZone}) × echoMult).`;
  const ascTipFormula = `Echo Mult: ${fmt(state, mults.echoMult, 2)}× · Banked: +${fmt(state, u3.ascension.bankedEchoes, 0)} · Next Z${Math.max(U3_BALANCE.echoStartZone, u3.rift.zone)} Boss: +${fmt(state, nextZoneEcho, 0)}`;
  setTip($('btn-u3-ascend'), ascTipTitle, ascTipBody, ascTipFormula);
  setTip($('btn-u3-ascend').closest('.prestige-cta'), ascTipTitle, ascTipBody, ascTipFormula);

  // Auto-Perks % budget row
  const hasAutoPerks = (u3.perks?.auto_perks || 0) > 0;
  const pctRow = $('u3-auto-perk-pct-row');
  if (pctRow) {
    pctRow.classList.toggle('hidden', !hasAutoPerks);
    if (hasAutoPerks) {
      const pct = u3.automation?.autoPerkMaxPct ?? 100;
      const on = u3.automation?.autoPerks !== false;
      const inp = $('input-u3-auto-perk-pct');
      if (inp && pct !== u3Dom.lastAutoPerkPctSynced) {
        u3Dom.lastAutoPerkPctSynced = pct;
        if (document.activeElement !== inp) inp.value = String(pct);
      }
      $('u3-auto-perk-pct-status').textContent = on ? `<= ${pct}%` : 'Paused';
      $('u3-auto-perk-pct-status').className = `badge ${on ? 'amber' : 'rose'}`;
    }
  }

  // Progressive-disclosure Sovereign Perks (persistent DOM for all 36, hidden until unlocked!)
  if (!u3Dom.perksBuilt) {
    const host = $('u3-perks-list');
    host.innerHTML = '';
    u3Dom.perkNodes = {};
    for (const pk of U3_PERKS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row hidden';
      const reqStr = formatUnlockReq(pk.unlockReq);
      row.innerHTML = `
        <div>
          <h4>${pk.name} <span class="muted up-lvl">Lv.0/${pk.maxLevel}</span>${reqStr ? `<span class="u3-perk-req-badge">${reqStr}</span>` : ''}</h4>
          <p class="muted">${pk.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-eternity-up" data-u3-perk="${pk.id}"></button>
          ${pk.maxLevel > 1 ? `<button class="btn-max-sm" data-u3-perk-max="${pk.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      u3Dom.perkNodes[pk.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        btn: row.querySelector('[data-u3-perk]'),
        btnMax: row.querySelector('[data-u3-perk-max]'),
      };
    }
    u3Dom.perksBuilt = true;
  }

  const visibleList = getVisibleU3Perks(state);
  const visibleIds = new Set(visibleList.map((p) => p.id));
  const hiddenCount = U3_PERKS.length - visibleList.length;
  $('u3-perks-sub').textContent =
    hiddenCount > 0
      ? `Showing ${visibleList.length}/${U3_PERKS.length} discovered Perks (${hiddenCount} more reveal via Super-Bosses, Trials & Minigames).`
      : `All ${U3_PERKS.length} Sovereign Perks discovered!`;

  for (const pk of U3_PERKS) {
    const refs = u3Dom.perkNodes[pk.id];
    const lv = u3.perks[pk.id] || 0;
    const maxed = lv >= pk.maxLevel;
    const show = visibleIds.has(pk.id) && (showMaxed || !maxed);
    refs.row.classList.toggle('hidden', !show);
    if (!show) continue;
    const cost = getU3PerkCost(pk.id, lv);
    refs.lvl.textContent = `Lv.${lv}/${pk.maxLevel}`;
    refs.btn.disabled = maxed || u3.ascension.echoes < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Echoes`;
    if (refs.btnMax) {
      const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u3.ascension.echoes, lv, pk.maxLevel, (l) => getU3PerkCost(pk.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = mInfo.count <= 0;
      refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    }
    setTip(refs.row, `${pk.name} (Lv.${lv}/${pk.maxLevel})`, pk.desc, formatU3PerkTipFormula(state, pk, lv, cost, maxed));
  }

  // 8 Sovereign Trials
  if (!u3Dom.trialsBuilt) {
    const host = $('u3-trials-list');
    host.innerHTML = '';
    u3Dom.trialNodes = {};
    for (const tr of U3_TRIALS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${tr.name} <span class="badge chal-done"></span></h4>
          <p class="muted">${tr.desc}</p>
          <p class="muted small" style="color:#fde68a;">Reward: ${tr.rewardDesc}</p>
        </div>
        <button class="btn-primary" data-u3-trial="${tr.id}">Start Trial</button>
      `;
      host.appendChild(row);
      u3Dom.trialNodes[tr.id] = {
        row,
        done: row.querySelector('.chal-done'),
        btn: row.querySelector('[data-u3-trial]'),
      };
    }
    u3Dom.trialsBuilt = true;
  }

  for (const tr of U3_TRIALS) {
    const refs = u3Dom.trialNodes[tr.id];
    const unl = (u3.rift.maxZoneAll || 1) >= tr.unlockZone;
    const comp = Boolean(u3.trials?.completed?.[tr.id]);
    const isAct = u3.trials?.active === tr.id;
    refs.row.classList.toggle('hidden', !unl && !comp && !isAct);
    refs.row.classList.toggle('completed', comp);
    refs.row.classList.toggle('active', isAct);
    refs.done.textContent = isAct ? 'ACTIVE' : comp ? 'COMPLETED' : `Tier ${tr.tier} · Z${tr.goalZone}`;
    refs.btn.disabled = isAct;
    refs.btn.textContent = isAct ? 'In Progress' : comp ? 'Replay' : 'Start Trial';
  }
}

export function invalidateU3ConduitFlow() {
  u3Dom.lastConduitFlowSig = '';
}

function renderU3ConduitFlowOverlay(state, ev, hoveredCell = null) {
  const wrapEl = $('u3-conduit-grid-wrap');
  const svgEl = $('u3-conduit-flow-svg');
  if (!wrapEl || !svgEl) return;
  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

  const u3 = state.u3;
  const { cols, rows, path } = ev;
  const total = cols * rows;
  const effHover = hoveredCell !== null && hoveredCell >= 0 && hoveredCell < total ? hoveredCell : null;
  const hovTile = effHover !== null ? u3.conduit.cells[effHover] : null;
  const sig = `${cols}x${rows}|${effHover}|${hovTile || ''}|${Math.round(wrapRect.width)}x${Math.round(wrapRect.height)}`;
  if (sig === u3Dom.lastConduitFlowSig) return;
  u3Dom.lastConduitFlowSig = sig;

  // Clear / apply resonator orthogonal adjacency highlights
  const adjSet = new Set();
  const resBeams = [];
  if (effHover !== null && hovTile === 'resonator') {
    const r = Math.floor(effHover / cols);
    const c = effHover % cols;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        const nIdx = nr * cols + nc;
        adjSet.add(nIdx);
        resBeams.push({ from: effHover, to: nIdx });
      }
    }
  }
  for (let i = 0; i < total; i++) {
    u3Dom.conduitCells[i]?.btn.classList.toggle('conduit-adj-hl', adjSet.has(i));
  }

  const centers = [];
  for (let i = 0; i < total; i++) {
    const r = u3Dom.conduitCells[i]?.btn.getBoundingClientRect();
    if (!r) {
      centers.push({ x: 0, y: 0 });
    } else {
      centers.push({ x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 });
    }
  }

  const defs = `
    <defs>
      <linearGradient id="u3-conduit-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55" />
        <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.55" />
        <stop offset="100%" stop-color="#fb7185" stop-opacity="0.65" />
      </linearGradient>
      <marker id="u3-conduit-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M 1 2 L 8 5 L 1 8 z" fill="#38bdf8" fill-opacity="0.72" />
      </marker>
    </defs>
  `;

  const pts = path.map((p) => centers[p.idx]).filter(Boolean);
  const polyStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  let html = defs;
  if (pts.length >= 2) {
    html += `<polyline points="${polyStr}" fill="none" stroke="url(#u3-conduit-grad)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 4" />`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) continue;
      const ux = dx / d;
      const uy = dy / d;
      html += `<line x1="${(mx - ux * 3).toFixed(1)}" y1="${(my - uy * 3).toFixed(1)}" x2="${(mx + ux * 3).toFixed(1)}" y2="${(my + uy * 3).toFixed(1)}" stroke="transparent" stroke-width="1.5" marker-end="url(#u3-conduit-arrow)" />`;
    }
  }
  for (const rb of resBeams) {
    const a = centers[rb.from];
    const b = centers[rb.to];
    if (!a || !b) continue;
    html += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#34d399" stroke-width="2.2" stroke-opacity="0.75" />`;
  }

  svgEl.setAttribute('viewBox', `0 0 ${wrapRect.width.toFixed(1)} ${wrapRect.height.toFixed(1)}`);
  svgEl.innerHTML = html;
}

export function renderU3Conduit(state, selectedTileId = 'extractor', selectedCellIdx = null, hoveredCellIdx = null) {
  const u3 = state.u3;
  if (!isU3ConduitUnlocked(state)) return;
  const ev = evaluateU3Conduit(u3);
  const { cols, rows } = getU3ConduitDimensions(u3);

  $('u3-conduit-lumens-badge').textContent = `${fmt(state, u3.conduit.lumens, 0)} Lumens`;
  $('u3-conduit-rate-badge').textContent = `+${fmt(state, ev.lumensPerHr, 1)} Lumens/hr`;
  const heatBadge = $('u3-conduit-heat-badge');
  heatBadge.textContent = ev.throttled
    ? `Chamber Heat: +${ev.netHeat} (Throttled ${(ev.throttleMult * 100).toFixed(1)}%)`
    : `Chamber Heat: ${ev.netHeat} (Optimal)`;
  heatBadge.className = `badge ${ev.throttled ? 'rose' : ''}`;
  setTip(
    heatBadge,
    'Conduit Chamber Heat & Exponential Throttling',
    'Every +1 Chamber Heat above 0 applies an uncapped 0.75^Heat (-25% per degree) throttle to Lumens/hr. Cryo Chillers remove -4 base Heat plus -1 per 2 tile levels!',
    ev.throttled ? `0.75^${ev.netHeat} = ${(ev.throttleMult * 100).toFixed(1)}% output` : `Chamber Heat ${ev.netHeat} <= 0 (100% output)`
  );
  $('u3-conduit-speed-badge').textContent = `Speed: ${ev.speedMult.toFixed(2)}× / ${U3_BALANCE.minigameSpeedCap.toFixed(2)}×`;
  $('u3-conduit-dim-badge').textContent = `${cols}×${rows} Chamber`;

  const gridKey = `${cols}x${rows}`;
  const gridEl = $('u3-conduit-grid');
  if (u3Dom.conduitKey !== gridKey) {
    u3Dom.conduitKey = gridKey;
    gridEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    gridEl.innerHTML = '';
    u3Dom.conduitCells = [];
    for (let idx = 0; idx < cols * rows; idx++) {
      const btn = document.createElement('button');
      btn.className = 'u3-conduit-cell';
      btn.dataset.conduitCell = String(idx);
      btn.innerHTML = `<span class="u3-conduit-step"></span><span class="u3-conduit-lv"></span><span class="u3-conduit-sym"></span><span class="u3-conduit-name"></span>`;
      gridEl.appendChild(btn);
      u3Dom.conduitCells.push({
        btn,
        step: btn.querySelector('.u3-conduit-step'),
        lv: btn.querySelector('.u3-conduit-lv'),
        sym: btn.querySelector('.u3-conduit-sym'),
        name: btn.querySelector('.u3-conduit-name'),
      });
    }
  }

  const pathByIdx = new Map();
  ev.path.forEach((p, order) => pathByIdx.set(p.idx, { ...p, order: order + 1 }));

  for (let idx = 0; idx < cols * rows; idx++) {
    const refs = u3Dom.conduitCells[idx];
    const tileId = u3.conduit.cells[idx];
    const tile = tileId ? U3_CONDUIT_TILES[tileId] : null;
    const lv = Math.max(1, u3.conduit.levels[idx] || 1);
    const pInfo = pathByIdx.get(idx);
    refs.btn.classList.toggle('selected', selectedCellIdx === idx);
    refs.btn.classList.toggle('is-bend', Boolean(pInfo?.isBend));
    refs.btn.classList.toggle('is-end', Boolean(pInfo?.isEnd));
    refs.btn.draggable = Boolean(tile);
    refs.btn.style.borderColor = tile ? tile.color : '';
    refs.step.textContent = pInfo ? `#${pInfo.order}${pInfo.isEnd ? '◎' : pInfo.isBend ? '↱' : ''}` : '';
    refs.lv.textContent = tile ? `Lv.${lv}` : '';
    refs.sym.textContent = tile ? tile.symbol : '+';
    refs.sym.style.color = tile ? tile.color : '';
    refs.name.textContent = tile ? tile.name.split(' ')[1] || tile.name : '';
    setTip(
      refs.btn,
      tile ? `${tile.symbol} ${tile.name} (Lv.${lv})` : `Chamber Cell #${pInfo?.order || idx + 1}`,
      tile ? tile.desc : 'Click to place the selected Conduit tile here.',
      tile ? `Heat: ${tile.heat >= 0 ? '+' : ''}${tile.heat} · Next Upgrade: ${fmt(state, getU3ConduitTileCost(tileId, lv), 0)} Lumens` : ''
    );
  }

  renderU3ConduitFlowOverlay(state, ev, hoveredCellIdx);

  // Selected cell upgrade bar
  const selTileId = selectedCellIdx !== null ? u3.conduit.cells[selectedCellIdx] : null;
  const selTile = selTileId ? U3_CONDUIT_TILES[selTileId] : null;
  const upBtn = $('btn-u3-conduit-upgrade');
  const clrBtn = $('btn-u3-conduit-clear-cell');
  if (selTile) {
    const lv = Math.max(1, u3.conduit.levels[selectedCellIdx] || 1);
    const cost = getU3ConduitTileCost(selTileId, lv);
    $('u3-conduit-sel-info').textContent = `Selected: ${selTile.symbol} ${selTile.name} (Lv.${lv}) — Upgrade cost: ${fmt(state, cost, 0)} Lumens`;
    upBtn.disabled = u3.conduit.lumens < cost;
    upBtn.textContent = `Upgrade → Lv.${lv + 1} (${fmt(state, cost, 0)} Lumens)`;
    clrBtn.disabled = false;

    const nextLevels = u3.conduit.levels.slice();
    nextLevels[selectedCellIdx] = lv + 1;
    const nextEv = evaluateU3Conduit({ ...u3, conduit: { ...u3.conduit, levels: nextLevels } });
    const delta = nextEv.lumensPerHr - ev.lumensPerHr;
    const deltaSign = delta >= 0 ? '+' : '';
    const pct = ev.lumensPerHr > 0 ? ((delta / ev.lumensPerHr) * 100).toFixed(1) : (delta > 0 ? '∞' : '0.0');
    const heatDelta =
      nextEv.netHeat !== ev.netHeat
        ? ` · Chamber Heat: ${ev.netHeat >= 0 ? '+' : ''}${ev.netHeat} → ${nextEv.netHeat >= 0 ? '+' : ''}${nextEv.netHeat}`
        : '';

    const selStep = pathByIdx.get(selectedCellIdx);
    const fCur = 1 + (lv - 1) * 0.25;
    const fNxt = 1 + lv * 0.25;
    let tileEffectLine = '';
    if (selTileId === 'extractor') {
      tileEffectLine = `Base Output: ${(selTile.basePower * fCur).toFixed(1)} → ${(selTile.basePower * fNxt).toFixed(1)} Lumens/hr`;
    } else if (selTileId === 'condenser') {
      tileEffectLine = `Beam Mult: ${(1 + (selTile.mult - 1) * fCur).toFixed(2)}× → ${(1 + (selTile.mult - 1) * fNxt).toFixed(2)}×`;
    } else if (selTileId === 'refractor') {
      const isBend = Boolean(selStep?.isBend);
      const baseM = isBend ? selTile.turnMult : selTile.straightMult;
      tileEffectLine = `${isBend ? 'Bend' : 'Straight'} Mult: ${(1 + (baseM - 1) * fCur).toFixed(2)}× → ${(1 + (baseM - 1) * fNxt).toFixed(2)}×`;
    } else if (selTileId === 'resonator') {
      const bCur = selTile.adjBonus * (1 + (lv - 1) * 0.15) * 100;
      const bNxt = selTile.adjBonus * (1 + lv * 0.15) * 100;
      tileEffectLine = `Adjacent Boost: +${bCur.toFixed(1)}% → +${bNxt.toFixed(1)}%`;
    } else if (selTileId === 'chiller') {
      const cCur = (selTile.heat || -4) - Math.floor((lv - 1) / 2);
      const cNxt = (selTile.heat || -4) - Math.floor(lv / 2);
      tileEffectLine = `Cooling: ${cCur} → ${cNxt} Heat${cNxt === cCur ? ` (next -1 at Lv.${lv + 2})` : ''}`;
    } else if (selTileId === 'catalyst') {
      const pCur = (selTile.flatMult - 1) * 0.45 * fCur * 100;
      const pNxt = (selTile.flatMult - 1) * 0.45 * fNxt * 100;
      tileEffectLine = `Per-Type Bonus: +${pCur.toFixed(1)}% → +${pNxt.toFixed(1)}% (×${ev.distinctCount} types)`;
    } else if (selTileId === 'sink') {
      const isEnd = Boolean(selStep?.isEnd);
      const baseM = isEnd ? selTile.endMult : selTile.midMult;
      tileEffectLine = `${isEnd ? 'Terminal' : 'Mid-Path'} Mult: ${(1 + (baseM - 1) * fCur).toFixed(2)}× → ${(1 + (baseM - 1) * fNxt).toFixed(2)}×`;
    }

    setTip(
      upBtn,
      `Upgrade ${selTile.name} (Lv.${lv} → Lv.${lv + 1})`,
      `${tileEffectLine} | Chamber Output: ${fmt(state, ev.lumensPerHr, 1)}/hr → ${fmt(state, nextEv.lumensPerHr, 1)}/hr (${deltaSign}${fmt(state, delta, 1)}/hr, ${deltaSign}${pct}%)${heatDelta}`,
      `Cost: ${fmt(state, cost, 0)} Lumens`
    );
  } else {
    $('u3-conduit-sel-info').textContent = 'Select a tile from the palette below to place, or click a placed cell to upgrade.';
    upBtn.disabled = true;
    upBtn.textContent = 'Upgrade Tile';
    clrBtn.disabled = true;
    setTip(upBtn, 'Upgrade Conduit Tile', 'Select a placed Conduit tile in the chamber to inspect its upgrade gain.');
  }

  // Palette (persistent DOM)
  if (!u3Dom.conduitPaletteBuilt) {
    const pal = $('u3-conduit-palette');
    pal.innerHTML = '';
    u3Dom.conduitPaletteNodes = {};
    for (const tile of Object.values(U3_CONDUIT_TILES)) {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.dataset.conduitTile = tile.id;
      btn.draggable = true;
      btn.innerHTML = `
        <div>
          <div><strong style="color:${tile.color}">${tile.symbol} ${tile.name}</strong></div>
          <div class="muted">${tile.desc}</div>
        </div>
        <span class="badge">Heat ${tile.heat >= 0 ? '+' : ''}${tile.heat}</span>
      `;
      pal.appendChild(btn);
      u3Dom.conduitPaletteNodes[tile.id] = btn;
    }
    u3Dom.conduitPaletteBuilt = true;
  }
  for (const tile of Object.values(U3_CONDUIT_TILES)) {
    u3Dom.conduitPaletteNodes[tile.id]?.classList.toggle('selected', selectedTileId === tile.id);
  }

  // Harmonic Core upgrades (5-column vertical cards, persistent DOM)
  const CORE_META = {
    core_forge: { accent: '#fbbf24', stat: 'Forge' },
    core_combat: { accent: '#fb7185', stat: 'ATK & HP' },
    core_echo: { accent: '#38bdf8', stat: 'Echoes' },
    core_dust: { accent: '#34d399', stat: 'Dust' },
    core_lumens: { accent: '#c084fc', stat: 'Lumens/hr' },
  };
  if (!u3Dom.conduitCoresBuilt) {
    const host = $('u3-conduit-cores-list');
    host.innerHTML = '';
    u3Dom.conduitCoreNodes = {};
    for (const core of U3_CONDUIT_CORES) {
      const meta = CORE_META[core.id] || { accent: '#a855f7', stat: 'Bonus' };
      const card = document.createElement('div');
      card.className = 'u3-core-card';
      card.style.setProperty('--core-accent', meta.accent);
      card.innerHTML = `
        <div class="u3-core-head">
          <h4 class="u3-core-name">${core.name}</h4>
          <span class="u3-core-lvl up-lvl">Lv.0/${core.maxLevel}</span>
        </div>
        <span class="u3-core-mult core-mult">×1.00 ${meta.stat}</span>
        <div class="u3-core-bar-track"><div class="u3-core-bar-fill core-bar"></div></div>
        <p class="muted u3-core-desc">${core.desc}</p>
        <div class="u3-core-actions">
          <button class="btn-mod-buy" data-u3-conduit-core="${core.id}"></button>
          <button class="btn-max-sm" data-u3-conduit-core-max="${core.id}">Max</button>
        </div>
      `;
      host.appendChild(card);
      u3Dom.conduitCoreNodes[core.id] = {
        row: card,
        lvl: card.querySelector('.up-lvl'),
        mult: card.querySelector('.core-mult'),
        bar: card.querySelector('.core-bar'),
        btn: card.querySelector('[data-u3-conduit-core]'),
        btnMax: card.querySelector('[data-u3-conduit-core-max]'),
        stat: meta.stat,
      };
    }
    u3Dom.conduitCoresBuilt = true;
  }
  for (const core of U3_CONDUIT_CORES) {
    const refs = u3Dom.conduitCoreNodes[core.id];
    const lv = u3.conduit.cores[core.id] || 0;
    const maxed = lv >= core.maxLevel;
    const cost = getU3ConduitCoreCost(core.id, lv);
    const curMult = Math.pow(core.perLevelMult, lv);
    const nxtMult = Math.pow(core.perLevelMult, Math.min(core.maxLevel, lv + 1));
    const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u3.conduit.lumens, lv, core.maxLevel, (l) => getU3ConduitCoreCost(core.id, l));
    refs.row.classList.toggle('is-maxed', maxed);
    refs.lvl.textContent = `Lv.${lv}/${core.maxLevel}`;
    if (refs.mult) refs.mult.textContent = `×${fmt(state, curMult, 2)} ${refs.stat}`;
    if (refs.bar) refs.bar.style.width = `${Math.min(100, (lv / Math.max(1, core.maxLevel)) * 100).toFixed(1)}%`;
    refs.btn.disabled = maxed || u3.conduit.lumens < cost;
    refs.btn.classList.toggle('is-maxed', maxed);
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Lumens`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = mInfo.count <= 0;
    refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    setTip(
      refs.row,
      `${core.name} (Lv.${lv}/${core.maxLevel})`,
      core.desc,
      maxed
        ? `Maxed: ×${fmt(state, curMult, 2)} ${refs.stat}`
        : `Now: ×${fmt(state, curMult, 2)} → Next: ×${fmt(state, nxtMult, 2)} ${refs.stat} · Cost: ${fmt(state, cost, 0)} Lumens`
    );
  }
}

export function renderU3Astrolabe(state) {
  const u3 = state.u3;
  if (!isU3AstrolabeUnlocked(state)) return;
  const ev = evaluateU3Astrolabe(u3);
  const ringCount = getU3AstrolabeRingCount(u3);

  $('u3-astrolabe-harmonics-badge').textContent = `${fmt(state, u3.astrolabe.harmonics, 0)} Harmonics`;
  $('u3-astrolabe-rate-badge').textContent = `+${fmt(state, ev.harmonicsPerHr, 1)} Harmonics/hr`;
  $('u3-astrolabe-speed-badge').textContent = `Speed: ${ev.speedMult.toFixed(2)}× / ${U3_BALANCE.minigameSpeedCap.toFixed(2)}×`;
  $('u3-astrolabe-ring-badge').textContent = `${ringCount} Rings Unlocked`;

  // Individual Alignment Badges with rich in-game tooltips
  const syzB = $('u3-ast-syzygy-badge');
  if (syzB) {
    syzB.textContent = `${ev.syzygyCount} Syzygy (0°)`;
    setTip(
      syzB,
      '0° Syzygy Alignment',
      'Triggered when 2+ rings on DIFFERENT gear ratios pass the exact same angular slot (0°). Base 28 Harmonics × body weights. 3+ aligned bodies trigger a super-linear 1.35^(N-1) cascade!',
      `12-step cycle count: ${ev.syzygyCount} Syzygy pulses`
    );
  }
  const triB = $('u3-ast-trine-badge');
  if (triB) {
    triB.textContent = `${ev.trineCount} Trine (120°)`;
    setTip(
      triB,
      '120° Trine Alignment',
      `Triggered when 2 rings on DIFFERENT gear ratios are exactly 4 slots apart (120°). Base 18 Harmonics × body weights — excels with Lunar Prism (${U3_ASTROLABE_BODIES.lunar_prism.trineWeight}×), Pendulum (${U3_ASTROLABE_BODIES.pendulum.trineWeight}×), and Chrono Anchor (${U3_ASTROLABE_BODIES.chrono_anchor.trineWeight}×).`,
      `12-step cycle count: ${ev.trineCount} Trine pulses`
    );
  }
  const oppB = $('u3-ast-opp-badge');
  if (oppB) {
    oppB.textContent = `${ev.oppositionCount} Opp (180°)`;
    setTip(
      oppB,
      '180° Opposition Alignment',
      `Triggered when 2 rings on DIFFERENT gear ratios are exactly 6 slots apart (180° opposite). Base 15 Harmonics × body weights — amplified by Gravity Well (${U3_ASTROLABE_BODIES.gravity_well.oppWeight}×) and Pendulum (${U3_ASTROLABE_BODIES.pendulum.oppWeight}×).`,
      `12-step cycle count: ${ev.oppositionCount} Opposition pulses`
    );
  }
  const eclB = $('u3-ast-eclipse-badge');
  if (eclB) {
    eclB.classList.toggle('slot-empty', ev.eclipseCount <= 0);
    eclB.textContent = `⚠ ${ev.eclipseCount} Eclipse`;
    setTip(
      eclB,
      '⚠ Solar + Lunar 0° Eclipse Interference',
      'Occurs when Solar Core and Lunar Prism pass through the same slot (0°) on the same step, slashing that step’s total Harmonics by 65% (0.35×)! Offset their start slots or gears to eliminate Eclipses.',
      `Active Eclipses per 12-step cycle: ${ev.eclipseCount}`
    );
  }
  setTip(
    $('u3-astrolabe-stage'),
    'The Stellar Astrolabe — Orbital Clockwork',
    'Each ring advances by its discrete Gear Ratio (1–5 slots/step) around a 12-slot dial. Dynamic Transit: alignment pulses (0° Syzygy, 120° Trine, 180° Opposition) only fire between rings on DIFFERENT gears! Each Celestial Body can be placed at most once across all rings.',
    `Cycle Output: +${fmt(state, ev.harmonicsPerHr, 1)} Harmonics/hr · ${ev.syzygyCount} Syz · ${ev.trineCount} Tri · ${ev.oppositionCount} Opp`
  );

  // Live animated SVG concentric orbital clockwork (persistent SVG DOM — zero 20Hz innerHTML thrashing!)
  const svg = $('u3-astrolabe-svg');
  if (svg) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const cx = 180;
    const cy = 180;
    const maxPairs = (ringCount * (ringCount - 1)) / 2;
    if (!u3Dom.astrolabeSvgBuilt || u3Dom.astrolabeSvgRingCount !== ringCount) {
      svg.textContent = '';
      // 12 static clock ticks
      for (let s = 0; s < U3_ASTROLABE_SLOTS; s++) {
        const ang = (s / U3_ASTROLABE_SLOTS) * Math.PI * 2 - Math.PI / 2;
        const tick = document.createElementNS(SVG_NS, 'line');
        tick.setAttribute('x1', (cx + Math.cos(ang) * 158).toFixed(1));
        tick.setAttribute('y1', (cy + Math.sin(ang) * 158).toFixed(1));
        tick.setAttribute('x2', (cx + Math.cos(ang) * 168).toFixed(1));
        tick.setAttribute('y2', (cy + Math.sin(ang) * 168).toFixed(1));
        tick.setAttribute('stroke', 'rgba(148,163,184,0.35)');
        tick.setAttribute('stroke-width', '1.5');
        svg.appendChild(tick);
      }
      const orbits = [];
      const bodyCircles = [];
      const bodyTexts = [];
      for (let r = 0; r < ringCount; r++) {
        const radius = 36 + r * 22;
        const orbit = document.createElementNS(SVG_NS, 'circle');
        orbit.setAttribute('cx', String(cx));
        orbit.setAttribute('cy', String(cy));
        orbit.setAttribute('r', String(radius));
        orbit.setAttribute('fill', 'none');
        orbit.setAttribute('stroke-width', '1.5');
        svg.appendChild(orbit);
        orbits.push(orbit);

        const bc = document.createElementNS(SVG_NS, 'circle');
        bc.setAttribute('r', '10');
        bc.setAttribute('fill', '#0e1424');
        bc.setAttribute('stroke-width', '2');
        bc.style.display = 'none';
        svg.appendChild(bc);
        bodyCircles.push(bc);

        const bt = document.createElementNS(SVG_NS, 'text');
        bt.setAttribute('text-anchor', 'middle');
        bt.setAttribute('font-size', '11');
        bt.style.display = 'none';
        svg.appendChild(bt);
        bodyTexts.push(bt);
      }
      const beams = [];
      for (let p = 0; p < maxPairs; p++) {
        const ln = document.createElementNS(SVG_NS, 'line');
        ln.setAttribute('stroke-opacity', '0.55');
        ln.setAttribute('stroke-width', '1.6');
        ln.style.display = 'none';
        svg.appendChild(ln);
        beams.push(ln);
      }
      const core = document.createElementNS(SVG_NS, 'circle');
      core.setAttribute('cx', String(cx));
      core.setAttribute('cy', String(cy));
      core.setAttribute('r', '8');
      core.setAttribute('fill', '#fbbf24');
      core.setAttribute('fill-opacity', '0.85');
      svg.appendChild(core);

      u3Dom.astrolabeSvgNodes = { orbits, bodyCircles, bodyTexts, beams };
      u3Dom.astrolabeSvgRingCount = ringCount;
      u3Dom.astrolabeSvgBuilt = true;
    }

    const { orbits, bodyCircles, bodyTexts, beams } = u3Dom.astrolabeSvgNodes;
    const phaseStep = (Date.now() / 1600) * ev.speedMult;
    const bodyPos = [];
    for (let r = 0; r < ringCount; r++) {
      const radius = 36 + r * 22;
      const ring = u3.astrolabe.rings[r] || { body: null, gear: 'g1', startSlot: 0 };
      const gear = U3_ASTROLABE_GEARS.find((g) => g.id === ring.gear) || U3_ASTROLABE_GEARS[0];
      const body = ring.body ? U3_ASTROLABE_BODIES[ring.body] : null;
      orbits[r].setAttribute('stroke', body ? body.color : 'rgba(148,163,184,0.22)');
      orbits[r].setAttribute('stroke-opacity', body ? '0.45' : '0.25');
      if (body) {
        const slotPos = (ring.startSlot + phaseStep * gear.step) % U3_ASTROLABE_SLOTS;
        const ang = (slotPos / U3_ASTROLABE_SLOTS) * Math.PI * 2 - Math.PI / 2;
        const bx = cx + Math.cos(ang) * radius;
        const by = cy + Math.sin(ang) * radius;
        const bxStr = bx.toFixed(1);
        const byStr = by.toFixed(1);
        bodyPos.push({ bxStr, byStr, slot: Math.round(slotPos) % 12, step: gear.step });
        bodyCircles[r].setAttribute('cx', bxStr);
        bodyCircles[r].setAttribute('cy', byStr);
        bodyCircles[r].setAttribute('stroke', body.color);
        bodyCircles[r].style.display = '';
        bodyTexts[r].setAttribute('x', bxStr);
        bodyTexts[r].setAttribute('y', (by + 4).toFixed(1));
        bodyTexts[r].setAttribute('fill', body.color);
        if (bodyTexts[r].textContent !== body.symbol) bodyTexts[r].textContent = body.symbol;
        bodyTexts[r].style.display = '';
      } else {
        bodyCircles[r].style.display = 'none';
        bodyTexts[r].style.display = 'none';
      }
    }
    let beamIdx = 0;
    for (let i = 0; i < bodyPos.length; i++) {
      for (let j = i + 1; j < bodyPos.length; j++) {
        if (bodyPos[i].step === bodyPos[j].step) continue;
        const diff = Math.abs(bodyPos[i].slot - bodyPos[j].slot);
        const d = Math.min(diff, 12 - diff);
        if ((d === 0 || d === 4 || d === 6) && beamIdx < beams.length) {
          const ln = beams[beamIdx++];
          const stroke = d === 0 ? '#fbbf24' : d === 4 ? '#38bdf8' : '#c084fc';
          ln.setAttribute('x1', bodyPos[i].bxStr);
          ln.setAttribute('y1', bodyPos[i].byStr);
          ln.setAttribute('x2', bodyPos[j].bxStr);
          ln.setAttribute('y2', bodyPos[j].byStr);
          ln.setAttribute('stroke', stroke);
          if (d === 0) ln.removeAttribute('stroke-dasharray');
          else ln.setAttribute('stroke-dasharray', '4 3');
          ln.style.display = '';
        }
      }
    }
    for (; beamIdx < beams.length; beamIdx++) {
      beams[beamIdx].style.display = 'none';
    }
  }

  // Ring Controls (persistent DOM — never overwritten on tick!)
  if (u3Dom.astrolabeRingCount !== ringCount) {
    u3Dom.astrolabeRingCount = ringCount;
    const host = $('u3-astrolabe-rings-list');
    host.innerHTML = '';
    u3Dom.astrolabeRingRows = [];
    const bodyOpts = `<option value="">(Empty)</option>` + Object.values(U3_ASTROLABE_BODIES).map((b) => `<option value="${b.id}">${b.symbol} ${b.name}</option>`).join('');
    const gearOpts = U3_ASTROLABE_GEARS.map((g) => `<option value="${g.id}">Gear ${g.step}:1</option>`).join('');
    for (let r = 0; r < ringCount; r++) {
      const row = document.createElement('div');
      row.className = 'u3-ring-row';
      row.innerHTML = `
        <span class="u3-ring-label">Ring ${r + 1}</span>
        <select class="u3-ring-select" data-ast-ring-body="${r}">${bodyOpts}</select>
        <select class="u3-ring-select" data-ast-ring-gear="${r}">${gearOpts}</select>
        <span class="u3-ring-slot-ctrl">
          <button class="chip" data-ast-slot-delta="-1" data-ast-ring="${r}">−</button>
          <span class="ast-slot-val">Slot 0</span>
          <button class="chip" data-ast-slot-delta="1" data-ast-ring="${r}">+</button>
        </span>
      `;
      host.appendChild(row);
      u3Dom.astrolabeRingRows.push({
        row,
        bodySel: row.querySelector('[data-ast-ring-body]'),
        gearSel: row.querySelector('[data-ast-ring-gear]'),
        slotCtrl: row.querySelector('.u3-ring-slot-ctrl'),
        slotVal: row.querySelector('.ast-slot-val'),
      });
    }
  }
  const usedBodies = new Map();
  for (let r = 0; r < ringCount; r++) {
    const b = u3.astrolabe.rings[r]?.body;
    if (b) usedBodies.set(b, r);
  }
  for (let r = 0; r < ringCount; r++) {
    const ring = u3.astrolabe.rings[r] || { body: null, gear: 'g1', startSlot: 0 };
    const refs = u3Dom.astrolabeRingRows[r];
    if (document.activeElement !== refs.bodySel) refs.bodySel.value = ring.body || '';
    for (const opt of refs.bodySel.options) {
      if (!opt.value) continue;
      const owner = usedBodies.get(opt.value);
      opt.disabled = owner !== undefined && owner !== r;
    }
    if (document.activeElement !== refs.gearSel) refs.gearSel.value = ring.gear || 'g1';
    refs.slotVal.textContent = `Slot ${ring.startSlot} (${ring.startSlot * 30}°)`;
    const bodyCfg = ring.body ? U3_ASTROLABE_BODIES[ring.body] : null;
    const gearCfg = U3_ASTROLABE_GEARS.find((g) => g.id === ring.gear) || U3_ASTROLABE_GEARS[0];
    setTip(
      refs.bodySel,
      bodyCfg ? `Ring ${r + 1} Body: ${bodyCfg.symbol} ${bodyCfg.name}` : `Ring ${r + 1} Body: Empty`,
      bodyCfg ? bodyCfg.desc : 'Choose a unique Celestial Body (max 1 copy across all rings).',
      bodyCfg ? `Base Harmonics: ${bodyCfg.baseHarmonics}` : ''
    );
    setTip(
      refs.gearSel,
      `Ring ${r + 1} Gear Ratio: ${gearCfg.label}`,
      'Advances this ring by the chosen number of 30° slots per step. Alignments only fire between rings on DIFFERENT gear ratios (Dynamic Transit)!',
      `Angular Velocity: ${gearCfg.step} slot${gearCfg.step === 1 ? '' : 's'}/step (${gearCfg.step * 30}°/step)`
    );
    setTip(
      refs.slotCtrl,
      `Ring ${r + 1} Starting Slot: ${ring.startSlot} (${ring.startSlot * 30}°)`,
      'Adjusts the ring’s initial clock position (0–11) to phase-align 0° Syzygies, 120° Trines, and 180° Oppositions — or phase-separate Solar Core & Lunar Prism to prevent Eclipses!',
      `Initial Angle: ${ring.startSlot * 30}°`
    );
    setTip(
      refs.row,
      bodyCfg ? `Ring ${r + 1}: ${bodyCfg.symbol} ${bodyCfg.name}` : `Ring ${r + 1}: Empty`,
      bodyCfg ? `${bodyCfg.desc} (Unique body; alignments require different gear ratios.)` : 'Assign a unique Celestial Body to generate Harmonics and dynamic transit pulses.',
      `Gear: ${gearCfg.label} · Start: Slot ${ring.startSlot} (${ring.startSlot * 30}°)`
    );
  }

  // Celestial Crowns
  if (!u3Dom.astrolabeCrownsBuilt) {
    const host = $('u3-astrolabe-crowns-list');
    host.innerHTML = '';
    u3Dom.astrolabeCrownNodes = {};
    for (const cr of U3_ASTROLABE_CROWNS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${cr.name} <span class="muted up-lvl">Lv.0/${cr.maxLevel}</span></h4>
          <p class="muted">${cr.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-shard-upgrade" data-u3-ast-crown="${cr.id}"></button>
          <button class="btn-max-sm" data-u3-ast-crown-max="${cr.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u3Dom.astrolabeCrownNodes[cr.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        btn: row.querySelector('[data-u3-ast-crown]'),
        btnMax: row.querySelector('[data-u3-ast-crown-max]'),
      };
    }
    u3Dom.astrolabeCrownsBuilt = true;
  }
  for (const cr of U3_ASTROLABE_CROWNS) {
    const refs = u3Dom.astrolabeCrownNodes[cr.id];
    const lv = u3.astrolabe.crowns[cr.id] || 0;
    const maxed = lv >= cr.maxLevel;
    const cost = getU3AstrolabeCrownCost(cr.id, lv);
    const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u3.astrolabe.harmonics, lv, cr.maxLevel, (l) => getU3AstrolabeCrownCost(cr.id, l));
    refs.lvl.textContent = `Lv.${lv}/${cr.maxLevel}`;
    refs.btn.disabled = maxed || u3.astrolabe.harmonics < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Harmonics`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = mInfo.count <= 0;
    refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    const curM = Math.pow(cr.perLevelMult, lv);
    const nxtM = Math.pow(cr.perLevelMult, Math.min(cr.maxLevel, lv + 1));
    setTip(
      refs.row,
      `${cr.name} (Lv.${lv}/${cr.maxLevel})`,
      cr.desc,
      maxed
        ? `Maxed: ×${fmt(state, curM, 2)}`
        : `Now: ×${fmt(state, curM, 2)} → Next: ×${fmt(state, nxtM, 2)} · Cost: ${fmt(state, cost, 0)} Harmonics`
    );
  }

  // Celestial Bodies Reference Grid (persistent DOM)
  const refHost = $('u3-astrolabe-bodies-ref');
  if (refHost) {
    if (!u3Dom.astrolabeBodiesRefBuilt) {
      refHost.innerHTML = '';
      u3Dom.astrolabeBodyRefNodes = {};
      for (const b of Object.values(U3_ASTROLABE_BODIES)) {
        const card = document.createElement('div');
        card.className = 'u3-body-ref-card';
        card.style.setProperty('--body-accent', b.color);
        card.innerHTML = `
          <div class="u3-body-ref-head">
            <span class="u3-body-ref-title" style="color:${b.color}">${b.symbol} ${b.name}</span>
            <span class="u3-body-ref-badge body-ring-badge">Available</span>
          </div>
          <p class="muted u3-body-ref-desc">${b.desc}</p>
        `;
        setTip(card, `${b.symbol} ${b.name}`, b.desc, `Base Harmonics: ${b.baseHarmonics} · Max 1 copy across all rings`);
        refHost.appendChild(card);
        u3Dom.astrolabeBodyRefNodes[b.id] = { card, badge: card.querySelector('.body-ring-badge') };
      }
      u3Dom.astrolabeBodiesRefBuilt = true;
    }
    for (const b of Object.values(U3_ASTROLABE_BODIES)) {
      const refs = u3Dom.astrolabeBodyRefNodes[b.id];
      if (!refs) continue;
      const ringIdx = usedBodies.get(b.id);
      const placed = ringIdx !== undefined;
      refs.card.classList.toggle('is-placed', placed);
      refs.badge.textContent = placed ? `In Ring ${ringIdx + 1}` : 'Available';
    }
  }
}

export function renderU3Stats(state) {
  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  renderStatsAnalytics(state);

  const items = [
    ['Sovereign Play Time', formatDuration(u3.playTime || 0)],
    ['Current Ascension Time', formatDuration(u3.runTime || 0)],
    ['Lifetime Sovereign Aether', fmt(state, u3.totalAetherAll)],
    ['Best Sovereign Zone', `Z${u3.rift.maxZoneAll} / ${U3_BALANCE.maxZone}`],
    ['Sovereign Ascensions', String(u3.ascension.count)],
    ['Total Sovereign Echoes', fmt(state, u3.ascension.totalEchoes, 0)],
    ['Sovereign Warden', `Lv.${u3.warden.level} (${fmt(state, mults.warden.powerBase, 2)}×)`],
    ['Super-Bosses Cleared', `${Object.values(u3.superBossesCleared || {}).filter(Boolean).length} / ${U3_SUPER_BOSSES.length}`],
    ['Sovereign Trials Completed', `${Object.values(u3.trials?.completed || {}).filter(Boolean).length} / ${U3_TRIALS.length}`],
    ['Forge Multiplier', `${fmt(state, mults.forgeMult)}×`],
    ['Construct ATK / HP Mult', `${fmt(state, mults.atkMult)}× / ${fmt(state, mults.hpMult)}×`],
    ['Echo Multiplier', `${fmt(state, mults.echoMult)}×`],
  ];
  if (!u3Dom.statsBuilt || u3Dom.statValNodes.length !== items.length) {
    const host = $('stats-grid');
    host.innerHTML = '';
    u3Dom.statValNodes = items.map(([k]) => {
      const box = document.createElement('div');
      box.className = 'stat-box';
      box.innerHTML = `<div class="muted">${k}</div><strong></strong>`;
      host.appendChild(box);
      return box.querySelector('strong');
    });
    u3Dom.statsBuilt = true;
  }
  items.forEach(([, v], i) => {
    if (u3Dom.statValNodes[i].textContent !== v) u3Dom.statValNodes[i].textContent = v;
  });

  const legacyCard = $('u1-legacy-card');
  if (legacyCard && state.u2Legacy) {
    legacyCard.classList.remove('hidden');
    const titleEl = legacyCard.querySelector('strong');
    if (titleEl) titleEl.textContent = '★ Shattered Continuum Legacy Chronicle';
    const badgeEl = legacyCard.querySelector('.badge');
    if (badgeEl) badgeEl.textContent = 'Sovereign Gate Cleared';
    const summaryEl = $('u1-legacy-summary');
    if (summaryEl) {
      summaryEl.textContent =
        `Best Zone: Z${state.u2Legacy.maxZoneAll || 200} · ` +
        `Entropy Pearls: ${fmt(state, state.u2Legacy.totalPearls || 0, 0)} · ` +
        `Reckonings: ${state.u2Legacy.reckonings || 0} · ` +
        `Astral Sentinel: Lv.${state.u2Legacy.sentinelLevel || 0}`;
    }
  } else if (legacyCard) {
    legacyCard.classList.add('hidden');
  }

  const notGroup = $('stats-notation-group');
  if (notGroup) {
    const curNot = state.settings?.notation || 'standard';
    for (const el of notGroup.querySelectorAll('[data-notation]')) {
      el.classList.toggle('active', el.dataset.notation === curNot);
    }
  }

  const resetConfBtn = $('btn-reset-confirmations');
  if (resetConfBtn) {
    const skippedCount = Object.values(state.settings?.skipPrestigeConfirm || {}).filter(Boolean).length;
    resetConfBtn.disabled = skippedCount === 0;
    resetConfBtn.textContent = skippedCount > 0 ? `Reset Confirmations (${skippedCount} skipped)` : 'Reset Confirmations';
  }

  const logSig = state.log.map((e) => `${e.t}:${e.text}`).join('|');
  if (logSig !== u3Dom.lastLogSig) {
    u3Dom.lastLogSig = logSig;
    $('chronicle-list').innerHTML = state.log
      .map((entry) => `<li><span class="chronicle-time">[${formatDuration(entry.t)}]</span>${entry.text}</li>`)
      .join('');
  }
}

export function renderU3CombatBreakdown(state) {
  const modal = $('combat-breakdown-modal');
  if (!modal || modal.classList.contains('hidden')) return;

  const u3 = state.u3;
  const mults = computeU3Multipliers(state);
  const cStats = getU3ConstructStats(state, mults);
  const eStats = getU3EnemyStats(state);
  const sig = `${u3.rift.zone}:${u3.rift.cell}:${u3.rift.constructs}:${Math.floor(cStats.attack)}:${Math.floor(eStats.maxHp)}:${u3.warden.discipline}:${u3.rift.stance}`;
  if (sig === u3Dom.lastCbSig) return;
  u3Dom.lastCbSig = sig;

  const cTitle = $('cb-construct-title');
  if (cTitle) cTitle.textContent = `Sovereign Squad (${u3.rift.constructs}) — ${fmt(state, cStats.attack)} ATK · ${fmt(state, cStats.maxHp)} HP`;
  const eTitle = $('cb-enemy-title');
  if (eTitle) eTitle.textContent = `Zone ${u3.rift.zone} Cell ${u3.rift.cell} — ${fmt(state, eStats.maxHp)} HP · ${fmt(state, eStats.attack)} ATK`;

  const hpByLabel = Object.fromEntries(mults.breakdown.hp.map((f) => [f.label, f.value]));
  const cRows = [
    `<div class="bd-cols-hdr"><span>SOURCE</span><span>ATK</span><span>HP</span></div>`,
    ...mults.breakdown.atk.map((f) => {
      const hv = hpByLabel[f.label];
      return `<div class="breakdown-row bd-pair"><span class="bd-label">${f.label}</span><span class="bd-val">×${fmt(state, f.value, 2)}</span><span class="bd-val">${hv !== undefined ? `×${fmt(state, hv, 2)}` : '—'}</span></div>`;
    }),
  ];
  const cHost = $('cb-construct-rows');
  if (cHost) cHost.innerHTML = cRows.join('');

  const sRows = [
    `<div class="breakdown-row"><span class="bd-label">Attack Speed</span><span class="bd-val">${mults.attackSpeed.toFixed(2)}/s</span></div>`,
    `<div class="breakdown-row"><span class="bd-label">Crit Chance / Mult</span><span class="bd-val">${(mults.critChance * 100).toFixed(1)}% · ${mults.critMult.toFixed(1)}×</span></div>`,
    `<div class="breakdown-row"><span class="bd-label">Damage Mitigation</span><span class="bd-val">${(mults.mitigation * 100).toFixed(1)}%</span></div>`,
    `<div class="breakdown-row"><span class="bd-label">Overkill</span><span class="bd-val">${mults.overkillCells} cells · ${Math.round(mults.overkillCarry * 100)}% carry${mults.multiZoneOverkillCap > 0 ? ` · +${mults.multiZoneOverkillCap} Multi-Zone` : ''}</span></div>`,
  ];
  const sHost = $('cb-speed-rows');
  if (sHost) sHost.innerHTML = sRows.join('');

  const bd = getU3DropBreakdown(state, mults);
  const bt = bd.bossTraits || {};
  const u3BdRow = (label, val, cls = '') =>
    `<div class="breakdown-row ${cls}"><span class="bd-label">${label}</span><span class="bd-val">${val}</span></div>`;
  const u3BdTotal = (label, val, cls = '') =>
    `<div class="breakdown-row total ${cls}"><span class="bd-label">${label}</span><span class="bd-val">${val}</span></div>`;
  const fmtDropVal = (r) => r.detail || (r.value >= 100 ? fmt(state, r.value, 1) : `×${fmt(state, r.value, 2)}`);

  const eHost = $('cb-enemy-rows');
  if (eHost) {
    const eRows = [
      `<div class="bd-group-hdr">ACTIVE BOSS &amp; SUPER-BOSS MECHANICS</div>`,
      u3BdRow(`Zone ${bd.zone} Archetype`, bt.name || 'Standard', 'warn'),
    ];
    if (bt.superBossName) eRows.push(u3BdRow('Named Super-Boss', bt.superBossName, 'warn'));
    if ((bt.shieldPct || 0) > 0) eRows.push(u3BdRow('Armor / Barrier', `${(bt.shieldPct * 100).toFixed(0)}% damage reduction`, 'warn'));
    if ((bt.thornsPct || 0) > 0) eRows.push(u3BdRow('Thorns Reflection', `${(bt.thornsPct * 100).toFixed(0)}% reflected to Squad`, 'warn'));
    if ((bt.regenPct || 0) > 0) eRows.push(u3BdRow('Boss Regeneration', `+${(bt.regenPct * 100).toFixed(1)}% Max HP/sec`, 'warn'));
    if ((bt.enragePerHit || 0) > 0) eRows.push(u3BdRow('ATK Ramp (Berserker)', `+${(bt.enragePerHit * 100).toFixed(0)}% ATK per hit`, 'warn'));
    eRows.push(
      u3BdRow('Construct Effective Mitigation', `${(bt.mitigationPct || 0).toFixed(1)}% reduced`, 'accent'),
      u3BdRow('Overkill Threshold', `${bt.overkillCells || 0} cells (${bt.overkillCarryPct || 0}% carry)`, 'accent'),
      u3BdTotal('Final Enemy Max HP', `${fmt(state, eStats.maxHp)} HP`, 'warn'),
      u3BdTotal('Final Enemy ATK', `${fmt(state, eStats.attack)} ATK`, 'warn')
    );
    eHost.innerHTML = eRows.join('');
  }

  const lTitle = $('cb-loot-title');
  if (lTitle) lTitle.textContent = 'Sovereign Dust, Echoes & Warden XP';
  const lHost = $('cb-loot-rows');
  if (lHost) {
    const lRows = [
      `<div class="bd-group-hdr">SOVEREIGN DUST DROP (${bd.isBoss ? `Z${bd.zone} BOSS` : `Z${bd.zone} CELL`})</div>`,
      ...bd.dust.rows.map((r) => u3BdRow(r.label, fmtDropVal(r))),
      u3BdTotal('Expected Sovereign Dust / Kill', `${fmt(state, bd.dust.total, 1)} Dust`, 'accent'),
      `<div class="bd-group-hdr">ZONE BOSS SOVEREIGN ECHOES</div>`,
      ...(bd.echoes.eligible
        ? [
            ...bd.echoes.rows.map((r) => u3BdRow(r.label, fmtDropVal(r))),
            u3BdTotal(
              bd.echoes.alreadyBanked ? 'Zone Echoes (Banked This Run)' : `Z${bd.zone} Boss Banked Echoes`,
              bd.echoes.alreadyBanked ? 'Already banked' : `+${fmt(state, bd.echoes.total, 0)} Echoes`,
              bd.echoes.alreadyBanked ? '' : 'accent'
            ),
          ]
        : [u3BdRow('Eligibility', `Unlocks at Zone ${U3_BALANCE.echoStartZone}+ Boss`)]),
      `<div class="bd-group-hdr">BOSS SOVEREIGN WARDEN XP</div>`,
      ...bd.wardenXp.rows.map((r) => u3BdRow(r.label, fmtDropVal(r))),
      u3BdTotal(
        bd.wardenXp.firstClearAvailable ? 'First-Clear Boss XP' : 'Boss XP (Claimed This Run)',
        bd.wardenXp.firstClearAvailable ? `+${fmt(state, bd.wardenXp.total, 0)} XP` : '0 XP (already cleared)',
        bd.wardenXp.firstClearAvailable ? 'accent' : ''
      ),
    ];
    lHost.innerHTML = lRows.join('');
  }
}
