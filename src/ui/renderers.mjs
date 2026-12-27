/**
 * Persistent-DOM view renderers for every Aetherforge panel.
 *
 * CRITICAL DESIGN PRINCIPLE: Never overwrite interactive button containers with
 * `.innerHTML` on the 20 FPS tick loop — doing so destroys buttons between
 * mousedown and mouseup and cancels human clicks and hover tooltips!
 * Instead, each panel lazily initializes its DOM structure once (or only when
 * structural layout changes, such as 3x3 -> 4x4 -> 5x5 grid expansion) and
 * patches text, widths, disabled flags, classes, and tooltip data in-place.
 */

import {
  GAME_VERSION,
  BALANCE,
  FORGE_TIERS,
  FOCUS_CHANNELS,
  RIFT_STANCES,
  RIFT_SECTORS,
  GRID_NODES,
  INCUBATORS,
  COLLAPSE_PERKS,
  CHALLENGES,
  CONVERGENCE_UPGRADES,
  ETERNITY_UPGRADES,
  ETERNITY_MILESTONES,
  TRANSCENDENCE_UPGRADES,
  TRANSCENDENCE_MILESTONES,
} from '../engine/config.mjs';
import {
  computeMultipliers,
  isTierUnlocked,
  getTierCost,
  getTierBulkCost,
  getTierProduction,
  getClickAether,
  getConstructCost,
  getConstructStats,
  getEnemyStats,
  getRelicUpgradeCost,
  getPerkCost,
  getMetaUpgradeCost,
  getEternityUpgradeCost,
  getTranscendenceUpgradeCost,
  getMaxFocus,
  getUnassignedFocus,
  getFocusChannelCost,
  getGridDimension,
  getMaxCopiesPerNode,
  isIncubatorUnlocked,
  getIncubatorTierCost,
  getIncubatorMaturity,
  getIncubatorYield,
  getCurrentPhase,
  canCollapse,
  getCollapseReward,
  canConverge,
  getConvergenceReward,
  canEternity,
  getEternityReward,
  hasEternityMilestone,
  canTranscend,
  getTranscendenceReward,
  hasTranscendenceMilestone,
  canEnterUniverse2,
  chooseAxisScale,
  getUnlockedTelemetryLayers,
  getCycleMetricForLayer,
  getXpCycleMetric,
  extractCycleSeries,
  getRelicDropBreakdown,
} from '../engine/engine.mjs';
import { countPlacedNode } from '../engine/grid.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { buildResonanceGridBoard, renderCellHeat, renderGridSummaryBoxes } from './gridShared.mjs';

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

function getMaxAffordableTier(state, tierId, mults) {
  const tier = FORGE_TIERS[tierId];
  const extraScale =
    state.challenges.active === 'entropy_surge'
      ? 0.05
      : state.challenges.active === 'singularity_debt'
      ? 0.08
      : state.challenges.active === 'cosmic_entropy'
      ? 0.12
      : 0;
  const r = tier.costScale + extraScale;
  let cost = getTierCost(state, tierId, mults);
  let remaining = state.aether;
  let count = 0;
  let totalSpent = 0;
  while (count < 100 && remaining >= cost) {
    remaining -= cost;
    totalSpent += cost;
    cost *= r;
    count++;
  }
  return { count, totalSpent, nextSingle: getTierCost(state, tierId, mults) };
}

function getNextGoalText(state) {
  if (!state.milestones.focusUnlocked) {
    return `Next Goal: Gather ${fmt(state, BALANCE.focusUnlockAether, 0)} Aether to unlock Focus Channels`;
  }
  if (!state.milestones.riftUnlocked) {
    return `Next Goal: Gather ${fmt(state, BALANCE.riftUnlockAether, 0)} Aether to unlock Rift Expeditions`;
  }
  if (!state.milestones.gridUnlocked) {
    return `Next Goal: Clear Rift Zone ${BALANCE.gridUnlockZone} to unlock the 3×3 Resonance Circuit Grid`;
  }
  if (!state.milestones.collapseUnlocked && state.collapse.count === 0) {
    return `Next Goal: Clear Rift Zone ${BALANCE.collapseUnlockZone} to unlock Singularity Collapse`;
  }
  if (!state.milestones.incubatorsUnlocked) {
    return `Next Goal: Clear Rift Zone ${BALANCE.incubatorUnlockZone} to unlock Temporal Incubators`;
  }
  if (!state.milestones.convergenceUnlocked && state.convergence.count === 0) {
    return `Next Goal: Clear Zone ${BALANCE.convergenceUnlockZone} & ${fmt(state, BALANCE.convergenceUnlockAether)} Aether for Temporal Convergence`;
  }
  if (!state.milestones.eternityUnlocked && state.eternity.count === 0 && (state.transcendence?.count || 0) === 0) {
    return `Next Goal: Clear Zone ${BALANCE.eternityUnlockZone} & ${fmt(state, BALANCE.eternityUnlockAether)} Aether for Eternity Horizon`;
  }
  if (!state.milestones.transcendenceUnlocked && (state.transcendence?.count || 0) === 0) {
    return `Next Goal: Conquer Zone ${BALANCE.transcendenceUnlockZone} & ${fmt(state, BALANCE.transcendenceUnlockAether)} Aether for Cosmic Transcendence (Best: Zone ${state.rift.maxZoneAll})`;
  }
  if (state.rift.maxZoneAll < 135) {
    return `Next Goal: Clear Rift Zone 135 & unlock 6×6 Grid + Parallel Timeline III (Cleared: Zone ${state.rift.maxZoneAll})`;
  }
  if (state.rift.maxZoneAll < 166) {
    return `Next Goal: Clear Rift Zone 166 to enter the Omega Horizon (Cleared: Zone ${state.rift.maxZoneAll})`;
  }
  if (!state.transcendence?.omegaCleared) {
    return `Final Goal: Conquer Rift Zone ${BALANCE.omegaVictoryZone} — The Omega Horizon (Best: Zone ${state.rift.maxZoneAll})`;
  }
  return `Endless Omega Mode · Highest Zone: ${state.rift.maxZoneAll}`;
}

// --- Persistent DOM Caches ---
const dom = {
  autoStripBuilt: false,
  autoStripNodes: {},
  autoPerksBtn: null,
  autoPerksText: null,
  autoConvBtn: null,
  autoConvText: null,
  autoEterBtn: null,
  autoEterText: null,
  autoRelicBtn: null,
  autoRelicText: null,
  autoHarvestPill: null,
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
  gridDimBuilt: 0,
  gridCellNodes: [],
  gridSummaryBuilt: false,
  gridSummaryNodes: null,
  loadoutTipsSet: false,
  paletteBuilt: false,
  paletteNodes: {},
  incBuilt: false,
  incNodes: {},
  perksBuilt: false,
  perkNodes: {},
  challengesBuilt: false,
  challengeNodes: {},
  metaBuilt: false,
  metaNodes: {},
  eternityUpBuilt: false,
  eternityUpNodes: {},
  eternityMsBuilt: false,
  eternityMsNodes: {},
  transcendUpBuilt: false,
  transcendUpNodes: {},
  transcendMsBuilt: false,
  transcendMsNodes: {},
  statsBuilt: false,
  statValNodes: [],
  lastLogSig: '',
  lastBreakdownSig: '',
  lastAutoNebulaSynced: null,
  lastAutoPerkPctSynced: null,
  lastAutoConvergencePctSynced: null,
  lastAutoEternityPctSynced: null,
  lastSynergySig: '',
};

export function invalidateGridSynergy() {
  dom.lastSynergySig = '';
}

export function resetU1DomCaches() {
  dom.autoStripBuilt = false;
  dom.tiersBuilt = false;
  dom.focusBuilt = false;
  dom.riftCellsBuilt = false;
  dom.sectorsBuilt = false;
  dom.stancesBuilt = false;
  dom.relicsBuilt = false;
  dom.gridDimBuilt = 0;
  dom.gridSummaryBuilt = false;
  dom.paletteBuilt = false;
  dom.statsBuilt = false;
  dom.lastLogSig = '';
  dom.lastAutoNebulaSynced = null;
  dom.lastSynergySig = '';
}

function buildAutomationStripDom() {
  const host = $('auto-strip-pills');
  if (!host) return;
  host.innerHTML = '';
  dom.autoStripNodes = {};
  const autoPerks = COLLAPSE_PERKS.filter((p) => p.isAutomation);
  for (const p of autoPerks) {
    const key = p.id.replace('auto_', '');
    const shortName = p.name.replace(/^Automation:\s*/i, '');
    const btn = document.createElement('button');
    btn.className = 'auto-pill hidden';
    btn.dataset.autoToggle = key;
    btn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
    host.appendChild(btn);
    dom.autoStripNodes[p.id] = {
      key,
      shortName,
      perk: p,
      btn,
      text: btn.querySelector('.auto-pill-text'),
    };
  }
  const perksBtn = document.createElement('button');
  perksBtn.className = 'auto-pill hidden';
  perksBtn.dataset.autoToggle = 'perks';
  perksBtn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
  host.appendChild(perksBtn);
  dom.autoPerksBtn = perksBtn;
  dom.autoPerksText = perksBtn.querySelector('.auto-pill-text');

  const convBtn = document.createElement('button');
  convBtn.className = 'auto-pill hidden';
  convBtn.dataset.autoToggle = 'convergence';
  convBtn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
  host.appendChild(convBtn);
  dom.autoConvBtn = convBtn;
  dom.autoConvText = convBtn.querySelector('.auto-pill-text');

  const eterBtn = document.createElement('button');
  eterBtn.className = 'auto-pill hidden';
  eterBtn.dataset.autoToggle = 'eternity';
  eterBtn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
  host.appendChild(eterBtn);
  dom.autoEterBtn = eterBtn;
  dom.autoEterText = eterBtn.querySelector('.auto-pill-text');

  const relicBtn = document.createElement('button');
  relicBtn.className = 'auto-pill hidden';
  relicBtn.dataset.autoToggle = 'relics';
  relicBtn.innerHTML = `<span class="auto-dot"></span><span class="auto-pill-text"></span>`;
  host.appendChild(relicBtn);
  dom.autoRelicBtn = relicBtn;
  dom.autoRelicText = relicBtn.querySelector('.auto-pill-text');

  const harvestPill = document.createElement('span');
  harvestPill.className = 'auto-pill passive hidden';
  harvestPill.innerHTML = `<span class="auto-dot"></span><span>Auto-Harvest: ACTIVE</span>`;
  setTip(
    harvestPill,
    'Auto-Harvest (Eternity Milestone 1)',
    'Automatically harvests Temporal Incubators at 100% maturity while online or offline.'
  );
  host.appendChild(harvestPill);
  dom.autoHarvestPill = harvestPill;
  dom.autoStripBuilt = true;
}

export function renderAutomationStrip(state) {
  const strip = $('automation-strip');
  if (!strip) return;
  if (!dom.autoStripBuilt) buildAutomationStripDom();

  let anyVisible = false;
  for (const [perkId, refs] of Object.entries(dom.autoStripNodes)) {
    const owned = (state.collapse?.perks?.[perkId] || 0) > 0;
    refs.btn.classList.toggle('hidden', !owned);
    if (!owned) continue;
    anyVisible = true;
    const on = Boolean(state.collapse?.autoEnabled?.[refs.key]);
    refs.btn.classList.toggle('on', on);
    refs.btn.classList.toggle('off', !on);
    refs.text.textContent = `${refs.shortName}: ${on ? 'ON' : 'OFF'}`;
    setTip(
      refs.btn,
      `${refs.perk.name} (${on ? 'ON' : 'OFF'})`,
      `${refs.perk.desc} Click to toggle ${on ? 'OFF' : 'ON'}.`
    );
  }

  const hasAutoPerks = (state.convergence?.upgrades?.auto_perks || 0) > 0;
  if (dom.autoPerksBtn) {
    dom.autoPerksBtn.classList.toggle('hidden', !hasAutoPerks);
    if (hasAutoPerks) {
      anyVisible = true;
      const on = state.collapse?.autoEnabled?.perks !== false;
      const pct = state.collapse?.autoPerkMaxPct ?? 25;
      dom.autoPerksBtn.classList.toggle('on', on);
      dom.autoPerksBtn.classList.toggle('off', !on);
      dom.autoPerksText.textContent = `Auto-Perks: ${on ? 'ON' : 'OFF'}`;
      setTip(
        dom.autoPerksBtn,
        `Automation: Auto-Perks (${on ? 'ON' : 'OFF'})`,
        `Automatically buys cheapest Collapse Perks costing <= ${pct}% of your current Singularity Shards (preserving reserve Shards for Incubators). Click to toggle ${on ? 'OFF' : 'ON'}.`
      );
    }
  }

  const hasAutoConv = (state.eternity?.upgrades?.auto_convergence || 0) > 0;
  if (dom.autoConvBtn) {
    dom.autoConvBtn.classList.toggle('hidden', !hasAutoConv);
    if (hasAutoConv) {
      anyVisible = true;
      const on = state.collapse?.autoEnabled?.convergence !== false;
      const pct = state.convergence?.autoConvergenceMaxPct ?? 100;
      dom.autoConvBtn.classList.toggle('on', on);
      dom.autoConvBtn.classList.toggle('off', !on);
      dom.autoConvText.textContent = `Auto-Conv: ${on ? 'ON' : 'OFF'}`;
      setTip(
        dom.autoConvBtn,
        `Automation: Auto-Convergence (${on ? 'ON' : 'OFF'})`,
        `Automatically buys cheapest Convergence Meta-Upgrades costing <= ${pct}% of your current Chronons. Click to toggle ${on ? 'OFF' : 'ON'}.`
      );
    }
  }

  const hasAutoEter = (state.transcendence?.upgrades?.auto_eternity || 0) > 0;
  if (dom.autoEterBtn) {
    dom.autoEterBtn.classList.toggle('hidden', !hasAutoEter);
    if (hasAutoEter) {
      anyVisible = true;
      const on = state.collapse?.autoEnabled?.eternity !== false;
      const pct = state.eternity?.autoEternityMaxPct ?? 100;
      dom.autoEterBtn.classList.toggle('on', on);
      dom.autoEterBtn.classList.toggle('off', !on);
      dom.autoEterText.textContent = `Auto-Eternity: ${on ? 'ON' : 'OFF'}`;
      setTip(
        dom.autoEterBtn,
        `Automation: Auto-Eternity (${on ? 'ON' : 'OFF'})`,
        `Automatically buys cheapest Eternity Upgrades costing <= ${pct}% of your current Eternity Essence. Click to toggle ${on ? 'OFF' : 'ON'}.`
      );
    }
  }

  const hasAutoRelics = hasTranscendenceMilestone(state, 'auto_relics');
  if (dom.autoRelicBtn) {
    dom.autoRelicBtn.classList.toggle('hidden', !hasAutoRelics);
    if (hasAutoRelics) {
      anyVisible = true;
      const on = state.collapse?.autoEnabled?.relics !== false;
      dom.autoRelicBtn.classList.toggle('on', on);
      dom.autoRelicBtn.classList.toggle('off', !on);
      dom.autoRelicText.textContent = `Auto-Relics: ${on ? 'ON' : 'OFF'}`;
      setTip(
        dom.autoRelicBtn,
        `Auto-Relic Upgrades (${on ? 'ON' : 'OFF'})`,
        `Transcendence Milestone 1: Automatically purchases affordable Relic Shard upgrades every tick. Click to toggle ${on ? 'OFF' : 'ON'}.`
      );
    }
  }

  const hasAutoHarvest = hasEternityMilestone(state, 'auto_harvest');
  if (dom.autoHarvestPill) {
    dom.autoHarvestPill.classList.toggle('hidden', !hasAutoHarvest);
    if (hasAutoHarvest) anyVisible = true;
  }

  strip.classList.toggle('hidden', !anyVisible);
}

export function renderSaveBadge(lastSaveAt, lastSaveStorage, saveClash = null, notation = 'standard') {
  const el = $('save-status');
  if (!el) return;
  if (saveClash && saveClash.stored && saveClash.current) {
    el.classList.add('clash');
    el.textContent = '⚠ Save Clash';
    const d = saveClash.diff;
    const isZoneDiff = d?.key === 'maxZoneAll';
    const isConcurrent = saveClash.reason === 'concurrent_tab';
    const sVal = d
      ? isZoneDiff
        ? `Zone ${d.storedValue}`
        : `${formatNumber(d.storedValue, notation, 0)} ${d.label}`
      : `${formatNumber(saveClash.stored.value, notation, 0)} ${saveClash.stored.label}`;
    const cVal = d
      ? isZoneDiff
        ? `Zone ${d.currentValue}`
        : `${formatNumber(d.currentValue, notation, 0)} ${d.label}`
      : `${formatNumber(saveClash.current.value, notation, 0)} ${saveClash.current.label}`;
    const revNote = isConcurrent ? ` (Rev #${saveClash.storedSeq} vs #${saveClash.localSeq})` : '';
    const summary = isConcurrent
      ? `Another tab saved a newer revision${revNote}. Stored: ${sVal} vs This Tab: ${cVal}. Autosave paused — click to resolve.`
      : `Stored: ${sVal} vs This Tab: ${cVal}. Autosave paused — click to resolve.`;
    el.title = summary;
    setTip(
      el,
      isConcurrent ? 'Save Clash — Another Tab Saved' : 'Save Clash Detected — Autosave Paused',
      isConcurrent
        ? `Another tab saved a newer revision${revNote}. Autosaving is paused here to prevent overwriting its changes (even if currencies look identical). Click to reload or force-overwrite.`
        : 'Another tab has more progress stored in your browser. Autosaving is paused here to protect that progress. Click this badge to reload the stored save or force-overwrite it.',
      isConcurrent
        ? `Stored Rev #${saveClash.storedSeq} (${sVal}) · This Tab Rev #${saveClash.localSeq} (${cVal})`
        : `Deciding Metric — Stored: ${sVal} · This Tab: ${cVal}`
    );
    return;
  }
  el.classList.remove('clash');
  const secAgo = Math.floor((Date.now() - lastSaveAt) / 1000);
  const target = lastSaveStorage === 'cookie' ? 'Cookies' : 'Local';
  el.textContent = `Saved (${target}) · ${secAgo}s ago`;
  el.title = `Autosaves to browser ${target === 'Cookies' ? 'cookies' : 'localStorage'} every 10s`;
  setTip(
    el,
    'Autosave Active',
    `Your game automatically saves to browser ${target === 'Cookies' ? 'cookies' : 'localStorage'} every 10 seconds (with multi-tab clash protection).`,
    `Last saved ${secAgo}s ago`
  );
}

