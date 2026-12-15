/**
 * Persistent-DOM view renderers for Universe II ("The Astral Shatter").
 * Keeps U1 renderers.mjs completely clean while sharing the same persistent-DOM,
 * blur-safe input, 0.5s delayed tooltip, and memoized SVG beam discipline.
 */

import { FOCUS_CHANNELS, RIFT_STANCES, RIFT_SECTORS, GAME_VERSION } from '../engine/config.mjs';
import {
  U2_PHASES,
  U2_BALANCE,
  U2_FORGE_TIERS,
  U2_ARMAMENTS,
  U2_AUTO_ARMAMENT_MODES,
  U2_MODULATORS,
  U2_CHASSIS_EVOLUTIONS,
  U2_GRID_NODES,
  VOID_HERMIT_ISOLATED_BONUS,
  U2_PARALLEL_CIRCUIT_WEIGHTS,
  U2_SENTINEL_STANCES,
  U2_SENTINEL_MILESTONES,
  U2_VOID_UPGRADES,
  U2_VOID_MILESTONES,
  U2_PRISM_UPGRADES,
  U2_PRISM_MILESTONES,
  U2_PEARL_UPGRADES,
  U2_PEARL_MILESTONES,
  U2_CHALLENGES,
} from '../engine/u2Config.mjs';
import {
  getFocusChannelCost,
  computeU2Multipliers,
  isU2TierUnlocked,
  getU2TierCost,
  getU2TierBulkCost,
  getU2TierProduction,
  getU2ClickAether,
  getU2MaxFocus,
  getU2UnassignedFocus,
  getU2ArmamentCost,
  getU2TotalArmamentLevels,
  isU2ModulatorsUnlocked,
  getU2ModulatorCost,
  getU2ChassisEvolution,
  getU2SentinelXpRequired,
  getU2SentinelBossXp,
  getU2SentinelEffects,
  hasU2SentinelMilestone,
  getU2ConstructCost,
  getU2ConstructStats,
  getU2BossArchetype,
  getU2EnemyStats,
  getU2RelicUpgradeCost,
  getU2GridDimension,
  getU2NodeMaxCopies,
  countPlacedU2Node,
  getU2Phase,
  canVoidCollapse,
  getVoidCollapseReward,
  getU2VoidUpgradeCost,
  hasU2VoidMilestone,
  canAstralFracture,
  getAstralFractureReward,
  getU2PrismUpgradeCost,
  hasU2PrismMilestone,
  canReckoning,
  getReckoningReward,
  getU2PearlUpgradeCost,
  hasU2PearlMilestone,
  canEnterUniverse3,
  getU2DropBreakdown,
} from '../engine/engine.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { renderSaveBadge } from './renderers.mjs';

const $ = (id) => document.getElementById(id);

function fmt(state, val, dec = 2) {
  return formatNumber(val, state.settings.notation || 'standard', dec);
}

function setTip(el, title, body, formula = '') {
  if (!el) return;
  el.dataset.tipTitle = title;
  el.dataset.tipBody = body;
  el.dataset.tipFormula = formula;
}

function calcMaxAffordable(currency, currentLvl, maxLvl, costFn, cap = 200) {
  let remaining = currency;
  let lvl = currentLvl;
  let count = 0;
  let totalCost = 0;
  while (count < cap && lvl < maxLvl) {
    const c = costFn(lvl);
    if (!Number.isFinite(c) || c <= 0 || remaining < c) break;
    remaining -= c;
    totalCost += c;
    lvl += 1;
    count += 1;
  }
  return { count, totalCost };
}

function calcMaxArmament(state, armId, mults, cap = 100) {
  const arm = U2_ARMAMENTS.find((a) => a.id === armId);
  if (!arm) return 0;
  const u2 = state.u2;
  let lvl = u2.armaments[armId] || 0;
  let remA = u2.aether;
  let remD = u2.voidDust;
  let count = 0;
  while (count < cap && lvl < arm.maxLevel) {
    const origLvl = u2.armaments[armId];
    u2.armaments[armId] = lvl;
    const c = getU2ArmamentCost(state, armId, mults);
    u2.armaments[armId] = origLvl;
    if (remA < c.aether || remD < c.dust) break;
    remA -= c.aether;
    remD -= c.dust;
    lvl++;
    count++;
  }
  return count;
}

function calcMaxModulator(state, modId, cap = 60) {
  const mod = U2_MODULATORS.find((m) => m.id === modId);
  if (!mod) return 0;
  const u2 = state.u2;
  let lvl = u2.modulators?.[modId] || 0;
  let remD = u2.voidDust;
  let remP = u2.fracture.prisms;
  let count = 0;
  while (count < cap && lvl < mod.maxLevel) {
    const origLvl = u2.modulators[modId];
    u2.modulators[modId] = lvl;
    const c = getU2ModulatorCost(state, modId);
    u2.modulators[modId] = origLvl;
    if (remD < c.dust || remP < c.prisms) break;
    remD -= c.dust;
    remP -= c.prisms;
    lvl++;
    count++;
  }
  return count;
}

const u2Dom = {
  autoBuilt: false,
  autoNodes: {},
  tiersBuilt: false,
  tierNodes: [],
  focusBuilt: false,
  focusNodes: {},
  riftCellsBuilt: false,
  riftCellNodes: [],
  sectorsBuilt: false,
  sectorNodes: {},
  stancesBuilt: false,
  stanceNodes: {},
  relicsBuilt: false,
  relicNodes: {},
  armamentsBuilt: false,
  armamentNodes: {},
  modulatorsBuilt: false,
  modulatorNodes: {},
  autoArmModesBuilt: false,
  autoArmModeNodes: {},
  expAuraBuilt: false,
  expAuraNodes: {},
  chassisBuilt: false,
  chassisNodes: {},
  sentinelStanceBuilt: false,
  sentinelStanceNodes: {},
  sentinelMsBuilt: false,
  sentinelMsNodes: {},
  gridDimBuilt: 0,
  gridCellNodes: [],
  gridSummaryBuilt: false,
  gridSummaryNodes: null,
  gridLegendSet: false,
  loadoutTipsSet: false,
  paletteBuilt: false,
  paletteNodes: {},
  voidUpBuilt: false,
  voidUpNodes: {},
  voidMsBuilt: false,
  voidMsNodes: {},
  chalBuilt: false,
  chalNodes: {},
  prismUpBuilt: false,
  prismUpNodes: {},
  prismMsBuilt: false,
  prismMsNodes: {},
  pearlUpBuilt: false,
  pearlUpNodes: {},
  pearlMsBuilt: false,
  pearlMsNodes: {},
  statsBuilt: false,
  statValNodes: [],
  lastLogSig: '',
  lastAutoNebulaSynced: null,
  lastAutoVoidPctSynced: null,
  lastAutoPrismPctSynced: null,
  lastAutoPearlPctSynced: null,
  lastSynergySig: '',
};

export function resetU2DomCaches() {
  u2Dom.autoBuilt = false;
  u2Dom.tiersBuilt = false;
  u2Dom.focusBuilt = false;
  u2Dom.riftCellsBuilt = false;
  u2Dom.sectorsBuilt = false;
  u2Dom.stancesBuilt = false;
  u2Dom.relicsBuilt = false;
  u2Dom.modulatorsBuilt = false;
  u2Dom.gridDimBuilt = 0;
  u2Dom.gridSummaryBuilt = false;
  u2Dom.gridLegendSet = false;
  u2Dom.loadoutTipsSet = false;
  u2Dom.paletteBuilt = false;
  u2Dom.statsBuilt = false;
  u2Dom.lastLogSig = '';
  u2Dom.lastAutoNebulaSynced = null;
  u2Dom.lastAutoVoidPctSynced = null;
  u2Dom.lastAutoPrismPctSynced = null;
  u2Dom.lastAutoPearlPctSynced = null;
  u2Dom.lastSynergySig = '';
}

export function invalidateU2GridSynergy() {
  u2Dom.lastSynergySig = '';
}

function getU2NextGoalText(state) {
  const u2 = state.u2;
  if (u2.void.count === 0 && u2.rift.maxZoneAll < U2_BALANCE.voidCollapseZone) {
    return `Next Goal: Clear Astral Zone ${U2_BALANCE.voidCollapseZone} to unlock Void Collapse (Cleared: Z${u2.rift.maxZoneAll})`;
  }
  if (u2.fracture.count === 0 && u2.rift.maxZoneAll < U2_BALANCE.astralFractureZone) {
    return `Next Goal: Clear Zone ${U2_BALANCE.astralFractureZone} & ${fmt(state, U2_BALANCE.astralFractureAether)} Aether for Astral Fracture (Best: Z${u2.rift.maxZoneAll})`;
  }
  if (u2.reckoning.count === 0 && u2.rift.maxZoneAll < U2_BALANCE.reckoningZone) {
    return `Next Goal: Clear Zone ${U2_BALANCE.reckoningZone} & ${fmt(state, U2_BALANCE.reckoningAether)} Aether for Singularity Reckoning (Best: Z${u2.rift.maxZoneAll})`;
  }
  if (!u2.reckoning.trueOmegaCleared) {
    return `Final Goal: Conquer Astral Zone ${U2_BALANCE.omegaVictoryZone} — The True Omega (Best: Z${u2.rift.maxZoneAll})`;
  }
  return `Endless Shattered Continuum · Highest Zone: ${u2.rift.maxZoneAll}`;
}

export function renderU2Header(state, { lastSaveAt, lastSaveStorage, saveClash = null }) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  const odActive = u2.overdrive.active && u2.challenges.active !== 'static_chassis';
  const aetherRate = getU2TierProduction(state, 0, mults) * (odActive ? U2_BALANCE.overdriveMult : 1);

  const verEl = $('game-version');
  if (verEl) verEl.textContent = `v${GAME_VERSION}`;
  const u2Badge = $('hdr-u2-badge');
  if (u2Badge) u2Badge.classList.remove('hidden');

  $('hdr-aether').textContent = fmt(state, u2.aether);
  $('hdr-aether-rate').textContent = `+${fmt(state, aetherRate)}/s`;
  const goalEl = $('goal-banner-text');
  if (goalEl) goalEl.textContent = getU2NextGoalText(state);

  const p = getU2Phase(state);
  const pDef = U2_PHASES.find((x) => x.phase === p) || U2_PHASES[0];
  $('phase-label').textContent = `Phase ${pDef.roman} · ${pDef.name}`;

  // Hide U1-only header pills
  $('hdr-shards-pill').classList.add('hidden');
  $('hdr-chronons-pill').classList.add('hidden');
  $('hdr-eternity-pill').classList.add('hidden');
  $('hdr-cores-pill').classList.add('hidden');

  // Zone pill
  $('hdr-zone-pill').classList.remove('hidden');
  $('hdr-zone').textContent = `Z${u2.rift.zone} · ${u2.rift.cell}/${U2_BALANCE.cellsPerZone}`;
  $('hdr-relics').textContent = `${fmt(state, u2.rift.relicShards, 0)} Relics`;

  // U2 Void Dust pill
  $('hdr-u2-dust-pill').classList.remove('hidden');
  $('hdr-u2-dust').textContent = fmt(state, u2.voidDust, 0);
  $('hdr-u2-dust-sub').textContent = `Armaments Lv.${getU2TotalArmamentLevels(state)}`;

  // U2 Void Shards pill
  const showVoid = u2.void.count > 0 || u2.rift.maxZoneAll >= 12 || u2.fracture.count > 0 || u2.reckoning.count > 0;
  $('hdr-u2-void-pill').classList.toggle('hidden', !showVoid);
  if (showVoid) {
    $('hdr-u2-void').textContent = fmt(state, u2.void.shards, 0);
    const nextV = getVoidCollapseReward(state, mults);
    $('hdr-u2-void-next').textContent = nextV > 0 ? `+${fmt(state, nextV, 0)} on Void` : `Clear Z${U2_BALANCE.voidCollapseZone}`;
  }

  // U2 Astral Prisms pill
  const showPrism = u2.fracture.count > 0 || u2.rift.maxZoneAll >= 40 || u2.reckoning.count > 0;
  $('hdr-u2-prism-pill').classList.toggle('hidden', !showPrism);
  if (showPrism) {
    $('hdr-u2-prism').textContent = fmt(state, u2.fracture.prisms, 0);
    const nextP = getAstralFractureReward(state, mults);
    $('hdr-u2-prism-next').textContent = nextP > 0 ? `+${fmt(state, nextP, 0)} on Fracture` : `Clear Z${U2_BALANCE.astralFractureZone}`;
  }

  // U2 Entropy Pearls pill
  const showPearl = u2.reckoning.count > 0 || u2.rift.maxZoneAll >= 100;
  $('hdr-u2-pearl-pill').classList.toggle('hidden', !showPearl);
  if (showPearl) {
    $('hdr-u2-pearl').textContent = fmt(state, u2.reckoning.pearls, 0);
    const nextR = getReckoningReward(state, mults);
    $('hdr-u2-pearl-next').textContent = nextR > 0 ? `+${fmt(state, nextR, 0)} on Reckon` : `Clear Z${U2_BALANCE.reckoningZone}`;
  }

  // Overdrive
  const odBtn = $('btn-overdrive');
  const odLocked = u2.challenges.active === 'static_chassis';
  const odUnavailable = odLocked || (!u2.overdrive.active && u2.overdrive.bankSeconds < 1);
  odBtn.classList.toggle('active', odActive);
  odBtn.classList.toggle('unavailable', odUnavailable);
  $('od-label').textContent = odLocked
    ? 'Overdrive: LOCKED'
    : odActive
    ? `OVERDRIVE ${U2_BALANCE.overdriveMult}× (${Math.ceil(u2.overdrive.bankSeconds)}s)`
    : `Overdrive: ${Math.floor(u2.overdrive.bankSeconds)}s / ${mults.overdriveCap}s`;
  setTip(
    odBtn,
    'Temporal Overdrive (Hotkey: O)',
    odLocked
      ? 'Overdrive is disabled during Static Chassis trial.'
      : `Accelerates Astral Forge, Focus, and Rift combat by ${U2_BALANCE.overdriveMult}×. Charges passively (+${mults.overdriveGenPerSec.toFixed(2)}s/s).`,
    `Bank: ${Math.floor(u2.overdrive.bankSeconds)}s / ${mults.overdriveCap}s`
  );

  // Active U2 Challenge banner
  const chBanner = $('challenge-banner');
  if (u2.challenges.active) {
    const ch = U2_CHALLENGES.find((c) => c.id === u2.challenges.active);
    chBanner.classList.remove('hidden');
    $('challenge-banner-text').textContent = `Active Trial: ${ch?.name || u2.challenges.active} — Goal: Clear Astral Zone ${ch?.goalZone || '?'} (Best: Z${u2.rift.maxZoneRun})`;
  } else {
    chBanner.classList.add('hidden');
  }

  renderSaveBadge(lastSaveAt, lastSaveStorage, saveClash, state.settings.notation || 'standard');
}

const U2_AUTO_SPECS = [
  { key: 'forge', label: 'Auto-Forge', always: true, desc: 'Automatically purchases affordable Astral Conduits.' },
  { key: 'construct', label: 'Auto-Deploy', always: true, desc: 'Automatically deploys Constructs when affordable.' },
  { key: 'focus', label: 'Smart Focus', always: true, desc: 'Automatically distributes unassigned Focus evenly.' },
  { key: 'relics', label: 'Auto-Relics', always: true, desc: 'Automatically buys affordable Relic Shard upgrades.' },
  { key: 'armaments', label: 'Auto-Armaments', check: (u2) => (u2.void.upgrades.auto_armaments || 0) > 0, desc: 'Automatically forges affordable Void Armaments.' },
  { key: 'voidUpgrades', label: 'Auto-Void', check: (u2) => (u2.fracture.upgrades.auto_void_perks || 0) > 0, desc: 'Automatically buys cheapest Void Upgrades within your % budget.' },
  { key: 'prismUpgrades', label: 'Auto-Prisms', check: (u2) => (u2.reckoning.upgrades.auto_prisms || 0) > 0, desc: 'Automatically buys cheapest Astral Prism Upgrades within your % budget.' },
  { key: 'modulators', label: 'Auto-Modulators', check: (u2) => (u2.reckoning.upgrades.parallel_circuits_2 || 0) > 0, desc: 'Automatically forges affordable Astral Modulators (Phase XIV+).' },
  { key: 'pearlUpgrades', label: 'Auto-Pearls', check: (u2) => (u2.reckoning.upgrades.auto_pearls || 0) > 0, desc: 'Automatically buys cheapest Entropy Pearl Upgrades within your % budget.' },
];