export function renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash = null }) {
  const u2Badge = $('hdr-u2-badge');
  if (u2Badge) u2Badge.classList.add('hidden');
  for (const id of ['hdr-u2-dust-pill', 'hdr-u2-void-pill', 'hdr-u2-prism-pill', 'hdr-u2-pearl-pill']) {
    const el = $(id);
    if (el) el.classList.add('hidden');
  }
  const mults = computeMultipliers(state);
  const aetherRate = getTierProduction(state, 0, mults) * (state.overdrive.active ? BALANCE.overdriveMult : 1);

  $('hdr-aether').textContent = fmt(state, state.aether);
  $('hdr-aether-rate').textContent = `+${fmt(state, aetherRate)}/s`;

  const goalEl = $('goal-banner-text');
  if (goalEl) goalEl.textContent = getNextGoalText(state);

  const PHASE_LABELS = [
    'Phase I · The Ignition',
    'Phase II · Resonance Circuit',
    'Phase III · Singularity Collapse',
    'Phase IV · Temporal Convergence',
    'Phase V · Astral Sanctum',
    'Phase VI · Eternity Horizon',
    'Phase VII · The Singularity Spire',
    'Phase VIII · Cosmic Transcendence',
    'Phase IX · Parallel Timeline III',
    'Phase X · Omega Horizon',
  ];
  const phaseNum = getCurrentPhase(state);
  $('phase-label').textContent = PHASE_LABELS[Math.max(0, Math.min(PHASE_LABELS.length - 1, phaseNum - 1))];

  const verEl = $('game-version');
  if (verEl && verEl.textContent !== `v${GAME_VERSION}`) {
    verEl.textContent = `v${GAME_VERSION}`;
  }

  const transCount = state.transcendence?.count || 0;

  $('hdr-zone-pill').classList.toggle('hidden', !state.milestones.riftUnlocked);
  if (state.milestones.riftUnlocked) {
    $('hdr-zone').textContent = `Z${state.rift.zone} · ${state.rift.cell}/${BALANCE.cellsPerZone}`;
    $('hdr-relics').textContent = `${fmt(state, state.rift.relicShards, 0)} Relics`;
  }

  const showShards = state.milestones.collapseUnlocked || state.collapse.count > 0 || state.convergence.count > 0 || state.eternity.count > 0 || transCount > 0;
  $('hdr-shards-pill').classList.toggle('hidden', !showShards);
  if (showShards) {
    $('hdr-shards').textContent = fmt(state, state.collapse.shards, 0);
    const next = getCollapseReward(state, mults);
    $('hdr-shards-next').textContent = next > 0 ? `+${fmt(state, next, 0)} on Collapse` : `Clear Zone ${BALANCE.collapseUnlockZone}`;
  }

  const showChronons = state.milestones.convergenceUnlocked || state.convergence.count > 0 || state.eternity.count > 0 || transCount > 0;
  $('hdr-chronons-pill').classList.toggle('hidden', !showChronons);
  if (showChronons) {
    $('hdr-chronons').textContent = fmt(state, state.convergence.chronons, 0);
    const nextC = getConvergenceReward(state, mults);
    $('hdr-chronons-next').textContent = nextC > 0 ? `+${fmt(state, nextC, 0)} on Converge` : `Clear Z${BALANCE.convergenceUnlockZone}`;
  }

  const showEternity = state.milestones.eternityUnlocked || state.eternity.count > 0 || transCount > 0;
  $('hdr-eternity-pill').classList.toggle('hidden', !showEternity);
  if (showEternity) {
    $('hdr-eternity').textContent = fmt(state, state.eternity.essence, 0);
    const nextE = getEternityReward(state, mults);
    $('hdr-eternity-next').textContent = nextE > 0 ? `+${fmt(state, nextE, 0)} on Eternity` : `Clear Z${BALANCE.eternityUnlockZone}`;
  }

  const showCores = state.milestones.transcendenceUnlocked || transCount > 0;
  $('hdr-cores-pill').classList.toggle('hidden', !showCores);
  if (showCores) {
    $('hdr-cores').textContent = fmt(state, state.transcendence?.cores || 0, 0);
    const nextT = getTranscendenceReward(state, mults);
    $('hdr-cores-next').textContent = nextT > 0 ? `+${fmt(state, nextT, 0)} on Transcend` : `Clear Z${BALANCE.transcendenceUnlockZone}`;
  }

  const odBtn = $('btn-overdrive');
  odBtn.disabled = false;
  const odLocked =
    state.challenges.active === 'shattered_time' || state.challenges.active === 'void_eclipse';
  const odUnavailable = odLocked || (!state.overdrive.active && state.overdrive.bankSeconds < 1);
  odBtn.classList.toggle('active', state.overdrive.active && !odLocked);
  odBtn.classList.toggle('unavailable', odUnavailable);
  $('od-label').textContent = odLocked
    ? 'Overdrive: LOCKED'
    : state.overdrive.active
    ? `OVERDRIVE ${BALANCE.overdriveMult}× (${Math.ceil(state.overdrive.bankSeconds)}s)`
    : `Overdrive: ${Math.floor(state.overdrive.bankSeconds)}s / ${mults.overdriveCap}s`;
  setTip(
    odBtn,
    'Temporal Overdrive (Hotkey: O)',
    odLocked
      ? 'Overdrive is disabled by your active Rift Challenge.'
      : 'Spend stored Overdrive seconds to accelerate Forge production, Focus training, and Rift combat by 3.5×. Charges passively (+' +
          mults.overdriveGenPerSec.toFixed(2) +
          's/s) and stores an extra 5% of offline time.',
    `Bank: ${Math.floor(state.overdrive.bankSeconds)}s / ${mults.overdriveCap}s`
  );

  const chBanner = $('challenge-banner');
  if (state.challenges.active) {
    const ch = CHALLENGES.find((c) => c.id === state.challenges.active);
    chBanner.classList.remove('hidden');
    $('challenge-banner-text').textContent = `Active Challenge: ${ch.name} — Goal: Clear Zone ${ch.goalZone} (Current Best: ${state.rift.maxZoneRun})`;
  } else {
    chBanner.classList.add('hidden');
  }

  renderSaveBadge(lastSaveAt, lastSaveStorage, saveClash, state.settings.notation || 'standard');
}

export function renderTabs(state, activeTab, { riftSubTab = 'expeditions', prestigeSubTab = 'collapse' } = {}) {
  const transCount = state.transcendence?.count || 0;
  const showInc = state.milestones.incubatorsUnlocked || state.convergence.count > 0 || state.eternity.count > 0 || transCount > 0;
  const anyRipe = showInc && INCUBATORS.some((inc) => isIncubatorUnlocked(state, inc) && getIncubatorMaturity(state, inc) >= 1.0);

  $('tab-btn-rift').classList.toggle('hidden', !state.milestones.riftUnlocked);
  $('tab-btn-rift').classList.toggle('pulse', anyRipe && activeTab !== 'rift');

  const riftSubWrap = $('rift-subtabs');
  if (riftSubWrap) {
    riftSubWrap.classList.toggle('hidden', !showInc);
    $('subtab-rift-incubators').classList.toggle('hidden', !showInc);
    $('subtab-rift-incubators').classList.toggle('pulse', anyRipe && !(activeTab === 'rift' && riftSubTab === 'incubators'));
    const sentTab = $('subtab-rift-sentinel');
    if (sentTab) sentTab.classList.add('hidden');
  }

  for (const u2Sub of ['u2_void', 'u2_fracture', 'u2_reckoning']) {
    const el = $(`subtab-prestige-${u2Sub}`);
    if (el) el.classList.add('hidden');
  }

  $('tab-btn-grid').classList.toggle('hidden', !state.milestones.gridUnlocked);

  const showCollapse = state.milestones.collapseUnlocked || state.collapse.count > 0 || state.convergence.count > 0 || state.eternity.count > 0 || transCount > 0;
  const showConv = state.milestones.convergenceUnlocked || state.convergence.count > 0 || state.eternity.count > 0 || transCount > 0 || state.rift.maxZoneAll >= 22;
  const showEter = state.milestones.eternityUnlocked || state.eternity.count > 0 || transCount > 0 || state.rift.maxZoneAll >= 60;
  const showTrans = state.milestones.transcendenceUnlocked || transCount > 0 || state.eternity?.spireCleared || state.rift.maxZoneAll >= 92;

  const readyCollapse = showCollapse && canCollapse(state);
  const readyConv = showConv && canConverge(state);
  const readyEter = showEter && canEternity(state);
  const readyTrans = showTrans && canTranscend(state);

  const showPrestige = showCollapse || showConv || showEter || showTrans;
  $('tab-btn-prestige').classList.toggle('hidden', !showPrestige);
  $('tab-btn-prestige').classList.toggle('pulse', (readyCollapse || readyConv || readyEter || readyTrans) && activeTab !== 'prestige');

  $('subtab-prestige-collapse').classList.toggle('hidden', !showCollapse);
  $('subtab-prestige-collapse').classList.toggle('pulse', readyCollapse && !(activeTab === 'prestige' && prestigeSubTab === 'collapse'));

  $('subtab-prestige-convergence').classList.toggle('hidden', !showConv);
  $('subtab-prestige-convergence').classList.toggle('pulse', readyConv && !(activeTab === 'prestige' && prestigeSubTab === 'convergence'));

  $('subtab-prestige-eternity').classList.toggle('hidden', !showEter);
  $('subtab-prestige-eternity').classList.toggle('pulse', readyEter && !(activeTab === 'prestige' && prestigeSubTab === 'eternity'));

  $('subtab-prestige-transcendence').classList.toggle('hidden', !showTrans);
  $('subtab-prestige-transcendence').classList.toggle('pulse', readyTrans && !(activeTab === 'prestige' && prestigeSubTab === 'transcendence'));
}

function buildForgeDom() {
  const host = $('tiers-list');
  host.innerHTML = '';
  dom.tierNodes = FORGE_TIERS.map((tier) => {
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
        <div class="tier-milestone-bar">
          <div class="tier-milestone-fill"></div>
        </div>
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
  dom.tiersBuilt = true;
}

export function renderForge(state) {
  if (!dom.tiersBuilt) buildForgeDom();

  const mults = computeMultipliers(state);
  $('gather-amount').textContent = `+${fmt(state, getClickAether(state, mults))} Aether`;
  setTip(
    $('btn-gather'),
    'Condense Aether (Hotkey: Space)',
    'Manually gather raw Aether. Scales with your Forge Output and Spark Emitter production so manual clicks stay useful early on.'
  );

  // Sync buy mode active chip
  for (const el of $('buy-mode-group').querySelectorAll('[data-buy]')) {
    el.classList.toggle('active', el.dataset.buy === state.settings.buyMode);
  }

  const mode = state.settings.buyMode;
  let lockedTiersShown = 0;
  let anyTierAffordable = false;
  FORGE_TIERS.forEach((tier, i) => {
    const refs = dom.tierNodes[i];
    const unlocked = isTierUnlocked(state, tier.id);
    const entry = state.tiers[tier.id];

    refs.row.classList.toggle('locked', !unlocked);

    if (!unlocked) {
      if (lockedTiersShown >= 2) {
        refs.row.classList.add('hidden');
        return;
      }
      lockedTiersShown++;
      refs.row.classList.remove('hidden');
      refs.counts.textContent = '';
      refs.desc.textContent = `Clear Rift Zone ${tier.unlockZone} & ${fmt(state, tier.unlockAether * 0.5)} Aether`;
      refs.prod.textContent = '';
      refs.barWrap.classList.add('hidden');
      refs.btn.disabled = true;
      refs.btn.textContent = 'Locked';
      setTip(
        refs.row,
        `${tier.name} (${tier.short}) — Locked`,
        tier.desc,
        `Clear Rift Zone ${tier.unlockZone} & gather ${fmt(state, tier.unlockAether * 0.5)} Aether in a single run.`
      );
      return;
    }

    refs.row.classList.remove('hidden');

    refs.barWrap.classList.remove('hidden');
    const prod = getTierProduction(state, tier.id, mults);
    const targetName = tier.id === 0 ? 'Aether/s' : `${FORGE_TIERS[tier.id - 1].short}/s`;
    const milestones = Math.floor(entry.bought / tier.milestoneStep);
    const progressInStep = entry.bought % tier.milestoneStep;
    const pct = (progressInStep / tier.milestoneStep) * 100;
    const milestoneBonus =
      milestones <= 10
        ? Math.pow(tier.milestoneMult, milestones)
        : Math.pow(tier.milestoneMult, 10) * Math.pow(1 + (milestones - 10) * 0.5, 2);

    refs.counts.textContent = `×${fmt(state, entry.amount, 1)} (${entry.bought} bought · ${fmt(state, milestoneBonus, 1)}×)`;
    refs.desc.textContent = `${tier.desc} `;
    refs.prod.textContent = `+${fmt(state, prod)} ${targetName}`;
    refs.barFill.style.width = `${pct}%`;

    let affordable = false;
    let label = '';
    if (mode === 'max') {
      const maxInfo = getMaxAffordableTier(state, tier.id, mults);
      affordable = maxInfo.count > 0;
      label =
        maxInfo.count > 0
          ? `Buy Max (+${maxInfo.count}) · ${fmt(state, maxInfo.totalSpent)}`
          : `Buy Max (${fmt(state, maxInfo.nextSingle)})`;
    } else {
      const n = Number(mode) || 1;
      const cost = getTierBulkCost(state, tier.id, n, mults);
      affordable = state.aether >= cost;
      label = `Buy ×${n} (${fmt(state, cost)})`;
    }

    if (state.aether >= getTierCost(state, tier.id, mults)) anyTierAffordable = true;

    refs.btn.disabled = !affordable;
    refs.btn.textContent = label;

    setTip(
      refs.row,
      `${tier.name} (${tier.short})`,
      `${tier.desc} Every ${tier.milestoneStep} purchased multiplies this tier's output by ${tier.milestoneMult}× (${progressInStep}/${tier.milestoneStep} to next milestone).`,
      `Base Prod: ${tier.baseProd}/s · Cost Scale: ${tier.costScale}× · Current Output: +${fmt(state, prod)} ${targetName}`
    );
  });

  const buyAllBtn = $('btn-buy-all');
  if (buyAllBtn) buyAllBtn.disabled = !anyTierAffordable;
}

function buildFocusDom() {
  const host = $('focus-list');
  host.innerHTML = '';
  dom.focusNodes = {};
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
      <div class="focus-bar-track">
        <div class="focus-bar-fill" style="background:${ch.color}"></div>
      </div>
      <div class="focus-row-foot">
        <span class="focus-eff"></span>
        <span class="focus-pct">0%</span>
      </div>
    `;
    host.appendChild(row);
    const btns = row.querySelectorAll('button');
    dom.focusNodes[ch.id] = {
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
  dom.focusBuilt = true;
}

export function renderFocus(state) {
  const unlocked = state.milestones.focusUnlocked;
  $('focus-locked').classList.toggle('hidden', unlocked);
  $('focus-list').classList.toggle('hidden', !unlocked);
  $('focus-controls').classList.toggle('hidden', !unlocked);
  if (!unlocked) {
    const reqText = `${fmt(state, BALANCE.focusUnlockAether, 0)} Aether`;
    $('focus-subtitle').textContent = `Unlocks at ${reqText}. Allocate Focus to continuously train multipliers.`;
    const reqEl = $('focus-locked-req');
    if (reqEl) reqEl.textContent = reqText;
    return;
  }

  if (!dom.focusBuilt) buildFocusDom();

  const maxFocus = getMaxFocus(state);
  const free = getUnassignedFocus(state);
  const mults = computeMultipliers(state);
  const isLocked =
    state.challenges.active === 'silent_forge' ||
    state.challenges.active === 'singularity_debt' ||
    state.challenges.active === 'omega_gauntlet';

  $('focus-subtitle').textContent = isLocked
    ? 'LOCKED by active Challenge!'
    : `Focus Speed: ${fmt(state, mults.focusSpeedMult)}× · Echo Memory gives ${4 + (state.collapse.perks.echo_imprint || 0) * 2}× catch-up.`;
  $('focus-pool-label').textContent = `Free: ${free} / ${maxFocus}`;
  const allocTotal = maxFocus - free;
  $('btn-focus-balance').disabled = isLocked || maxFocus <= 0;
  $('btn-focus-clear').disabled = allocTotal <= 0;

  const imprintBonus = 4 + (state.collapse.perks.echo_imprint || 0) * 2;
  const odAllowed =
    state.challenges.active !== 'shattered_time' && state.challenges.active !== 'void_eclipse';
  const odMult =
    odAllowed && state.overdrive.active && state.overdrive.bankSeconds > 0
      ? BALANCE.overdriveMult
      : 1;

  for (const ch of FOCUS_CHANNELS) {
    const refs = dom.focusNodes[ch.id];
    const lvl = state.focus.levels[ch.id] || 0;
    const best = state.focus.bestLevels[ch.id] || 0;
    const alloc = state.focus.allocated[ch.id] || 0;
    const prog = state.focus.progress[ch.id] || 0;
    const needed = getFocusChannelCost(ch, lvl);
    const pct = Math.min(100, (prog / needed) * 100);
    const eff = ch.effectPerLevel(lvl);
    const echoActive = lvl < best;
    const echoMult = echoActive ? imprintBonus : 1;
    const rate = alloc * mults.focusSpeedMult * echoMult * odMult;
    const remaining = Math.max(0, needed - prog);

    let etaLabel;
    if (isLocked) {
      etaLabel = 'Locked';
    } else if (alloc <= 0 || rate <= 0) {
      etaLabel = 'Paused';
    } else {
      const etaSec = remaining / rate;
      etaLabel = etaSec < 1 ? '<1s' : `ETA ${formatDuration(Math.ceil(etaSec))}`;
    }

    refs.lvl.textContent = ` Lv.${lvl}`;
    refs.echo.classList.toggle('hidden', !echoActive);
    if (echoActive) refs.echo.textContent = `Echo → Lv.${best}`;

    refs.allocVal.textContent = String(alloc);
    refs.btnSub5.disabled = alloc <= 0;
    refs.btnSub1.disabled = alloc <= 0;
    refs.btnAdd1.disabled = free <= 0 || isLocked;
    refs.btnAdd5.disabled = free <= 0 || isLocked;

    refs.fill.style.width = `${pct.toFixed(1)}%`;
    refs.eff.textContent = ch.formatEffect(eff);
    refs.pct.textContent = `${pct.toFixed(0)}% · ${etaLabel}`;

    setTip(
      refs.row,
      `${ch.name} (Lv.${lvl})`,
      `${ch.desc} Allocating more Focus fills the bar faster. Highest level ever reached (Lv.${best}) leaves an Echo Imprint for faster post-Collapse recovery.`,
      `Progress: ${fmt(state, prog, 0)} / ${fmt(state, needed, 0)} (${etaLabel}) · Effect: ${ch.formatEffect(eff)}`
    );
  }
}

function buildRiftDom() {
  if (!dom.riftCellsBuilt) {
    const host = $('rift-cells');
    host.innerHTML = '';
    host.style.gridTemplateColumns = `repeat(${BALANCE.cellsPerZone}, 1fr)`;
    dom.riftCellNodes = [];
    for (let c = 1; c <= BALANCE.cellsPerZone; c++) {
      const el = document.createElement('div');
      el.className = 'zone-cell' + (c === BALANCE.cellsPerZone ? ' boss' : '');
      el.textContent = c === BALANCE.cellsPerZone ? '★' : '';
      host.appendChild(el);
      dom.riftCellNodes.push(el);
    }
    dom.riftCellsBuilt = true;
  }

  if (!dom.sectorsBuilt) {
    const host = $('sector-grid');
    host.innerHTML = '';
    dom.sectorNodes = {};
    for (const sec of RIFT_SECTORS) {
      const btn = document.createElement('button');
      btn.className = 'stance-btn';
      btn.dataset.sector = sec.id;
      btn.textContent = sec.name;
      setTip(
        btn,
        `Rift Sector: ${sec.name}`,
        sec.desc,
        `Enemies: ${sec.hpMult}× HP / ${sec.atkMult}× ATK · Loot: ${sec.lootMult}× · Zone Skip: +${sec.zoneSkip} · Overdrive: ${sec.odMult}×`
      );
      host.appendChild(btn);
      dom.sectorNodes[sec.id] = btn;
    }
    dom.sectorsBuilt = true;
  }

  if (!dom.stancesBuilt) {
    const host = $('stance-grid');
    host.innerHTML = '';
    dom.stanceNodes = {};
    for (const st of RIFT_STANCES) {
      const btn = document.createElement('button');
      btn.className = 'stance-btn';
      btn.dataset.stance = st.id;
      btn.textContent = st.name;
      setTip(
        btn,
        `Squad Stance: ${st.name}`,
        st.desc,
        `ATK: ${st.atkMult}× · DEF/HP: ${st.defMult}× · Loot: ${st.lootMult}×`
      );
      host.appendChild(btn);
      dom.stanceNodes[st.id] = btn;
    }
    dom.stancesBuilt = true;
  }

  if (!dom.relicsBuilt) {
    const host = $('relic-list');
    host.innerHTML = '';
    dom.relicNodes = {};
    const items = [
      { id: 'forge', name: 'Relic Resonator' },
      { id: 'combat', name: 'Aether Plating' },
      { id: 'focus', name: 'Neural Conduit' },
    ];
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${item.name} <span class="muted relic-lvl">Lv.0</span></h4>
          <p class="muted relic-desc"></p>
        </div>
        <div class="upgrade-actions">
          <button class="btn-relic-up" data-relic="${item.id}"></button>
          <button class="btn-max-sm" data-relic-max="${item.id}">Max</button>
        </div>
      `;
      host.appendChild(row);
      dom.relicNodes[item.id] = {
        row,
        lvl: row.querySelector('.relic-lvl'),
        desc: row.querySelector('.relic-desc'),
        btn: row.querySelector('[data-relic]'),
        btnMax: row.querySelector('[data-relic-max]'),
      };
    }
    dom.relicsBuilt = true;
  }
}