export function renderU2AutomationStrip(state) {
  const strip = $('automation-strip');
  const host = $('auto-strip-pills');
  if (!strip || !host) return;
  if (!u2Dom.autoBuilt) {
    host.innerHTML = '';
    u2Dom.autoNodes = {};
    for (const sp of U2_AUTO_SPECS) {
      const btn = document.createElement('button');
      btn.className = 'auto-pill hidden';
      btn.dataset.u2AutoToggle = sp.key;
      btn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
      host.appendChild(btn);
      u2Dom.autoNodes[sp.key] = { btn, text: btn.querySelector('.auto-pill-text') };
    }
    u2Dom.autoBuilt = true;
  }

  const u2 = state.u2;
  let anyVis = false;
  for (const sp of U2_AUTO_SPECS) {
    const owned = sp.always || sp.check(u2);
    const refs = u2Dom.autoNodes[sp.key];
    refs.btn.classList.toggle('hidden', !owned);
    if (!owned) continue;
    anyVis = true;
    const on = u2.autoEnabled[sp.key] !== false;
    refs.btn.classList.toggle('on', on);
    refs.btn.classList.toggle('off', !on);
    refs.text.textContent = `${sp.label}: ${on ? 'ON' : 'OFF'}`;
    setTip(refs.btn, `${sp.label} (${on ? 'ON' : 'OFF'})`, `${sp.desc} Click to toggle ${on ? 'OFF' : 'ON'}.`);
  }
  strip.classList.toggle('hidden', !anyVis);
}

export function renderU2Tabs(state, activeTab, { riftSubTab = 'expeditions', prestigeSubTab = 'u2_void' } = {}) {
  const u2 = state.u2;
  $('tab-btn-rift').classList.remove('hidden');
  $('tab-btn-rift').classList.remove('pulse');
  $('tab-btn-grid').classList.remove('hidden');

  // Rift sub-tabs: hide U1 Incubators, show U2 Astral Sentinel!
  const riftSubWrap = $('rift-subtabs');
  if (riftSubWrap) riftSubWrap.classList.remove('hidden');
  $('subtab-rift-incubators').classList.add('hidden');
  $('subtab-rift-sentinel').classList.remove('hidden');

  // Prestige sub-tabs: hide all 4 U1 layers, show U2 layers
  for (const u1Sub of ['collapse', 'convergence', 'eternity', 'transcendence']) {
    $(`subtab-prestige-${u1Sub}`).classList.add('hidden');
  }
  const showVoid = u2.void.count > 0 || u2.rift.maxZoneAll >= 10 || u2.fracture.count > 0 || u2.reckoning.count > 0;
  const showFracture = u2.fracture.count > 0 || u2.rift.maxZoneAll >= 40 || u2.reckoning.count > 0;
  const showReckon = u2.reckoning.count > 0 || u2.rift.maxZoneAll >= 100;

  const readyVoid = canVoidCollapse(state);
  const readyFrac = canAstralFracture(state);
  const readyReck = canReckoning(state);

  $('tab-btn-prestige').classList.toggle('hidden', !(showVoid || showFracture || showReckon));
  $('tab-btn-prestige').classList.toggle('pulse', (readyVoid || readyFrac || readyReck) && activeTab !== 'prestige');

  $('subtab-prestige-u2_void').classList.toggle('hidden', !showVoid);
  $('subtab-prestige-u2_void').classList.toggle('pulse', readyVoid && !(activeTab === 'prestige' && prestigeSubTab === 'u2_void'));

  $('subtab-prestige-u2_fracture').classList.toggle('hidden', !showFracture);
  $('subtab-prestige-u2_fracture').classList.toggle('pulse', readyFrac && !(activeTab === 'prestige' && prestigeSubTab === 'u2_fracture'));

  $('subtab-prestige-u2_reckoning').classList.toggle('hidden', !showReckon);
  $('subtab-prestige-u2_reckoning').classList.toggle('pulse', readyReck && !(activeTab === 'prestige' && prestigeSubTab === 'u2_reckoning'));
}

export function renderU2Forge(state) {
  const u2 = state.u2;
  if (!u2Dom.tiersBuilt) {
    const host = $('tiers-list');
    host.innerHTML = '';
    u2Dom.tierNodes = U2_FORGE_TIERS.map((tier) => {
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
        btn: row.querySelector('.btn-buy-tier'),
      };
    });
    u2Dom.tiersBuilt = true;
  }

  const mults = computeU2Multipliers(state);
  $('gather-amount').textContent = `+${fmt(state, getU2ClickAether(state, mults))} Astral Aether`;
  for (const el of $('buy-mode-group').querySelectorAll('[data-buy]')) {
    el.classList.toggle('active', el.dataset.buy === state.settings.buyMode);
  }

  const mode = state.settings.buyMode;
  let lockedShown = 0;
  let anyAff = false;
  U2_FORGE_TIERS.forEach((tier, i) => {
    const refs = u2Dom.tierNodes[i];
    const unlocked = isU2TierUnlocked(state, tier.id);
    const entry = u2.tiers[tier.id];
    refs.row.classList.toggle('locked', !unlocked);

    if (!unlocked) {
      if (lockedShown >= 2) {
        refs.row.classList.add('hidden');
        return;
      }
      lockedShown++;
      refs.row.classList.remove('hidden');
      refs.counts.textContent = '';
      refs.desc.textContent = `Clear Astral Rift Zone ${tier.unlockZone}`;
      refs.prod.textContent = '';
      refs.barWrap.classList.add('hidden');
      refs.btn.disabled = true;
      refs.btn.textContent = 'Locked';
      setTip(refs.row, `${tier.name} (${tier.short}) — Locked`, tier.desc, `Clear Astral Rift Zone ${tier.unlockZone} to unlock.`);
      return;
    }

    refs.row.classList.remove('hidden');
    refs.barWrap.classList.remove('hidden');
    const prod = getU2TierProduction(state, tier.id, mults);
    const targetName = tier.id === 0 ? 'Aether/s' : `${U2_FORGE_TIERS[tier.id - 1].short}/s`;
    const milestones = Math.floor(entry.bought / tier.milestoneStep);
    const prog = entry.bought % tier.milestoneStep;
    const bonus = Math.pow(tier.milestoneMult, Math.min(10, milestones)) * (milestones > 10 ? Math.pow(1 + (milestones - 10) * 0.5, 2) : 1);

    refs.counts.textContent = `×${fmt(state, entry.amount, 1)} (${entry.bought} bought · ${fmt(state, bonus, 1)}×)`;
    refs.desc.textContent = `${tier.desc} `;
    refs.prod.textContent = `+${fmt(state, prod)} ${targetName}`;
    refs.barFill.style.width = `${(prog / tier.milestoneStep) * 100}%`;

    const singleCost = getU2TierCost(state, tier.id, mults);
    if (u2.aether >= singleCost) anyAff = true;

    let affordable = false;
    let label = '';
    if (mode === 'max') {
      let rem = u2.aether;
      let c = singleCost;
      let cnt = 0;
      let spent = 0;
      while (cnt < 100 && rem >= c) {
        rem -= c;
        spent += c;
        c *= tier.costScale;
        cnt++;
      }
      affordable = cnt > 0;
      label = cnt > 0 ? `Buy Max (+${cnt}) · ${fmt(state, spent)}` : `Buy Max (${fmt(state, singleCost)})`;
    } else {
      const n = Number(mode) || 1;
      const cost = getU2TierBulkCost(state, tier.id, n, mults);
      affordable = u2.aether >= cost;
      label = `Buy ×${n} (${fmt(state, cost)})`;
    }

    refs.btn.disabled = !affordable;
    refs.btn.textContent = label;
    setTip(refs.row, `${tier.name} (${tier.short})`, tier.desc, `Output: +${fmt(state, prod)} ${targetName}`);
  });

  const buyAllBtn = $('btn-buy-all');
  if (buyAllBtn) buyAllBtn.disabled = !anyAff;
}

export function renderU2Focus(state) {
  const u2 = state.u2;
  $('focus-locked').classList.add('hidden');
  $('focus-list').classList.remove('hidden');
  $('focus-controls').classList.remove('hidden');

  if (!u2Dom.focusBuilt) {
    const host = $('focus-list');
    host.innerHTML = '';
    u2Dom.focusNodes = {};
    for (const ch of FOCUS_CHANNELS) {
      const row = document.createElement('div');
      row.className = 'focus-row';
      row.innerHTML = `
        <div class="focus-row-head">
          <div>
            <span class="focus-name" style="color:${ch.color}">${ch.name}</span>
            <span class="muted focus-lvl"> Lv.0</span>
            <span class="focus-echo hidden"></span>
          </div>
          <div class="focus-alloc-btns">
            <button class="chip" data-focus-ch="${ch.id}" data-focus-delta="-5">-5</button>
            <button class="chip" data-focus-ch="${ch.id}" data-focus-delta="-1">-</button>
            <span class="focus-pool-pill focus-alloc-val">0</span>
            <button class="chip" data-focus-ch="${ch.id}" data-focus-delta="1">+</button>
            <button class="chip" data-focus-ch="${ch.id}" data-focus-delta="5">+5</button>
          </div>
        </div>
        <div class="focus-bar-track"><div class="focus-bar-fill" style="background:${ch.color}"></div></div>
        <div class="focus-row-foot"><span class="focus-eff"></span><span class="focus-pct">0%</span></div>
      `;
      host.appendChild(row);
      const btns = row.querySelectorAll('button');
      u2Dom.focusNodes[ch.id] = {
        row,
        lvl: row.querySelector('.focus-lvl'),
        echo: row.querySelector('.focus-echo'),
        allocVal: row.querySelector('.focus-alloc-val'),
        btnSub5: btns[0],
        btnSub1: btns[1],
        btnAdd1: btns[2],
        btnAdd5: btns[3],
        fill: row.querySelector('.focus-bar-fill'),
        eff: row.querySelector('.focus-eff'),
        pct: row.querySelector('.focus-pct'),
      };
    }
    u2Dom.focusBuilt = true;
  }

  const maxFocus = getU2MaxFocus(state);
  const free = getU2UnassignedFocus(state);
  const mults = computeU2Multipliers(state);
  const soloTrial = u2.challenges.active === 'solo_channel';
  const echoBonus = hasU2VoidMilestone(state, 'void_echo_focus') ? 6 : 4;
  const odMult = u2.overdrive.active && u2.challenges.active !== 'static_chassis' && u2.overdrive.bankSeconds > 0 ? U2_BALANCE.overdriveMult : 1;

  $('focus-subtitle').textContent = soloTrial
    ? `SOLO CHANNEL TRIAL: Only 1 Focus channel allowed at a time! Speed: ${fmt(state, mults.focusSpeedMult)}×`
    : `Astral Focus Speed: ${fmt(state, mults.focusSpeedMult)}× · Echo Memory gives ${echoBonus}× catch-up.`;
  $('focus-pool-label').textContent = `Free: ${free} / ${maxFocus}`;
  $('btn-focus-balance').disabled = maxFocus <= 0;
  $('btn-focus-clear').disabled = maxFocus - free <= 0;

  for (const ch of FOCUS_CHANNELS) {
    const refs = u2Dom.focusNodes[ch.id];
    const lvl = u2.focus.levels[ch.id] || 0;
    const best = u2.focus.bestLevels[ch.id] || 0;
    const alloc = u2.focus.allocated[ch.id] || 0;
    const prog = u2.focus.progress[ch.id] || 0;
    const needed = getFocusChannelCost(ch, lvl);
    const pct = Math.min(100, (prog / needed) * 100);
    const eff = ch.effectPerLevel(lvl);
    const echoActive = lvl < best;
    const rate = alloc * mults.focusSpeedMult * (echoActive ? echoBonus : 1) * odMult;
    const etaLabel = alloc <= 0 || rate <= 0 ? 'Paused' : (needed - prog) / rate < 1 ? '<1s' : `ETA ${formatDuration(Math.ceil((needed - prog) / rate))}`;

    refs.lvl.textContent = ` Lv.${lvl}`;
    refs.echo.classList.toggle('hidden', !echoActive);
    if (echoActive) refs.echo.textContent = `Echo → Lv.${best}`;
    refs.allocVal.textContent = String(alloc);
    refs.btnSub5.disabled = alloc <= 0;
    refs.btnSub1.disabled = alloc <= 0;
    refs.btnAdd1.disabled = free <= 0;
    refs.btnAdd5.disabled = free <= 0;
    refs.fill.style.width = `${pct.toFixed(1)}%`;
    refs.eff.textContent = ch.formatEffect(eff);
    refs.pct.textContent = `${pct.toFixed(0)}% · ${etaLabel}`;
    setTip(refs.row, `${ch.name} (Lv.${lvl})`, ch.desc, `Progress: ${fmt(state, prog, 0)} / ${fmt(state, needed, 0)} (${etaLabel})`);
  }
}

export function renderU2Rift(state) {
  const u2 = state.u2;
  if (!u2Dom.riftCellsBuilt) {
    const host = $('rift-cells');
    host.innerHTML = '';
    host.style.gridTemplateColumns = `repeat(${U2_BALANCE.cellsPerZone}, 1fr)`;
    u2Dom.riftCellNodes = [];
    for (let c = 1; c <= U2_BALANCE.cellsPerZone; c++) {
      const el = document.createElement('div');
      el.className = 'zone-cell' + (c === U2_BALANCE.cellsPerZone ? ' boss' : '');
      el.textContent = c === U2_BALANCE.cellsPerZone ? '★' : '';
      host.appendChild(el);
      u2Dom.riftCellNodes.push(el);
    }
    u2Dom.riftCellsBuilt = true;
  }

  if (!u2Dom.sectorsBuilt) {
    const host = $('sector-grid');
    host.innerHTML = '';
    u2Dom.sectorNodes = {};
    for (const sec of RIFT_SECTORS) {
      const btn = document.createElement('button');
      btn.className = 'stance-btn';
      btn.dataset.sector = sec.id;
      btn.textContent = sec.name;
      host.appendChild(btn);
      u2Dom.sectorNodes[sec.id] = btn;
    }
    u2Dom.sectorsBuilt = true;
  }

  if (!u2Dom.stancesBuilt) {
    const host = $('stance-grid');
    host.innerHTML = '';
    u2Dom.stanceNodes = {};
    for (const st of RIFT_STANCES) {
      const btn = document.createElement('button');
      btn.className = 'stance-btn';
      btn.dataset.stance = st.id;
      btn.textContent = st.name;
      setTip(btn, `Squad Stance: ${st.name}`, st.desc, `ATK: ${st.atkMult}× · DEF/HP: ${st.defMult}× · Loot: ${st.lootMult}×`);
      host.appendChild(btn);
      u2Dom.stanceNodes[st.id] = btn;
    }
    u2Dom.stancesBuilt = true;
  }

  if (!u2Dom.relicsBuilt) {
    const host = $('relic-list');
    host.innerHTML = '';
    u2Dom.relicNodes = {};
    for (const item of [
      { id: 'forge', name: 'Relic Resonator' },
      { id: 'combat', name: 'Aether Plating' },
      { id: 'focus', name: 'Neural Conduit' },
    ]) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div><h4>${item.name} <span class="muted relic-lvl">Lv.0</span></h4><p class="muted relic-desc"></p></div>
        <div class="upgrade-actions">
          <button class="btn-relic-up" data-relic="${item.id}"></button>
          <button class="btn-max-sm" data-relic-max="${item.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u2Dom.relicNodes[item.id] = {
        row,
        lvl: row.querySelector('.relic-lvl'),
        desc: row.querySelector('.relic-desc'),
        btn: row.querySelector('[data-relic]'),
        btnMax: row.querySelector('[data-relic-max]'),
      };
    }
    u2Dom.relicsBuilt = true;
  }

  if (!u2Dom.armamentsBuilt) {
    const host = $('u2-armaments-list');
    host.innerHTML = '';
    u2Dom.armamentNodes = {};
    for (const arm of U2_ARMAMENTS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4><span style="color:${arm.color}">${arm.symbol}</span> ${arm.name} <span class="muted arm-lvl">Lv.0</span></h4>
          <p class="muted">${arm.desc}</p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-chronon-up" data-u2-arm="${arm.id}"></button>
          <button class="btn-max-sm" data-u2-arm-max="${arm.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      u2Dom.armamentNodes[arm.id] = {
        row,
        lvl: row.querySelector('.arm-lvl'),
        btn: row.querySelector('[data-u2-arm]'),
        btnMax: row.querySelector('[data-u2-arm-max]'),
      };
    }
    u2Dom.armamentsBuilt = true;
  }

  if (!u2Dom.chassisBuilt) {
    const host = $('u2-chassis-list');
    host.innerHTML = '';
    u2Dom.chassisNodes = {};
    for (const ch of U2_CHASSIS_EVOLUTIONS) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong>${ch.name}</strong>
          <span class="badge ch-badge"></span>
        </div>
        <p class="muted" style="margin-top:4px;">${ch.desc}</p>
      `;
      host.appendChild(row);
      u2Dom.chassisNodes[ch.id] = { row, badge: row.querySelector('.ch-badge') };
    }
    u2Dom.chassisBuilt = true;
  }

  if (!u2Dom.expAuraBuilt) {
    const host = $('u2-expedition-aura-grid');
    if (host) {
      host.innerHTML = '';
      u2Dom.expAuraNodes = {};
      for (const st of U2_SENTINEL_STANCES) {
        const btn = document.createElement('button');
        btn.className = 'stance-btn u2-aura-btn';
        btn.dataset.u2SentinelStance = st.id;
        const shortTag = st.id === 'vanguard' ? '+60% ATK / -25% HP' : st.id === 'bastion' ? '+80% HP / -20% ATK' : '1× ATK / 1× HP';
        btn.innerHTML = `<span class="u2-aura-name">${st.name.replace(' Aura', '')}</span><span class="u2-aura-sub">${shortTag}</span>`;
        setTip(btn, `Astral Sentinel: ${st.name}`, st.desc, `ATK: ${st.atkMult.toFixed(2)}× · HP: ${st.hpMult.toFixed(2)}×`);
        host.appendChild(btn);
        u2Dom.expAuraNodes[st.id] = btn;
      }
      u2Dom.expAuraBuilt = true;
    }
  }

  if (!u2Dom.autoArmModesBuilt) {
    const host = $('u2-auto-arm-btns');
    if (host) {
      host.innerHTML = '';
      u2Dom.autoArmModeNodes = {};
      const armNameMap = Object.fromEntries(U2_ARMAMENTS.map((a) => [a.id, a.name]));
      const fmtArmList = (ids) => {
        const names = ids.map((id) => armNameMap[id] || id);
        return names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : names[0] || '';
      };
      for (const m of Object.values(U2_AUTO_ARMAMENT_MODES)) {
        const btn = document.createElement('button');
        btn.className = 'chip';
        btn.dataset.u2ArmMode = m.id;
        btn.textContent = m.label;
        const desc =
          m.strategy === 'cheapest'
            ? `Automatically forges the cheapest affordable Armament across all ${m.armamentIds.length} Void Armaments (${fmtArmList(m.armamentIds)}).`
            : `Prioritizes ${fmtArmList(m.armamentIds)} in order whenever affordable.`;
        setTip(btn, `Auto-Armament Priority: ${m.label}`, desc, 'Applies when Auto-Armaments is enabled in Void Collapse.');
        host.appendChild(btn);
        u2Dom.autoArmModeNodes[m.id] = btn;
      }
      u2Dom.autoArmModesBuilt = true;
    }
  }

  if (!u2Dom.modulatorsBuilt) {
    const host = $('u2-modulators-list');
    if (host) {
      host.innerHTML = '';
      u2Dom.modulatorNodes = {};
      for (const mod of U2_MODULATORS) {
        const card = document.createElement('div');
        card.className = 'u2-mod-card';
        card.style.setProperty('--mod-accent', mod.color);
        card.innerHTML = `
          <div class="u2-mod-head">
            <div class="u2-mod-title">
              <span class="u2-mod-sym" style="color:${mod.color}">${mod.symbol}</span>
              <h4 class="u2-mod-name">${mod.name}</h4>
            </div>
            <span class="u2-mod-lvl mod-lvl">Lv.0/${mod.maxLevel}</span>
          </div>
          <div class="u2-mod-stat-row">
            <span class="u2-mod-mult mod-mult">×1.00</span>
            <span class="u2-mod-wall mod-wall hidden"></span>
          </div>
          <div class="u2-mod-bar-track">
            <div class="u2-mod-bar-fill mod-bar"></div>
          </div>
          <p class="muted u2-mod-desc">${mod.desc}</p>
          <div class="u2-mod-actions">
            <button class="btn-mod-buy" data-u2-mod="${mod.id}"></button>
            <button class="btn-max-sm u2-mod-max" data-u2-mod-max="${mod.id}">Max</button>
          </div>
        `;
        host.appendChild(card);
        u2Dom.modulatorNodes[mod.id] = {
          row: card,
          lvl: card.querySelector('.mod-lvl'),
          mult: card.querySelector('.mod-mult'),
          wall: card.querySelector('.mod-wall'),
          bar: card.querySelector('.mod-bar'),
          btn: card.querySelector('[data-u2-mod]'),
          btnMax: card.querySelector('[data-u2-mod-max]'),
        };
      }
      u2Dom.modulatorsBuilt = true;
    }
  }

  $('u2-rift-extras').classList.remove('hidden');
  $('rift-hazard-banner').classList.add('hidden');
  const expAuraSec = $('u2-expedition-aura-section');
  if (expAuraSec) expAuraSec.classList.remove('hidden');

  const mults = computeU2Multipliers(state);
  const cStats = getU2ConstructStats(state, mults);
  const eStats = getU2EnemyStats(state);

  $('rift-zone-title').textContent = `Astral Rift Zone ${u2.rift.zone} (Cell ${u2.rift.cell}/${U2_BALANCE.cellsPerZone})`;
  $('rift-zone-sub').textContent = `Clear ${U2_BALANCE.cellsPerZone} cells to defeat the Zone Boss, earn Astral Sentinel XP, and unlock Astral Nodes.`;
  $('rift-max-zone').textContent = `Best Zone: ${u2.rift.maxZoneRun} (Ever: ${u2.rift.maxZoneAll})`;

  for (let c = 1; c <= U2_BALANCE.cellsPerZone; c++) {
    const el = u2Dom.riftCellNodes[c - 1];
    el.classList.toggle('cleared', c < u2.rift.cell);
    el.classList.toggle('current', c === u2.rift.cell);
  }

  $('rift-construct-count').textContent = String(u2.rift.constructs);
  $('rift-construct-atk').textContent = `${fmt(state, cStats.attack)} ATK · ${(mults.attackSpeed || 1).toFixed(2)}/s`;
  const cPct = cStats.maxHp > 0 ? Math.max(0, Math.min(100, (u2.rift.constructHp / cStats.maxHp) * 100)) : 0;
  $('rift-construct-hp-bar').style.width = `${cPct}%`;
  $('rift-construct-hp-text').textContent = `${fmt(state, u2.rift.constructHp)} / ${fmt(state, cStats.maxHp)} HP`;

  const zoneArch = eStats.archetype || getU2BossArchetype(u2.rift.zone);
  const archStatTag =
    zoneArch.id === 'juggernaut' ? '1.8× HP' :
    zoneArch.id === 'reaper' ? '2.6× ATK' :
    zoneArch.id === 'leech' ? '1.5%/s Regen' :
    '2× Dust & XP';
  $('rift-enemy-name').textContent = eStats.isBoss ? `★ Astral Z${u2.rift.zone} Boss · ${zoneArch.name}` : `Astral Sentinel #${u2.rift.cell}`;
  $('rift-enemy-atk').textContent = `${fmt(state, eStats.attack)} ATK`;
  const ePct = u2.rift.enemyMaxHp > 0 ? Math.max(0, Math.min(100, (u2.rift.enemyHp / u2.rift.enemyMaxHp) * 100)) : 0;
  $('rift-enemy-hp-bar').style.width = `${ePct}%`;
  $('rift-enemy-hp-text').textContent = `${fmt(state, u2.rift.enemyHp)} / ${fmt(state, u2.rift.enemyMaxHp)} HP`;

  const archRow = $('u2-boss-archetype-row');
  const archBadge = $('u2-boss-archetype-badge');
  if (archRow && archBadge) {
    archRow.classList.remove('hidden');
    archBadge.className = `badge u2-arch-badge ${eStats.isBoss ? 'active' : 'preview'} arch-${zoneArch.id}`;
    archBadge.textContent = eStats.isBoss
      ? `${zoneArch.symbol} ${zoneArch.name} · ${archStatTag}`
      : `Z${u2.rift.zone} Boss: ${zoneArch.symbol} ${zoneArch.name} (${archStatTag})`;
    const formulaParts = [`${zoneArch.hpMult}× HP`, `${zoneArch.atkMult}× ATK`];
    if (zoneArch.regenPct > 0) formulaParts.push(`+${(zoneArch.regenPct * 100).toFixed(1)}% Max HP/s Regen`);
    if (zoneArch.lootMult > 1) formulaParts.push(`${zoneArch.lootMult}× Void Dust & Sentinel XP`);
    setTip(
      archBadge,
      eStats.isBoss ? `Active Boss: ${zoneArch.symbol} ${zoneArch.name}` : `Upcoming Z${u2.rift.zone} Boss: ${zoneArch.symbol} ${zoneArch.name}`,
      eStats.isBoss ? zoneArch.desc : `Appears at Cell ${U2_BALANCE.cellsPerZone}. ${zoneArch.desc}`,
      formulaParts.join(' · ')
    );
  }

  $('rift-status-badge').textContent =
    u2.rift.constructs === 0 ? 'DEPLOY' : u2.rift.respawnTimer > 0 ? `REFORM ${u2.rift.respawnTimer.toFixed(1)}s` : 'ENGAGED';

  // Sectors + Auto-Nebula
  const curSec = u2.rift.sector || 'core';
  const pendSec = u2.rift.pendingSector || null;
  for (const sec of RIFT_SECTORS) {
    const btn = u2Dom.sectorNodes[sec.id];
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
  const autoNeb = u2.rift.autoNebulaZone || 0;
  const autoNebIn = $('input-auto-nebula');
  if (autoNebIn && autoNeb !== u2Dom.lastAutoNebulaSynced) {
    u2Dom.lastAutoNebulaSynced = autoNeb;
    if (document.activeElement !== autoNebIn) autoNebIn.value = autoNeb > 0 ? String(autoNeb) : '';
  }
  $('auto-nebula-status').textContent = autoNeb > 0 ? `Active: Z${autoNeb}` : 'Off';
  $('auto-nebula-status').className = `badge ${autoNeb > 0 ? '' : 'amber'}`;
  $('btn-auto-nebula-clear').disabled = autoNeb <= 0;
  setTip(
    $('auto-nebula-row'),
    'Auto-Nebula Target Zone',
    'Automatically switches to Relic Nebula upon reaching this Zone (persists across prestiges). Manual switches to Relic Nebula apply immediately and refresh the current enemy.',
    autoNeb > 0 ? `Currently set to Zone ${autoNeb}` : 'Currently Off (enter a Zone number and click Set)'
  );
  setTip(
    $('rift-construct-card'),
    'Construct Squad Combat Stats',
    'Click for full Shattered Continuum Combat Breakdown (ATK/HP sources, Armaments, Modulators, Chassis & Mitigation).',
    `ATK: ${fmt(state, cStats.attack)} · HP: ${fmt(state, cStats.maxHp)} · Speed: ${(mults.attackSpeed || 1).toFixed(2)}/s`
  );
  setTip(
    $('rift-enemy-card'),
    'Enemy Combat Stats',
    'Click for full Shattered Continuum Combat Breakdown (Wall-Coupled Enemy ATK, Phase Walls & Boss Archetype).',
    `HP: ${fmt(state, eStats.maxHp)} · ATK: ${fmt(state, eStats.attack)}`
  );

  for (const st of RIFT_STANCES) {
    u2Dom.stanceNodes[st.id].classList.toggle('active', st.id === u2.rift.stance);
  }

  const curAura = u2.sentinel?.stance || 'balanced';
  for (const st of U2_SENTINEL_STANCES) {
    if (u2Dom.expAuraNodes[st.id]) {
      u2Dom.expAuraNodes[st.id].classList.toggle('active', st.id === curAura);
    }
  }

  const cCost = getU2ConstructCost(state);
  $('construct-cost').textContent = fmt(state, cCost);
  $('btn-build-construct').disabled = u2.aether < cCost;
  $('btn-build-construct-max').disabled = u2.aether < cCost;

  // Deploy Construct (+1 & Max) hover tooltips with live Squad / ATK / HP preview
  const curN = u2.rift.constructs || 0;
  const synPer = U2_BALANCE.constructSynergyPerUnit;
  const lateStart = U2_BALANCE.constructLateStart;
  const lateScale = U2_BALANCE.constructLateScale;
  const u2SquadFactor = (k) => k * (1 + synPer * k) * Math.pow(lateScale, Math.max(0, k - lateStart));
  const curFactor = u2SquadFactor(curN);
  const next1Factor = u2SquadFactor(curN + 1);
  const perFactorAtk = curFactor > 0 ? cStats.attack / curFactor : U2_BALANCE.constructBaseAtk * mults.atkMult * (RIFT_STANCES.find((s) => s.id === u2.rift.stance)?.atkMult || 1) * (U2_SENTINEL_STANCES.find((s) => s.id === (u2.sentinel?.stance || 'balanced'))?.atkMult || 1);
  const perFactorHp = curFactor > 0 ? cStats.maxHp / curFactor : U2_BALANCE.constructBaseHp * mults.hpMult * (RIFT_STANCES.find((s) => s.id === u2.rift.stance)?.defMult || 1) * (U2_SENTINEL_STANCES.find((s) => s.id === (u2.sentinel?.stance || 'balanced'))?.hpMult || 1);
  const nxt1Atk = perFactorAtk * next1Factor;
  const nxt1Hp = perFactorHp * next1Factor;
  const pct1 = curFactor > 0 ? ((next1Factor / curFactor - 1) * 100).toFixed(1) : '∞';
  const synPctLbl = Math.round(synPer * 100);
  const latePctLbl = ((lateScale - 1) * 100).toFixed(1);
  const deployDesc = `Deploys +1 Construct to your Rift squad. Squad power scales super-linearly via n × (1 + ${synPer} × n) (+${synPctLbl}% per unit), and Constructs past ${lateStart} also grant an extra ${lateScale}× (+${latePctLbl}% multiplicative) squad power per unit!`;
  const deploy1Formula = `Squad: ${curN} → ${curN + 1} · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, nxt1Atk)} (+${pct1}%) · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, nxt1Hp)} (+${pct1}%) · Cost: ${fmt(state, cCost)} Aether`;
  setTip($('btn-build-construct'), 'Deploy Construct (+1)', deployDesc, deploy1Formula);

  let maxK = 0;
  let maxCostTotal = 0;
  let remA = u2.aether;
  let simCost = cCost;
  while (maxK < 200 && remA >= simCost && Number.isFinite(simCost) && simCost > 0) {
    remA -= simCost;
    maxCostTotal += simCost;
    maxK++;
    simCost *= U2_BALANCE.constructCostScale;
  }
  const nxtMaxFactor = u2SquadFactor(curN + maxK);
  const deployMaxFormula =
    maxK > 0
      ? `Squad: ${curN} → ${curN + maxK} (+${maxK}) · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFactorAtk * nxtMaxFactor)} · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFactorHp * nxtMaxFactor)} · Total: ${fmt(state, maxCostTotal)} Aether`
      : `Need ${fmt(state, cCost)} Aether for next Construct (Have: ${fmt(state, u2.aether)})`;
  setTip($('btn-build-construct-max'), 'Deploy Max Constructs', deployDesc, deployMaxFormula);
  setTip($('btn-build-construct').closest('.construct-actions'), 'Deploy Constructs', deployDesc, deploy1Formula);

  // Relics
  $('relic-shard-count').textContent = `${fmt(state, u2.rift.relicShards, 0)} Shards`;
  let anyRelic = false;
  for (const r of [
    { id: 'forge', lvl: u2.rift.relicForgeLvl, desc: `+55% Astral Forge Output (${(1 + u2.rift.relicForgeLvl * 0.55).toFixed(2)}×)` },
    { id: 'combat', lvl: u2.rift.relicCombatLvl, desc: `+65% Construct ATK & HP (${(1 + u2.rift.relicCombatLvl * 0.65).toFixed(2)}×)` },
    { id: 'focus', lvl: u2.rift.relicFocusLvl, desc: `+2 Max Focus & +15% Focus Speed (+${u2.rift.relicFocusLvl * 2} Focus)` },
  ]) {
    const refs = u2Dom.relicNodes[r.id];
    const cost = getU2RelicUpgradeCost(r.lvl);
    const maxInfo = calcMaxAffordable(u2.rift.relicShards, r.lvl, Infinity, getU2RelicUpgradeCost);
    if (maxInfo.count > 0) anyRelic = true;
    refs.lvl.textContent = `Lv.${r.lvl}`;
    refs.desc.textContent = r.desc;
    refs.btn.disabled = u2.rift.relicShards < cost;
    refs.btn.textContent = `${fmt(state, cost, 0)} Shards`;
    refs.btnMax.disabled = maxInfo.count <= 0;
    refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
  }
  $('btn-relic-buy-all').disabled = !anyRelic;

  // Void Armaments + Auto-Armament Priority
  $('u2-arm-dust-badge').textContent = `${fmt(state, u2.voidDust, 0)} Dust`;
  const autoArmBar = $('u2-auto-arm-bar');
  const hasAutoArm = (u2.void?.upgrades?.auto_armaments || 0) > 0;
  if (autoArmBar) {
    autoArmBar.classList.toggle('hidden', !hasAutoArm);
    if (hasAutoArm) {
      const curMode = u2.autoArmamentMode || 'balanced';
      for (const m of ['balanced', 'offense', 'defense']) {
        if (u2Dom.autoArmModeNodes[m]) {
          u2Dom.autoArmModeNodes[m].classList.toggle('active', m === curMode);
        }
      }
    }
  }
  const unarmed = u2.challenges.active === 'unarmed';
  const armExp = u2.challenges.completed?.unarmed ? 1.35 : 1.0;
  const sentArmMult = mults.sentinel?.armamentMult || 1;
  for (const arm of U2_ARMAMENTS) {
    const refs = u2Dom.armamentNodes[arm.id];
    const lvl = u2.armaments[arm.id] || 0;
    const maxed = lvl >= arm.maxLevel;
    const cost = getU2ArmamentCost(state, arm.id, mults);
    const canBuy = !unarmed && !maxed && u2.aether >= cost.aether && u2.voidDust >= cost.dust;
    const maxCnt = unarmed || maxed ? 0 : calcMaxArmament(state, arm.id, mults);
    refs.lvl.textContent = arm.maxLevel < Infinity ? `Lv.${lvl}/${arm.maxLevel}` : `Lv.${lvl}`;
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = unarmed ? 'DISABLED' : maxed ? 'MAXED' : `${fmt(state, cost.aether)} A · ${fmt(state, cost.dust, 0)} D`;
    refs.btnMax.classList.toggle('hidden', maxed);
    refs.btnMax.disabled = maxCnt <= 0;
    refs.btnMax.textContent = maxCnt > 0 ? `Max (+${maxCnt})` : 'Max';

    let tipBody = arm.desc;
    let tipFormula = maxed ? 'Max Level Reached' : `Cost: ${fmt(state, cost.aether)} Aether + ${fmt(state, cost.dust, 0)} Dust`;
    const effLv = unarmed ? 0 : lvl;
    const nxtLv = unarmed ? 0 : lvl + 1;
    if (arm.id === 'astral_edge') {
      const nowAtk = Math.pow((1 + 0.18 * effLv) * Math.pow(1.065, effLv), armExp) * sentArmMult;
      const nxtAtk = Math.pow((1 + 0.18 * nxtLv) * Math.pow(1.065, nxtLv), armExp) * sentArmMult;
      tipBody = `Formula: ((1 + 0.18·lv) × 1.065^lv)^${armExp.toFixed(2)}${sentArmMult > 1 ? ` × ${sentArmMult}× Sentinel` : ''} Construct ATK.`;
      tipFormula = `ATK: ${fmt(state, nowAtk, 2)}× → ${fmt(state, nxtAtk, 2)}× · ${tipFormula}`;
    } else if (arm.id === 'obsidian_aegis') {
      const nowHp = Math.pow((1 + 0.20 * effLv) * Math.pow(1.072, effLv), armExp) * sentArmMult;
      const nxtHp = Math.pow((1 + 0.20 * nxtLv) * Math.pow(1.072, nxtLv), armExp) * sentArmMult;
      const nowMit = Math.min(0.40, (0.04 * effLv) / (1 + 0.04 * effLv)) * 100;
      const nxtMit = Math.min(0.40, (0.04 * nxtLv) / (1 + 0.04 * nxtLv)) * 100;
      tipBody = `HP Formula: ((1 + 0.20·lv) × 1.072^lv)^${armExp.toFixed(2)}${sentArmMult > 1 ? ` × ${sentArmMult}× Sentinel` : ''}. Damage Mitigation: min(40%, (4% × lv) / (1 + 4% × lv)) asymptotic cap.`;
      tipFormula = `HP: ${fmt(state, nowHp, 2)}× → ${fmt(state, nxtHp, 2)}× · Mit: ${nowMit.toFixed(1)}% → ${nxtMit.toFixed(1)}% · ${tipFormula}`;
    } else if (arm.id === 'chrono_thrusters') {
      const nowSpd = 1 + 1.5 * (1 - Math.exp(-0.08 * effLv));
      const nxtSpd = 1 + 1.5 * (1 - Math.exp(-0.08 * nxtLv));
      const nowCrit = Math.min(0.50, effLv * 0.025);
      const nxtCrit = Math.min(0.50, nxtLv * 0.025);
      const nowAvg = 1 + nowCrit * 1.5;
      const nxtAvg = 1 + nxtCrit * 1.5;
      tipBody = 'Attack Speed: 1 + 1.5 × (1 - e^(-0.08·lv)) (asymptotic cap 2.50×). Crit Chance: min(50%, 2.5% × lv) dealing 2.5× damage (avg DPS mult = 1 + 1.5 × crit%).';
      tipFormula = `Spd: ${nowSpd.toFixed(2)}× → ${nxtSpd.toFixed(2)}× · Crit: ${(nowCrit * 100).toFixed(1)}% → ${(nxtCrit * 100).toFixed(1)}% (Avg ${nowAvg.toFixed(2)}× → ${nxtAvg.toFixed(2)}×) · ${tipFormula}`;
    } else if (arm.id === 'entropy_siphon') {
      const nowDust = Math.pow(1.09, effLv);
      const nxtDust = Math.pow(1.09, nxtLv);
      tipBody = 'Void Dust Mult: 1.09^lv. Boss Armor Shred (when Lv >= 1): +4% damage per consecutive hit on a Zone Boss, up to 10 stacks (+40% total Boss damage).';
      tipFormula = `Dust: ${fmt(state, nowDust, 2)}× → ${fmt(state, nxtDust, 2)}× · Shred: ${effLv > 0 ? '+4%/hit (max +40%)' : 'Unlocks at Lv.1'} · ${tipFormula}`;
    }
    setTip(refs.row, `${arm.symbol} ${arm.name} (Lv.${lvl})`, tipBody, tipFormula);
  }

  // Chassis Evolution & Tactical Zone Mastery
  const curChassis = getU2ChassisEvolution(state);
  const totArm = getU2TotalArmamentLevels(state);
  const masteryBase = u2.reckoning.upgrades.singularity_mastery ? 1.10 : 1.06;
  const masteryBonus = Math.pow(masteryBase, (u2.rift.maxZoneRun || 0) / 5);
  const chassisBoost = u2.challenges.completed?.static_chassis ? 1.5 : 1.0;
  $('u2-mastery-badge').textContent = `Mastery: ${fmt(state, masteryBonus, 2)}×`;
  setTip(
    $('u2-mastery-badge'),
    'Tactical Zone Mastery',
    `Formula: ${masteryBase.toFixed(2)}^(maxZoneRun / 5) multiplicative Construct ATK & HP${u2.reckoning.upgrades.singularity_mastery ? ' (upgraded by Singularity Mastery!)' : ' (upgraded to 1.10 by Singularity Mastery)'}.`,
    `Z${u2.rift.maxZoneRun} → ${masteryBase.toFixed(2)}^(${(u2.rift.maxZoneRun / 5).toFixed(2)}) = ${fmt(state, masteryBonus, 2)}× Construct Power`
  );
  $('u2-chassis-active').innerHTML = `<strong>Active Chassis: ${curChassis.name}</strong> · Total Armaments: <strong>${totArm}</strong><br/><span class="muted">${curChassis.desc}</span>`;
  for (const ch of U2_CHASSIS_EVOLUTIONS) {
    const refs = u2Dom.chassisNodes[ch.id];
    const active = curChassis.mark >= ch.mark;
    refs.row.classList.toggle('unlocked', active);
    refs.badge.className = `badge ${active ? '' : 'amber'}`;
    refs.badge.textContent = active ? 'ACTIVE' : `Z${ch.reqZone} · ${ch.reqArmaments} Arm`;
    let chFormula = active ? 'Status: ACTIVE' : `Clear Zone ${ch.reqZone} & forge ${ch.reqArmaments} Total Armaments`;
    if (ch.mark === 2) {
      const val = 1 + Math.min(3.0, (u2.rift.maxZoneRun || 0) * 0.15) * chassisBoost;
      chFormula = `Formula: 1 + min(3.0, 0.15 × Z) × ${chassisBoost.toFixed(1)} → ${active ? `${val.toFixed(2)}× ATK` : `Would be ${val.toFixed(2)}× ATK`}`;
    } else if (ch.mark === 3) {
      const val = 1 + 1.2 * chassisBoost;
      chFormula = `Formula: (1 + 1.2 × ${chassisBoost.toFixed(1)}) = ${val.toFixed(2)}× HP + 4% Max HP/s combat regen (disabled in Brittle Chassis).`;
    } else if (ch.mark === 4) {
      const salvo = 1 + 3.0 * chassisBoost;
      const avg = (4 + salvo) / 5;
      chFormula = `Formula: Every 5th swing deals ${salvo.toFixed(1)}× damage (${avg.toFixed(2)}× avg DPS) + overkill splash into next cell.`;
    } else if (ch.mark === 5) {
      const base = 1 + 0.02 * chassisBoost;
      const val = Math.pow(base, totArm);
      chFormula = `Formula: ${base.toFixed(2)}^(Total Armaments ${totArm}) → ${fmt(state, val, 2)}× Construct ATK & HP`;
    }
    setTip(refs.row, `${ch.name} (${active ? 'ACTIVE' : `Mk.${ch.mark}`})`, ch.desc, chFormula);
  }

  // Astral Modulators (Phase XIV, Z80+)
  const modCard = $('u2-modulators-card');
  const modsUnlocked = isU2ModulatorsUnlocked(state);
  if (modCard) {
    modCard.classList.toggle('hidden', !modsUnlocked);
    if (modsUnlocked) {
      const mDust = $('u2-mod-dust-badge');
      const mPrism = $('u2-mod-prism-badge');
      if (mDust) mDust.textContent = `${fmt(state, u2.voidDust, 0)} Dust`;
      if (mPrism) mPrism.textContent = `${fmt(state, u2.fracture.prisms, 0)} Prisms`;
      const sLv = u2.modulators?.strike_mod || 0;
      const bLv = u2.modulators?.bulwark_mod || 0;
      const w3Cur = Math.max(U2_BALANCE.wall3Floor, U2_BALANCE.wall3Extra - Math.floor((sLv + bLv) / 2) * U2_BALANCE.wall3BreakStep);
      const w3Nxt = Math.max(U2_BALANCE.wall3Floor, U2_BALANCE.wall3Extra - Math.floor((sLv + bLv + 1) / 2) * U2_BALANCE.wall3BreakStep);
      for (const mod of U2_MODULATORS) {
        const refs = u2Dom.modulatorNodes[mod.id];
        if (!refs) continue;
        const lvl = u2.modulators?.[mod.id] || 0;
        const maxed = lvl >= mod.maxLevel;
        const cost = getU2ModulatorCost(state, mod.id);
        const canBuy = !maxed && u2.voidDust >= cost.dust && u2.fracture.prisms >= cost.prisms;
        const maxCnt = maxed ? 0 : calcMaxModulator(state, mod.id);
        refs.lvl.textContent = `Lv.${lvl}/${mod.maxLevel}`;
        refs.row.classList.toggle('is-maxed', maxed);
        if (refs.bar) {
          const pct = mod.maxLevel > 0 ? Math.min(100, (lvl / mod.maxLevel) * 100) : 0;
          refs.bar.style.width = `${pct.toFixed(1)}%`;
        }
        refs.btn.disabled = !canBuy;
        refs.btn.classList.toggle('is-maxed', maxed);
        refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost.dust, 0)} Dust · ${fmt(state, cost.prisms, 0)} Prisms`;
        refs.btnMax.classList.toggle('hidden', maxed);
        refs.btnMax.disabled = maxCnt <= 0;
        refs.btnMax.textContent = maxCnt > 0 ? `Max (+${maxCnt})` : 'Max';

        let mBody = mod.desc;
        let mFormula = maxed ? 'Max Level Reached' : `Cost: ${fmt(state, cost.dust, 0)} Dust + ${fmt(state, cost.prisms, 0)} Prisms`;
        if (mod.id === 'strike_mod' || mod.id === 'bulwark_mod') {
          const statLbl = mod.id === 'strike_mod' ? 'ATK' : 'HP';
          const nowM = mod.id === 'strike_mod' ? (mults.breakdown?.modAtk ?? Math.pow(1.18, lvl)) : (mults.breakdown?.modHp ?? Math.pow(1.18, lvl));
          const nxtM = Math.pow(1.18, Math.min(mod.maxLevel, lvl + 1));
          const w3Str = w3Cur <= U2_BALANCE.wall3Floor + 1e-9 ? `${w3Cur.toFixed(3)}×/Z (Floored)` : `${w3Cur.toFixed(3)}× → ${w3Nxt.toFixed(3)}×/Z`;
          if (refs.mult) refs.mult.textContent = `×${fmt(state, nowM, 2)} ${statLbl}`;
          if (refs.wall) {
            const wallReduced = w3Cur < U2_BALANCE.wall3Extra - 1e-9;
            refs.wall.classList.toggle('hidden', !wallReduced);
            if (wallReduced) {
              refs.wall.textContent = w3Cur <= U2_BALANCE.wall3Floor + 1e-9 ? `Z80 Wall ${w3Cur.toFixed(2)}× (Min)` : `Z80 Wall ${w3Cur.toFixed(2)}×/Z`;
            }
          }
          mBody = `Formula: 1.18^lv Construct ${statLbl}. Combined Strike + Bulwark also reduces the Phase XIV Z80–109 Wall base by floor((Strike+Bulwark)/2) × -${U2_BALANCE.wall3BreakStep}/Z (floor ${U2_BALANCE.wall3Floor.toFixed(2)}×/Z). Resets on Reckoning.`;
          mFormula = `${statLbl}: ${fmt(state, nowM, 2)}× → ${fmt(state, nxtM, 2)}× · Z80 Wall: ${w3Str} · ${mFormula}`;
        } else if (mod.id === 'flux_mod') {
          const nowM = Math.pow(1.16, lvl);
          const nxtM = Math.pow(1.16, Math.min(mod.maxLevel, lvl + 1));
          if (refs.mult) refs.mult.textContent = `×${fmt(state, nowM, 2)} Forge & Dust`;
          if (refs.wall) refs.wall.classList.add('hidden');
          mBody = 'Formula: 1.16^lv Astral Forge Output and Void Dust drops. Resets on Reckoning.';
          mFormula = `Forge & Dust: ${fmt(state, nowM, 2)}× → ${fmt(state, nxtM, 2)}× · ${mFormula}`;
        } else if (mod.id === 'resonant_mod') {
          const nowM = 1 + lvl * 0.15;
          const nxtM = 1 + Math.min(mod.maxLevel, lvl + 1) * 0.15;
          if (refs.mult) refs.mult.textContent = `+${Math.round(lvl * 15)}% Circuit & XP`;
          if (refs.wall) refs.wall.classList.add('hidden');
          mBody = 'Formula: (1 + 0.15·lv) global Astral Circuit multiplier and Astral Sentinel XP multiplier. Resets on Reckoning.';
          mFormula = `Grid & Sentinel XP: ${nowM.toFixed(2)}× → ${nxtM.toFixed(2)}× · ${mFormula}`;
        }
        setTip(refs.row, `${mod.symbol} ${mod.name} (Lv.${lvl}/${mod.maxLevel})`, mBody, mFormula);
      }
    }
  }
}

export function renderU2Sentinel(state) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  const s = u2.sentinel;
  const reqXp = getU2SentinelXpRequired(s.level);
  const bossXp = getU2SentinelBossXp(state, u2.rift.zone, mults);
  const sEff = getU2SentinelEffects(state);
  const pct = Math.min(100, (s.xp / Math.max(1, reqXp)) * 100);

  $('u2-sentinel-lvl-badge').textContent = `Lv.${s.level}`;
  $('u2-sentinel-power-badge').textContent = `${fmt(state, sEff.powerMult, 2)}× Forge & Combat`;
  $('u2-sentinel-boss-xp').textContent =
    u2.rift.zone <= u2.rift.maxZoneRun
      ? `Zone ${u2.rift.zone} Boss XP: Claimed this run`
      : `Zone ${u2.rift.zone} Boss XP: +${fmt(state, bossXp, 0)}`;
  $('u2-sentinel-xp-text').textContent = `${fmt(state, s.xp, 0)} / ${fmt(state, reqXp, 0)} XP (${pct.toFixed(1)}%)`;
  $('u2-sentinel-xp-bar').style.width = `${pct.toFixed(1)}%`;
  $('u2-sentinel-total-xp').textContent = `Total XP: ${fmt(state, s.totalXp, 0)}`;

  const nextPwr = Math.pow(U2_BALANCE.sentinelPowerPerLevel, s.level + 1);
  setTip(
    $('u2-sentinel-power-badge'),
    `Astral Sentinel Power (Lv.${s.level})`,
    `Permanent multiplier to Astral Forge Output, Construct ATK, and Construct HP: ${U2_BALANCE.sentinelPowerPerLevel}^level. Persists through ALL Prestiges!`,
    `Now: ${fmt(state, sEff.powerMult, 2)}× → Lv.${s.level + 1}: ${fmt(state, nextPwr, 2)}×`
  );
  setTip(
    $('u2-sentinel-boss-xp'),
    'Astral Sentinel Boss XP Formula',
    `Earned on the first Boss clear of each Zone per run (not repeated Relic Nebula loops): ${U2_BALANCE.sentinelXpBase} × ${U2_BALANCE.sentinelXpZoneGrowth}^max(0, Z - ${U2_BALANCE.sentinelXpZoneBase}) × sentinelXpMult (Astral Warden bosses grant 2× XP on first clear!).`,
    `Zone ${u2.rift.zone} · XP Mult ${fmt(state, mults.sentinelXpMult, 2)}× → ${u2.rift.zone <= u2.rift.maxZoneRun ? 'Already claimed this run (push to Z' + (u2.rift.maxZoneRun + 1) + ')' : '+' + fmt(state, bossXp, 0) + ' XP'}`
  );
  setTip(
    $('u2-sentinel-xp-text'),
    'Sentinel Level XP Curve',
    `XP required per level: ${U2_BALANCE.sentinelLevelBaseXp} × ${U2_BALANCE.sentinelLevelXpScale}^level.`,
    `Lv.${s.level} → Lv.${s.level + 1}: ${fmt(state, reqXp, 0)} XP (${pct.toFixed(1)}% complete)`
  );

  // Tactical Aura Stance selector (persistent-DOM)
  if (!u2Dom.sentinelStanceBuilt) {
    const host = $('u2-sentinel-stance-grid');
    if (host) {
      host.innerHTML = '';
      u2Dom.sentinelStanceNodes = {};
      for (const st of U2_SENTINEL_STANCES) {
        const btn = document.createElement('button');
        btn.className = 'stance-btn u2-aura-btn';
        btn.dataset.u2SentinelStance = st.id;
        const shortTag = st.id === 'vanguard' ? '+60% ATK / -25% HP' : st.id === 'bastion' ? '+80% HP / -20% ATK' : '1.0× ATK / 1.0× HP';
        btn.innerHTML = `<span class="u2-aura-name">${st.name}</span><span class="u2-aura-sub">${shortTag}</span>`;
        setTip(btn, `Astral Sentinel: ${st.name}`, st.desc, `ATK: ${st.atkMult.toFixed(2)}× · HP: ${st.hpMult.toFixed(2)}×`);
        host.appendChild(btn);
        u2Dom.sentinelStanceNodes[st.id] = btn;
      }
      u2Dom.sentinelStanceBuilt = true;
    }
  }
  const curStanceId = s.stance || 'balanced';
  const curStanceDef = U2_SENTINEL_STANCES.find((st) => st.id === curStanceId) || U2_SENTINEL_STANCES[0];
  const stBadge = $('u2-sentinel-stance-badge');
  if (stBadge) stBadge.textContent = curStanceDef.name;
  for (const st of U2_SENTINEL_STANCES) {
    if (u2Dom.sentinelStanceNodes[st.id]) {
      u2Dom.sentinelStanceNodes[st.id].classList.toggle('active', st.id === curStanceId);
    }
  }

  if (!u2Dom.sentinelMsBuilt) {
    const host = $('u2-sentinel-milestones');
    host.innerHTML = '';
    u2Dom.sentinelMsNodes = {};
    for (const m of U2_SENTINEL_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong>${m.title}</strong>
          <span class="badge ms-badge"></span>
        </div>
        <p class="muted" style="margin-top:4px;">${m.desc}</p>
      `;
      host.appendChild(row);
      u2Dom.sentinelMsNodes[m.id] = { row, badge: row.querySelector('.ms-badge') };
    }
    u2Dom.sentinelMsBuilt = true;
  }

  for (const m of U2_SENTINEL_MILESTONES) {
    const refs = u2Dom.sentinelMsNodes[m.id];
    const unlocked = hasU2SentinelMilestone(state, m.id);
    refs.row.classList.toggle('unlocked', unlocked);
    refs.badge.className = `badge ${unlocked ? '' : 'cosmic'}`;
    refs.badge.textContent = unlocked ? 'ACTIVE' : `Lv.${s.level}/${m.level}`;
  }
}