export function renderRift(state) {
  buildRiftDom();
  const u2Extras = $('u2-rift-extras');
  if (u2Extras) u2Extras.classList.add('hidden');
  const u2Mods = $('u2-modulators-card');
  if (u2Mods) u2Mods.classList.add('hidden');
  const u2BossRow = $('u2-boss-archetype-row');
  if (u2BossRow) u2BossRow.classList.add('hidden');
  const u2ExpAura = $('u2-expedition-aura-section');
  if (u2ExpAura) u2ExpAura.classList.add('hidden');
  $('u3-expedition-warden-section')?.classList.add('hidden');

  const mults = computeMultipliers(state);
  const cStats = getConstructStats(state, mults);
  const eStats = getEnemyStats(state);

  $('rift-zone-title').textContent = `Rift Zone ${state.rift.zone} (Cell ${state.rift.cell}/${BALANCE.cellsPerZone})`;
  $('rift-max-zone').textContent = `Best Zone: ${state.rift.maxZoneRun} (Ever: ${state.rift.maxZoneAll})`;

  for (let c = 1; c <= BALANCE.cellsPerZone; c++) {
    const cellEl = dom.riftCellNodes[c - 1];
    cellEl.classList.toggle('cleared', c < state.rift.cell);
    cellEl.classList.toggle('current', c === state.rift.cell);
  }

  $('rift-construct-count').textContent = String(state.rift.constructs);
  $('rift-construct-atk').textContent = `${fmt(state, cStats.attack)} ATK · ${mults.attackSpeed.toFixed(2)}/s`;
  const cPct = cStats.maxHp > 0 ? Math.max(0, Math.min(100, (state.rift.constructHp / cStats.maxHp) * 100)) : 0;
  $('rift-construct-hp-bar').style.width = `${cPct}%`;
  $('rift-construct-hp-text').textContent = `${fmt(state, state.rift.constructHp)} / ${fmt(state, cStats.maxHp)} HP`;

  const hazard = mults.grid?.hazard;
  const HAZARD_UI = {
    solar_flare: {
      cls: 'hazard-solar',
      short: 'Solar Flare',
      banner: '⚠ Spatial Boss Hazard: Solar Flare (+3 Ambient Grid Heat)',
      tipTitle: 'Spatial Boss Hazard: Solar Flare',
      tipBody:
        'Adds +3 ambient Heat to your Resonance Circuit Grid for this entire Zone! Counter it with Cryo Chronometers, Temporal Cryo-Nexuses, or Zero-Point Cryo to stay Stable, or lean into the Overheat bonus (+20% Forge & Combat per excess Heat) and Thermal Tempering.',
      tipFormula: 'Active every 15n+5 Zones (Z5, Z20, Z35, ...) · Ambient Heat: +3',
    },
    cryo_lock: {
      cls: 'hazard-cryo',
      short: 'Cryo Lock',
      banner: '❄ Spatial Boss Hazard: Cryo Lock (-3 Heat · Bottom Grid Row Frozen unless Coolant-adjacent)',
      tipTitle: 'Spatial Boss Hazard: Cryo Lock',
      tipBody:
        'Reduces ambient Grid Heat by -3, but freezes every node on the bottom row of your Resonance Circuit unless it is orthogonally adjacent to a Coolant node (Cryo Chronometer, Temporal Cryo-Nexus, or Zero-Point Cryo). Place Coolants above the bottom row to thaw!',
      tipFormula: 'Active every 15n+10 Zones (Z10, Z25, Z40, ...) · Ambient Heat: -3 · Bottom Row Frozen',
    },
    phase_storm: {
      cls: 'hazard-storm',
      short: 'Phase Storm',
      banner: '✦ Spatial Boss Hazard: Phase Storm (Zone Flux Surge doubled to +90%!)',
      tipTitle: 'Spatial Boss Hazard: Phase Storm',
      tipBody:
        'Supercharges the active Zone Flux Anomaly on your Resonance Circuit Grid from +40% up to +90%! Place your highest-impact nodes (or Amplifiers & Mirrors) on the glowing Flux cells to skyrocket output.',
      tipFormula: 'Active every 15n Zones (Z15, Z30, Z45, ...) · Zone Flux Boost: +90%',
    },
  };
  const hInfo = hazard && hazard.id !== 'none' ? HAZARD_UI[hazard.id] : null;
  const hBanner = $('rift-hazard-banner');
  if (hBanner) {
    if (hInfo) {
      hBanner.className = `rift-hazard-banner ${hInfo.cls}`;
      if (hBanner.textContent !== hInfo.banner) hBanner.textContent = hInfo.banner;
      setTip(hBanner, hInfo.tipTitle, hInfo.tipBody, hInfo.tipFormula);
    } else {
      hBanner.className = 'rift-hazard-banner slot-empty';
      if (hBanner.textContent !== '\u00A0') hBanner.textContent = '\u00A0';
    }
  }

  $('rift-enemy-name').textContent = eStats.isBoss
    ? hInfo
      ? `★ Zone ${state.rift.zone} Boss · ${hInfo.short}`
      : `★ Zone ${state.rift.zone} Boss`
    : `Rift Sentinel #${state.rift.cell}`;
  $('rift-enemy-atk').textContent = `${fmt(state, eStats.attack)} ATK`;
  const ePct = state.rift.enemyMaxHp > 0 ? Math.max(0, Math.min(100, (state.rift.enemyHp / state.rift.enemyMaxHp) * 100)) : 0;
  $('rift-enemy-hp-bar').style.width = `${ePct}%`;
  $('rift-enemy-hp-text').textContent = `${fmt(state, state.rift.enemyHp)} / ${fmt(state, state.rift.enemyMaxHp)} HP`;

  setTip(
    $('rift-construct-card'),
    'Construct Squad Combat Stats',
    'Click to open the full live step-by-step Rift Combat Breakdown (ATK, HP, and Attack Speed multipliers).'
  );
  setTip(
    $('rift-enemy-card'),
    eStats.isBoss ? `Zone ${state.rift.zone} Boss Stats` : `Rift Sentinel #${state.rift.cell} Stats`,
    'Click to open the full live step-by-step Rift Combat Breakdown (Enemy scaling, Zone Walls, Sector, and Relic Shard drop multipliers).'
  );

  $('rift-status-badge').textContent =
    state.rift.constructs === 0
      ? 'DEPLOY'
      : state.rift.respawnTimer > 0
      ? `REFORM ${state.rift.respawnTimer.toFixed(1)}s`
      : 'ENGAGED';

  const curSector = state.rift.sector || 'core';
  const pendingSector = state.rift.pendingSector || null;
  for (const sec of RIFT_SECTORS) {
    const btn = dom.sectorNodes[sec.id];
    const isActive = sec.id === curSector;
    const isQueued = Boolean(pendingSector && pendingSector === sec.id && !isActive);
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('queued', isQueued);
    const label = isQueued ? `${sec.name} (Next)` : sec.name;
    if (btn.textContent !== label) btn.textContent = label;
    setTip(
      btn,
      `Rift Sector: ${sec.name}${isQueued ? ' (Queued)' : ''}`,
      isQueued
        ? `Queued: activates on next Zone clear or squad respawn. ${sec.desc}`
        : sec.id === 'nebula'
          ? `${sec.desc} Switches immediately (refreshes current enemy).`
          : sec.desc,
      `Enemies: ${sec.hpMult}× HP / ${sec.atkMult}× ATK · Loot: ${sec.lootMult}× · Zone Skip: +${sec.zoneSkip} · Overdrive: ${sec.odMult}×`
    );
  }

  const autoNebZone = state.rift.autoNebulaZone || 0;
  const autoNebInput = $('input-auto-nebula');
  if (autoNebInput && autoNebZone !== dom.lastAutoNebulaSynced) {
    dom.lastAutoNebulaSynced = autoNebZone;
    if (document.activeElement !== autoNebInput) {
      autoNebInput.value = autoNebZone > 0 ? String(autoNebZone) : '';
    }
  }
  const autoNebStatus = $('auto-nebula-status');
  if (autoNebStatus) {
    autoNebStatus.textContent = autoNebZone > 0 ? `Active: Z${autoNebZone}` : 'Off';
    autoNebStatus.className = `badge ${autoNebZone > 0 ? '' : 'amber'}`;
  }
  const autoNebClear = $('btn-auto-nebula-clear');
  if (autoNebClear) autoNebClear.disabled = autoNebZone <= 0;
  setTip(
    $('auto-nebula-row'),
    'Auto-Nebula Target Zone',
    'Automatically switches to Relic Nebula upon reaching this Zone (persists across prestiges). Manual switches to Relic Nebula apply immediately and refresh the current enemy.',
    autoNebZone > 0 ? `Currently set to Zone ${autoNebZone}` : 'Currently Off (enter a Zone number and click Set)'
  );
  for (const st of RIFT_STANCES) {
    dom.stanceNodes[st.id].classList.toggle('active', st.id === state.rift.stance);
  }

  const cCost = getConstructCost(state);
  $('construct-cost').textContent = fmt(state, cCost);
  $('btn-build-construct').disabled = state.aether < cCost;
  $('btn-build-construct-max').disabled = state.aether < cCost;

  const curN = state.rift.constructs || 0;
  const synPer = BALANCE.constructSynergyPerUnit;
  const curFactor = curN * (1 + synPer * curN);
  const next1Factor = (curN + 1) * (1 + synPer * (curN + 1));
  const curStanceObj = RIFT_STANCES.find((s) => s.id === state.rift.stance) || RIFT_STANCES[0];
  const perFactorAtk = curFactor > 0 ? cStats.attack / curFactor : BALANCE.constructBaseAtk * mults.combatMult * curStanceObj.atkMult * (mults.piercerDmgMult || 1);
  const perFactorHp = curFactor > 0 ? cStats.maxHp / curFactor : BALANCE.constructBaseHp * mults.combatMult * curStanceObj.defMult * (mults.grid.thermalHpMult || 1);
  const pct1 = curFactor > 0 ? ((next1Factor / curFactor - 1) * 100).toFixed(1) : '∞';
  const synPctLbl = Math.round(synPer * 100);
  const deployDesc = `Deploys +1 Construct to your Rift squad. Squad power scales super-linearly via n × (1 + ${synPer} × n) — each new unit adds base ATK/HP AND boosts all existing Constructs by +${synPctLbl}%!`;
  const deploy1Formula = `Squad: ${curN} → ${curN + 1} · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFactorAtk * next1Factor)} (+${pct1}%) · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFactorHp * next1Factor)} (+${pct1}%) · Cost: ${fmt(state, cCost)} Aether`;
  setTip($('btn-build-construct'), 'Deploy Construct (+1)', deployDesc, deploy1Formula);

  let maxK = 0;
  let maxCostTotal = 0;
  let remA = state.aether;
  let simCost = cCost;
  while (maxK < 200 && remA >= simCost && Number.isFinite(simCost) && simCost > 0) {
    remA -= simCost;
    maxCostTotal += simCost;
    maxK++;
    simCost *= BALANCE.constructCostScale;
  }
  const nxtMaxFactor = (curN + maxK) * (1 + synPer * (curN + maxK));
  const deployMaxFormula =
    maxK > 0
      ? `Squad: ${curN} → ${curN + maxK} (+${maxK}) · ATK: ${fmt(state, cStats.attack)} → ${fmt(state, perFactorAtk * nxtMaxFactor)} · HP: ${fmt(state, cStats.maxHp)} → ${fmt(state, perFactorHp * nxtMaxFactor)} · Total: ${fmt(state, maxCostTotal)} Aether`
      : `Need ${fmt(state, cCost)} Aether for next Construct (Have: ${fmt(state, state.aether)})`;
  setTip($('btn-build-construct-max'), 'Deploy Max Constructs', deployDesc, deployMaxFormula);
  setTip($('btn-build-construct').closest('.construct-actions'), 'Deploy Constructs', deployDesc, deploy1Formula);

  $('relic-shard-count').textContent = `${fmt(state, state.rift.relicShards, 0)} Shards`;
  const relicData = [
    {
      id: 'forge',
      lvl: state.rift.relicForgeLvl,
      desc: `+55% Forge Output per level (Current: ${(1 + state.rift.relicForgeLvl * 0.55).toFixed(2)}×)`,
      tip: 'Run-long upgrade spent with Relic Shards. Multiplies all Aether Conduit output.',
    },
    {
      id: 'combat',
      lvl: state.rift.relicCombatLvl,
      desc: `+65% Construct Attack & HP per level (Current: ${(1 + state.rift.relicCombatLvl * 0.65).toFixed(2)}×)`,
      tip: 'Run-long upgrade spent with Relic Shards. Multiplies Construct Attack and Max HP.',
    },
    {
      id: 'focus',
      lvl: state.rift.relicFocusLvl,
      desc: `+2 Max Focus & +15% Focus Speed per level (Current: +${state.rift.relicFocusLvl * 2} Focus)`,
      tip: 'Run-long upgrade spent with Relic Shards. Expands your Focus Pool and speeds up all 4 channels.',
    },
  ];
  let anyRelicAffordable = false;
  for (const r of relicData) {
    const refs = dom.relicNodes[r.id];
    const cost = getRelicUpgradeCost(r.lvl);
    const maxInfo = calcMaxAffordable(state.rift.relicShards, r.lvl, Infinity, getRelicUpgradeCost);
    if (maxInfo.count > 0) anyRelicAffordable = true;
    refs.lvl.textContent = `Lv.${r.lvl}`;
    refs.desc.textContent = r.desc;
    refs.btn.disabled = state.rift.relicShards < cost;
    refs.btn.textContent = `${fmt(state, cost, 0)} Shards`;
    refs.btnMax.disabled = maxInfo.count <= 0;
    refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
    setTip(
      refs.row,
      refs.row.querySelector('h4').textContent,
      r.tip,
      `Next Cost: ${fmt(state, cost, 0)} Relic Shards${maxInfo.count > 0 ? ` · Max Affordable: +${maxInfo.count} (${fmt(state, maxInfo.totalCost, 0)} Shards)` : ''}`
    );
  }
  const relicBuyAllBtn = $('btn-relic-buy-all');
  if (relicBuyAllBtn) {
    relicBuyAllBtn.disabled = !anyRelicAffordable;
    setTip(
      relicBuyAllBtn,
      'Buy All Max Relic Upgrades',
      'Repeatedly purchases the cheapest affordable Relic Enhancement across Forge, Combat, and Focus until out of Shards.'
    );
  }
}

function buildGridDom(dim) {
  dom.gridCellNodes = buildResonanceGridBoard($('resonance-grid'), dim);
  dom.gridDimBuilt = dim;
  dom.lastSynergySig = '';
}

function buildPaletteDom() {
  const host = $('node-palette');
  host.innerHTML = '';
  dom.paletteNodes = {};
  for (const node of Object.values(GRID_NODES)) {
    const btn = document.createElement('button');
    btn.className = 'palette-item';
    btn.dataset.nodeId = node.id;
    btn.innerHTML = `
      <div>
        <div>
          <strong style="color:${node.color}">${node.symbol} ${node.name}</strong>
          <span class="muted pal-meta"></span>
        </div>
        <div class="muted">${node.desc}</div>
      </div>
      <span class="chip pal-badge">Select</span>
    `;
    host.appendChild(btn);
    dom.paletteNodes[node.id] = {
      btn,
      meta: btn.querySelector('.pal-meta'),
      badge: btn.querySelector('.pal-badge'),
    };
  }
  dom.paletteBuilt = true;
}