function renderU2GridSynergyOverlay(state, dim, links, hoveredCell, gridTraces) {
  const wrapEl = $('resonance-grid-wrap');
  const svgEl = $('grid-synergy-svg');
  if (!wrapEl || !svgEl) return;
  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

  const u2 = state.u2;
  const effHover = hoveredCell !== null && hoveredCell >= 0 && hoveredCell < dim * dim && Boolean(u2.grid.cells[hoveredCell]) ? hoveredCell : null;
  const sig = `u2|${dim}|${effHover}|${gridTraces}|${Math.round(wrapRect.width)}x${Math.round(wrapRect.height)}|${JSON.stringify(links)}`;
  if (sig === u2Dom.lastSynergySig) return;
  u2Dom.lastSynergySig = sig;

  const allFocus = ['dimmed', 'focus-source', 'focus-amp-target', 'focus-diag-target', 'focus-line-target', 'focus-mirror-src', 'focus-thaw-target', 'focus-thermal-target', 'focus-bridge-target', 'focus-invert-target'];
  if (effHover === null) {
    for (let i = 0; i < dim * dim; i++) {
      u2Dom.gridCellNodes[i].btn.classList.remove(...allFocus);
      u2Dom.gridCellNodes[i].relTag.className = 'cell-rel-tag hidden';
      u2Dom.gridCellNodes[i].relTag.textContent = '';
    }
  } else {
    const rel = new Map();
    const setRel = (idx, fCls, txt, tCls, prio) => {
      const p = rel.get(idx);
      if (!p || prio > p.prio) rel.set(idx, { fCls, txt, tCls, prio });
    };
    for (const l of links.amp || []) {
      if (l.from === effHover) setRel(l.to, 'focus-amp-target', `+${Math.round(l.boost * 100)}% AMP`, 'rel-amp', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-amp-target', 'AMP', 'rel-amp', 2);
    }
    for (const l of links.diag || []) {
      if (l.from === effHover) setRel(l.to, 'focus-diag-target', `+${Math.round(l.boost * 100)}% DIAG`, 'rel-diag', 3);
      else if (l.to === effHover) setRel(l.from, 'focus-diag-target', 'DIAG', 'rel-diag', 2);
    }
    for (const l of links.line || []) {
      if (l.from === effHover) setRel(l.to, 'focus-line-target', `+${Math.round(l.boost * 100)}% LINE`, 'rel-line', 2);
      else if (l.to === effHover) setRel(l.from, 'focus-line-target', 'LINE', 'rel-line', 1);
    }
    for (const l of links.mirror || []) {
      if (l.to === effHover) setRel(l.from, 'focus-mirror-src', 'COPIED', 'rel-mirror', 4);
      else if (l.from === effHover) setRel(l.to, 'focus-mirror-src', 'COPIES', 'rel-mirror', 4);
    }
    for (const l of links.diagMirror || []) {
      if (l.to === effHover) setRel(l.from, 'focus-mirror-src', 'LENS 35%', 'rel-diagmirror', 4);
      else if (l.from === effHover) setRel(l.to, 'focus-mirror-src', 'COPIES 35%', 'rel-diagmirror', 4);
    }
    for (const l of links.bridge || []) {
      if (l.via === effHover) {
        setRel(l.from, 'focus-bridge-target', 'RELAY IN', 'rel-bridge', 4);
        setRel(l.to, 'focus-bridge-target', `+${Math.round((l.boost || 0) * 100)}% BRIDGE`, 'rel-bridge', 4);
      } else if (l.from === effHover) {
        setRel(l.to, 'focus-bridge-target', `+${Math.round((l.boost || 0) * 100)}% BRIDGE`, 'rel-bridge', 4);
      } else if (l.to === effHover) {
        setRel(l.from, 'focus-bridge-target', 'BRIDGED', 'rel-bridge', 3);
      }
    }
    for (const l of links.invert || []) {
      const lbl = l.mode === 'cryo_boost' ? '+55% INV' : '-1 HEAT';
      if (l.from === effHover) setRel(l.to, 'focus-invert-target', lbl, 'rel-invert', 5);
      else if (l.to === effHover) setRel(l.from, 'focus-invert-target', l.mode === 'cryo_boost' ? 'INVERTS' : 'ABSORBS', 'rel-invert', 5);
    }
    for (const l of links.chill || []) {
      if (l.from === effHover) setRel(l.to, 'focus-thaw-target', '-1 HEAT', 'rel-thaw', 5);
      else if (l.to === effHover) setRel(l.from, 'focus-thaw-target', 'CHILLS', 'rel-thaw', 5);
    }
    for (const l of links.thermal || []) {
      if (l.from === effHover) setRel(l.to, 'focus-thermal-target', 'FEEDS', 'rel-thermal', 4);
      else if (l.to === effHover) setRel(l.from, 'focus-thermal-target', '+ATK HEAT', 'rel-thermal', 4);
    }
    for (let i = 0; i < dim * dim; i++) {
      const refs = u2Dom.gridCellNodes[i];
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
  const pushLinks = (arr, kind) => {
    for (const l of arr || []) {
      if (effHover !== null) {
        if (l.from === effHover || l.to === effHover || l.via === effHover) beams.push({ from: l.from, to: l.to, kind, active: true });
      } else if (gridTraces === 'subtle') {
        beams.push({ from: l.from, to: l.to, kind, active: false });
      }
    }
  };
  pushLinks(links.amp, 'amp');
  pushLinks(links.diag, 'diag');
  pushLinks(links.line, 'line');
  pushLinks(links.mirror, 'mirror');
  pushLinks(links.diagMirror, 'diagMirror');
  pushLinks(links.bridge, 'bridge');
  pushLinks(links.invert, 'invert');
  pushLinks(links.chill, 'chill');
  pushLinks(links.thermal, 'thermal');

  if (beams.length === 0) {
    svgEl.innerHTML = '';
    return;
  }

  const centers = [];
  let cellSize = 60;
  for (let i = 0; i < dim * dim; i++) {
    const r = u2Dom.gridCellNodes[i].btn.getBoundingClientRect();
    if (i === 0 && r.width > 0) cellSize = r.width;
    centers.push({ x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 });
  }
  const pairSet = new Set(beams.map((b) => `${b.from}:${b.to}`));
  const COLORS = {
    amp: '#c084fc',
    diag: '#fbbf24',
    line: '#2dd4bf',
    mirror: '#e2e8f0',
    diagMirror: '#f472b6',
    bridge: '#fb923c',
    invert: '#34d399',
    chill: '#22d3ee',
    thermal: '#fb7185',
  };
  const defs = `<defs>${Object.entries(COLORS).map(([k, c]) => `<marker id="u2-arrow-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${c}" /></marker>`).join('')}</defs>`;
  const inset = Math.max(12, cellSize * 0.28);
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
      const perp = pairSet.has(`${b.to}:${b.from}`) ? 4.5 : 0;
      const ox = -uy * perp;
      const oy = ux * perp;
      return `<line class="synergy-beam beam-${b.kind} ${b.active ? 'active' : 'subtle'}" x1="${(a.x + ux * inset + ox).toFixed(1)}" y1="${(a.y + uy * inset + oy).toFixed(1)}" x2="${(c.x - ux * inset + ox).toFixed(1)}" y2="${(c.y - uy * inset + oy).toFixed(1)}" stroke="${COLORS[b.kind]}" stroke-width="${b.active ? 2.4 : 1.6}" marker-end="url(#u2-arrow-${b.kind})" />`;
    })
    .join('');

  svgEl.setAttribute('viewBox', `0 0 ${wrapRect.width.toFixed(1)} ${wrapRect.height.toFixed(1)}`);
  svgEl.innerHTML = defs + linesHtml;
}

export function renderU2Grid(state, selectedNodeId, hoveredCell = null) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  const g = mults.grid;
  const dim = getU2GridDimension(state);

  if (u2Dom.gridDimBuilt !== dim) {
    const wrapEl = $('resonance-grid-wrap');
    const gridEl = $('resonance-grid');
    gridEl.innerHTML = '';
    gridEl.style.gridTemplateColumns = `repeat(${dim}, 1fr)`;
    if (wrapEl) wrapEl.style.maxWidth = dim >= 7 ? '580px' : dim === 6 ? '540px' : dim === 5 ? '500px' : dim === 4 ? '440px' : '380px';
    gridEl.style.maxWidth = '100%';
    gridEl.classList.toggle('dim-6', dim >= 6);
    gridEl.classList.toggle('dim-7', dim >= 7);
    u2Dom.gridCellNodes = [];
    for (let i = 0; i < dim * dim; i++) {
      const btn = document.createElement('button');
      btn.className = 'grid-cell';
      btn.dataset.cell = String(i);
      btn.innerHTML = `<span class="grid-cell-power"></span><span class="grid-cell-symbol"></span><span class="grid-cell-name"></span><span class="cell-rel-tag hidden"></span>`;
      gridEl.appendChild(btn);
      u2Dom.gridCellNodes.push({
        btn,
        power: btn.querySelector('.grid-cell-power'),
        symbol: btn.querySelector('.grid-cell-symbol'),
        name: btn.querySelector('.grid-cell-name'),
        relTag: btn.querySelector('.cell-rel-tag'),
      });
    }
    u2Dom.gridDimBuilt = dim;
    u2Dom.lastSynergySig = '';
  }

  if (!u2Dom.paletteBuilt) {
    const host = $('node-palette');
    host.innerHTML = '';
    u2Dom.paletteNodes = {};
    for (const node of Object.values(U2_GRID_NODES)) {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.dataset.nodeId = node.id;
      btn.innerHTML = `<div><div><strong style="color:${node.color}">${node.symbol} ${node.name}</strong><span class="muted pal-meta"></span></div><div class="muted">${node.desc}</div></div><span class="chip pal-badge">Select</span>`;
      host.appendChild(btn);
      u2Dom.paletteNodes[node.id] = { btn, meta: btn.querySelector('.pal-meta'), badge: btn.querySelector('.pal-badge') };
    }
    u2Dom.paletteBuilt = true;
  }

  if (!u2Dom.gridLegendSet) {
    const leg = $('grid-synergy-legend');
    if (leg) {
      leg.innerHTML = `
        <span class="legend-item"><span class="legend-swatch amp"></span>Amp</span>
        <span class="legend-item"><span class="legend-swatch diag"></span>Diag</span>
        <span class="legend-item"><span class="legend-swatch line"></span>Line</span>
        <span class="legend-item"><span class="legend-swatch bridge"></span>Bridge</span>
        <span class="legend-item"><span class="legend-swatch invert"></span>Invert</span>
        <span class="legend-item"><span class="legend-swatch mirror"></span>Mirror</span>
        <span class="legend-item"><span class="legend-swatch diagmirror"></span>Lens</span>
        <span class="legend-item"><span class="legend-swatch thaw"></span>Chill</span>
        <span class="legend-item"><span class="legend-swatch thermal"></span>Heat</span>
      `;
    }
    u2Dom.gridLegendSet = true;
  }

  if (!u2Dom.loadoutTipsSet) {
    const loadoutBar = $('loadout-bar');
    if (loadoutBar) {
      setTip(loadoutBar.querySelector('[data-loadout-load="push"]'), 'Load "Push" Circuit', 'Instantly swaps your Astral Circuit to your saved Push preset.');
      setTip(loadoutBar.querySelector('[data-loadout-save="push"]'), 'Save "Push" Circuit', 'Saves your current Astral Circuit into the Push slot.');
      setTip(loadoutBar.querySelector('[data-loadout-load="idle"]'), 'Load "Idle" Circuit', 'Instantly swaps your Astral Circuit to your saved Idle preset.');
      const idlePct = Math.round(U2_PARALLEL_CIRCUIT_WEIGHTS.idle * 100);
      const harvPct = Math.round(U2_PARALLEL_CIRCUIT_WEIGHTS.harvest * 100);
      setTip(loadoutBar.querySelector('[data-loadout-save="idle"]'), 'Save "Idle" Circuit', `Saves your current Astral Circuit into the Idle slot. Also powers Parallel Astral Circuits II (${idlePct}% weight) passively!`);
      setTip(loadoutBar.querySelector('[data-loadout-load="harvest"]'), 'Load "Harvest" Circuit', 'Instantly swaps your Astral Circuit to your saved Harvest preset (great for Pre-Prestige Entropy Heart swaps!).');
      setTip(loadoutBar.querySelector('[data-loadout-save="harvest"]'), 'Save "Harvest" Circuit', `Saves your current Astral Circuit into the Harvest slot. Also powers Parallel Astral Circuits III (${harvPct}% weight) passively!`);
      setTip($('btn-grid-copy-bp'), 'Copy Astral Blueprint (AFG2)', 'Copies your active Astral Circuit as a compact, shareable AFG2 blueprint string to your clipboard.');
      setTip($('btn-grid-paste-bp'), 'Paste Astral Blueprint (AFG2)', 'Open a dialog to paste and apply an AFG2 Astral Circuit blueprint from the Codex Wiki or another player.');
    }
    u2Dom.loadoutTipsSet = true;
  }

  const gridTraces = state.settings.gridTraces === 'hover' ? 'hover' : 'subtle';
  $('btn-grid-traces').textContent = gridTraces === 'subtle' ? 'Traces: Subtle' : 'Traces: Hover';
  $('btn-grid-traces').classList.toggle('active', gridTraces === 'subtle');
  $('grid-title').textContent = `${dim}×${dim} Astral Circuit`;
  $('btn-grid-clear').disabled = !u2.grid.cells.slice(0, dim * dim).some(Boolean);
  $('grid-anomaly-label').textContent = 'Geometric Astral Circuit: Orthogonal Amps, Diagonal Prisms, Row/Col Beams, Isolated Hermits & Two-Sided Heat!';

  // Two-Sided Thermal Load badge
  const thBadge = $('grid-thermal-badge');
  const thKey = String(g.thermalStatus || 'optimal').toUpperCase();
  const statusMap = {
    SUPERCOOLED: { cls: 'thermal-supercooled', text: `❄ SUPERCOOLED: Net Heat ${g.netHeat} (+${Math.round((g.supercoolGridMult - 1) * 100)}% Grid · +${Math.round((g.thermalHpMult - 1) * 100)}% HP)` },
    OPTIMAL: { cls: 'thermal-optimal', text: `✓ OPTIMAL: Net Heat ${g.netHeat}` },
    OVERHEATED: { cls: 'thermal-overheated', text: `⚠ OVERHEATED: Net Heat +${g.netHeat} (${Math.round(g.thermalForgeMult * 100)}% Forge & HP)` },
    THROTTLED: { cls: 'thermal-throttled', text: `🔥 THROTTLED: Net Heat +${g.netHeat} (Amps/Prisms/Beams -50% · ${Math.round(g.thermalForgeMult * 100)}% Forge & HP)` },
  };
  const stInfo = statusMap[thKey] || statusMap.OPTIMAL;
  thBadge.className = `badge ${stInfo.cls}`;
  thBadge.textContent = stInfo.text;
  const heatPenPer = u2.challenges.active === 'thermal_inversion' ? 0.15 : 0.12;
  setTip(
    thBadge,
    `Two-Sided Thermal Load (${thKey})`,
    `Overheat (Net Heat > 0): max(0.15, 1 - ${heatPenPer.toFixed(2)} × Net Heat) cuts BOTH Forge Output & Construct HP. At Net Heat >= +6, Thermal Throttling halves all Amps, Diagonal Prisms & Line Resonators (-50%). Supercooled (Net Heat <= -3 to -6): grants +15%..+30% Grid & +20%..+40% HP. Thermal Dynamo scales with Raw Heat only when Net Heat <= 0.`,
    `Net Heat: ${g.netHeat > 0 ? `+${g.netHeat}` : g.netHeat} · Raw Heat: +${g.rawHeat ?? 0} · Forge/HP: ${g.thermalForgeMult.toFixed(2)}× / ${g.thermalHpMult.toFixed(2)}×`
  );

  const p2 = $('grid-parallel-badge');
  if (p2) {
    const w2 = g.parallelIdleWeight || 0;
    p2.classList.toggle('hidden', w2 <= 0);
    if (w2 > 0) {
      p2.textContent = `Parallel II: Idle @ ${Math.round(w2 * 100)}%`;
      setTip(p2, 'Parallel Astral Circuits II', 'Passively evaluates your saved Idle Circuit Loadout alongside your active circuit.', `Passive Weight: ${Math.round(w2 * 100)}%`);
    }
  }
  const p3 = $('grid-parallel-3-badge');
  if (p3) {
    const w3 = g.parallelHarvestWeight || 0;
    p3.classList.toggle('hidden', w3 <= 0);
    if (w3 > 0) {
      p3.textContent = `Parallel III: Harvest @ ${Math.round(w3 * 100)}%`;
      setTip(p3, 'Parallel Astral Circuits III', 'Passively evaluates your saved Harvest Circuit Loadout alongside Push and Idle.', `Passive Weight: ${Math.round(w3 * 100)}%`);
    }
  }

  for (let i = 0; i < dim * dim; i++) {
    const refs = u2Dom.gridCellNodes[i];
    const id = u2.grid.cells[i];
    const node = id ? U2_GRID_NODES[id] : null;
    const pwr = g.cellPower[i] || 0;
    const effHeat = g.cellHeat[i] ?? 0;
    refs.btn.classList.toggle('filled', Boolean(node));
    refs.btn.draggable = Boolean(node);
    refs.btn.style.borderColor = node ? node.color : '';
    if (node) {
      const hermNote = node.isHermit ? (g.hermitIsolated[i] ? '★' : '✗') : '';
      refs.power.textContent = pwr > 0 ? `×${pwr.toFixed(1)}` : '';
      refs.symbol.textContent = node.symbol;
      refs.symbol.style.color = node.color;
      refs.name.textContent = `${node.name.split(' ')[0]} ${hermNote}`.trim();
      let cellExtra = `Effective Heat: ${effHeat > 0 ? `+${effHeat}` : effHeat} · Power: ×${pwr.toFixed(2)}`;
      if (id === 'thermal_reactor') {
        const activeDyn = g.netHeat <= 0;
        const dynPct = activeDyn ? Math.round((g.rawHeat ?? 0) * 25 * pwr) : 0;
        cellExtra = `${activeDyn ? `ACTIVE: +${dynPct}% Forge/ATK/HP (+25% × RawHeat ${g.rawHeat ?? 0})` : 'OFFLINE (Net Heat > 0!)'} · ${cellExtra}`;
      } else if (id === 'void_hermit') {
        const hCombPct = Math.round(VOID_HERMIT_ISOLATED_BONUS.combatBonus * 100);
        const hFgePct = Math.round(VOID_HERMIT_ISOLATED_BONUS.forgeBonus * 100);
        cellExtra = `${g.hermitIsolated[i] ? `ISOLATED ★ (+${hCombPct}% ATK & HP, +${hFgePct}% Forge)` : 'BLOCKED ✗ (Orthogonal neighbor present)'} · ${cellExtra}`;
      } else if (id === 'phase_inverter') {
        cellExtra = `Ortho Cryo Sink → +55% Forge/Combat; else absorbs -1 Heat/ortho hot neighbor (+2 self Heat). · ${cellExtra}`;
      } else if (id === 'void_bridge') {
        cellExtra = `Relays 50% of orthogonal amp buffs across opposite sides (L↔R, T↔B). · ${cellExtra}`;
      } else if (id === 'singularity_mirror') {
        cellExtra = `Copies all 4 diagonal non-mirror neighbors at 35% strength each. · ${cellExtra}`;
      } else if (id === 'entropy_heart') {
        cellExtra = `Boosts Void Shards, Astral Prisms & Entropy Pearls (ideal for Pre-Prestige Swap!). · ${cellExtra}`;
      }
      setTip(refs.btn, `${node.name} (Slot #${i + 1})`, `${node.desc} Right-click to clear.`, cellExtra);
    } else {
      refs.power.textContent = '';
      refs.symbol.textContent = '';
      refs.name.textContent = selectedNodeId ? '+ Place' : 'Empty';
      setTip(refs.btn, `Empty Astral Slot #${i + 1}`, 'Select or drag an Astral Resonance Node here.');
    }
  }

  renderU2GridSynergyOverlay(state, dim, g.links || {}, hoveredCell, gridTraces);

  if (!u2Dom.gridSummaryBuilt) {
    const sumEl = $('grid-summary');
    sumEl.innerHTML = `
      <div>Astral Forge: <strong style="color:var(--cyan)" data-u2gs="forge"></strong></div>
      <div>Construct ATK / HP: <strong style="color:var(--amber)" data-u2gs="combat"></strong></div>
      <div>Void Dust / Focus: <strong style="color:var(--rose)" data-u2gs="dust"></strong></div>
      <div>Armament Cost Div: <strong style="color:#2dd4bf" data-u2gs="arm"></strong></div>
      <div>Sentinel XP / Prestige: <strong style="color:#c084fc" data-u2gs="sent"></strong></div>
      <div>Net Thermal Load: <strong data-u2gs="heat"></strong></div>
    `;
    u2Dom.gridSummaryNodes = {
      forge: sumEl.querySelector('[data-u2gs="forge"]'),
      combat: sumEl.querySelector('[data-u2gs="combat"]'),
      dust: sumEl.querySelector('[data-u2gs="dust"]'),
      arm: sumEl.querySelector('[data-u2gs="arm"]'),
      sent: sumEl.querySelector('[data-u2gs="sent"]'),
      heat: sumEl.querySelector('[data-u2gs="heat"]'),
    };
    u2Dom.gridSummaryBuilt = true;
  }
  u2Dom.gridSummaryNodes.forge.textContent = `${fmt(state, g.forgeMult)}×`;
  u2Dom.gridSummaryNodes.combat.textContent = `${fmt(state, g.atkMult)}× / ${fmt(state, g.hpMult)}×`;
  u2Dom.gridSummaryNodes.dust.textContent = `${fmt(state, g.dustMult)}× / ${fmt(state, g.focusMult)}×`;
  u2Dom.gridSummaryNodes.arm.textContent = `÷${fmt(state, g.armCostDiv)}`;
  u2Dom.gridSummaryNodes.sent.textContent = `${fmt(state, g.sentinelXpMult)}× / ${fmt(state, g.prestigeMult)}×`;
  u2Dom.gridSummaryNodes.heat.textContent = `${g.netHeat > 0 ? `+${g.netHeat}` : g.netHeat} (${thKey} · Raw +${g.rawHeat ?? 0})`;

  let lockedShown = 0;
  for (const node of Object.values(U2_GRID_NODES)) {
    const refs = u2Dom.paletteNodes[node.id];
    const unlocked = u2.grid.unlockedNodes.includes(node.id);
    if (!unlocked) {
      if (lockedShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedShown++;
    }
    refs.btn.classList.remove('hidden');
    const placed = countPlacedU2Node(state, node.id);
    const maxC = getU2NodeMaxCopies(state, node.id);
    const sel = selectedNodeId === node.id;
    refs.btn.classList.toggle('locked', !unlocked);
    refs.btn.draggable = unlocked;
    refs.btn.classList.toggle('selected', sel);
    refs.meta.textContent = unlocked ? ` (${placed}/${maxC} · Heat ${node.heat > 0 ? `+${node.heat}` : node.heat})` : ` · Clear Astral Z${node.unlockZone}`;
    refs.badge.classList.toggle('hidden', !unlocked);
    refs.badge.classList.toggle('active', sel);
    refs.badge.textContent = sel ? 'Selected' : 'Select';
    setTip(refs.btn, `${node.symbol} ${node.name}`, node.desc, unlocked ? `Placed: ${placed}/${maxC} · Heat: ${node.heat}` : `Clear Astral Zone ${node.unlockZone} to unlock.`);
  }
}

export function renderU2Void(state) {
  const u2 = state.u2;
  if (!u2Dom.voidUpBuilt) {
    const host = $('u2-void-upgrades-list');
    host.innerHTML = '';
    u2Dom.voidUpNodes = {};
    for (const up of U2_VOID_UPGRADES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div><h4>${up.name} <span class="muted up-lvl"></span></h4><p class="muted">${up.desc}</p></div>
        <div class="upgrade-actions">
          ${up.isAutomation ? `<button class="chip hidden" data-u2-auto-toggle="armaments">ON</button>` : ''}
          <button class="btn-shard-upgrade" data-u2-void-up="${up.id}"></button>
          ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-u2-void-up-max="${up.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      u2Dom.voidUpNodes[up.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        toggle: up.isAutomation ? row.querySelector('[data-u2-auto-toggle]') : null,
        btn: row.querySelector('[data-u2-void-up]'),
        btnMax: up.maxLevel > 1 ? row.querySelector('[data-u2-void-up-max]') : null,
      };
    }
    u2Dom.voidUpBuilt = true;
  }
  if (!u2Dom.voidMsBuilt) {
    const host = $('u2-void-milestones-list');
    host.innerHTML = '';
    u2Dom.voidMsNodes = {};
    for (const m of U2_VOID_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center;"><strong>${m.title}</strong><span class="badge ms-badge"></span></div><p class="muted" style="margin-top:4px;">${m.desc}</p>`;
      host.appendChild(row);
      u2Dom.voidMsNodes[m.id] = { row, badge: row.querySelector('.ms-badge') };
    }
    u2Dom.voidMsBuilt = true;
  }
  if (!u2Dom.chalBuilt) {
    const host = $('u2-challenges-list');
    host.innerHTML = '';
    u2Dom.chalNodes = {};
    for (const ch of U2_CHALLENGES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${ch.name} <span class="badge hidden chal-done">COMPLETED</span></h4>
          <p class="muted">${ch.desc}</p>
          <p class="muted" style="color:var(--emerald)">Reward: ${ch.rewardDesc}</p>
        </div>
        <button class="btn-primary" data-u2-challenge="${ch.id}">Start</button>
      `;
      host.appendChild(row);
      u2Dom.chalNodes[ch.id] = { row, done: row.querySelector('.chal-done'), btn: row.querySelector('[data-u2-challenge]') };
    }
    u2Dom.chalBuilt = true;
  }

  const mults = computeU2Multipliers(state);
  const ready = canVoidCollapse(state);
  const reward = getVoidCollapseReward(state, mults);
  $('u2-void-reward').textContent = fmt(state, reward, 0);
  $('btn-u2-void').disabled = !ready;
  $('u2-void-req').textContent = ready ? `Ready! Total Void Collapses: ${u2.void.count}` : `Clear Astral Zone ${U2_BALANCE.voidCollapseZone} (Best: Z${u2.rift.maxZoneRun})`;
  $('u2-void-shards-avail').textContent = `${fmt(state, u2.void.shards, 0)} Shards`;
  $('u2-void-count-badge').textContent = `${u2.void.count} ${u2.void.count === 1 ? 'Collapse' : 'Collapses'}`;

  const z = u2.rift.maxZoneRun;
  setTip(
    $('btn-u2-void').closest('.prestige-cta'),
    'Void Shards Formula',
    `Organic deep-run scaling: ${U2_BALANCE.voidCollapseZoneGrowth}^(Z - ${U2_BALANCE.voidCollapseBaseZone}) × (log10(Run Aether) - 4) × 0.35 × voidShardMult.`,
    `Zone ${z} · Mult ${fmt(state, mults.voidShardMult, 2)}× → ${ready ? `${fmt(state, reward, 0)} Void Shards` : `Needs Z${U2_BALANCE.voidCollapseZone}`}`
  );

  // Auto-Void % row
  const hasAutoV = (u2.fracture.upgrades.auto_void_perks || 0) > 0;
  $('u2-auto-void-pct-row').classList.toggle('hidden', !hasAutoV);
  if (hasAutoV) {
    const pct = u2.void.autoVoidMaxPct ?? 50;
    const on = u2.autoEnabled.voidUpgrades !== false;
    const inp = $('input-u2-auto-void-pct');
    if (inp && pct !== u2Dom.lastAutoVoidPctSynced) {
      u2Dom.lastAutoVoidPctSynced = pct;
      if (document.activeElement !== inp) inp.value = String(pct);
    }
    $('u2-auto-void-pct-status').textContent = on ? `<= ${pct}%` : 'Paused';
    $('u2-auto-void-pct-status').className = `badge ${on ? 'purple' : 'rose'}`;
    setTip(
      $('u2-auto-void-pct-row'),
      'Auto-Void Max Spend Threshold',
      `Auto-Void only buys Void Collapse Upgrades costing <= ${pct}% of your current Void Shards.`,
      `Current Limit: <= ${pct}% of Void Shards (${on ? 'ON' : 'Paused'})`
    );
  }

  for (const up of U2_VOID_UPGRADES) {
    const refs = u2Dom.voidUpNodes[up.id];
    const lvl = u2.void.upgrades[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getU2VoidUpgradeCost(up.id, lvl);
    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle) {
      const on = u2.autoEnabled.armaments !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = maxed || u2.void.shards < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Shards`;
    if (refs.btnMax) {
      const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u2.void.shards, lvl, up.maxLevel, (l) => getU2VoidUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = mInfo.count <= 0;
      refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, up.desc, maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Void Shards`);
  }

  for (const m of U2_VOID_MILESTONES) {
    const refs = u2Dom.voidMsNodes[m.id];
    const unl = hasU2VoidMilestone(state, m.id);
    const keptByReck = unl && u2.void.count < m.count && (u2.reckoning?.count || 0) >= 1;
    const keptByFrac = unl && u2.void.count < m.count && !keptByReck && (u2.fracture?.count || 0) >= 1;
    refs.row.classList.toggle('unlocked', unl);
    refs.badge.className = `badge ${unl ? '' : 'amber'}`;
    refs.badge.textContent = keptByReck
      ? 'ACTIVE (Reckoning)'
      : keptByFrac
      ? 'ACTIVE (Fracture)'
      : unl
      ? 'ACTIVE'
      : `${u2.void.count}/${m.count}`;
  }

  let lockedChal = 0;
  for (const ch of U2_CHALLENGES) {
    const refs = u2Dom.chalNodes[ch.id];
    const done = Boolean(u2.challenges.completed[ch.id]);
    const active = u2.challenges.active === ch.id;
    const unl = u2.rift.maxZoneAll >= ch.unlockZone;
    if (!unl) {
      if (lockedChal >= 2) {
        refs.row.classList.add('hidden');
        continue;
      }
      lockedChal++;
    }
    refs.row.classList.remove('hidden');
    refs.row.classList.toggle('locked', !unl);
    refs.done.classList.toggle('hidden', !done);
    const canEnter = unl && (u2.void.count >= 1 || u2.fracture.count >= 1 || u2.reckoning.count >= 1) && !active;
    refs.btn.disabled = !canEnter;
    refs.btn.textContent = !unl ? `Z${ch.unlockZone}` : active ? 'Active' : done ? 'Replay' : 'Start';
    setTip(refs.row, ch.name, `${ch.desc} Reward: ${ch.rewardDesc}`, `Goal: Clear Astral Zone ${ch.goalZone}`);
  }
}

export function renderU2Fracture(state) {
  const u2 = state.u2;
  if (!u2Dom.prismUpBuilt) {
    const host = $('u2-prism-upgrades-list');
    host.innerHTML = '';
    u2Dom.prismUpNodes = {};
    for (const up of U2_PRISM_UPGRADES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div><h4>${up.name} <span class="muted up-lvl"></span></h4><p class="muted">${up.desc}</p></div>
        <div class="upgrade-actions">
          ${up.isAutomation ? `<button class="chip hidden" data-u2-auto-toggle="voidUpgrades">ON</button>` : ''}
          <button class="btn-cosmic-up" data-u2-prism-up="${up.id}"></button>
          ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-u2-prism-up-max="${up.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      u2Dom.prismUpNodes[up.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        toggle: up.isAutomation ? row.querySelector('[data-u2-auto-toggle]') : null,
        btn: row.querySelector('[data-u2-prism-up]'),
        btnMax: up.maxLevel > 1 ? row.querySelector('[data-u2-prism-up-max]') : null,
      };
    }
    u2Dom.prismUpBuilt = true;
  }
  if (!u2Dom.prismMsBuilt) {
    const host = $('u2-prism-milestones-list');
    host.innerHTML = '';
    u2Dom.prismMsNodes = {};
    for (const m of U2_PRISM_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center;"><strong>${m.title}</strong><span class="badge ms-badge"></span></div><p class="muted" style="margin-top:4px;">${m.desc}</p>`;
      host.appendChild(row);
      u2Dom.prismMsNodes[m.id] = { row, badge: row.querySelector('.ms-badge') };
    }
    u2Dom.prismMsBuilt = true;
  }

  const mults = computeU2Multipliers(state);
  const ready = canAstralFracture(state);
  const reward = getAstralFractureReward(state, mults);
  $('u2-fracture-reward').textContent = fmt(state, reward, 0);
  $('btn-u2-fracture').disabled = !ready;
  $('u2-fracture-req').textContent = ready
    ? `Ready! Total Fractures: ${u2.fracture.count}`
    : `Clear Astral Zone ${U2_BALANCE.astralFractureZone} (Cleared: Z${u2.rift.maxZoneRun}) & ${fmt(state, U2_BALANCE.astralFractureAether)} Aether`;
  $('u2-prisms-avail').textContent = `${fmt(state, u2.fracture.prisms, 0)} Prisms`;
  $('u2-fracture-count-badge').textContent = `${u2.fracture.count} ${u2.fracture.count === 1 ? 'Fracture' : 'Fractures'}`;

  setTip(
    $('btn-u2-fracture').closest('.prestige-cta'),
    'Astral Prisms Formula',
    `Organic deep-run scaling: ${U2_BALANCE.astralFractureZoneGrowth}^(Z - ${U2_BALANCE.astralFractureBaseZone}) × (log10(Run Aether) - 15)^2.2 × 0.05 × prismMult.`,
    `Mult ${fmt(state, mults.prismMult, 2)}× → ${ready ? `${fmt(state, reward, 0)} Astral Prisms` : `Needs Z${U2_BALANCE.astralFractureZone} & ${fmt(state, U2_BALANCE.astralFractureAether)}`}`
  );

  // Auto-Prisms % row
  const hasAutoP = (u2.reckoning.upgrades.auto_prisms || 0) > 0;
  $('u2-auto-prism-pct-row').classList.toggle('hidden', !hasAutoP);
  if (hasAutoP) {
    const pct = u2.fracture.autoPrismMaxPct ?? 100;
    const on = u2.autoEnabled.prismUpgrades !== false;
    const inp = $('input-u2-auto-prism-pct');
    if (inp && pct !== u2Dom.lastAutoPrismPctSynced) {
      u2Dom.lastAutoPrismPctSynced = pct;
      if (document.activeElement !== inp) inp.value = String(pct);
    }
    $('u2-auto-prism-pct-status').textContent = on ? `<= ${pct}%` : 'Paused';
    $('u2-auto-prism-pct-status').className = `badge ${on ? 'cosmic' : 'rose'}`;
    setTip(
      $('u2-auto-prism-pct-row'),
      'Auto-Prisms Max Spend Threshold',
      `Auto-Prisms only buys Astral Fracture Upgrades costing <= ${pct}% of your current Astral Prisms.`,
      `Current Limit: <= ${pct}% of Astral Prisms (${on ? 'ON' : 'Paused'})`
    );
  }

  for (const up of U2_PRISM_UPGRADES) {
    const refs = u2Dom.prismUpNodes[up.id];
    const lvl = u2.fracture.upgrades[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getU2PrismUpgradeCost(up.id, lvl);
    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle) {
      const on = u2.autoEnabled.voidUpgrades !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = maxed || u2.fracture.prisms < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Prisms`;
    if (refs.btnMax) {
      const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u2.fracture.prisms, lvl, up.maxLevel, (l) => getU2PrismUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = mInfo.count <= 0;
      refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    }
    let tipBody = up.desc;
    let tipFormula = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Astral Prisms`;
    if (up.id === 'void_wall_breaker') {
      const w2Now = Math.max(U2_BALANCE.wall2Floor, U2_BALANCE.wall2Extra - lvl * U2_BALANCE.wall2BreakStep);
      const w2Next = Math.max(U2_BALANCE.wall2Floor, U2_BALANCE.wall2Extra - (lvl + 1) * U2_BALANCE.wall2BreakStep);
      const s2 = w2Now <= U2_BALANCE.wall2Floor + 1e-9 ? `${w2Now.toFixed(3)}×/Z (Floored)` : `${w2Now.toFixed(3)}× → ${w2Next.toFixed(3)}×/Z`;
      tipBody = `${up.desc} Lowers the Z${U2_BALANCE.wall2Start}–79 Wall base (-${U2_BALANCE.wall2BreakStep}/lv, floor ${U2_BALANCE.wall2Floor.toFixed(3)}×/Z: ${s2}).`;
      tipFormula = `Construct Power: ${fmt(state, Math.pow(2.35, lvl), 2)}× · ${tipFormula}`;
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, tipBody, tipFormula);
  }

  for (const m of U2_PRISM_MILESTONES) {
    const refs = u2Dom.prismMsNodes[m.id];
    const unl = hasU2PrismMilestone(state, m.id);
    const keptByReck = unl && u2.fracture.count < m.count && (u2.reckoning?.count || 0) >= 1;
    refs.row.classList.toggle('unlocked', unl);
    refs.badge.className = `badge ${unl ? '' : 'cosmic'}`;
    refs.badge.textContent = keptByReck ? 'ACTIVE (Reckoning)' : unl ? 'ACTIVE' : `${u2.fracture.count}/${m.count}`;
  }
}

export function renderU2Reckoning(state) {
  const u2 = state.u2;
  if (!u2Dom.pearlUpBuilt) {
    const host = $('u2-pearl-upgrades-list');
    host.innerHTML = '';
    u2Dom.pearlUpNodes = {};
    for (const up of U2_PEARL_UPGRADES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const autoKey =
        up.id === 'auto_prisms' ? 'prismUpgrades' :
        up.id === 'parallel_circuits_2' ? 'modulators' :
        up.id === 'auto_pearls' ? 'pearlUpgrades' : null;
      row.innerHTML = `
        <div><h4>${up.name} <span class="muted up-lvl"></span></h4><p class="muted">${up.desc}</p></div>
        <div class="upgrade-actions">
          ${autoKey ? `<button class="chip hidden" data-u2-auto-toggle="${autoKey}">ON</button>` : ''}
          <button class="btn-eternity-up" data-u2-pearl-up="${up.id}"></button>
          ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-u2-pearl-up-max="${up.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      u2Dom.pearlUpNodes[up.id] = {
        row,
        lvl: row.querySelector('.up-lvl'),
        autoKey,
        toggle: autoKey ? row.querySelector('[data-u2-auto-toggle]') : null,
        btn: row.querySelector('[data-u2-pearl-up]'),
        btnMax: up.maxLevel > 1 ? row.querySelector('[data-u2-pearl-up-max]') : null,
      };
    }
    u2Dom.pearlUpBuilt = true;
  }
  if (!u2Dom.pearlMsBuilt) {
    const host = $('u2-pearl-milestones-list');
    host.innerHTML = '';
    u2Dom.pearlMsNodes = {};
    for (const m of U2_PEARL_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center;"><strong>${m.title}</strong><span class="badge ms-badge"></span></div><p class="muted" style="margin-top:4px;">${m.desc}</p>`;
      host.appendChild(row);
      u2Dom.pearlMsNodes[m.id] = { row, badge: row.querySelector('.ms-badge') };
    }
    u2Dom.pearlMsBuilt = true;
  }

  const mults = computeU2Multipliers(state);
  const ready = canReckoning(state);
  const reward = getReckoningReward(state, mults);

  $('u2-omega-victory-banner').classList.toggle('hidden', !u2.reckoning.trueOmegaCleared);
  $('u3-portal-card')?.classList.toggle('hidden', !canEnterUniverse3(state));
  $('u2-reckoning-reward').textContent = fmt(state, reward, 0);
  $('btn-u2-reckoning').disabled = !ready;
  $('u2-reckoning-req').textContent = ready
    ? `Ready! Total Reckonings: ${u2.reckoning.count}`
    : `Clear Astral Zone ${U2_BALANCE.reckoningZone} (Cleared: Z${u2.rift.maxZoneRun}) & ${fmt(state, U2_BALANCE.reckoningAether)} Aether`;
  $('u2-pearls-avail').textContent = `${fmt(state, u2.reckoning.pearls, 0)} Pearls`;
  $('u2-reckoning-count-badge').textContent = `${u2.reckoning.count} ${u2.reckoning.count === 1 ? 'Reckoning' : 'Reckonings'}`;

  setTip(
    $('btn-u2-reckoning').closest('.prestige-cta'),
    'Entropy Pearls Formula',
    `Organic deep-run scaling: ${U2_BALANCE.reckoningZoneGrowth}^(Z - ${U2_BALANCE.reckoningBaseZone}) × (log10(Run Aether) - 55)^1.5 × 0.005 × pearlMult.`,
    `Mult ${fmt(state, mults.pearlMult, 2)}× → ${ready ? `${fmt(state, reward, 0)} Entropy Pearls` : `Needs Z${U2_BALANCE.reckoningZone} & ${fmt(state, U2_BALANCE.reckoningAether)}`}`
  );

  // Auto-Pearls % row
  const hasAutoPearl = (u2.reckoning.upgrades.auto_pearls || 0) > 0;
  const pearlPctRow = $('u2-auto-pearl-pct-row');
  if (pearlPctRow) {
    pearlPctRow.classList.toggle('hidden', !hasAutoPearl);
    if (hasAutoPearl) {
      const pct = u2.reckoning.autoPearlMaxPct ?? 100;
      const on = u2.autoEnabled.pearlUpgrades !== false;
      const inp = $('input-u2-auto-pearl-pct');
      if (inp && pct !== u2Dom.lastAutoPearlPctSynced) {
        u2Dom.lastAutoPearlPctSynced = pct;
        if (document.activeElement !== inp) inp.value = String(pct);
      }
      $('u2-auto-pearl-pct-status').textContent = on ? `<= ${pct}%` : 'Paused';
      $('u2-auto-pearl-pct-status').className = `badge ${on ? 'amber' : 'rose'}`;
      setTip(
        pearlPctRow,
        'Auto-Pearls Max Spend Threshold',
        `Auto-Pearls only buys Singularity Reckoning Upgrades costing <= ${pct}% of your current Entropy Pearls.`,
        `Current Limit: <= ${pct}% of Entropy Pearls (${on ? 'ON' : 'Paused'})`
      );
    }
  }

  for (const up of U2_PEARL_UPGRADES) {
    const refs = u2Dom.pearlUpNodes[up.id];
    const lvl = u2.reckoning.upgrades[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getU2PearlUpgradeCost(up.id, lvl);
    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle && refs.autoKey) {
      const on = u2.autoEnabled[refs.autoKey] !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = maxed || u2.reckoning.pearls < cost;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Pearls`;
    if (refs.btnMax) {
      const mInfo = maxed ? { count: 0 } : calcMaxAffordable(u2.reckoning.pearls, lvl, up.maxLevel, (l) => getU2PearlUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = mInfo.count <= 0;
      refs.btnMax.textContent = mInfo.count > 0 ? `Max (+${mInfo.count})` : 'Max';
    }
    let tipBody = up.desc;
    let tipFormula = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Entropy Pearls`;
    if (up.id === 'astral_wall_breaker') {
      const w4Now = Math.max(U2_BALANCE.wall4Floor, U2_BALANCE.wall4Extra - lvl * U2_BALANCE.wall4BreakStep);
      const w5Eff = Math.max(0, lvl - (U2_BALANCE.wall5WbMin || 0));
      const w5Now = Math.max(U2_BALANCE.wall5Floor, U2_BALANCE.wall5Extra - w5Eff * U2_BALANCE.wall5BreakStep);
      const w6Eff = Math.max(0, lvl - (U2_BALANCE.wall6WbMin || 0));
      const w6Now = Math.max(U2_BALANCE.wall6Floor, U2_BALANCE.wall6Extra - w6Eff * U2_BALANCE.wall6BreakStep);
      const w7Eff = Math.max(0, lvl - (U2_BALANCE.wall7WbMin || 0));
      const w7Now = Math.max(U2_BALANCE.wall7Floor, U2_BALANCE.wall7Extra - w7Eff * U2_BALANCE.wall7BreakStep);
      tipBody = `${up.desc} Current wall bases: Z110+ ${w4Now.toFixed(2)}×/Z (floor ${U2_BALANCE.wall4Floor}) · Z140+ ${w5Now.toFixed(2)}×/Z (Lv>${U2_BALANCE.wall5WbMin}) · Z165+ ${w6Now.toFixed(2)}×/Z (Lv>${U2_BALANCE.wall6WbMin}) · Z185+ ${w7Now.toFixed(2)}×/Z (Lv>${U2_BALANCE.wall7WbMin}).`;
      tipFormula = `Construct Power: ${fmt(state, Math.pow(2.75, lvl), 2)}× · ${tipFormula}`;
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, tipBody, tipFormula);
  }

  for (const m of U2_PEARL_MILESTONES) {
    const refs = u2Dom.pearlMsNodes[m.id];
    const unl = hasU2PearlMilestone(state, m.id);
    refs.row.classList.toggle('unlocked', unl);
    refs.badge.className = `badge ${unl ? '' : 'amber'}`;
    refs.badge.textContent = unl ? 'ACTIVE' : `${u2.reckoning.count}/${m.count}`;
  }
}

export function renderU2Stats(state) {
  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  const stats = [
    ['Shattered Play Time', formatDuration(u2.playTime)],
    ['Current Run Time', formatDuration(u2.runTime)],
    ['Total Astral Aether', fmt(state, u2.totalAetherAll)],
    ['Total Void Dust', fmt(state, u2.totalDustAll, 0)],
    ['Global Astral Forge Mult', `${fmt(state, mults.forgeMult)}×`],
    ['Global Construct ATK / HP', `${fmt(state, mults.atkMult)}× / ${fmt(state, mults.hpMult)}×`],
    ['Astral Sentinel Level', `Lv.${u2.sentinel.level} (${fmt(state, u2.sentinel.totalXp, 0)} XP)`],
    ['Highest Astral Zone', `Zone ${u2.rift.maxZoneAll}`],
    ['Void / Fracture / Reckon', `${u2.void.count} / ${u2.fracture.count} / ${u2.reckoning.count}`],
    ['Shattered Trials Completed', `${Object.values(u2.challenges.completed).filter(Boolean).length} / ${U2_CHALLENGES.length}`],
  ];

  if (!u2Dom.statsBuilt) {
    const host = $('stats-grid');
    host.innerHTML = '';
    u2Dom.statValNodes = stats.map(([label]) => {
      const box = document.createElement('div');
      box.className = 'stat-box';
      box.innerHTML = `<div class="label">${label}</div><div class="val"></div>`;
      host.appendChild(box);
      return box.querySelector('.val');
    });
    u2Dom.statsBuilt = true;
  }
  stats.forEach(([, val], i) => {
    u2Dom.statValNodes[i].textContent = val;
  });

  // Universe I Legacy Chronicle
  const legCard = $('u1-legacy-card');
  const leg = state.u1Legacy || u2.u1Legacy;
  if (legCard) {
    legCard.classList.toggle('hidden', !leg);
    if (leg) {
      $('u1-legacy-summary').textContent = `Conquered First Continuum Zone ${leg.maxZone} in ${formatDuration(leg.playTime)} · Lifetime First Continuum Aether: ${fmt(state, leg.totalAetherAll)} · Permanent 1.25× Veteran's Echo active!`;
    }
  }

  const notGroup = $('notation-group');
  if (notGroup) {
    const curNot = state.settings.notation || 'standard';
    for (const el of notGroup.querySelectorAll('[data-notation]')) {
      el.classList.toggle('active', el.dataset.notation === curNot);
    }
  }

  const resetConfBtn = $('btn-reset-confirmations');
  if (resetConfBtn) {
    const skipMap = state.settings?.skipPrestigeConfirm || {};
    const skippedCount = Object.values(skipMap).filter(Boolean).length;
    resetConfBtn.disabled = skippedCount === 0;
    resetConfBtn.textContent = skippedCount > 0 ? `Reset Confirmations (${skippedCount} skipped)` : 'Reset Confirmations';
  }

  const logSig = state.log.map((e) => `${e.t}:${e.text}`).join('|');
  if (logSig !== u2Dom.lastLogSig) {
    u2Dom.lastLogSig = logSig;
    $('chronicle-list').innerHTML = state.log
      .map((entry) => `<li><span class="chronicle-time">[${formatDuration(entry.t)}]</span>${entry.text}</li>`)
      .join('');
  }
}

let lastU2CbSig = '';

export function renderU2CombatBreakdown(state) {
  const modal = $('combat-breakdown-modal');
  if (!modal || modal.classList.contains('hidden')) return;

  const u2 = state.u2;
  const mults = computeU2Multipliers(state);
  const cStats = getU2ConstructStats(state, mults);
  const eStats = getU2EnemyStats(state);
  const stance = RIFT_STANCES.find((s) => s.id === u2.rift.stance) || RIFT_STANCES[0];
  const sector = RIFT_SECTORS.find((s) => s.id === u2.rift.sector) || RIFT_SECTORS[0];
  const aura = U2_SENTINEL_STANCES.find((s) => s.id === (u2.sentinel?.stance || 'balanced')) || U2_SENTINEL_STANCES[0];

  const zone = u2.rift.zone;
  const cell = u2.rift.cell;
  const n = u2.rift.constructs;
  const sig = `u2|${n}|${zone}|${cell}|${cStats.attack.toPrecision(6)}|${cStats.maxHp.toPrecision(6)}|${eStats.maxHp.toPrecision(6)}|${eStats.attack.toPrecision(6)}|${(mults.attackSpeed || 1).toPrecision(5)}|${stance.id}|${sector.id}|${aura.id}|${u2.challenges.active || ''}|${state.settings.notation}`;
  if (sig === lastU2CbSig) return;
  lastU2CbSig = sig;

  const bdRow = (label, val, cls = '') =>
    `<div class="breakdown-row"><span class="bd-label">${label}</span><span class="bd-val ${cls}">${val}</span></div>`;
  const bdTotal = (label, val, cls = '') =>
    `<div class="breakdown-row total"><span class="bd-label">${label}</span><span class="bd-val ${cls}">${val}</span></div>`;
  const bdGroup = (title) => `<div class="bd-group-hdr">${title}</div>`;
  const bdPair = (label, atkVal, hpVal, atkCls = 'atk-col', hpCls = 'hp-col') =>
    `<div class="breakdown-row bd-pair"><span class="bd-label">${label}</span><span class="bd-val ${atkCls}">${atkVal}</span><span class="bd-val ${hpCls}">${hpVal}</span></div>`;
  const fmtX = (v) => `×${fmt(state, v, 2)}`;

  const arch = eStats.archetype;
  const cTitle = $('cb-construct-title');
  if (cTitle) cTitle.textContent = `Construct Squad (${n} units · ${stance.name} · ${aura.name})`;
  const eTitle = $('cb-enemy-title');
  if (eTitle) {
    eTitle.textContent = eStats.isBoss
      ? `★ Astral Z${zone} Boss · ${arch?.name || 'Zone Boss'} (${sector.name})`
      : `Astral Zone ${zone} · Cell ${cell}/${U2_BALANCE.cellsPerZone} (${sector.name})`;
  }

  const b = mults.breakdown || {};
  const synPer = U2_BALANCE.constructSynergyPerUnit;
  const lateStart = U2_BALANCE.constructLateStart;
  const lateScale = U2_BALANCE.constructLateScale;
  const countFactor = n * (1 + synPer * n) * Math.pow(lateScale, Math.max(0, n - lateStart));
  const squadSynLabel = n > lateStart ? `Squad Synergy (${n} · ×${lateScale}^${n - lateStart})` : `Squad Synergy (${n} × (1+${synPer}n))`;
  const mitPct = ((1 - (mults.armDmgMitigation ?? 1)) * 100).toFixed(1);
  const critPct = ((mults.critChance || 0) * 100).toFixed(1);
  const cRowsEl = $('cb-construct-rows');
  if (cRowsEl) {
    const cRows = [
      `<div class="bd-cols-hdr"><span>Source</span><span>ATK</span><span>HP</span></div>`,
      bdGroup('Base & Squad'),
      bdPair('Base per Construct', String(U2_BALANCE.constructBaseAtk), String(U2_BALANCE.constructBaseHp)),
      bdPair(squadSynLabel, fmtX(countFactor), fmtX(countFactor)),
      bdPair("Veteran's Echo", `×${(b.veteranEcho || 1).toFixed(2)}`, `×${(b.veteranEcho || 1).toFixed(2)}`),
    ];

    // Mid-Run Systems
    const midRows = [];
    if ((b.focusCombat || 1) > 1.001) midRows.push(bdPair(`Refining Focus (Lv.${u2.focus.levels.refining || 0})`, fmtX(b.focusCombat), fmtX(b.focusCombat)));
    if ((b.relicCombat || 1) > 1.001) midRows.push(bdPair(`Relic Plating (Lv.${u2.rift.relicCombatLvl || 0})`, fmtX(b.relicCombat), fmtX(b.relicCombat)));
    if ((b.armAtk || 1) > 1.001 || (b.armHp || 1) > 1.001) midRows.push(bdPair('Void Armaments (Edge / Aegis)', fmtX(b.armAtk || 1), fmtX(b.armHp || 1)));
    if ((b.critMult || 1) > 1.001) midRows.push(bdPair(`Chrono Thrusters Crit (${critPct}%)`, `×${b.critMult.toFixed(2)}`, '—'));
    if ((b.modAtk || 1) > 1.001 || (b.modHp || 1) > 1.001) midRows.push(bdPair('Astral Modulators', fmtX(b.modAtk || 1), fmtX(b.modHp || 1)));
    if ((b.chassisAtk || 1) > 1.001 || (b.chassisHp || 1) > 1.001) midRows.push(bdPair(`Chassis (${mults.chassis.name})`, fmtX(b.chassisAtk || 1), fmtX(b.chassisHp || 1)));
    if ((b.zoneMastery || 1) > 1.001) midRows.push(bdPair(`Tactical Zone Mastery (Z${u2.rift.maxZoneRun})`, fmtX(b.zoneMastery), fmtX(b.zoneMastery)));
    const thermalNote = b.thermalHpMult && Math.abs(b.thermalHpMult - 1) > 0.005 ? ` (Therm ×${b.thermalHpMult.toFixed(2)})` : '';
    midRows.push(bdPair(`Astral Circuit${thermalNote}`, fmtX(b.gridAtk || 1), fmtX(b.gridHp || 1)));
    if (midRows.length > 0) cRows.push(bdGroup('Mid-Run Systems'), ...midRows);

    // Permanent & Prestige
    const permRows = [];
    if ((b.sentinelPower || 1) > 1.001 || (b.sentinelLv12 || 1) > 1.001) {
      const sTot = (b.sentinelPower || 1) * (b.sentinelLv12 || 1);
      permRows.push(bdPair(`Astral Sentinel (Lv.${mults.sentinel.level}${b.sentinelLv12 > 1 ? ' +Lv12' : ''})`, fmtX(sTot), fmtX(sTot)));
    }
    if ((b.voidCombat || 1) > 1.001) permRows.push(bdPair('Void Collapse (Astral Alloy)', fmtX(b.voidCombat), fmtX(b.voidCombat)));
    if ((b.prismCombat || 1) > 1.001) permRows.push(bdPair('Astral Fracture Upgrades', fmtX(b.prismCombat), fmtX(b.prismCombat)));
    if ((b.pearlCombat || 1) > 1.001) permRows.push(bdPair('Singularity Reckoning Upgrades', fmtX(b.pearlCombat), fmtX(b.pearlCombat)));
    if (Math.abs((b.chalCombat || 1) - 1) > 0.001 || Math.abs((b.chalHp || 1) - 1) > 0.001) {
      permRows.push(bdPair('Shattered Trials', fmtX(b.chalCombat || 1), fmtX((b.chalCombat || 1) * (b.chalHp || 1))));
    }
    if (permRows.length > 0) cRows.push(bdGroup('Permanent & Prestige'), ...permRows);

    // Stance & Defense
    cRows.push(
      bdGroup('Stance & Defense'),
      bdPair(`Squad Stance (${stance.name})`, `×${stance.atkMult.toFixed(2)}`, `×${stance.defMult.toFixed(2)}`),
      bdPair(`Sentinel Aura (${aura.name})`, `×${aura.atkMult.toFixed(2)}`, `×${aura.hpMult.toFixed(2)}`),
      bdRow('Obsidian Aegis Mitigation', `-${mitPct}% incoming damage`, 'good'),
      bdTotal('Final Squad ATK', `${fmt(state, cStats.attack)} ATK`, 'good'),
      bdTotal('Final Squad Max HP', `${fmt(state, cStats.maxHp)} HP`, 'good')
    );
    cRowsEl.innerHTML = cRows.join('');
  }

  const spdEl = $('cb-speed-rows');
  if (spdEl) {
    spdEl.innerHTML = [
      bdRow('Chrono Thrusters Speed', `×${(mults.armAtkSpeed || 1).toFixed(2)}`),
      bdRow(`Probing Focus (Lv.${u2.focus.levels.probing || 0})`, `×${Math.min(2.0, mults.focusEffects.probing || 1).toFixed(2)}`),
      bdRow('Critical Hit Chance', `${critPct}% (2.5× crit damage)`),
      bdTotal('Effective Attack Speed', `${(mults.attackSpeed || 1).toFixed(2)} / sec`, 'accent'),
    ].join('');
  }

  const w = eStats.walls || {};
  const cellMult = 1 + (cell - 1) * 0.08;
  const baseRatioPct = (U2_BALANCE.enemyAtkHpRatio * 100).toFixed(2);
  const eRows = [
    bdRow(`Zone ${zone} Base HP`, `${fmt(state, w.baseZoneHp || U2_BALANCE.enemyHpBase, 1)} HP`),
    bdRow(`Cell ${cell}/${U2_BALANCE.cellsPerZone} Scaling`, `×${cellMult.toFixed(2)} HP`),
  ];
  if ((w.earlyArmor || 1) > 1.001) eRows.push(bdRow('Early Armor (Z1–14)', `×${fmt(state, w.earlyArmor, 2)}`, 'warn'));
  if ((w.w1 || 1) > 1.001) eRows.push(bdRow('Wall 1 · Phase XII (Z15+)', `×${fmt(state, w.w1, 2)}`, 'warn'));
  if ((w.w2 || 1) > 1.001) eRows.push(bdRow('Wall 2 · Phase XIII (Z45+)', `×${fmt(state, w.w2, 2)}`, 'warn'));
  if ((w.w3 || 1) > 1.001) eRows.push(bdRow('Wall 3 · Phase XIV (Z80+)', `×${fmt(state, w.w3, 2)}`, 'warn'));
  if ((w.w4 || 1) > 1.001) eRows.push(bdRow('Wall 4 · Phase XV (Z110+)', `×${fmt(state, w.w4, 2)}`, 'warn'));
  if ((w.w5 || 1) > 1.001) eRows.push(bdRow('Wall 5 · Phase XVI (Z140+)', `×${fmt(state, w.w5, 2)}`, 'warn'));
  if ((w.w6 || 1) > 1.001) eRows.push(bdRow('Wall 6 · Phase XVII (Z165+)', `×${fmt(state, w.w6, 2)}`, 'warn'));
  if ((w.w7 || 1) > 1.001) eRows.push(bdRow('Wall 7 · Phase XVIII (Z185+)', `×${fmt(state, w.w7, 2)}`, 'warn'));
  eRows.push(bdRow('Wall-Coupled Enemy ATK', `HP Wall Product × ${baseRatioPct}%`));
  if ((w.lateAtkRamp || 1) > 1.001) {
    eRows.push(
      bdRow(
        `Late ATK Ramp (Z${U2_BALANCE.enemyAtkLateRampZone1}+ / Z${U2_BALANCE.enemyAtkLateRampZone2}+)`,
        `×${w.lateAtkRamp.toFixed(2)} ATK`,
        'warn'
      )
    );
  }
  if (eStats.isBoss && arch) {
    eRows.push(
      bdRow(
        `Boss (${arch.symbol} ${arch.name})`,
        `HP ×${(U2_BALANCE.bossHpMult * arch.hpMult).toFixed(2)} / ATK ×${(U2_BALANCE.bossAtkMult * arch.atkMult).toFixed(2)}${arch.regenPct > 0 ? ` · +${(arch.regenPct * 100).toFixed(1)}%/s` : ''}`,
        'warn'
      )
    );
  }
  if (u2.challenges.active) {
    eRows.push(bdRow('Active Shattered Trial', u2.challenges.active, 'warn'));
  }
  eRows.push(
    bdRow(`Rift Sector (${sector.name})`, `HP ×${sector.hpMult} / ATK ×${sector.atkMult}`),
    bdTotal('Final Enemy Max HP', `${fmt(state, eStats.maxHp)} HP`, 'warn'),
    bdTotal('Final Enemy ATK', `${fmt(state, eStats.attack)} ATK`, 'warn')
  );
  const eRowsEl = $('cb-enemy-rows');
  if (eRowsEl) eRowsEl.innerHTML = eRows.join('');

  const lRowsEl = $('cb-loot-rows');
  if (lRowsEl) {
    const bd = getU2DropBreakdown(state, mults);
    const bt = bd.bossTraits || {};
    const fmtRowVal = (r) => r.detail || (r.value >= 100 ? fmt(state, r.value, 1) : `×${fmt(state, r.value, 2)}`);
    const rows = [
      `<div class="bd-group-hdr">VOID DUST DROP (${bd.isBoss ? `Z${bd.zone} BOSS` : `Z${bd.zone} CELL`})</div>`,
      ...bd.dust.rows.map((r) => bdRow(r.label, fmtRowVal(r))),
      bdTotal('Expected Void Dust / Kill', `${fmt(state, bd.dust.total, 1)} Dust`, 'accent'),
      `<div class="bd-group-hdr">BOSS ASTRAL SENTINEL XP</div>`,
      ...bd.sentinelXp.rows.map((r) => bdRow(r.label, fmtRowVal(r))),
      bdTotal(
        bd.sentinelXp.firstClearAvailable ? 'First-Clear Boss XP' : 'Boss XP (Claimed This Run)',
        bd.sentinelXp.firstClearAvailable ? `+${fmt(state, bd.sentinelXp.total, 0)} XP` : '0 XP (already cleared)',
        bd.sentinelXp.firstClearAvailable ? 'accent' : ''
      ),
      `<div class="bd-group-hdr">ACTIVE BOSS MECHANICS &amp; MITIGATION</div>`,
      bdRow(`Zone ${bd.zone} Archetype`, `${bt.name || 'Standard'} (HP ×${(bt.hpMult || 1).toFixed(2)} / ATK ×${(bt.atkMult || 1).toFixed(2)})`, 'warn'),
    ];
    if ((bt.regenPct || 0) > 0) rows.push(bdRow('Boss Regeneration', `+${(bt.regenPct * 100).toFixed(1)}% Max HP/sec`, 'warn'));
    if ((bt.lootMult || 1) > 1) rows.push(bdRow('Boss Loot Bonus', `×${bt.lootMult.toFixed(2)} Dust & XP`, 'accent'));
    rows.push(bdRow('Construct Effective Mitigation', `${(bt.mitigationPct || 0).toFixed(1)}% damage reduced`, 'accent'));
    lRowsEl.innerHTML = rows.join('');
  }
}