function renderGridSynergyOverlay(state, dim, links, hoveredCell, gridTraces) {
  const wrapEl = $('resonance-grid-wrap');
  const svgEl = $('grid-synergy-svg');
  if (!wrapEl || !svgEl) return;

  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

  const effHover =
    hoveredCell !== null &&
    hoveredCell >= 0 &&
    hoveredCell < dim * dim &&
    Boolean(state.grid.cells[hoveredCell])
      ? hoveredCell
      : null;

  const ampSig = links.amp.map((l) => `${l.from}>${l.to}:${l.boost}`).join(',');
  const mirSig = links.mirror.map((l) => `${l.from}>${l.to}`).join(',');
  const thawSig = links.thaw.map((l) => `${l.from}>${l.to}`).join(',');
  const catSig = links.catalyst.map((l) => `${l.from}>${l.to}`).join(',');
  const sig = `${dim}|${effHover}|${gridTraces}|${Math.round(wrapRect.width)}x${Math.round(wrapRect.height)}|${ampSig}|${mirSig}|${thawSig}|${catSig}`;
  if (sig === dom.lastSynergySig) return;
  dom.lastSynergySig = sig;

  const focusClasses = [
    'dimmed',
    'focus-source',
    'focus-amp-target',
    'focus-mirror-src',
    'focus-thaw-target',
    'focus-cat-target',
  ];

  // 1. Apply hover-focus classes & per-cell relationship tags
  if (effHover === null) {
    for (let i = 0; i < dim * dim; i++) {
      const refs = dom.gridCellNodes[i];
      refs.btn.classList.remove(...focusClasses);
      refs.relTag.className = 'cell-rel-tag hidden';
      refs.relTag.textContent = '';
    }
  } else {
    const related = new Map(); // cellIdx -> { focusCls, tagText, tagCls, prio }
    const setRel = (idx, focusCls, tagText, tagCls, prio) => {
      const prev = related.get(idx);
      if (!prev || prio > prev.prio) {
        related.set(idx, { focusCls, tagText, tagCls, prio });
      }
    };

    for (const l of links.amp) {
      if (l.from === effHover) {
        const pct = Math.round(l.boost * 100);
        const lbl = l.boost >= 0.8 ? `+${pct}% OMEGA` : `+${pct}% AMP`;
        setRel(l.to, 'focus-amp-target', lbl, 'rel-amp', 3);
      } else if (l.to === effHover) {
        setRel(l.from, 'focus-amp-target', 'BOOSTING', 'rel-amp', 2);
      }
    }
    for (const l of links.mirror) {
      if (l.to === effHover) {
        setRel(l.from, 'focus-mirror-src', 'COPIED', 'rel-mirror', 4);
      } else if (l.from === effHover) {
        setRel(l.to, 'focus-mirror-src', 'COPIES', 'rel-mirror', 4);
      }
    }
    for (const l of links.thaw) {
      if (l.from === effHover) {
        setRel(l.to, 'focus-thaw-target', 'THAWED', 'rel-thaw', 5);
      } else if (l.to === effHover) {
        setRel(l.from, 'focus-thaw-target', 'THAWS', 'rel-thaw', 5);
      }
    }
    for (const l of links.catalyst) {
      if (l.from === effHover) {
        setRel(l.to, 'focus-cat-target', '+25% SYN', 'rel-cat', 1);
      } else if (l.to === effHover) {
        setRel(l.from, 'focus-cat-target', '+25% SYN', 'rel-cat', 1);
      }
    }

    for (let i = 0; i < dim * dim; i++) {
      const refs = dom.gridCellNodes[i];
      refs.btn.classList.remove(...focusClasses);
      if (i === effHover) {
        refs.btn.classList.add('focus-source');
        refs.relTag.className = 'cell-rel-tag hidden';
        refs.relTag.textContent = '';
      } else if (related.has(i)) {
        const r = related.get(i);
        refs.btn.classList.add(r.focusCls);
        refs.relTag.className = `cell-rel-tag ${r.tagCls}`;
        refs.relTag.textContent = r.tagText;
      } else {
        refs.btn.classList.add('dimmed');
        refs.relTag.className = 'cell-rel-tag hidden';
        refs.relTag.textContent = '';
      }
    }
  }

  // 2. Collect beams to draw
  const beams = [];
  if (effHover !== null) {
    for (const l of links.amp) {
      if (l.from === effHover || l.to === effHover) beams.push({ from: l.from, to: l.to, kind: 'amp', active: true });
    }
    for (const l of links.mirror) {
      if (l.from === effHover || l.to === effHover) beams.push({ from: l.from, to: l.to, kind: 'mirror', active: true });
    }
    for (const l of links.thaw) {
      if (l.from === effHover || l.to === effHover) beams.push({ from: l.from, to: l.to, kind: 'thaw', active: true });
    }
    for (const l of links.catalyst) {
      if (l.from === effHover || l.to === effHover) beams.push({ from: l.from, to: l.to, kind: 'cat', active: true });
    }
  } else if (gridTraces === 'subtle') {
    for (const l of links.amp) beams.push({ from: l.from, to: l.to, kind: 'amp', active: false });
    for (const l of links.mirror) beams.push({ from: l.from, to: l.to, kind: 'mirror', active: false });
    for (const l of links.thaw) beams.push({ from: l.from, to: l.to, kind: 'thaw', active: false });
  }

  if (beams.length === 0) {
    svgEl.innerHTML = '';
    return;
  }

  // 3. Measure cell centers relative to wrap
  const centers = [];
  let cellSize = 60;
  for (let i = 0; i < dim * dim; i++) {
    const r = dom.gridCellNodes[i].btn.getBoundingClientRect();
    if (i === 0 && r.width > 0) cellSize = r.width;
    centers.push({
      x: r.left - wrapRect.left + r.width / 2,
      y: r.top - wrapRect.top + r.height / 2,
    });
  }

  // Detect bidirectional pairs to apply subtle perpendicular offset
  const pairSet = new Set(beams.map((b) => `${b.from}:${b.to}`));
  const COLORS = {
    amp: '#c084fc',
    mirror: '#e2e8f0',
    thaw: '#22d3ee',
    cat: '#38bdf8',
  };

  const defs = `
    <defs>
      ${Object.entries(COLORS)
        .map(
          ([k, color]) => `
        <marker id="af-arrow-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${color}" />
        </marker>`
        )
        .join('')}
    </defs>
  `;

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
      const hasReverse = pairSet.has(`${b.to}:${b.from}`);
      const perp = hasReverse ? 4.5 : 0;
      const ox = -uy * perp;
      const oy = ux * perp;
      const x1 = (a.x + ux * inset + ox).toFixed(1);
      const y1 = (a.y + uy * inset + oy).toFixed(1);
      const x2 = (c.x - ux * inset + ox).toFixed(1);
      const y2 = (c.y - uy * inset + oy).toFixed(1);
      const sw = b.active ? 2.4 : 1.7;
      return `<line class="synergy-beam beam-${b.kind} ${b.active ? 'active' : 'subtle'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${COLORS[b.kind]}" stroke-width="${sw}" marker-end="url(#af-arrow-${b.kind})" />`;
    })
    .join('');

  svgEl.setAttribute('viewBox', `0 0 ${wrapRect.width.toFixed(1)} ${wrapRect.height.toFixed(1)}`);
  svgEl.innerHTML = defs + linesHtml;
}

export function renderGrid(state, selectedNodeId, hoveredCell = null) {
  const mults = computeMultipliers(state);
  const g = mults.grid;
  const dim = getGridDimension(state);
  const maxCopies = getMaxCopiesPerNode(state);

  if (dom.gridDimBuilt !== dim) buildGridDom(dim);
  if (!dom.paletteBuilt) buildPaletteDom();

  const gridTraces = state.settings.gridTraces === 'hover' ? 'hover' : 'subtle';
  const tracesBtn = $('btn-grid-traces');
  if (tracesBtn) {
    tracesBtn.textContent = gridTraces === 'subtle' ? 'Traces: Subtle' : 'Traces: Hover';
    tracesBtn.classList.toggle('active', gridTraces === 'subtle');
  }

  const gridDisabled = state.challenges.active === 'hollow_circuit' || state.challenges.active === 'void_eclipse';
  $('grid-title').textContent = `${dim}×${dim} Resonance Circuit${gridDisabled ? ' (DISABLED)' : ''}`;
  const palSub = $('grid-palette-sub');
  if (palSub) palSub.textContent = 'Defeat Rift Zone Bosses to discover new Nodes. Expand to 4×4, 5×5 & 6×6 via Prestige!';
  const gridHasNodes = state.grid.cells.slice(0, dim * dim).some(Boolean);
  $('btn-grid-clear').disabled = !gridHasNodes;
  const hazardText = g.hazard && g.hazard.id !== 'none' ? ` · ⚠ Boss Hazard: ${g.hazard.name}` : '';
  $('grid-anomaly-label').textContent = `Zone Flux: ${g.anomaly?.name || 'None'}${hazardText}`;

  const thBadge = $('grid-thermal-badge');
  thBadge.className = `badge ${g.isOverheated ? 'rose' : ''}`;
  const temperNote = g.thermalTemperMult > 1.01 ? ` · Tempered ×${g.thermalTemperMult.toFixed(2)}` : '';
  thBadge.textContent = g.isOverheated
    ? `OVERHEATED: ${g.heat}/${g.thermalCap} (+${g.overheat * 20}% Power · ${Math.round(g.thermalHpMult * 100)}% HP)${temperNote}`
    : `Thermal Stable: ${g.heat}/${g.thermalCap} (+25% Idle & Focus)${temperNote}`;
  setTip(
    thBadge,
    'Circuit Thermal Load & Tempering',
    'Nodes add Heat (+1..+4) or Coolant (-1..-3). Staying <= Safe Heat grants +25% Focus & Incubator stability (best for sleep/work). Running Overheated grants +20% Forge & Combat per excess Heat AND generates Thermal Flux, permanently tempering your Grid for this run (at the cost of Construct HP & Focus speed while hot).',
    `Heat: ${g.heat} / ${g.thermalCap} · Thermal Flux: ${fmt(state, g.thermalFlux || 0, 0)} (×${g.thermalTemperMult.toFixed(2)} Grid)`
  );

  const pBadge = $('grid-parallel-badge');
  const showParallel = g.parallelWeight > 0;
  pBadge.classList.toggle('hidden', !showParallel);
  if (showParallel) {
    pBadge.textContent = g.parallelActive
      ? `Timeline II Active: Idle Loadout @ ${Math.round(g.parallelWeight * 100)}%`
      : `Timeline II Ready (${Math.round(g.parallelWeight * 100)}%) — Save an Idle Loadout!`;
    setTip(
      pBadge,
      'Parallel Timeline II',
      'Unlocked by Convergence (35%), upgraded by Eternity (65%) and Transcendence (80%). Runs your saved Idle Loadout in the background simultaneously while you push with another circuit!'
    );
  }

  const p3Badge = $('grid-parallel-3-badge');
  const hasTimeline3 = (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0;
  if (p3Badge) {
    p3Badge.classList.toggle('hidden', !hasTimeline3);
    if (hasTimeline3) {
      const harvestPct = Math.round((g.parallelHarvestWeight ?? 0.6) * 100);
      p3Badge.textContent = g.parallelHarvestActive
        ? `Timeline III Active: Harvest Loadout @ ${harvestPct}%`
        : `Timeline III Ready (${harvestPct}%) — Save a Harvest Loadout!`;
      setTip(
        p3Badge,
        'Parallel Timeline III',
        'Unlocked via Cosmic Transcendence! Passively runs BOTH your saved Idle AND Harvest loadouts simultaneously alongside your active Push circuit.'
      );
    }
  }

  for (let i = 0; i < dim * dim; i++) {
    const refs = dom.gridCellNodes[i];
    const id = state.grid.cells[i];
    const node = id ? GRID_NODES[id] : null;
    const eff = g.cellEffective[i];
    const pwr = g.cellPower[i];
    const isAnomaly = g.anomaly?.isBoosted(i);
    const isFrozen = g.frozenCells?.[i];

    refs.btn.classList.toggle('filled', Boolean(node));
    refs.btn.draggable = Boolean(node);
    refs.btn.classList.toggle('anomaly-boost', Boolean(isAnomaly));
    refs.btn.classList.toggle('frozen-cell', Boolean(isFrozen));
    refs.btn.style.borderColor = node ? node.color : '';

    if (node) {
      const copyNote = id === 'mirror' && eff?.copied ? `→ ${GRID_NODES[eff.copied].symbol}` : '';
      const effHeat = g.cellHeats?.[i] ?? node.heat ?? 0;
      renderCellHeat(refs.heat, effHeat);
      refs.power.textContent = isFrozen ? '❄' : pwr > 0 ? `×${(pwr + 1e-9).toFixed(1)}` : '';
      refs.symbol.textContent = node.symbol;
      refs.symbol.style.color = node.color;
      refs.name.textContent = `${node.name.split(' ')[0]} ${copyNote}`.trim();
      setTip(
        refs.btn,
        `${node.name} (Slot #${i + 1})`,
        `${isFrozen ? 'FROZEN by Cryo Lock Boss! Place a Coolant adjacent to thaw. ' : ''}${node.desc} Right-click to clear this slot.`,
        `Heat: ${effHeat > 0 ? `+${effHeat}` : effHeat} · Effective Power: ×${pwr.toFixed(2)}${isAnomaly ? ' (Zone Flux Boosted!)' : ''}`
      );
    } else {
      renderCellHeat(refs.heat, null);
      refs.power.textContent = '';
      refs.symbol.textContent = '';
      refs.name.textContent = isFrozen ? '❄ Frozen' : selectedNodeId ? '+ Place' : isAnomaly ? '✦ Flux' : 'Empty';
      setTip(
        refs.btn,
        `Empty Circuit Slot #${i + 1}`,
        `Select a Resonance Node from the palette on the right, then click here to install it.${isAnomaly ? ' This cell is currently supercharged by the Zone Flux Anomaly!' : ''}`
      );
    }
  }

  renderGridSynergyOverlay(state, dim, g.links || { amp: [], mirror: [], thaw: [], catalyst: [] }, hoveredCell, gridTraces);

  const showCosmicSummary = (g.essenceMult || 1) > 1 || (g.coreMult || 1) > 1 || (state.transcendence?.count || 0) > 0;
  renderGridSummaryBoxes($('grid-summary'), [
    { key: 'u1-forge', label: 'Forge Output', value: `${fmt(state, g.forgeMult)}×`, color: 'var(--cyan)' },
    { key: 'u1-combat', label: 'Construct Power', value: `${fmt(state, g.combatMult)}×`, color: 'var(--amber)' },
    { key: 'u1-focus', label: 'Focus Speed', value: `${fmt(state, g.focusSpeedMult)}×`, color: '#67e8f9' },
    { key: 'u1-costDiv', label: 'Forge Cost Div', value: `÷${fmt(state, g.costDivisor)}`, color: 'var(--purple)' },
    { key: 'u1-prestige', label: 'Shards / Chronons', value: `${fmt(state, g.shardMult)}× / ${fmt(state, g.chrononMult)}×`, color: 'var(--emerald)' },
    { key: 'u1-time', label: 'Incubator / Overdrive', value: `${fmt(state, g.incubatorSpeedMult)}× / +${g.chronoGen.toFixed(2)}s/s`, color: 'var(--cyan)' },
    { key: 'u1-cosmic', label: 'Essence / Cores', value: `${fmt(state, g.essenceMult || 1)}× / ${fmt(state, g.coreMult || 1)}×`, color: '#c7d2fe', hidden: !showCosmicSummary },
  ]);

  if (!dom.loadoutTipsSet) {
    const loadoutBar = $('loadout-bar');
    if (loadoutBar) {
      setTip(loadoutBar.querySelector('[data-loadout-load="push"]'), 'Load "Push" Circuit', 'Instantly swaps your Resonance Grid to your saved Push preset (ideal for active Rift pushing).');
      setTip(loadoutBar.querySelector('[data-loadout-save="push"]'), 'Save "Push" Circuit', 'Saves your current Grid layout into the Push slot.');
      setTip(loadoutBar.querySelector('[data-loadout-load="idle"]'), 'Load "Idle" Circuit', 'Instantly swaps your Resonance Grid to your saved Idle preset (great for thermally stable overnight growth).');
      setTip(loadoutBar.querySelector('[data-loadout-save="idle"]'), 'Save "Idle" Circuit', 'Saves your current Grid layout into the Idle slot. Also powers Parallel Timeline II passively!');
      setTip(loadoutBar.querySelector('[data-loadout-load="harvest"]'), 'Load "Harvest" Circuit', 'Instantly swaps your Resonance Grid to your saved Harvest preset (Shard/Chronon/Incubator farming).');
      setTip(loadoutBar.querySelector('[data-loadout-save="harvest"]'), 'Save "Harvest" Circuit', 'Saves your current Grid layout into the Harvest slot. Also powers Parallel Timeline III passively!');
      setTip($('btn-grid-copy-bp'), 'Copy Circuit Blueprint', 'Copies your active Resonance Grid as a compact, shareable AFG1 blueprint string to your clipboard.');
      setTip($('btn-grid-paste-bp'), 'Paste Circuit Blueprint', 'Open a dialog to paste and apply an AFG1 circuit blueprint from the Codex Wiki or another player.');
    }
    dom.loadoutTipsSet = true;
  }

  let lockedNodesShown = 0;
  for (const node of Object.values(GRID_NODES)) {
    const refs = dom.paletteNodes[node.id];
    const unlocked = state.grid.unlockedNodes.includes(node.id);
    if (!unlocked) {
      if (lockedNodesShown >= 2) {
        refs.btn.classList.add('hidden');
        continue;
      }
      lockedNodesShown++;
    }
    refs.btn.classList.remove('hidden');
    const placed = countPlacedNode(state, node.id);
    const selected = selectedNodeId === node.id;

    refs.btn.classList.toggle('locked', !unlocked);
    refs.btn.draggable = unlocked;
    refs.btn.classList.toggle('selected', selected);
    refs.meta.textContent = unlocked
      ? ` (${placed}/${maxCopies} placed · Heat ${node.heat > 0 ? `+${node.heat}` : node.heat})`
      : ` · Clear Zone ${node.unlockZone}`;
    refs.badge.classList.toggle('hidden', !unlocked);
    refs.badge.classList.toggle('active', selected);
    refs.badge.textContent = selected ? 'Selected' : 'Select';
    setTip(
      refs.btn,
      `${node.symbol} ${node.name}`,
      node.desc,
      unlocked
        ? `Heat: ${node.heat > 0 ? `+${node.heat}` : node.heat} · Placed: ${placed}/${maxCopies}`
        : `Defeat Rift Zone ${node.unlockZone} Boss to unlock.`
    );
  }
}

function buildIncubatorsDom() {
  const host = $('incubators-list');
  host.innerHTML = '';
  dom.incNodes = {};
  for (const inc of INCUBATORS) {
    const card = document.createElement('div');
    card.className = 'inc-card';
    card.innerHTML = `
      <div class="inc-head">
        <div>
          <strong style="color:${inc.color}">${inc.name}</strong>
          <span class="muted inc-tier"></span>
        </div>
        <span class="badge inc-eff"></span>
      </div>
      <p class="muted inc-desc"></p>
      <div class="focus-bar-track inc-bar-wrap">
        <div class="focus-bar-fill" style="background:${inc.color}"></div>
      </div>
      <div class="focus-row-foot inc-foot">
        <span class="inc-mat"></span>
        <span class="inc-cyc"></span>
      </div>
      <div class="inc-actions">
        <button class="btn-primary" data-inc-harvest="${inc.id}">Harvest</button>
        <button class="btn-shard-upgrade" data-inc-upgrade="${inc.id}">Upgrade</button>
      </div>
    `;
    host.appendChild(card);
    dom.incNodes[inc.id] = {
      card,
      tier: card.querySelector('.inc-tier'),
      eff: card.querySelector('.inc-eff'),
      desc: card.querySelector('.inc-desc'),
      barWrap: card.querySelector('.inc-bar-wrap'),
      fill: card.querySelector('.focus-bar-fill'),
      foot: card.querySelector('.inc-foot'),
      mat: card.querySelector('.inc-mat'),
      cyc: card.querySelector('.inc-cyc'),
      actions: card.querySelector('.inc-actions'),
      btnHarvest: card.querySelector('[data-inc-harvest]'),
      btnUpgrade: card.querySelector('[data-inc-upgrade]'),
    };
  }
  dom.incBuilt = true;
}

export function renderIncubators(state) {
  if (!dom.incBuilt) buildIncubatorsDom();

  const mults = computeMultipliers(state);
  const autoHarvest = hasEternityMilestone(state, 'auto_harvest');
  $('inc-shards-avail').textContent = `${fmt(state, state.collapse.shards, 0)} Shards`;
  $('incubators-subtitle').textContent = autoHarvest
    ? `Growth Speed: ${fmt(state, mults.incubatorSpeedMult)}× · Auto-Harvest ACTIVE (Eternity Milestone 1).`
    : `Growth Speed: ${fmt(state, mults.incubatorSpeedMult)}× · Overcharges up to 300% while offline or sleeping!`;

  let lockedIncShown = 0;
  let anyHarvestable = false;
  for (const inc of INCUBATORS) {
    const refs = dom.incNodes[inc.id];
    const unlocked = isIncubatorUnlocked(state, inc);
    const entry = state.incubators[inc.id];
    if (!unlocked) {
      if (lockedIncShown >= 2) {
        refs.card.classList.add('hidden');
        continue;
      }
      lockedIncShown++;
    }
    refs.card.classList.remove('hidden');
    refs.card.classList.toggle('locked', !unlocked);
    refs.barWrap.classList.toggle('hidden', !unlocked);
    refs.foot.classList.toggle('hidden', !unlocked);
    refs.actions.classList.toggle('hidden', !unlocked);

    if (!unlocked) {
      refs.tier.textContent = '';
      refs.eff.textContent = `Zone ${inc.unlockZone}`;
      refs.desc.textContent = inc.desc;
      continue;
    }

    const mat = getIncubatorMaturity(state, inc);
    const pct = Math.min(100, mat * 100);
    const overPct = mat > 1 ? Math.round((mat - 1) * 100) : 0;
    const yieldNow = getIncubatorYield(state, inc, mults.incubatorYieldMult);
    const effectVal = inc.effectFromPoints(entry.harvestedPoints);
    const tierCost = getIncubatorTierCost(inc, entry.tier);
    const maxed = entry.tier >= inc.maxTier;
    const canUpgrade = !maxed && state.collapse.shards >= tierCost;

    if (mat >= 0.25 && yieldNow > 0) anyHarvestable = true;

    refs.tier.textContent = ` Tier ${entry.tier}/${inc.maxTier}`;
    refs.eff.textContent = inc.effectLabel(effectVal);
    refs.desc.textContent = `${inc.desc} (${entry.harvestCount} harvests · ${fmt(state, entry.harvestedPoints, 1)} pts)`;
    refs.fill.style.width = `${pct.toFixed(1)}%`;
    refs.mat.textContent = `Maturity: ${(mat * 100).toFixed(0)}%${overPct > 0 ? ` (+${overPct}% overcharge)` : ''}`;
    refs.cyc.textContent = `Cycle: ${formatDuration(inc.cycleSeconds / mults.incubatorSpeedMult)}`;
    refs.btnHarvest.disabled = yieldNow <= 0;
    refs.btnHarvest.textContent = `Harvest (+${fmt(state, yieldNow, 1)} pts)`;
    refs.btnUpgrade.disabled = !canUpgrade;
    refs.btnUpgrade.textContent = maxed ? 'MAX TIER' : `Upgrade (${fmt(state, tierCost, 0)} Shards)`;

    setTip(
      refs.card,
      `${inc.name} (Tier ${entry.tier})`,
      'Grows continuously in real and offline time. Harvested points are permanent across all resets! Waiting past 100% overcharges up to 300% (2.1× yield) so sleep/work is never wasted.',
      `Current Multiplier: ${inc.effectLabel(effectVal)} · Total Points: ${fmt(state, entry.harvestedPoints, 1)}`
    );
  }
  const harvestAllBtn = $('btn-harvest-all');
  if (harvestAllBtn) harvestAllBtn.disabled = !anyHarvestable;
}

function buildCollapseDom() {
  if (!dom.perksBuilt) {
    const host = $('perks-list');
    host.innerHTML = '';
    dom.perkNodes = {};
    for (const p of COLLAPSE_PERKS) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const key = p.isAutomation ? p.id.replace('auto_', '') : '';
      row.innerHTML = `
        <div>
          <h4>${p.name} <span class="muted perk-lvl"></span></h4>
          <p class="muted">${p.desc}</p>
        </div>
        <div class="upgrade-actions">
          ${p.isAutomation ? `<button class="chip hidden" data-auto-toggle="${key}">ON</button>` : ''}
          <button class="btn-shard-upgrade" data-perk="${p.id}"></button>
          ${p.maxLevel > 1 ? `<button class="btn-max-sm" data-perk-max="${p.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      dom.perkNodes[p.id] = {
        row,
        lvl: row.querySelector('.perk-lvl'),
        toggle: p.isAutomation ? row.querySelector('[data-auto-toggle]') : null,
        btn: row.querySelector('[data-perk]'),
        btnMax: p.maxLevel > 1 ? row.querySelector('[data-perk-max]') : null,
      };
    }
    dom.perksBuilt = true;
  }

  if (!dom.challengesBuilt) {
    const host = $('challenges-list');
    host.innerHTML = '';
    dom.challengeNodes = {};
    for (const ch of CHALLENGES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <h4>${ch.name} <span class="badge hidden chal-done">COMPLETED</span></h4>
          <p class="muted">${ch.desc}</p>
          <p class="muted" style="color:var(--emerald)">Reward: ${ch.rewardDesc}</p>
        </div>
        <button class="btn-primary" data-challenge="${ch.id}">Start</button>
      `;
      host.appendChild(row);
      dom.challengeNodes[ch.id] = {
        row,
        done: row.querySelector('.chal-done'),
        btn: row.querySelector('[data-challenge]'),
      };
    }
    dom.challengesBuilt = true;
  }
}

export function renderCollapse(state) {
  buildCollapseDom();

  const mults = computeMultipliers(state);
  const reward = getCollapseReward(state, mults);
  const ready = canCollapse(state);

  $('collapse-reward').textContent = fmt(state, reward, 0);
  $('btn-collapse').disabled = !ready;
  $('collapse-req').textContent = ready
    ? `Ready! Total Collapses: ${state.collapse.count}`
    : `Clear Rift Zone ${BALANCE.collapseUnlockZone} to unlock Collapse (Best this run: ${state.rift.maxZoneRun})`;
  $('perk-shards-avail').textContent = `${fmt(state, state.collapse.shards, 0)} Shards`;

  const hasAutoPerks = (state.convergence?.upgrades?.auto_perks || 0) > 0;
  const perkPctRow = $('auto-perk-pct-row');
  if (perkPctRow) {
    perkPctRow.classList.toggle('hidden', !hasAutoPerks);
    if (hasAutoPerks) {
      const pct = state.collapse?.autoPerkMaxPct ?? 25;
      const perksOn = state.collapse?.autoEnabled?.perks !== false;
      const pctInput = $('input-auto-perk-pct');
      if (pctInput && pct !== dom.lastAutoPerkPctSynced) {
        dom.lastAutoPerkPctSynced = pct;
        if (document.activeElement !== pctInput) {
          pctInput.value = String(pct);
        }
      }
      const pctStatus = $('auto-perk-pct-status');
      if (pctStatus) {
        pctStatus.textContent = perksOn ? `<= ${pct}%` : 'Paused';
        pctStatus.className = `badge ${perksOn ? 'purple' : 'rose'}`;
      }
      setTip(
        perkPctRow,
        'Auto-Perks Max Spend Threshold',
        `Auto-Perks only purchases Collapse Perks costing <= ${pct}% of your current Singularity Shards, letting you reserve Shards for Temporal Incubator upgrades.`,
        `Current Limit: <= ${pct}% of Singularity Shards (${perksOn ? 'ON' : 'Paused'})`
      );
    }
  }

  const zC = state.rift.maxZoneRun;
  const cZoneScore =
    zC >= BALANCE.collapseUnlockZone
      ? Math.pow(BALANCE.collapseZoneWeight, zC - BALANCE.collapseBaseZone) * 2.2
      : 0;
  const cAetherScore = Math.max(0, Math.log10(Math.max(1, state.totalAetherRun)) - 4.5) * 0.9;
  setTip(
    $('btn-collapse').closest('.prestige-cta'),
    'Singularity Shards Formula',
    `Rift Zones scale exponentially (${BALANCE.collapseZoneWeight}×/Zone) while Run Aether scales logarithmically — pushing even 1–2 extra Zones yields far more Shards! Formula: floor(max(1, zoneScore + aetherScore) × shardMult).`,
    `zoneScore: ${cZoneScore.toFixed(2)} (2.2 × ${BALANCE.collapseZoneWeight}^(Z${zC}-${BALANCE.collapseBaseZone})) + aetherScore: ${cAetherScore.toFixed(2)} × ${fmt(state, mults.shardMult, 2)}× → ${ready ? `${fmt(state, reward, 0)} Shards` : `0 (Needs Z${BALANCE.collapseUnlockZone})`}`
  );

  for (const p of COLLAPSE_PERKS) {
    const refs = dom.perkNodes[p.id];
    const lvl = state.collapse.perks[p.id] || 0;
    const maxed = lvl >= p.maxLevel;
    const cost = getPerkCost(p.id, lvl);
    const canBuy = !maxed && state.collapse.shards >= cost;

    refs.lvl.textContent = `Lv.${lvl}/${p.maxLevel}`;
    if (refs.toggle) {
      const key = p.id.replace('auto_', '');
      const on = state.collapse.autoEnabled[key];
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Shards`;
    if (refs.btnMax) {
      const maxInfo = maxed
        ? { count: 0, totalCost: 0 }
        : calcMaxAffordable(state.collapse.shards, lvl, p.maxLevel, (l) => getPerkCost(p.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = maxInfo.count <= 0;
      refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
    }
    let tipBody = `${p.desc}${p.isAutomation ? ' Persists permanently across Convergence, Eternity & Transcendence!' : ''}`;
    let tipFormula = maxed ? 'Max Level Reached' : `Next Cost: ${fmt(state, cost, 0)} Singularity Shards`;
    const nxt = Math.min(p.maxLevel, lvl + 1);
    if (p.id === 'spark_memory') {
      const nowM = (1 + 0.75 * lvl) * Math.pow(1.15, lvl);
      const nxtM = (1 + 0.75 * nxt) * Math.pow(1.15, nxt);
      tipBody = 'Formula: (1 + 0.75·lv) × 1.15^lv multiplicative Forge Output.';
      tipFormula = `Forge: ${fmt(state, nowM, 2)}× → ${fmt(state, nxtM, 2)}× · ${tipFormula}`;
    } else if (p.id === 'iron_constructs') {
      const nowM = (1 + 0.85 * lvl) * Math.pow(1.18, lvl);
      const nxtM = (1 + 0.85 * nxt) * Math.pow(1.18, nxt);
      tipBody = 'Formula: (1 + 0.85·lv) × 1.18^lv multiplicative Construct ATK & Max HP.';
      tipFormula = `Combat: ${fmt(state, nowM, 2)}× → ${fmt(state, nxtM, 2)}× · ${tipFormula}`;
    } else if (p.id === 'cost_attunement') {
      const nowM = Math.pow(1.35, lvl);
      const nxtM = Math.pow(1.35, nxt);
      tipBody = 'Formula: 1.35^lv Conduit cost divisor (stacks with Harmonizing Focus & Grid).';
      tipFormula = `Cost Div: ÷${fmt(state, nowM, 2)} → ÷${fmt(state, nxtM, 2)} · ${tipFormula}`;
    } else if (p.id === 'shard_harvest') {
      const nowM = 1 + 0.45 * lvl;
      const nxtM = 1 + 0.45 * nxt;
      tipBody = 'Formula: (1 + 0.45·lv) Singularity Shards earned on Collapse.';
      tipFormula = `Shards: ${nowM.toFixed(2)}× → ${nxtM.toFixed(2)}× · ${tipFormula}`;
    } else if (p.id === 'echo_imprint') {
      const nowM = 4 + 2 * lvl;
      const nxtM = 4 + 2 * nxt;
      tipBody = 'Formula: (4 + 2·lv)× Focus catch-up speed for levels previously reached in past runs.';
      tipFormula = `Echo Catch-up: ${nowM}× → ${nxtM}× · ${tipFormula}`;
    }
    setTip(refs.row, `${p.name} (Lv.${lvl}/${p.maxLevel})`, tipBody, tipFormula);
  }

  let lockedChalShown = 0;
  for (const ch of CHALLENGES) {
    const refs = dom.challengeNodes[ch.id];
    const done = state.challenges.completed[ch.id];
    const active = state.challenges.active === ch.id;
    const unlocked = !ch.unlockZone || state.rift.maxZoneAll >= ch.unlockZone;
    if (!unlocked) {
      if (lockedChalShown >= 2) {
        refs.row.classList.add('hidden');
        continue;
      }
      lockedChalShown++;
    }
    refs.row.classList.remove('hidden');
    const canEnter =
      unlocked &&
      (state.collapse.count >= 1 ||
        state.convergence.count >= 1 ||
        state.eternity.count >= 1 ||
        (state.transcendence?.count || 0) >= 1) &&
      !active;

    refs.row.classList.toggle('locked', !unlocked);
    refs.done.classList.toggle('hidden', !done);
    refs.btn.disabled = !canEnter;
    refs.btn.textContent = !unlocked ? `Zone ${ch.unlockZone}` : active ? 'Active' : done ? 'Replay' : 'Start';
    setTip(
      refs.row,
      ch.name,
      `${ch.desc} Completing this challenge permanently grants: ${ch.rewardDesc}`,
      `Goal: Clear Rift Zone ${ch.goalZone}`
    );
  }
}

function buildMetaDom() {
  const host = $('meta-list');
  host.innerHTML = '';
  dom.metaNodes = {};
  for (const up of CONVERGENCE_UPGRADES) {
    const row = document.createElement('div');
    row.className = 'upgrade-row';
    const autoKey = up.isAutomation ? up.id.replace('auto_', '') : '';
    row.innerHTML = `
      <div>
        <h4>${up.name} <span class="muted meta-lvl"></span></h4>
        <p class="muted">${up.desc}</p>
      </div>
      <div class="upgrade-actions">
        ${up.isAutomation ? `<button class="chip hidden" data-auto-toggle="${autoKey}">ON</button>` : ''}
        <button class="btn-chronon-up" data-meta="${up.id}"></button>
        ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-meta-max="${up.id}">Max</button>` : ''}
      </div>
    `;
    host.appendChild(row);
    dom.metaNodes[up.id] = {
      row,
      lvl: row.querySelector('.meta-lvl'),
      toggle: up.isAutomation ? row.querySelector('[data-auto-toggle]') : null,
      btn: row.querySelector('[data-meta]'),
      btnMax: up.maxLevel > 1 ? row.querySelector('[data-meta-max]') : null,
    };
  }
  dom.metaBuilt = true;
}

export function renderConvergence(state) {
  if (!dom.metaBuilt) buildMetaDom();

  const mults = computeMultipliers(state);
  const ready = canConverge(state);
  const reward = getConvergenceReward(state, mults);

  $('converge-reward').textContent = fmt(state, reward, 0);
  $('btn-converge').disabled = !ready;
  $('converge-req').textContent = ready
    ? `Ready! Total Convergences: ${state.convergence.count}`
    : `Clear Zone ${BALANCE.convergenceUnlockZone} (Cleared: ${state.rift.maxZoneRun}) & ${fmt(state, BALANCE.convergenceUnlockAether)} Aether`;
  $('meta-chronons-avail').textContent = `${fmt(state, state.convergence.chronons, 0)} Chronons`;

  const hasAutoConv = (state.eternity?.upgrades?.auto_convergence || 0) > 0;
  const convPctRow = $('auto-conv-pct-row');
  if (convPctRow) {
    convPctRow.classList.toggle('hidden', !hasAutoConv);
    if (hasAutoConv) {
      const pct = state.convergence?.autoConvergenceMaxPct ?? 100;
      const convOn = state.collapse?.autoEnabled?.convergence !== false;
      const pctInput = $('input-auto-conv-pct');
      if (pctInput && pct !== dom.lastAutoConvergencePctSynced) {
        dom.lastAutoConvergencePctSynced = pct;
        if (document.activeElement !== pctInput) {
          pctInput.value = String(pct);
        }
      }
      const pctStatus = $('auto-conv-pct-status');
      if (pctStatus) {
        pctStatus.textContent = convOn ? `<= ${pct}%` : 'Paused';
        pctStatus.className = `badge ${convOn ? 'rose' : 'amber'}`;
      }
      setTip(
        convPctRow,
        'Auto-Convergence Max Spend Threshold',
        `Auto-Convergence only purchases Convergence Meta-Upgrades costing <= ${pct}% of your current Chronons.`,
        `Current Limit: <= ${pct}% of Chronons (${convOn ? 'ON' : 'Paused'})`
      );
    }
  }

  const zV = state.rift.maxZoneRun;
  const vZonePart = Math.pow(1.15, Math.max(0, zV - BALANCE.convergenceBaseZone));
  const vAetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 13) * 0.30;
  setTip(
    $('btn-converge').closest('.prestige-cta'),
    'Chronons Formula',
    'Rift Zones scale exponentially (1.15×/Zone) while Run Aether scales logarithmically — pushing deeper Zones multiplies Chronon yield rapidly! Formula: floor(zonePart × aetherPart × chrononMult).',
    `zonePart: ${fmt(state, vZonePart, 2)} (1.15^(Z${zV}-${BALANCE.convergenceBaseZone})) × aetherPart: ${vAetherPart.toFixed(2)} × ${fmt(state, mults.chrononMult, 2)}× → ${ready ? `${fmt(state, reward, 0)} Chronons` : `0 (Needs Z${BALANCE.convergenceUnlockZone} & ${fmt(state, BALANCE.convergenceUnlockAether)})`}`
  );

  for (const up of CONVERGENCE_UPGRADES) {
    const refs = dom.metaNodes[up.id];
    const lvl = state.convergence.upgrades[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getMetaUpgradeCost(up.id, lvl);
    const canBuy = !maxed && state.convergence.chronons >= cost;

    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle) {
      const key = up.id.replace('auto_', '');
      const on = state.collapse?.autoEnabled?.[key] !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Chronons`;
    if (refs.btnMax) {
      const maxInfo = maxed
        ? { count: 0, totalCost: 0 }
        : calcMaxAffordable(state.convergence.chronons, lvl, up.maxLevel, (l) => getMetaUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = maxInfo.count <= 0;
      refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
    }
    let tipBody = up.desc;
    let tipFormula = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Chronons`;
    if (up.id === 'chrono_mastery') {
      const nxt = Math.min(up.maxLevel, lvl + 1);
      tipBody = 'Compound Formula: 2.0^lv Forge Output · 1.6^lv Focus Speed · 1.75^lv Construct Power.';
      tipFormula = `Forge ${fmt(state, Math.pow(2.0, lvl), 2)}×→${fmt(state, Math.pow(2.0, nxt), 2)}× · Focus ${fmt(state, Math.pow(1.6, lvl), 2)}×→${fmt(state, Math.pow(1.6, nxt), 2)}× · Combat ${fmt(state, Math.pow(1.75, lvl), 2)}×→${fmt(state, Math.pow(1.75, nxt), 2)}× · ${tipFormula}`;
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, tipBody, tipFormula);
  }
}

function buildEternityDom() {
  if (!dom.eternityUpBuilt) {
    const host = $('eternity-upgrades-list');
    host.innerHTML = '';
    dom.eternityUpNodes = {};
    for (const up of ETERNITY_UPGRADES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const autoKey = up.isAutomation ? up.id.replace('auto_', '') : '';
      row.innerHTML = `
        <div>
          <h4>${up.name} <span class="muted et-lvl"></span></h4>
          <p class="muted">${up.desc}</p>
        </div>
        <div class="upgrade-actions">
          ${up.isAutomation ? `<button class="chip hidden" data-auto-toggle="${autoKey}">ON</button>` : ''}
          <button class="btn-eternity-up" data-eternity-up="${up.id}"></button>
          ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-eternity-up-max="${up.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      dom.eternityUpNodes[up.id] = {
        row,
        lvl: row.querySelector('.et-lvl'),
        toggle: up.isAutomation ? row.querySelector('[data-auto-toggle]') : null,
        btn: row.querySelector('[data-eternity-up]'),
        btnMax: up.maxLevel > 1 ? row.querySelector('[data-eternity-up-max]') : null,
      };
    }
    dom.eternityUpBuilt = true;
  }

  if (!dom.eternityMsBuilt) {
    const host = $('eternity-milestones-list');
    host.innerHTML = '';
    dom.eternityMsNodes = {};
    for (const m of ETERNITY_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${m.title}</strong>
          <span class="badge ms-badge"></span>
        </div>
        <p class="muted" style="margin-top:4px;">${m.desc}</p>
      `;
      host.appendChild(row);
      dom.eternityMsNodes[m.id] = {
        row,
        badge: row.querySelector('.ms-badge'),
      };
    }
    dom.eternityMsBuilt = true;
  }
}

export function renderEternity(state) {
  buildEternityDom();

  const mults = computeMultipliers(state);
  const ready = canEternity(state);
  const reward = getEternityReward(state, mults);

  $('eternity-reward').textContent = fmt(state, reward, 0);
  $('btn-eternity').disabled = !ready;
  $('eternity-req').textContent = ready
    ? `Ready! Total Eternities: ${state.eternity.count}`
    : `Clear Zone ${BALANCE.eternityUnlockZone} (Cleared: ${state.rift.maxZoneRun}) & ${fmt(state, BALANCE.eternityUnlockAether)} Aether`;
  $('eternity-essence-avail').textContent = `${fmt(state, state.eternity.essence, 0)} Essence`;
  $('eternity-count-badge').textContent = `${state.eternity.count} ${state.eternity.count === 1 ? 'Eternity' : 'Eternities'}`;

  const hasAutoEter = (state.transcendence?.upgrades?.auto_eternity || 0) > 0;
  const eterPctRow = $('auto-eternity-pct-row');
  if (eterPctRow) {
    eterPctRow.classList.toggle('hidden', !hasAutoEter);
    if (hasAutoEter) {
      const pct = state.eternity?.autoEternityMaxPct ?? 100;
      const eterOn = state.collapse?.autoEnabled?.eternity !== false;
      const pctInput = $('input-auto-eternity-pct');
      if (pctInput && pct !== dom.lastAutoEternityPctSynced) {
        dom.lastAutoEternityPctSynced = pct;
        if (document.activeElement !== pctInput) {
          pctInput.value = String(pct);
        }
      }
      const pctStatus = $('auto-eternity-pct-status');
      if (pctStatus) {
        pctStatus.textContent = eterOn ? `<= ${pct}%` : 'Paused';
        pctStatus.className = `badge ${eterOn ? 'amber' : 'rose'}`;
      }
      setTip(
        eterPctRow,
        'Auto-Eternity Max Spend Threshold',
        `Auto-Eternity only purchases Eternity Upgrades costing <= ${pct}% of your current Eternity Essence.`,
        `Current Limit: <= ${pct}% of Essence (${eterOn ? 'ON' : 'Paused'})`
      );
    }
  }

  const zE = state.rift.maxZoneRun;
  const eZonePart = Math.pow(1.18, Math.max(0, zE - BALANCE.eternityBaseZone));
  const eAetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 38) * 0.25;
  setTip(
    $('btn-eternity').closest('.prestige-cta'),
    'Eternity Essence Formula',
    'Rift Zones scale exponentially (1.18×/Zone) while Run Aether scales logarithmically. Formula: floor(zonePart × aetherPart × essenceMult).',
    `zonePart: ${fmt(state, eZonePart, 2)} (1.18^(Z${zE}-${BALANCE.eternityBaseZone})) × aetherPart: ${eAetherPart.toFixed(2)} × ${fmt(state, mults.essenceMult || 1, 2)}× → ${ready ? `${fmt(state, reward, 0)} Essence` : `0 (Needs Z${BALANCE.eternityUnlockZone} & ${fmt(state, BALANCE.eternityUnlockAether)})`}`
  );

  for (const up of ETERNITY_UPGRADES) {
    const refs = dom.eternityUpNodes[up.id];
    const lvl = state.eternity.upgrades[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getEternityUpgradeCost(up.id, lvl);
    const canBuy = !maxed && state.eternity.essence >= cost;

    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle) {
      const key = up.id.replace('auto_', '');
      const on = state.collapse?.autoEnabled?.[key] !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Essence`;
    if (refs.btnMax) {
      const maxInfo = maxed
        ? { count: 0, totalCost: 0 }
        : calcMaxAffordable(state.eternity.essence, lvl, up.maxLevel, (l) => getEternityUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = maxInfo.count <= 0;
      refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
    }
    let tipBody = up.desc;
    let tipFormula = maxed ? 'Maxed' : `Cost: ${fmt(state, cost, 0)} Essence`;
    if (up.id === 'eternal_ascendance') {
      const nxt = Math.min(up.maxLevel, lvl + 1);
      tipBody = 'Compound Formula: 3.2^lv Forge Output & 4.25^lv Construct Power.';
      tipFormula = `Forge: ${fmt(state, Math.pow(3.2, lvl), 2)}× → ${fmt(state, Math.pow(3.2, nxt), 2)}× · Combat: ${fmt(state, Math.pow(4.25, lvl), 2)}× → ${fmt(state, Math.pow(4.25, nxt), 2)}× · ${tipFormula}`;
    } else if (up.id === 'spire_breaker') {
      const midNow = Math.max(1.04, BALANCE.enemyHpMidWallExtra - lvl * 0.013);
      const midNext = Math.max(1.04, BALANCE.enemyHpMidWallExtra - (lvl + 1) * 0.013);
      const lateNow = Math.max(1.108, BALANCE.enemyHpLateWallExtra - lvl * 0.012);
      const lateNext = Math.max(1.108, BALANCE.enemyHpLateWallExtra - (lvl + 1) * 0.012);
      const midStr =
        midNow <= 1.04 + 1e-9
          ? `${midNow.toFixed(3)}×/Z (Floored)`
          : maxed
          ? `${midNow.toFixed(3)}×/Z`
          : `${midNow.toFixed(3)}× → ${midNext.toFixed(3)}×/Z`;
      const lateStr =
        lateNow <= 1.108 + 1e-9
          ? `${lateNow.toFixed(3)}×/Z (Floored)`
          : maxed
          ? `${lateNow.toFixed(3)}×/Z`
          : `${lateNow.toFixed(3)}× → ${lateNext.toFixed(3)}×/Z`;
      tipBody = `${up.desc} Lowers exponential per-Zone enemy HP wall bases: Z${BALANCE.enemyHpMidWallStart}+ Mid Wall (-0.013/lv, floor 1.040×/Z: ${midStr}); Z${BALANCE.enemyHpLateWallStart}+ Late Wall (-0.012/lv, floor 1.108×/Z: ${lateStr}).`;
      tipFormula = `Construct Power: ${fmt(state, Math.pow(6.8, lvl), 2)}× · ${tipFormula}`;
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, tipBody, tipFormula);
  }

  for (const m of ETERNITY_MILESTONES) {
    const refs = dom.eternityMsNodes[m.id];
    const unlocked = hasEternityMilestone(state, m.id);
    const viaTranscendence = unlocked && state.eternity.count < m.count;
    refs.row.classList.toggle('unlocked', unlocked);
    refs.badge.className = `badge ${viaTranscendence ? 'cosmic' : unlocked ? '' : 'amber'}`;
    refs.badge.textContent = viaTranscendence
      ? 'ACTIVE (Transcendence)'
      : unlocked
      ? 'ACTIVE'
      : `${state.eternity.count}/${m.count}`;
    setTip(
      refs.row,
      m.title,
      m.desc,
      viaTranscendence
        ? 'Kept active by Transcendence Milestone 2 (Eternal Memory)'
        : unlocked
        ? 'Milestone Active'
        : `Requires ${m.count} ${m.count === 1 ? 'Eternity' : 'Eternities'}`
    );
  }
}

function buildTranscendenceDom() {
  if (!dom.transcendUpBuilt) {
    const host = $('transcend-upgrades-list');
    host.innerHTML = '';
    dom.transcendUpNodes = {};
    for (const up of TRANSCENDENCE_UPGRADES) {
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const autoKey = up.isAutomation ? up.id.replace('auto_', '') : '';
      row.innerHTML = `
        <div>
          <h4>${up.name} <span class="muted tr-lvl"></span></h4>
          <p class="muted">${up.desc}</p>
        </div>
        <div class="upgrade-actions">
          ${up.isAutomation ? `<button class="chip hidden" data-auto-toggle="${autoKey}">ON</button>` : ''}
          <button class="btn-cosmic-up" data-transcend-up="${up.id}"></button>
          ${up.maxLevel > 1 ? `<button class="btn-max-sm" data-transcend-up-max="${up.id}">Max</button>` : ''}
        </div>
      `;
      host.appendChild(row);
      dom.transcendUpNodes[up.id] = {
        row,
        lvl: row.querySelector('.tr-lvl'),
        toggle: up.isAutomation ? row.querySelector('[data-auto-toggle]') : null,
        btn: row.querySelector('[data-transcend-up]'),
        btnMax: up.maxLevel > 1 ? row.querySelector('[data-transcend-up-max]') : null,
      };
    }
    dom.transcendUpBuilt = true;
  }

  if (!dom.transcendMsBuilt) {
    const host = $('transcend-milestones-list');
    host.innerHTML = '';
    dom.transcendMsNodes = {};
    for (const m of TRANSCENDENCE_MILESTONES) {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${m.title}</strong>
          <span class="badge ms-badge"></span>
        </div>
        <p class="muted" style="margin-top:4px;">${m.desc}</p>
      `;
      host.appendChild(row);
      dom.transcendMsNodes[m.id] = {
        row,
        badge: row.querySelector('.ms-badge'),
      };
    }
    dom.transcendMsBuilt = true;
  }
}

export function renderTranscendence(state) {
  buildTranscendenceDom();

  const mults = computeMultipliers(state);
  const tr = state.transcendence || { count: 0, cores: 0, upgrades: {}, omegaCleared: false };
  const ready = canTranscend(state);
  const reward = getTranscendenceReward(state, mults);

  $('omega-victory-banner').classList.toggle('hidden', !tr.omegaCleared);
  const u2Portal = $('u2-portal-card');
  if (u2Portal) u2Portal.classList.add('hidden');
  $('transcend-reward').textContent = fmt(state, reward, 0);
  $('btn-transcend').disabled = !ready;
  $('transcend-req').textContent = ready
    ? `Ready! Total Transcendences: ${tr.count}`
    : `Clear Zone ${BALANCE.transcendenceUnlockZone} (Cleared: ${state.rift.maxZoneRun}) & ${fmt(state, BALANCE.transcendenceUnlockAether)} Aether`;
  $('transcend-cores-avail').textContent = `${fmt(state, tr.cores, 0)} Cores`;
  $('transcend-count-badge').textContent = `${tr.count} ${tr.count === 1 ? 'Transcendence' : 'Transcendences'}`;

  const zT = state.rift.maxZoneRun;
  const tZonePart = Math.pow(1.131, Math.max(0, zT - BALANCE.transcendenceBaseZone));
  const tAetherPart = Math.max(1, Math.log10(Math.max(1, state.totalAetherRun)) - 62) * 0.25;
  setTip(
    $('btn-transcend').closest('.prestige-cta'),
    'Cosmic Cores Formula',
    'Rift Zones scale exponentially (1.131×/Zone) while Run Aether scales logarithmically. Formula: floor(zonePart × aetherPart × coreMult).',
    `zonePart: ${fmt(state, tZonePart, 2)} (1.131^(Z${zT}-${BALANCE.transcendenceBaseZone})) × aetherPart: ${tAetherPart.toFixed(2)} × ${fmt(state, mults.coreMult || 1, 2)}× → ${ready ? `${fmt(state, reward, 0)} Cores` : `0 (Needs Z${BALANCE.transcendenceUnlockZone} & ${fmt(state, BALANCE.transcendenceUnlockAether)})`}`
  );

  for (const up of TRANSCENDENCE_UPGRADES) {
    const refs = dom.transcendUpNodes[up.id];
    const lvl = tr.upgrades?.[up.id] || 0;
    const maxed = lvl >= up.maxLevel;
    const cost = getTranscendenceUpgradeCost(up.id, lvl);
    const canBuy = !maxed && tr.cores >= cost;

    refs.lvl.textContent = `Lv.${lvl}/${up.maxLevel}`;
    if (refs.toggle) {
      const key = up.id.replace('auto_', '');
      const on = state.collapse?.autoEnabled?.[key] !== false;
      refs.toggle.classList.toggle('hidden', lvl <= 0);
      refs.toggle.classList.toggle('active', on);
      refs.toggle.textContent = on ? 'ON' : 'OFF';
    }
    refs.btn.disabled = !canBuy;
    refs.btn.textContent = maxed ? 'MAXED' : `${fmt(state, cost, 0)} Cores`;
    if (refs.btnMax) {
      const maxInfo = maxed
        ? { count: 0, totalCost: 0 }
        : calcMaxAffordable(tr.cores, lvl, up.maxLevel, (l) => getTranscendenceUpgradeCost(up.id, l));
      refs.btnMax.classList.toggle('hidden', maxed);
      refs.btnMax.disabled = maxInfo.count <= 0;
      refs.btnMax.textContent = maxInfo.count > 0 ? `Max (+${maxInfo.count})` : 'Max';
    }
    let tipBody = up.desc;
    let tipFormula = maxed ? 'Max Level Reached' : `Next Cost: ${fmt(state, cost, 0)} Cosmic Cores`;
    if (up.id === 'cosmic_ascendance') {
      const nxt = Math.min(up.maxLevel, lvl + 1);
      tipBody = 'Compound Formula: 4.5^lv Forge Output & 3.5^lv Construct Power.';
      tipFormula = `Forge: ${fmt(state, Math.pow(4.5, lvl), 2)}× → ${fmt(state, Math.pow(4.5, nxt), 2)}× · Combat: ${fmt(state, Math.pow(3.5, lvl), 2)}× → ${fmt(state, Math.pow(3.5, nxt), 2)}× · ${tipFormula}`;
    } else if (up.id === 'omega_resonance') {
      const nxt = Math.min(up.maxLevel, lvl + 1);
      const gNow = 1 + 0.75 * lvl;
      const gNxt = 1 + 0.75 * nxt;
      tipBody = 'Compound Formula: (1 + 0.75·lv) Global Resonance Grid Strength & 1.45^lv Cosmic Cores.';
      tipFormula = `Grid: ${gNow.toFixed(2)}× → ${gNxt.toFixed(2)}× · Cores: ${fmt(state, Math.pow(1.45, lvl), 2)}× → ${fmt(state, Math.pow(1.45, nxt), 2)}× · ${tipFormula}`;
    } else if (up.id === 'horizon_breaker') {
      const cosNow = Math.max(1.036, BALANCE.enemyHpCosmicWallExtra - lvl * 0.0094);
      const cosNext = Math.max(1.036, BALANCE.enemyHpCosmicWallExtra - (lvl + 1) * 0.0094);
      const omNow = Math.max(1.005, BALANCE.enemyHpOmegaWallExtra - lvl * 0.0085);
      const omNext = Math.max(1.005, BALANCE.enemyHpOmegaWallExtra - (lvl + 1) * 0.0085);
      const cosStr =
        cosNow <= 1.036 + 1e-9
          ? `${cosNow.toFixed(4)}×/Z (Floored)`
          : maxed
          ? `${cosNow.toFixed(4)}×/Z`
          : `${cosNow.toFixed(4)}× → ${cosNext.toFixed(4)}×/Z`;
      const omStr =
        omNow <= 1.005 + 1e-9
          ? `${omNow.toFixed(4)}×/Z (Floored)`
          : maxed
          ? `${omNow.toFixed(4)}×/Z`
          : `${omNow.toFixed(4)}× → ${omNext.toFixed(4)}×/Z`;
      tipBody = `${up.desc} Lowers exponential per-Zone enemy HP wall bases: Z${BALANCE.enemyHpCosmicWallStart}+ Cosmic Wall (-0.0094/lv, floor 1.0360×/Z: ${cosStr}); Z${BALANCE.enemyHpOmegaWallStart}+ Omega Wall (-0.0085/lv, floor 1.0050×/Z: ${omStr}).`;
      tipFormula = `Construct Power: ${fmt(state, Math.pow(3.6, lvl), 2)}× · ${tipFormula}`;
    }
    setTip(refs.row, `${up.name} (Lv.${lvl}/${up.maxLevel})`, tipBody, tipFormula);
  }

  for (const m of TRANSCENDENCE_MILESTONES) {
    const refs = dom.transcendMsNodes[m.id];
    const unlocked = tr.count >= m.count;
    refs.row.classList.toggle('unlocked', unlocked);
    refs.badge.className = `badge ${unlocked ? '' : 'cosmic'}`;
    refs.badge.textContent = unlocked ? 'ACTIVE' : `${tr.count}/${m.count}`;
    setTip(refs.row, m.title, m.desc, unlocked ? 'Milestone Active' : `Requires ${m.count} Transcendences`);
  }
}

export function renderStats(state) {
  const legCard = $('u1-legacy-card');
  if (legCard) legCard.classList.add('hidden');
  const mults = computeMultipliers(state);
  const stats = [
    ['Total Play Time', formatDuration(state.totalPlayTime)],
    ['Current Run Time', formatDuration(state.runTime)],
    ['Total Aether (All Time)', fmt(state, state.totalAetherAll)],
    ['Best Aether (Single Run)', fmt(state, state.bestAetherRun)],
    ['Global Forge Multiplier', `${fmt(state, mults.forgeMult)}×`],
    ['Global Construct Multiplier', `${fmt(state, mults.combatMult)}×`],
    ['Global Focus Speed', `${fmt(state, mults.focusSpeedMult)}×`],
    ['Forge Cost Divisor', `÷${fmt(state, mults.costDivisor)}`],
    ['Highest Rift Zone Ever', `Zone ${state.rift.maxZoneAll}`],
    [
      'Collapse / Conv / Eter / Trans',
      `${state.collapse.count} / ${state.convergence.count} / ${state.eternity.count} / ${state.transcendence?.count || 0}`,
    ],
  ];

  if (!dom.statsBuilt) {
    const host = $('stats-grid');
    host.innerHTML = '';
    dom.statValNodes = stats.map(([label]) => {
      const box = document.createElement('div');
      box.className = 'stat-box';
      box.innerHTML = `<div class="label">${label}</div><div class="val"></div>`;
      host.appendChild(box);
      return box.querySelector('.val');
    });
    dom.statsBuilt = true;
  }

  stats.forEach(([, val], i) => {
    dom.statValNodes[i].textContent = val;
  });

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
    resetConfBtn.textContent =
      skippedCount > 0 ? `Reset Confirmations (${skippedCount} skipped)` : 'Reset Confirmations';
  }

  const logSig = state.log.map((e) => `${e.t}:${e.text}`).join('|');
  if (logSig !== dom.lastLogSig) {
    dom.lastLogSig = logSig;
    $('chronicle-list').innerHTML = state.log
      .map(
        (entry) => `
          <li>
            <span class="chronicle-time">[${formatDuration(entry.t)}]</span>
            ${entry.text}
          </li>
        `
      )
      .join('');
  }
}

function bdRow(label, val, cls = '') {
  return `<div class="breakdown-row"><span class="bd-label">${label}</span><span class="bd-val ${cls}">${val}</span></div>`;
}

function bdTotal(label, val, cls = 'accent') {
  return `<div class="breakdown-row total"><span class="bd-label">${label}</span><span class="bd-val ${cls}">${val}</span></div>`;
}

export function renderCombatBreakdown(state) {
  const modal = $('combat-breakdown-modal');
  if (!modal || modal.classList.contains('hidden')) return;

  const mults = computeMultipliers(state);
  const cStats = getConstructStats(state, mults);
  const eStats = getEnemyStats(state);
  const stance = RIFT_STANCES.find((s) => s.id === state.rift.stance) || RIFT_STANCES[0];
  const sector = RIFT_SECTORS.find((s) => s.id === state.rift.sector) || RIFT_SECTORS[0];

  const zone = state.rift.zone;
  const cell = state.rift.cell;
  const n = state.rift.constructs;
  const synPer = BALANCE.constructSynergyPerUnit;
  const countFactor = n * (1 + synPer * n);

  // Construct multiplier factors (matching multipliers.mjs + rift.mjs)
  const perks = state.collapse.perks || {};
  const meta = state.convergence.upgrades || {};
  const eter = state.eternity?.upgrades || {};
  const trans = state.transcendence?.upgrades || {};
  const completed = state.challenges.completed || {};

  const refiningMult = mults.focusEffects.refining;
  const gridCombatMult = mults.grid.combatMult;
  const incCombatMult = mults.inc.combatMult;
  const relicCombatMult = 1 + state.rift.relicCombatLvl * 0.65;
  const constructPerkLvl = perks.iron_constructs || 0;
  const constructPerkMult = (1 + 0.85 * constructPerkLvl) * Math.pow(1.18, constructPerkLvl);
  const chalCombatMult =
    (completed.iron_rift ? 2.8 : 1.0) *
    (completed.shattered_time ? 4.0 : 1.0) *
    (completed.void_eclipse ? 5.0 : 1.0) *
    (completed.omega_gauntlet ? 17.0 : 1.0);
  const metaCombatMult = Math.pow(1.75, meta.chrono_mastery || 0);
  const eterCombatMult = Math.pow(4.25, eter.eternal_ascendance || 0) * Math.pow(6.8, eter.spire_breaker || 0);
  const transCombatMult = Math.pow(3.5, trans.cosmic_ascendance || 0) * Math.pow(3.6, trans.horizon_breaker || 0);
  const thermalHpMult = mults.grid.thermalHpMult || 1;

  // Enemy multiplier factors (matching rift.mjs)
  const spireBreaker = eter.spire_breaker || 0;
  const horizonBreaker = trans.horizon_breaker || 0;
  const baseZoneHp = BALANCE.enemyHpBase * Math.pow(BALANCE.enemyHpZoneGrowth, zone - 1);
  const baseZoneAtk = BALANCE.enemyAtkBase * Math.pow(BALANCE.enemyAtkZoneGrowth, zone - 1);
  const cellMult = 1 + (cell - 1) * 0.08;

  const earlyArmor = Math.pow(1.38, Math.min(9, Math.max(0, zone - 1)));
  const wall1 = Math.pow(BALANCE.enemyHpWallExtra, Math.max(0, zone - BALANCE.enemyHpWallStart));
  const midExtra = Math.max(1.04, BALANCE.enemyHpMidWallExtra - spireBreaker * 0.013);
  const wall2 = Math.pow(midExtra, Math.max(0, zone - BALANCE.enemyHpMidWallStart));
  const lateExtra = Math.max(1.108, BALANCE.enemyHpLateWallExtra - spireBreaker * 0.012);
  const wall3 = Math.pow(lateExtra, Math.max(0, zone - BALANCE.enemyHpLateWallStart));
  const hasCosmicWall = Number.isFinite(BALANCE.enemyHpCosmicWallStart);
  const cosmicExtra = hasCosmicWall ? Math.max(1.036, BALANCE.enemyHpCosmicWallExtra - horizonBreaker * 0.0094) : 1;
  const wall4 = hasCosmicWall ? Math.pow(cosmicExtra, Math.max(0, zone - BALANCE.enemyHpCosmicWallStart)) : 1;
  const hasOmegaWall = Number.isFinite(BALANCE.enemyHpOmegaWallStart);
  const omegaExtra = hasOmegaWall ? Math.max(1.005, BALANCE.enemyHpOmegaWallExtra - horizonBreaker * 0.0085) : 1;
  const wall5 = hasOmegaWall ? Math.pow(omegaExtra, Math.max(0, zone - BALANCE.enemyHpOmegaWallStart)) : 1;
  const atkWallMid = Math.pow(1.12, Math.max(0, zone - BALANCE.enemyHpMidWallStart));
  const atkWallCosmic = hasCosmicWall ? Math.pow(1.08, Math.max(0, zone - BALANCE.enemyHpCosmicWallStart)) : 1;

  const activeChal = state.challenges.active;
  const chalHp =
    activeChal === 'iron_rift' ? 2.5 :
    activeChal === 'shattered_time' ? 3.5 :
    activeChal === 'cosmic_entropy' ? 4.0 :
    activeChal === 'omega_gauntlet' ? 6.0 : 1.0;
  const chalAtk =
    activeChal === 'iron_rift' ? 1.7 :
    activeChal === 'omega_gauntlet' ? 2.5 : 1.0;

  const shardBase = (1 + zone * 0.7) * (eStats.isBoss ? 3.5 : 1);
  const shardDrop = shardBase * mults.lootMult;

  const sig = `${n}|${zone}|${cell}|${cStats.attack.toPrecision(6)}|${cStats.maxHp.toPrecision(6)}|${eStats.maxHp.toPrecision(6)}|${eStats.attack.toPrecision(6)}|${mults.attackSpeed.toPrecision(5)}|${mults.lootMult.toPrecision(5)}|${stance.id}|${sector.id}|${activeChal || ''}|${state.settings.notation}`;
  if (sig === dom.lastBreakdownSig) return;
  dom.lastBreakdownSig = sig;

  const bdGroup = (title) => `<div class="bd-group-hdr">${title}</div>`;
  $('cb-construct-title').textContent = `Construct Squad (${n} Deployed)`;
  const cRows = [
    bdGroup('Base & Squad'),
    bdRow('Base per Construct', `${BALANCE.constructBaseAtk} ATK / ${BALANCE.constructBaseHp} HP`),
    bdRow(`Squad Synergy (${n} × (1 + ${synPer}×${n}))`, `×${fmt(state, countFactor, 2)}`),
    bdGroup('Mid-Run Systems'),
    bdRow(`Refining Focus (Lv.${state.focus.levels.refining || 0})`, `×${fmt(state, refiningMult, 2)}`),
    bdRow('Resonance Grid', `×${fmt(state, gridCombatMult, 2)}`),
    bdRow(`Relic Aether Plating (Lv.${state.rift.relicCombatLvl})`, `×${fmt(state, relicCombatMult, 2)}`),
    bdGroup('Permanent & Prestige'),
    bdRow('Temporal Incubators', `×${fmt(state, incCombatMult, 2)}`),
    bdRow(`Tempered Constructs Perk (Lv.${constructPerkLvl})`, `×${fmt(state, constructPerkMult, 2)}`),
    bdRow('Completed Challenges', `×${fmt(state, chalCombatMult, 2)}`),
    bdRow(`Convergence (Chrono Mastery Lv.${meta.chrono_mastery || 0})`, `×${fmt(state, metaCombatMult, 2)}`),
    bdRow('Eternity Upgrades', `×${fmt(state, eterCombatMult, 2)}`),
  ];
  if (transCombatMult > 1 || (state.transcendence?.count || 0) > 0 || state.milestones?.transcendenceUnlocked) {
    cRows.push(bdRow('Transcendence Upgrades', `×${fmt(state, transCombatMult, 2)}`));
  }
  cRows.push(
    bdGroup('Stance & Modifiers'),
    bdRow(`Squad Stance (${stance.name})`, `ATK ×${stance.atkMult} / HP ×${stance.defMult}`),
    bdRow(`Rift Piercer (Lv.${mults.piercerLvl})`, `ATK ×${fmt(state, mults.piercerDmgMult, 2)}`),
    bdRow(
      'Thermal Load HP Modifier',
      `HP ×${thermalHpMult.toFixed(2)}`,
      thermalHpMult < 1 ? 'warn' : ''
    ),
    bdTotal('Final Squad ATK', `${fmt(state, cStats.attack)} ATK`, 'good'),
    bdTotal('Final Squad Max HP', `${fmt(state, cStats.maxHp)} HP`, 'good')
  );
  $('cb-construct-rows').innerHTML = cRows.join('');

  $('cb-speed-rows').innerHTML = [
    bdRow(`Probing Focus (Lv.${state.focus.levels.probing || 0})`, `${mults.attackSpeed.toFixed(2)} swings/s`),
    bdTotal('Effective Attack Speed', `${mults.attackSpeed.toFixed(2)} / sec`, 'accent'),
  ].join('');

  $('cb-enemy-title').textContent = eStats.isBoss
    ? `★ Zone ${zone} Boss (Cell ${cell}/${BALANCE.cellsPerZone})`
    : `Rift Sentinel (Zone ${zone} · Cell ${cell}/${BALANCE.cellsPerZone})`;

  const eRows = [
    bdRow(`Base Zone ${zone} Scaling`, `${fmt(state, baseZoneHp)} HP / ${fmt(state, baseZoneAtk)} ATK`),
    bdRow(`Cell #${cell} Progress`, `HP ×${cellMult.toFixed(2)}`),
  ];
  if (earlyArmor > 1) eRows.push(bdRow('Early-Zone Armor (Z2–Z10)', `HP ×${fmt(state, earlyArmor, 2)}`, 'warn'));
  if (wall1 > 1) eRows.push(bdRow(`Wall 1 (Z > ${BALANCE.enemyHpWallStart})`, `HP ×${fmt(state, wall1, 2)}`, 'warn'));
  if (wall2 > 1) {
    eRows.push(
      bdRow(
        `Wall 2 (Z > ${BALANCE.enemyHpMidWallStart}${spireBreaker > 0 ? `, Spire Breaker -${(spireBreaker * 0.013).toFixed(3)}` : ''})`,
        `HP ×${fmt(state, wall2, 2)} / ATK ×${fmt(state, atkWallMid, 2)}`,
        'warn'
      )
    );
  }
  if (wall3 > 1) {
    eRows.push(
      bdRow(
        `Wall 3 (Z > ${BALANCE.enemyHpLateWallStart}${spireBreaker > 0 ? `, Spire Breaker -${(spireBreaker * 0.012).toFixed(3)}` : ''})`,
        `HP ×${fmt(state, wall3, 2)}`,
        'warn'
      )
    );
  }
  if (wall4 > 1) {
    eRows.push(
      bdRow(
        `Cosmic Wall (Z > ${BALANCE.enemyHpCosmicWallStart}${horizonBreaker > 0 ? `, Horizon Breaker -${(horizonBreaker * 0.0094).toFixed(4)}` : ''})`,
        `HP ×${fmt(state, wall4, 2)} / ATK ×${fmt(state, atkWallCosmic, 2)}`,
        'warn'
      )
    );
  }
  if (wall5 > 1) {
    eRows.push(
      bdRow(
        `Omega Wall (Z > ${BALANCE.enemyHpOmegaWallStart}${horizonBreaker > 0 ? `, Horizon Breaker -${(horizonBreaker * 0.0085).toFixed(4)}` : ''})`,
        `HP ×${fmt(state, wall5, 2)}`,
        'warn'
      )
    );
  }
  if (eStats.isBoss) {
    eRows.push(bdRow('Zone Boss Multiplier', `HP ×${BALANCE.bossHpMult} / ATK ×${BALANCE.bossAtkMult}`, 'warn'));
  }
  if (chalHp > 1 || chalAtk > 1) {
    eRows.push(bdRow(`Active Challenge (${activeChal})`, `HP ×${chalHp} / ATK ×${chalAtk}`, 'warn'));
  }
  eRows.push(
    bdRow(`Rift Sector (${sector.name})`, `HP ×${sector.hpMult} / ATK ×${sector.atkMult}`),
    bdTotal('Final Enemy Max HP', `${fmt(state, eStats.maxHp)} HP`, 'warn'),
    bdTotal('Final Enemy ATK', `${fmt(state, eStats.attack)} ATK`, 'warn')
  );
  $('cb-enemy-rows').innerHTML = eRows.join('');

  const lTitle = $('cb-loot-title');
  if (lTitle) lTitle.textContent = 'Relic Shard Drop Multiplier';
  const dropBd = getRelicDropBreakdown(state, mults);
  $('cb-loot-rows').innerHTML = [
    `<div class="bd-group-hdr">RELIC SHARD DROP (${dropBd.isBoss ? `Z${dropBd.zone} BOSS` : `Z${dropBd.zone} CELL`})</div>`,
    ...dropBd.rows.map((r) => bdRow(r.label, r.detail || `×${fmt(state, r.value, 2)}`)),
    bdTotal('Expected Relic Shards / Kill', `${fmt(state, dropBd.total, 1)} Shards`, 'accent'),
  ].join('');
}

// ============================================================================
// RUN ANALYTICS & DYNAMIC LINEAR/LOG SVG GRAPHS (Shared across both Continua)
// ============================================================================

let lastAnalyticsSig = '';
let lastAnalyticsLayerKeySig = '';
let lastGraphHoverData = null;

export function clearStatsGraphHover() {
  const layer = $('sg-hover-layer');
  if (layer) layer.classList.add('hidden');
  const callout = $('stats-hover-callout');
  if (callout) callout.classList.add('hidden');
}

export function updateStatsGraphHover(clientX, clientY) {
  const data = lastGraphHoverData;
  const svg = $('stats-graph-svg');
  const wrap = $('stats-chart-wrap');
  const layer = $('sg-hover-layer');
  const callout = $('stats-hover-callout');
  if (!data || !data.pts.length || !svg || !wrap || !layer || !callout) {
    clearStatsGraphHover();
    return;
  }
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const vx = ((clientX - rect.left) / rect.width) * data.W;
  const vy = ((clientY - rect.top) / rect.height) * data.H;
  if (vx < data.L - 14 || vx > data.R + 14 || vy < data.T - 14 || vy > data.B + 14) {
    clearStatsGraphHover();
    return;
  }

  let best = null;
  let bestDistSq = Infinity;
  for (const pt of data.pts) {
    const dx = pt.px - vx;
    const dy = pt.py - vy;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = pt;
    }
  }
  if (!best) {
    clearStatsGraphHover();
    return;
  }

  const vLine = $('sg-cross-v');
  const hLine = $('sg-cross-h');
  const ring = $('sg-active-ring');
  const dot = $('sg-active-dot');
  if (vLine) {
    vLine.setAttribute('x1', best.px.toFixed(1));
    vLine.setAttribute('x2', best.px.toFixed(1));
  }
  if (hLine) {
    hLine.setAttribute('y1', best.py.toFixed(1));
    hLine.setAttribute('y2', best.py.toFixed(1));
  }
  if (ring) {
    ring.setAttribute('cx', best.px.toFixed(1));
    ring.setAttribute('cy', best.py.toFixed(1));
    ring.setAttribute('stroke', best.color);
  }
  if (dot) {
    dot.setAttribute('cx', best.px.toFixed(1));
    dot.setAttribute('cy', best.py.toFixed(1));
    dot.setAttribute('fill', best.color);
  }
  layer.classList.remove('hidden');

  callout.innerHTML = `
    <div class="sg-co-head">
      <span class="sg-co-run"><span class="legend-swatch" style="background:${best.color};"></span>${escSvgAttr(best.label)}</span>
      <span class="sg-co-zone">${escSvgAttr(best.badgeText)}</span>
    </div>
    <div class="sg-co-val" style="color:${best.color};">${escSvgAttr(best.valStr)}</div>
    <div class="sg-co-meta">${escSvgAttr(best.metricName)} · ${escSvgAttr(best.elapsedStr)}${best.pendingStr ? ` · +${escSvgAttr(best.pendingStr)}` : ''}</div>
    ${best.resetTag ? `<div class="sg-co-reset-tag">${escSvgAttr(best.resetTag)}</div>` : ''}
  `;
  callout.classList.remove('hidden');

  const wrapRect = wrap.getBoundingClientRect();
  const pxInWrap = (rect.left - wrapRect.left) + (best.px / data.W) * rect.width;
  const pyInWrap = (rect.top - wrapRect.top) + (best.py / data.H) * rect.height;
  const coW = callout.offsetWidth || 168;
  const coH = callout.offsetHeight || 58;
  const flipLeft = best.px > data.W * 0.56 || pxInWrap + coW + 16 > wrapRect.width;
  const left = flipLeft ? Math.max(6, pxInWrap - coW - 12) : Math.min(wrapRect.width - coW - 6, pxInWrap + 12);
  const top = Math.max(6, Math.min(wrapRect.height - coH - 6, pyInWrap - coH / 2));
  callout.style.left = `${left.toFixed(0)}px`;
  callout.style.top = `${top.toFixed(0)}px`;
}

function escSvgAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtAxisTick(state, val, unit = 'num') {
  if (!Number.isFinite(val)) return '0';
  if (unit === 'sec') {
    if (val >= 3600) return `${(val / 3600).toFixed(1)}h`;
    if (val >= 60) return `${(val / 60).toFixed(1)}m`;
    return `${val.toFixed(val < 10 ? 1 : 0)}s`;
  }
  if (unit === 'min') {
    if (val >= 60) return `${(val / 60).toFixed(1)}h`;
    return `${val.toFixed(val < 10 ? 1 : 0)}m`;
  }
  if (val === 0) return '0';
  return fmt(state, val, val < 10 ? 1 : 0);
}

const LAYER_META = {
  shards: { label: 'Collapse', color: '#a855f7' },
  chronons: { label: 'Convergence', color: '#38bdf8' },
  essence: { label: 'Eternity', color: '#f59e0b' },
  cores: { label: 'Transcendence', color: '#e879f9' },
  void_shards: { label: 'Void Collapse', color: '#a855f7' },
  prisms: { label: 'Astral Fracture', color: '#e879f9' },
  pearls: { label: 'Reckoning', color: '#f59e0b' },
  echoes: { label: 'Sovereign Ascension', color: '#fbbf24' },
};

export function renderStatsAnalytics(state) {
  const svg = $('stats-graph-svg');
  if (!svg) return;

  const rawMetric = state.settings?.graphMetric || 'prestige_hr';
  const hasXp = state.universe === 2 || state.universe === 3 || state.universe === 4;
  let baseMetric = rawMetric === 'prestige_hr' ? 'prestige' : rawMetric;
  if (baseMetric === 'warden_xp' && !hasXp) baseMetric = 'prestige';
  const isWardenXp = baseMetric === 'warden_xp';
  const isRateMetric = baseMetric === 'prestige' || isWardenXp;
  const rateMode = state.settings?.graphRateMode === 'cum' ? 'cum' : 'hr';
  const seriesMetric = isRateMetric ? (rateMode === 'cum' ? 'prestige' : 'prestige_hr') : baseMetric;

  const scaleMode = state.settings?.graphScale || 'auto';
  const compareMode = state.settings?.graphCompare || 'prev_best';
  const xAxis = state.settings?.graphXAxis === 'sub' ? 'sub' : 'time';
  const isU2 = state.universe === 2;
  const isU3 = state.universe === 3;
  const isU4 = state.universe === 4;

  // 0. Unlocked Prestige Layer Selector (persistent DOM, shown when 2+ layers unlocked and not viewing Warden/Sentinel XP)
  const unlockedLayers = getUnlockedTelemetryLayers(state);
  const reqLayer = state.settings?.graphLayer || 'auto';
  const activeLayerObj =
    reqLayer !== 'auto'
      ? unlockedLayers.find((l) => l.key === reqLayer) || unlockedLayers[unlockedLayers.length - 1]
      : unlockedLayers[unlockedLayers.length - 1];
  const activeLayer =
    activeLayerObj?.key || (isU4 ? 'axiom_shards' : isU3 ? 'echoes' : isU2 ? 'void_shards' : 'shards');

  const layerRow = $('stats-layer-row');
  const layerGroup = $('stats-layer-group');
  if (layerRow && layerGroup) {
    layerRow.classList.toggle('hidden', isWardenXp || unlockedLayers.length <= 1);
    const lSig = unlockedLayers.map((l) => l.key).join(',');
    if (lSig !== lastAnalyticsLayerKeySig) {
      lastAnalyticsLayerKeySig = lSig;
      layerGroup.innerHTML = '';
      for (const l of unlockedLayers) {
        const btn = document.createElement('button');
        btn.className = 'chip';
        btn.dataset.graphLayer = l.key;
        btn.textContent = l.shortLabel || l.label;
        setTip(btn, `Prestige Cycle: ${l.label}`, `Track true cycle time, ${l.subLabel.toLowerCase()}, and ${l.label}/hr across prestiges.`);
        layerGroup.appendChild(btn);
      }
    }
    for (const btn of layerGroup.querySelectorAll('[data-graph-layer]')) {
      btn.classList.toggle('active', btn.dataset.graphLayer === activeLayer);
    }
  }

  // 1. Unified Per-Layer (or Per-Reset XP) Cycle Metrics & Live KPI Pills
  const cm = (isWardenXp ? getXpCycleMetric(state) : null) || getCycleMetricForLayer(state, activeLayer);
  const isLayer1 = (cm.tierIndex || 0) === 0;
  const curCycle = cm.currentCycle || { cycleSec: 0, subCount: 0, maxZone: 0, peakPerHr: 0, points: [] };
  const pastCycles = Array.isArray(cm.pastCycles) ? cm.pastCycles : [];

  const peakRate = Math.max(cm.peakPerHr || 0, cm.perHr || 0);
  $('kpi-cur-rate-label').textContent = `Current ${cm.shortLabel || cm.label}/hr`;
  $('kpi-cur-rate').textContent = `${fmt(state, cm.perHr || 0, 1)}/hr`;
  setTip(
    $('kpi-cur-rate').closest('.kpi-pill'),
    `Current ${cm.label} Cycle`,
    `Cycle elapsed: ${formatDuration(cm.cycleSec || 0)} · ${cm.subCount || 0} ${cm.subLabel} · Max Z${cm.maxZone || 0}.`,
    `${isWardenXp ? 'Earned this reset' : 'Pending'}: +${fmt(state, cm.pending || 0, 0)} (${fmt(state, cm.perHr || 0, 1)}/hr)`
  );
  $('kpi-peak-rate-label').textContent = `Peak This Cycle`;
  $('kpi-peak-rate').textContent = `${fmt(state, peakRate, 1)}/hr`;

  const kpi3Lbl = $('kpi-avg-zone-label');
  if (kpi3Lbl) kpi3Lbl.textContent = `Avg Time / ${cm.subSingular || 'Zone'}`;
  const curStepTimes = extractCycleSeries(curCycle, 'zone_time', 'sub', isLayer1);
  if (curStepTimes.length > 0) {
    const avgSec = curStepTimes.reduce((acc, pt) => acc + (pt.y || 0), 0) / curStepTimes.length;
    $('kpi-avg-zone').textContent = avgSec >= 60 ? formatDuration(avgSec) : `${avgSec.toFixed(1)}s`;
  } else {
    $('kpi-avg-zone').textContent = '—';
  }

  let bestCycle = null;
  for (const c of pastCycles) {
    if (!bestCycle || (c.perHr || 0) > (bestCycle.perHr || 0)) bestCycle = c;
  }
  const bestEl = $('kpi-best-run');
  if (bestCycle && (bestCycle.perHr || 0) > 0) {
    bestEl.textContent = `${fmt(state, bestCycle.perHr || 0, 1)}/hr`;
    setTip(
      bestEl.closest('.kpi-pill'),
      `Best ${cm.label} Cycle`,
      `Earned +${fmt(state, bestCycle.reward || 0, 0)} in ${formatDuration(bestCycle.cycleSec || 0)} (${bestCycle.subCount || 0} ${cm.subLabel}, Max Z${bestCycle.maxZone || 0}).`,
      `True Cycle Rate: ${fmt(state, bestCycle.perHr || 0, 1)}/hr`
    );
  } else {
    bestEl.textContent = '—';
    setTip(
      bestEl.closest('.kpi-pill'),
      `Best ${cm.label} Cycle (Last 20)`,
      isWardenXp
        ? `Complete any prestige reset to archive its ${cm.shortLabel} curve.`
        : `Complete a ${cm.label} prestige to archive its cycle curve.`
    );
  }

  // 2. Toggle active pills & contextual labels (persistent DOM)
  for (const btn of document.querySelectorAll('#stats-metric-group [data-graph-metric]')) {
    const mKey = btn.dataset.graphMetric;
    if (mKey === 'warden_xp') {
      btn.classList.toggle('hidden', !hasXp);
      btn.textContent = isU2 ? 'Sentinel XP' : 'Warden XP';
    } else if (mKey === 'dust') {
      btn.textContent = isU2 ? 'Void Dust' : isU3 ? 'Sovereign Dust' : isU4 ? 'Axiom Dust' : 'Relic Shards';
    } else if (mKey === 'zone_time') {
      btn.textContent = cm.stepMetricLabel || 'Time / Zone';
    }
    btn.classList.toggle('active', mKey === baseMetric);
  }
  const yAxisBar = $('stats-yaxis-bar');
  if (yAxisBar) yAxisBar.classList.toggle('hidden', !isRateMetric);
  const rateGroup = $('stats-rate-group');
  if (rateGroup) {
    rateGroup.classList.toggle('hidden', !isRateMetric);
    for (const btn of rateGroup.querySelectorAll('[data-graph-rate]')) {
      btn.classList.toggle('active', btn.dataset.graphRate === rateMode);
    }
  }
  for (const btn of document.querySelectorAll('#stats-scale-group [data-graph-scale]')) {
    btn.classList.toggle('active', btn.dataset.graphScale === scaleMode);
  }
  for (const btn of document.querySelectorAll('#stats-compare-group [data-graph-compare]')) {
    btn.classList.toggle('active', btn.dataset.graphCompare === compareMode);
  }
  for (const btn of document.querySelectorAll('#stats-xaxis-group [data-graph-x]')) {
    btn.classList.toggle('active', btn.dataset.graphX === xAxis);
  }
  const subAxisBtn = $('btn-xaxis-sub');
  if (subAxisBtn) subAxisBtn.textContent = isLayer1 ? (cm.subLabel || 'Zones') : `# ${cm.subLabel || 'Steps'}`;
  const capEl = $('stats-chart-caption');
  if (capEl) {
    capEl.textContent =
      xAxis === 'time'
        ? `X-Axis: ${cm.shortLabel || cm.label} Cycle Time${!isLayer1 ? ` (dashed verticals = ${cm.subLabel})` : ''} · Hover any point for exact values.`
        : `X-Axis: ${cm.subLabel || 'Zones'} · Hover any point to compare Current vs Past Cycles.`;
  }

  // 3. Memoization check before rebuilding SVG
  const curPtsArr = Array.isArray(curCycle.points) ? curCycle.points : [];
  const lastCurPt = curPtsArr.length > 0 ? curPtsArr[curPtsArr.length - 1] : null;
  const lastPastC = pastCycles.length > 0 ? pastCycles[pastCycles.length - 1] : null;
  const sig = [
    state.universe,
    baseMetric,
    rateMode,
    scaleMode,
    compareMode,
    xAxis,
    isWardenXp ? cm.layer : activeLayer,
    state.settings?.notation || 'standard',
    curPtsArr.length,
    curCycle.subCount || 0,
    lastCurPt ? `${Math.round(lastCurPt[0])}:${lastCurPt[1]}:${lastCurPt[2]}:${Number(lastCurPt[3] || 0).toPrecision(4)}` : '-',
    pastCycles.length,
    lastPastC ? `${lastPastC.id || lastPastC.at}:${lastPastC.points?.length || 0}` : '-',
  ].join('|');
  if (sig === lastAnalyticsSig) return;
  lastAnalyticsSig = sig;

  // 4. Assemble overlaid cycle curves (comparison curves first, Current Cycle on top!)
  const curColor = isU2 ? '#e879f9' : '#38bdf8';
  const curves = [];
  const cycleTag = (c, prefix) =>
    isLayer1 ? `${prefix} (Z${c.maxZone || 0})` : `${prefix} (${c.subCount || 0} ${cm.subLabel})`;

  if (compareMode === 'prev_best') {
    const prev = pastCycles.length > 0 ? pastCycles[pastCycles.length - 1] : null;
    if (bestCycle && bestCycle !== prev && Array.isArray(bestCycle.points) && bestCycle.points.length > 0) {
      curves.push({
        label: cycleTag(bestCycle, 'Best'),
        color: '#10b981',
        dash: '2.5,3.5',
        width: 1.8,
        opacity: 0.85,
        isCurrent: false,
        pts: extractCycleSeries(bestCycle, seriesMetric, xAxis, isLayer1),
      });
    }
    if (prev && Array.isArray(prev.points) && prev.points.length > 0) {
      const pfx = prev === bestCycle ? 'Prev / Best' : 'Prev';
      curves.push({
        label: cycleTag(prev, pfx),
        color: '#f59e0b',
        dash: '6,4',
        width: 1.9,
        opacity: 0.85,
        isCurrent: false,
        pts: extractCycleSeries(prev, seriesMetric, xAxis, isLayer1),
      });
    }
  } else if (compareMode === 'last5') {
    const recent = pastCycles.slice(-4);
    const palette = ['#60a5fa', '#fb7185', '#10b981', '#f59e0b'];
    for (let i = 0; i < recent.length; i++) {
      const c = recent[i];
      if (!Array.isArray(c.points) || c.points.length === 0) continue;
      const ago = recent.length - i;
      curves.push({
        label: cycleTag(c, `Cycle -${ago}`),
        color: palette[palette.length - recent.length + i] || '#94a3b8',
        dash: '5,3',
        width: 1.7,
        opacity: 0.5 + (i / Math.max(1, recent.length)) * 0.35,
        isCurrent: false,
        pts: extractCycleSeries(c, seriesMetric, xAxis, isLayer1),
      });
    }
  }
  const curSeries = extractCycleSeries(curCycle, seriesMetric, xAxis, isLayer1);
  curves.push({
    label: 'Current Cycle',
    color: curColor,
    dash: '',
    width: 2.5,
    opacity: 1,
    isCurrent: true,
    pts: curSeries,
  });

  // Update dynamic legend
  const legendEl = $('stats-run-legend');
  if (legendEl) {
    const items = curves
      .filter((c) => c.pts.length > 0)
      .reverse()
      .map(
        (c) =>
          `<span class="legend-item"><span class="legend-swatch" style="background:${c.color};${c.dash ? 'opacity:0.8;' : ''}"></span>${escSvgAttr(c.label)}</span>`
      );
    if (xAxis === 'time' && !isLayer1 && curSeries.some((p) => p.isSubReset)) {
      items.push(`<span class="legend-item" style="color:#fbbf24;">◆ ${escSvgAttr(cm.subSingular || 'Sub')} Reset</span>`);
    }
    legendEl.innerHTML = items.join('');
  }

  // 5. Shared X-Axis & Dynamic Linear/Log Y-Axis
  const W = 640;
  const H = 240;
  const L = 62;
  const R = 622;
  const T = 16;
  const B = 206;
  const plotW = R - L;
  const plotH = B - T;

  const allY = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let totalPts = 0;
  for (const c of curves) {
    for (const pt of c.pts) {
      totalPts++;
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      allY.push(pt.y || 0);
    }
  }

  const unit = seriesMetric === 'zone_time' || seriesMetric === 'step_time' ? 'sec' : seriesMetric === 'cum_time' || seriesMetric === 'total_time' ? 'min' : 'num';
  const effScale = chooseAxisScale(allY, scaleMode);
  const scaleBadge = $('stats-scale-badge');
  if (scaleBadge) {
    const scaleLbl = effScale === 'log' ? 'Log' : 'Linear';
    scaleBadge.textContent = scaleMode === 'auto' ? `Scale: ${scaleLbl} (Auto)` : `Scale: ${scaleLbl}`;
    scaleBadge.className = `badge ${effScale === 'log' ? 'purple' : ''}`;
    setTip(
      scaleBadge,
      `Y-Axis Scale: ${scaleLbl}${scaleMode === 'auto' ? ' (Auto)' : ' (Manual)'}`,
      'Auto mode switches to Logarithmic whenever plotted values span >= 100× (2+ orders of magnitude) and uses Linear for bounded metrics.',
      `Mode: ${scaleMode} → Active: ${effScale}`
    );
  }

  if (totalPts === 0) {
    lastGraphHoverData = null;
    clearStatsGraphHover();
    svg.innerHTML = `<rect x="${L}" y="${T}" width="${plotW}" height="${plotH}" rx="8" fill="rgba(15,23,42,0.45)" stroke="rgba(148,163,184,0.18)" /><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#94a3b8" font-size="13">Clear Rift Zones to plot ${escSvgAttr(cm.label)} Cycle curves (Current vs Past Cycles).</text>`;
    return;
  }

  if (maxX <= minX) maxX = minX + 1;
  const xToPx = (x) => L + ((x - minX) / (maxX - minX)) * plotW;

  let maxVal = 0;
  let minPos = Infinity;
  for (const v of allY) {
    if (Number.isFinite(v) && v > maxVal) maxVal = v;
    if (Number.isFinite(v) && v > 0 && v < minPos) minPos = v;
  }
  if (!Number.isFinite(minPos)) minPos = 1;

  let yToPx;
  const gridTicks = [];
  if (effScale === 'log') {
    const logMin = Math.floor(Math.log10(Math.max(1e-6, minPos)));
    const logMax = Math.max(logMin + 1, Math.ceil(Math.log10(Math.max(minPos * 10, maxVal))));
    const span = logMax - logMin;
    yToPx = (val) => {
      const lv = val > 0 ? Math.log10(val) : logMin;
      const t = Math.max(0, Math.min(1, (lv - logMin) / span));
      return B - t * plotH;
    };
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const v = Math.pow(10, logMin + (span * i) / steps);
      gridTicks.push({ y: B - (i / steps) * plotH, label: fmtAxisTick(state, v, unit) });
    }
  } else {
    const yMax = Math.max(1e-6, maxVal * 1.1);
    yToPx = (val) => {
      const t = Math.max(0, Math.min(1, (val || 0) / yMax));
      return B - t * plotH;
    };
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      gridTicks.push({ y: B - (i / steps) * plotH, label: fmtAxisTick(state, (yMax * i) / steps, unit) });
    }
  }

  const metricName =
    seriesMetric === 'prestige_hr' ? `${cm.shortLabel || cm.label}/hr` :
    seriesMetric === 'prestige' ? cm.label :
    seriesMetric === 'zone_time' || seriesMetric === 'step_time' ? (cm.stepMetricLabel || 'Time / Zone') :
    seriesMetric === 'cum_time' || seriesMetric === 'total_time' ? 'Cycle Time' :
    seriesMetric === 'aether' ? 'Run Aether' :
    isU2 ? 'Void Dust' : isU3 ? 'Sovereign Dust' : isU4 ? 'Axiom Dust' : 'Relic Shards';

  const parts = [];
  parts.push(
    `<defs><linearGradient id="af-area-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${curColor}" stop-opacity="0.26" /><stop offset="100%" stop-color="${curColor}" stop-opacity="0.02" /></linearGradient></defs>`
  );

  for (const tk of gridTicks) {
    parts.push(
      `<line x1="${L}" y1="${tk.y.toFixed(1)}" x2="${R}" y2="${tk.y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3,3" />`
    );
    parts.push(
      `<text x="${L - 8}" y="${(tk.y + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="10.5">${escSvgAttr(tk.label)}</text>`
    );
  }
  parts.push(`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="rgba(148,163,184,0.35)" />`);

  // Vertical Sub-Prestige Markers (isSubReset === 1) on Time X-Axis for Layer 2+
  if (xAxis === 'time' && !isLayer1) {
    for (const pt of curSeries) {
      if (pt.isSubReset) {
        const mx = xToPx(pt.x).toFixed(1);
        parts.push(
          `<line class="sg-sub-marker" x1="${mx}" y1="${T}" x2="${mx}" y2="${B}" stroke="rgba(251,191,36,0.28)" stroke-dasharray="2,3" stroke-width="1.2" />`
        );
      }
    }
  }

  // X-Axis ticks (Time in min/hr OR Zones / Sub-Prestiges)
  const fmtXLabel = (xv) => {
    if (xAxis === 'time') return fmtAxisTick(state, xv, 'min');
    if (isLayer1) return `Zone ${Math.round(xv)}`;
    return `${cm.subSingular || 'Step'} #${Math.round(xv)}`;
  };
  const midX = (minX + maxX) / 2;
  parts.push(`<text x="${L}" y="${H - 8}" text-anchor="start" fill="#94a3b8" font-size="10.5">${escSvgAttr(fmtXLabel(minX))}</text>`);
  if (maxX - minX >= 2 || xAxis === 'time') {
    parts.push(`<text x="${xToPx(midX).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#94a3b8" font-size="10.5">${escSvgAttr(fmtXLabel(midX))}</text>`);
  }
  parts.push(`<text x="${R}" y="${H - 8}" text-anchor="end" fill="#94a3b8" font-size="10.5">${escSvgAttr(fmtXLabel(maxX))}</text>`);

  // Draw curves + interactive hover points + collect instant crosshair metadata
  const hoverPts = [];
  for (const c of curves) {
    if (c.pts.length === 0) continue;
    const coords = c.pts.map((pt) => ({
      px: xToPx(pt.x),
      py: yToPx(pt.y),
      pt,
    }));
    if (coords.length >= 2) {
      const polyStr = coords.map((q) => `${q.px.toFixed(1)},${q.py.toFixed(1)}`).join(' ');
      if (c.isCurrent) {
        const areaStr = `${coords[0].px.toFixed(1)},${B} ${polyStr} ${coords[coords.length - 1].px.toFixed(1)},${B}`;
        parts.push(`<polygon fill="url(#af-area-grad)" points="${areaStr}" />`);
      }
      parts.push(
        `<polyline fill="none" stroke="${c.color}" stroke-width="${c.width}" stroke-opacity="${c.opacity}"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''} points="${polyStr}" />`
      );
    }
    const stride = coords.length > 50 ? Math.ceil(coords.length / 40) : 1;
    for (let i = 0; i < coords.length; i++) {
      const { px, py, pt } = coords[i];
      const valStr =
        unit === 'sec'
          ? pt.y >= 60 ? formatDuration(pt.y) : `${pt.y.toFixed(1)}s`
          : unit === 'min'
          ? formatDuration(pt.y * 60)
          : seriesMetric === 'prestige_hr'
          ? `${fmt(state, pt.y, 1)}/hr`
          : fmt(state, pt.y, 2);
      const elapsedStr = formatDuration(pt.cycleSec || 0);
      const pendingStr = pt.pending > 0 ? fmt(state, pt.pending, 0) : '';
      const badgeText = isLayer1
        ? `Z${pt.zone}`
        : `${cm.subSingular || 'Sub'} #${pt.subCount || 0} · Z${pt.zone}`;
      const resetTag =
        !isLayer1 && pt.isSubReset ? `◆ ${cm.subSingular || 'Sub'} #${pt.subCount || 0} Reset` : '';
      hoverPts.push({
        px,
        py,
        color: c.color,
        label: c.label,
        badgeText,
        resetTag,
        valStr,
        metricName,
        elapsedStr,
        pendingStr,
      });
      if (i !== 0 && i !== coords.length - 1 && !pt.isSubReset && i % stride !== 0) continue;
      if (xAxis === 'time' && !isLayer1 && pt.isSubReset) {
        const d = 5.2;
        parts.push(
          `<polygon class="sg-diamond" points="${px.toFixed(1)},${(py - d).toFixed(1)} ${(px + d).toFixed(1)},${py.toFixed(1)} ${px.toFixed(1)},${(py + d).toFixed(1)} ${(px - d).toFixed(1)},${py.toFixed(1)}" fill="#fbbf24" stroke="#0f172a" stroke-width="1.2" pointer-events="none" />`
        );
      } else {
        const r = c.isCurrent ? 3.5 : 2.8;
        parts.push(
          `<circle class="graph-pt" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${c.color}" fill-opacity="${c.opacity}" pointer-events="none" />`
        );
      }
      parts.push(
        `<circle class="sg-hit" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="10" fill="transparent" />`
      );
    }
  }

  parts.push(
    `<g id="sg-hover-layer" class="hidden" pointer-events="none">` +
      `<line id="sg-cross-v" x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="rgba(226,232,240,0.4)" stroke-dasharray="3,3" stroke-width="1.2" />` +
      `<line id="sg-cross-h" x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="rgba(226,232,240,0.4)" stroke-dasharray="3,3" stroke-width="1.2" />` +
      `<circle id="sg-active-ring" cx="${L}" cy="${B}" r="6.5" fill="none" stroke="${curColor}" stroke-width="2" class="sg-active-ring" />` +
      `<circle id="sg-active-dot" cx="${L}" cy="${B}" r="4" fill="${curColor}" />` +
    `</g>`
  );

  lastGraphHoverData = { L, R, T, B, W, H, pts: hoverPts };
  clearStatsGraphHover();
  svg.innerHTML = parts.join('');
}
