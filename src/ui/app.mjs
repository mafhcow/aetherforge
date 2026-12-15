/**
 * Browser application controller: bootstrap, 20 FPS tick loop, cookie autosave,
 * modal lifecycle, and delegated user input routing to engine actions.
 */

import { BALANCE, CHALLENGES, RIFT_SECTORS, GAME_VERSION } from '../engine/config.mjs';
import { U2_BALANCE, U2_CHALLENGES } from '../engine/u2Config.mjs';
import { U3_BALANCE, U3_TRIALS } from '../engine/u3Config.mjs';
import {
  getU3GridDimension,
  placeU3GridNode,
  swapU3GridCells,
  clearU3Grid,
  saveU3GridLoadout,
  loadU3GridLoadout,
  encodeU3GridBlueprint,
  importU3GridBlueprint,
} from '../engine/u3Grid.mjs';
import {
  isU3ConduitUnlocked,
  placeU3ConduitTile,
  swapU3ConduitCells,
  upgradeU3ConduitTile,
  buyU3ConduitCore,
  encodeU3ConduitPreset,
  importU3ConduitPreset,
} from '../engine/u3Conduit.mjs';
import {
  isU3AstrolabeUnlocked,
  setU3AstrolabeRing,
  buyU3AstrolabeCrown,
  encodeU3AstrolabePreset,
  importU3AstrolabePreset,
} from '../engine/u3Astrolabe.mjs';
import {
  canEnterUniverse3,
  enterUniverse3,
  computeU3Multipliers,
  buyU3Tier,
  buyMaxU3Tiers,
  buildU3Constructs,
  buyU3Armament,
  buyU3ArmamentMax,
  buyAllU3ArmamentsMax,
  upgradeU3Chassis,
  setU3WardenDiscipline,
  setU3Stance,
  setU3Sector,
  setU3AutoNebulaZone,
  setU3AutoArmamentMode,
  setU3AutoPerkMaxPct,
  toggleU3Overdrive,
  buyU3Perk,
  canSovereignAscend,
  doSovereignAscension,
  startU3Trial,
  abandonU3Trial,
} from '../engine/u3Engine.mjs';
import { createInitialState } from '../engine/state.mjs';
import {
  tick,
  applyOfflineProgress,
  clickAether,
  buyTier,
  buyMaxTiers,
  allocateFocus,
  clearAllFocus,
  balanceAllFocus,
  buildConstructs,
  setStance,
  setSector,
  setAutoNebulaZone,
  setAutoPerkMaxPct,
  setAutoConvergenceMaxPct,
  setAutoEternityMaxPct,
  getRelicUpgradeCost,
  buyRelicUpgrade,
  placeGridNode,
  swapGridCells,
  clearGrid,
  saveGridLoadout,
  loadGridLoadout,
  getGridDimension,
  encodeGridBlueprint,
  importGridBlueprint,
  toggleOverdrive,
  harvestIncubator,
  harvestAllReadyIncubators,
  upgradeIncubatorTier,
  computeMultipliers,
  getCurrentPhase,
  canCollapse,
  getCollapseReward,
  doCollapse,
  buyPerk,
  startChallenge,
  abandonChallenge,
  canConverge,
  getConvergenceReward,
  doConverge,
  buyMetaUpgrade,
  canEternity,
  getEternityReward,
  hasEternityMilestone,
  doEternity,
  buyEternityUpgrade,
  canTranscend,
  getTranscendenceReward,
  hasTranscendenceMilestone,
  doTranscend,
  buyTranscendenceUpgrade,
  // Universe II exports
  canEnterUniverse2,
  enterUniverse2,
  computeU2Multipliers,
  clickU2Aether,
  buyU2Tier,
  buyMaxU2Tiers,
  allocateU2Focus,
  clearAllU2Focus,
  balanceAllU2Focus,
  toggleU2Overdrive,
  buyU2Armament,
  isU2ModulatorsUnlocked,
  buyU2Modulator,
  setU2AutoArmamentMode,
  setU2SentinelStance,
  buildU2Constructs,
  setU2Stance,
  setU2Sector,
  setU2AutoNebulaZone,
  getU2RelicUpgradeCost,
  buyU2RelicUpgrade,
  getU2GridDimension,
  placeU2GridNode,
  swapU2GridCells,
  clearU2Grid,
  saveU2GridLoadout,
  loadU2GridLoadout,
  encodeU2GridBlueprint,
  importU2GridBlueprint,
  canVoidCollapse,
  getVoidCollapseReward,
  doVoidCollapse,
  buyU2VoidUpgrade,
  canAstralFracture,
  getAstralFractureReward,
  doAstralFracture,
  buyU2PrismUpgrade,
  canReckoning,
  getReckoningReward,
  doReckoning,
  buyU2PearlUpgrade,
  setU2AutoVoidMaxPct,
  setU2AutoPrismMaxPct,
  setU2AutoPearlMaxPct,
  startU2Challenge,
  abandonU2Challenge,
} from '../engine/engine.mjs';
import {
  encodeSave,
  decodeSave,
  saveToCookies,
  loadFromCookies,
  clearSavedData,
} from '../engine/save.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import {
  renderHeader,
  renderAutomationStrip,
  renderTabs,
  renderForge,
  renderFocus,
  renderRift,
  renderCombatBreakdown,
  renderGrid,
  invalidateGridSynergy,
  resetU1DomCaches,
  renderIncubators,
  renderCollapse,
  renderConvergence,
  renderEternity,
  renderTranscendence,
  renderStats,
  renderStatsAnalytics,
  updateStatsGraphHover,
  clearStatsGraphHover,
  renderSaveBadge,
} from './renderers.mjs';
import { initTooltipSystem, refreshTooltip, hideTooltip, showToast } from './tooltip.mjs';
import {
  renderU2Header,
  renderU2AutomationStrip,
  renderU2Tabs,
  renderU2Forge,
  renderU2Focus,
  renderU2Rift,
  renderU2Sentinel,
  renderU2Grid,
  invalidateU2GridSynergy,
  renderU2Void,
  renderU2Fracture,
  renderU2Reckoning,
  renderU2Stats,
  renderU2CombatBreakdown,
  resetU2DomCaches,
} from './u2Renderers.mjs';
import {
  renderU3Header,
  renderU3AutomationStrip,
  renderU3Tabs,
  renderU3Forge,
  renderU3Rift,
  renderU3Warden,
  renderU3Grid,
  renderU3Ascension,
  renderU3Conduit,
  renderU3Astrolabe,
  renderU3Stats,
  renderU3CombatBreakdown,
  invalidateU3GridSynergy,
  invalidateU3ConduitFlow,
  resetU3DomCache,
} from './u3Renderers.mjs';
import { TUTORIALS } from './tutorials.mjs';

const $ = (id) => document.getElementById(id);

let state = createInitialState();
let activeTab = 'forge';
let riftSubTab = 'expeditions';
let prestigeSubTab = 'collapse';
let selectedNodeId = null;
let hoveredGridCell = null;
let dragPayload = null;
let dragSourceEl = null;
let lastSaveAt = Date.now();
let lastSaveStorage = 'cookie';
let saveClash = null;
let prevLogCount = 1;
let tutorialQueue = [];
let activeTutorialId = null;
let pendingChallengeId = null;
let pendingPrestigeLayer = null;
let lastRenderedUniverse = 1;
let u3ShowMaxedPerks = true;
let selectedConduitTile = 'extractor';
let selectedConduitCell = null;
let hoveredConduitCell = null;
let blueprintModalMode = 'grid';

function isU2() {
  return (state?.universe || 1) === 2 && Boolean(state?.u2);
}

function isU3() {
  return (state?.universe || 1) === 3 && Boolean(state?.u3);
}

function syncUniverseTheme() {
  const curU = isU3() ? 3 : isU2() ? 2 : 1;
  document.body.classList.toggle('universe-2', curU === 2);
  document.body.classList.toggle('universe-3', curU === 3);
  if (curU !== lastRenderedUniverse) {
    lastRenderedUniverse = curU;
    resetU1DomCaches();
    resetU2DomCaches();
    resetU3DomCache();
    selectedNodeId = null;
    hoveredGridCell = null;
    selectedConduitCell = null;

    // Restore universe-specific visibility toggles cleanly
    if (curU !== 3) {
      $('hdr-u3-badge')?.classList.add('hidden');
      for (const id of [
        'hdr-u3-dust-pill',
        'hdr-u3-echo-pill',
        'hdr-u3-lumens-pill',
        'hdr-u3-harmonics-pill',
        'tab-btn-conduit',
        'tab-btn-astrolabe',
        'subtab-rift-warden',
        'subtab-prestige-u3_ascension',
        'u3-forge-overview-card',
        'u3-superboss-banner',
        'u3-rift-right-card',
        'u3-thermal-gauge',
        'u3-loadout-bar',
        'u3-auto-loadout-bar',
      ]) {
        $(id)?.classList.add('hidden');
      }
      $('focus-card')?.classList.remove('hidden');
      $('relic-list')?.closest('.card')?.classList.remove('hidden');
      $('loadout-bar')?.classList.remove('hidden');
      $('prestige-subtabs')?.classList.remove('hidden');
      if ($('tab-btn-prestige')) $('tab-btn-prestige').textContent = 'Prestige';
      if (activeTab === 'conduit' || activeTab === 'astrolabe') switchTab('forge');
    }

    if (curU === 3) {
      if (riftSubTab === 'incubators' || riftSubTab === 'sentinel') switchRiftSubTab('expeditions');
      if (prestigeSubTab !== 'u3_ascension') switchPrestigeSubTab('u3_ascension');
    } else if (curU === 2) {
      if (riftSubTab === 'incubators' || riftSubTab === 'warden') switchRiftSubTab('expeditions');
      if (!prestigeSubTab.startsWith('u2_')) switchPrestigeSubTab('u2_void');
    } else {
      if (riftSubTab === 'sentinel' || riftSubTab === 'warden') switchRiftSubTab('expeditions');
      if (prestigeSubTab.startsWith('u2_') || prestigeSubTab === 'u3_ascension') switchPrestigeSubTab('collapse');
    }
  }
}

function boot() {
  const loaded = loadFromCookies();
  if (loaded.state) {
    state = loaded.state;
    lastSaveStorage = loaded.storage;
    const offline = applyOfflineProgress(state, Date.now());
    if (offline.elapsedSec >= 10) {
      showOfflineModal(offline);
    }
  } else {
    state = createInitialState(Date.now());
  }

  initTooltipSystem();
  prevLogCount = state.log.length;
  bindEvents();
  renderAll();
  performSave();

  let lastFrame = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(1.0, Math.max(0.01, (now - lastFrame) / 1000));
    lastFrame = now;
    state.lastTickAt = Date.now();
    const firstLogBefore = state.log[0]?.text;
    tick(state, dt);
    if (state.log[0]?.text && state.log[0].text !== firstLogBefore) {
      showToast(state.log[0].text, 'success');
    }
    checkTutorialTriggers();
    renderAll();

    if (Date.now() - lastSaveAt >= (state.settings.autosaveSec || 10) * 1000) {
      performSave();
    }
  }, 50);

  window.addEventListener('beforeunload', () => performSave());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) performSave();
  });
}

function getCurrentPhaseNumber(s) {
  return getCurrentPhase(s);
}

function performSave(options = {}) {
  state.lastTickAt = Date.now();
  const res = saveToCookies(state, options);
  if (res.clash) {
    const wasClashing = Boolean(saveClash);
    saveClash = {
      reason: res.reason || 'progress_regression',
      current: res.current,
      stored: res.stored,
      diff: res.diff || null,
      storedSeq: res.storedSeq ?? 0,
      localSeq: res.localSeq ?? 0,
    };
    if (!wasClashing) {
      showToast('Autosave paused: another tab has a newer save. Click the top-right warning to resolve.', 'warn');
    }
  } else {
    saveClash = null;
    lastSaveAt = Date.now();
    lastSaveStorage = res.storage;
  }
  renderSaveBadge(lastSaveAt, lastSaveStorage, saveClash, state.settings.notation || 'standard');
  return res;
}

function openSaveClashModal() {
  if (!saveClash) return;
  const notation = state.settings.notation || 'standard';
  const d = saveClash.diff;
  const isConcurrent = saveClash.reason === 'concurrent_tab';
  const descEl = $('clash-reason-desc');
  if (descEl) {
    descEl.textContent = isConcurrent
      ? `Another tab saved a newer revision (Rev #${saveClash.storedSeq} vs this tab's Rev #${saveClash.localSeq}). Autosaving is paused here so you don't overwrite the other tab's changes.`
      : 'Another tab or session has a more progressed save stored in your browser. Autosaving is paused in this tab to protect your progress.';
  }
  const fmtSig = (sig, diffVal, seq) => {
    let base = `${formatNumber(sig.value, notation, 0)} ${sig.label} (Best Zone ${sig.maxZoneAll})`;
    if (d && d.key !== 'maxZoneAll' && d.label !== sig.label) {
      base += ` · ${formatNumber(diffVal, notation, 0)} ${d.label}`;
    }
    if (isConcurrent) {
      base += ` [Rev #${seq}]`;
    }
    return base;
  };
  $('clash-stored-info').textContent = fmtSig(saveClash.stored, d?.storedValue, saveClash.storedSeq);
  $('clash-current-info').textContent = fmtSig(saveClash.current, d?.currentValue, saveClash.localSeq);
  $('save-clash-modal').classList.remove('hidden');
}

function showOfflineModal(report) {
  const fmt = (v) => formatNumber(v, state.settings.notation || 'standard');
  const lines = [
    `You were away for <strong>${formatDuration(report.elapsedSec)}</strong>.`,
    `Aether gathered: <strong>+${fmt(report.aetherGained)}</strong>`,
  ];
  if (report.zonesGained > 0) lines.push(`Rift Zones advanced: <strong>+${report.zonesGained}</strong>`);
  if (report.overdriveGained > 0) lines.push(`Overdrive Bank charged: <strong>+${Math.floor(report.overdriveGained)}s</strong>`);
  $('offline-summary').innerHTML = lines.join('<br/>');
  $('offline-modal').classList.remove('hidden');
}

function switchTab(tab) {
  activeTab = tab;
  for (const b of document.querySelectorAll('.tab')) {
    b.classList.toggle('active', b.dataset.tab === tab);
  }
  for (const p of document.querySelectorAll('.tab-panel')) {
    p.classList.toggle('active', p.id === `panel-${tab}`);
  }
  const tutId =
    tab === 'prestige'
      ? prestigeSubTab
      : tab === 'conduit'
      ? 'u3_conduit'
      : tab === 'astrolabe'
      ? 'u3_astrolabe'
      : tab === 'grid' && isU3()
      ? 'u3_grid'
      : tab === 'rift' && riftSubTab === 'incubators'
      ? 'incubators'
      : tab === 'rift' && riftSubTab === 'sentinel'
      ? 'u2_sentinel'
      : tab;
  if (TUTORIALS[tutId] && !state.seenTutorials?.[tutId]) {
    queueTutorial(tutId);
  }
  renderAll();
}

function switchRiftSubTab(sub) {
  riftSubTab = sub;
  for (const b of document.querySelectorAll('#rift-subtabs .subtab')) {
    b.classList.toggle('active', b.dataset.riftSub === sub);
  }
  for (const p of document.querySelectorAll('#panel-rift > .sub-panel')) {
    p.classList.toggle('active', p.id === `rift-sub-${sub}`);
  }
  if (sub === 'incubators' && !state.seenTutorials?.incubators) {
    queueTutorial('incubators');
  } else if (sub === 'sentinel' && !state.seenTutorials?.u2_sentinel) {
    queueTutorial('u2_sentinel');
  }
  renderAll();
}

function switchPrestigeSubTab(sub) {
  prestigeSubTab = sub;
  for (const b of document.querySelectorAll('#prestige-subtabs .subtab')) {
    b.classList.toggle('active', b.dataset.prestigeSub === sub);
  }
  for (const p of document.querySelectorAll('#panel-prestige > .sub-panel')) {
    p.classList.toggle('active', p.id === `prestige-sub-${sub}`);
  }
  if (TUTORIALS[sub] && !state.seenTutorials?.[sub]) {
    queueTutorial(sub);
  }
  renderAll();
}

function openTutorial(id) {
  const tut = TUTORIALS[id];
  if (!tut) return;
  activeTutorialId = id;
  $('tut-icon').textContent = tut.icon;
  $('tut-title').textContent = tut.title;
  $('tut-subtitle').textContent = tut.subtitle;
  $('tut-summary').textContent = tut.summary;
  $('tut-tips').innerHTML = tut.tips.map((t) => `<li>${t}</li>`).join('');
  $('tutorial-modal').classList.remove('hidden');
}

function queueTutorial(id) {
  if (!TUTORIALS[id]) return;
  if (activeTutorialId === id || tutorialQueue.includes(id)) return;
  if (!hasOpenModal()) {
    openTutorial(id);
  } else {
    tutorialQueue.push(id);
  }
}

function dismissTutorial() {
  const modal = $('tutorial-modal');
  if (modal) modal.classList.add('hidden');
  if (activeTutorialId) {
    state.seenTutorials = state.seenTutorials || {};
    if (!state.seenTutorials[activeTutorialId]) {
      state.seenTutorials[activeTutorialId] = true;
      performSave();
    }
    activeTutorialId = null;
  }
  if (tutorialQueue.length > 0 && !hasOpenModal()) {
    const nextId = tutorialQueue.shift();
    if (!state.seenTutorials?.[nextId]) {
      openTutorial(nextId);
    }
  }
}

function checkTutorialTriggers() {
  const seen = state.seenTutorials || {};
  const checks =
    state.universe === 3 && state.u3
      ? [
          ['u3_exile', true],
          ['u3_grid', (state.u3.rift?.maxZoneAll || 1) >= 2],
          ['u3_ascension', canSovereignAscend(state) || (state.u3.ascension?.count || 0) > 0],
          ['u3_conduit', isU3ConduitUnlocked(state)],
          ['u3_astrolabe', isU3AstrolabeUnlocked(state)],
        ]
      : state.universe === 2 && state.u2
      ? [
          ['u2_sentinel', (state.u2.rift?.maxZoneAll || 0) >= 20 || (state.u2.sentinel?.level || 0) >= 1],
          [
            'u2_fracture',
            (state.u2.fracture?.count || 0) > 0 || (state.u2.rift?.maxZoneAll || 0) >= U2_BALANCE.astralFractureZone,
          ],
          ['u2_modulators', isU2ModulatorsUnlocked(state)],
          [
            'u2_reckoning',
            (state.u2.reckoning?.count || 0) > 0 || (state.u2.rift?.maxZoneAll || 0) >= U2_BALANCE.reckoningZone,
          ],
        ]
      : [
          ['focus', Boolean(state.milestones?.focusUnlocked)],
          ['rift', Boolean(state.milestones?.riftUnlocked)],
          ['grid', Boolean(state.milestones?.gridUnlocked)],
          ['collapse', Boolean(state.milestones?.collapseUnlocked || state.collapse?.count > 0)],
          ['incubators', Boolean(state.milestones?.incubatorsUnlocked)],
          ['convergence', Boolean(state.milestones?.convergenceUnlocked || state.convergence?.count > 0)],
          ['eternity', Boolean(state.milestones?.eternityUnlocked || state.eternity?.count > 0)],
          ['transcendence', Boolean(state.milestones?.transcendenceUnlocked || (state.transcendence?.count || 0) > 0)],
        ];
  for (const [id, unlocked] of checks) {
    if (unlocked && !seen[id]) {
      queueTutorial(id);
    }
  }
  if (!hasOpenModal() && tutorialQueue.length > 0) {
    const nextId = tutorialQueue.shift();
    if (!seen[nextId]) {
      openTutorial(nextId);
    }
  }
}

function hasOpenModal() {
  return Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
}

function closeAllModals() {
  const tutModal = $('tutorial-modal');
  const tutWasOpen = tutModal && !tutModal.classList.contains('hidden');
  for (const m of document.querySelectorAll('.modal-backdrop:not(.hidden)')) {
    m.classList.add('hidden');
  }
  if (tutWasOpen) {
    dismissTutorial();
  }
}

function flashElement(el) {
  if (!el) return;
  el.classList.remove('action-flash');
  void el.offsetWidth;
  el.classList.add('action-flash');
}

function buyMaxLoop(fn, cap = 200) {
  let bought = 0;
  while (bought < cap && fn()) bought++;
  return bought;
}

function renderAll() {
  syncUniverseTheme();
  if (isU3()) {
    renderU3Header(state, lastSaveAt, lastSaveStorage, saveClash);
    renderU3AutomationStrip(state);
    renderU3Tabs(state, activeTab);
    if (activeTab === 'forge') {
      renderU3Forge(state, state.settings.buyMode || '1');
    } else if (activeTab === 'rift') {
      if (riftSubTab === 'warden') {
        renderU3Warden(state);
      } else {
        renderU3Rift(state);
      }
    } else if (activeTab === 'grid') {
      renderU3Grid(state, selectedNodeId, hoveredGridCell);
    } else if (activeTab === 'conduit') {
      renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
    } else if (activeTab === 'astrolabe') {
      renderU3Astrolabe(state);
    } else if (activeTab === 'prestige') {
      renderU3Ascension(state, u3ShowMaxedPerks);
    } else if (activeTab === 'stats') {
      renderU3Stats(state);
    }
    renderU3CombatBreakdown(state);
    refreshTooltip();
    return;
  }

  if (isU2()) {
    renderU2Header(state, { lastSaveAt, lastSaveStorage, saveClash });
    renderU2AutomationStrip(state);
    renderU2Tabs(state, activeTab, { riftSubTab, prestigeSubTab });
    if (activeTab === 'forge') {
      renderU2Forge(state);
      renderU2Focus(state);
    } else if (activeTab === 'rift') {
      if (riftSubTab === 'sentinel') {
        renderU2Sentinel(state);
      } else {
        renderU2Rift(state);
      }
    } else if (activeTab === 'grid') {
      renderU2Grid(state, selectedNodeId, hoveredGridCell);
    } else if (activeTab === 'prestige') {
      if (prestigeSubTab === 'u2_void') {
        renderU2Void(state);
      } else if (prestigeSubTab === 'u2_fracture') {
        renderU2Fracture(state);
      } else if (prestigeSubTab === 'u2_reckoning') {
        renderU2Reckoning(state);
      }
    } else if (activeTab === 'stats') {
      renderU2Stats(state);
      renderStatsAnalytics(state);
    }
    renderU2CombatBreakdown(state);
    refreshTooltip();
    return;
  }

  renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
  renderAutomationStrip(state);
  renderTabs(state, activeTab, { riftSubTab, prestigeSubTab });
  if (activeTab === 'forge') {
    renderForge(state);
    renderFocus(state);
  } else if (activeTab === 'rift') {
    if (riftSubTab === 'incubators') {
      renderIncubators(state);
    } else {
      renderRift(state);
    }
  } else if (activeTab === 'grid') {
    renderGrid(state, selectedNodeId, hoveredGridCell);
  } else if (activeTab === 'prestige') {
    if (prestigeSubTab === 'collapse') {
      renderCollapse(state);
    } else if (prestigeSubTab === 'convergence') {
      renderConvergence(state);
    } else if (prestigeSubTab === 'eternity') {
      renderEternity(state);
    } else if (prestigeSubTab === 'transcendence') {
      renderTranscendence(state);
    }
  } else if (activeTab === 'stats') {
    renderStats(state);
    renderStatsAnalytics(state);
  }
  renderCombatBreakdown(state);
  refreshTooltip();
}

function bindEvents() {
  $('main-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (btn) switchTab(btn.dataset.tab);
  });

  $('rift-subtabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rift-sub]');
    if (btn) switchRiftSubTab(btn.dataset.riftSub);
  });

  $('prestige-subtabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-prestige-sub]');
    if (btn) switchPrestigeSubTab(btn.dataset.prestigeSub);
  });

  $('btn-gather').addEventListener('click', () => {
    if (isU3()) {
      const m = computeU3Multipliers(state);
      const gain = U3_BALANCE.baseClickAether * (m?.forgeMult || 1);
      state.u3.aether += gain;
      state.u3.totalAetherRun += gain;
      state.u3.totalAetherAll += gain;
    } else if (isU2()) clickU2Aether(state);
    else clickAether(state);
    renderAll();
  });

  $('buy-mode-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-buy]');
    if (!btn) return;
    state.settings.buyMode = btn.dataset.buy;
    for (const el of $('buy-mode-group').querySelectorAll('[data-buy]')) {
      el.classList.toggle('active', el.dataset.buy === state.settings.buyMode);
    }
    if (isU3()) renderU3Forge(state, state.settings.buyMode);
    else if (isU2()) renderU2Forge(state);
    else renderForge(state);
  });

  $('btn-buy-all').addEventListener('click', () => {
    const n = isU3() ? buyMaxU3Tiers(state) : isU2() ? buyMaxU2Tiers(state) : buyMaxTiers(state);
    if (n > 0) {
      flashElement($('btn-buy-all'));
      showToast(`Purchased ${n} Conduit${n === 1 ? '' : 's'} (Buy All).`, 'success');
    }
    renderAll();
  });

  $('btn-focus-balance').addEventListener('click', () => {
    if (isU2()) {
      balanceAllU2Focus(state);
      renderU2Focus(state);
    } else {
      balanceAllFocus(state);
      renderFocus(state);
    }
  });

  $('btn-focus-clear').addEventListener('click', () => {
    if (isU2()) {
      clearAllU2Focus(state);
      renderU2Focus(state);
    } else {
      clearAllFocus(state);
      renderFocus(state);
    }
  });

  $('btn-overdrive').addEventListener('click', () => {
    if (isU3()) {
      toggleU3Overdrive(state);
      renderU3Header(state, lastSaveAt, lastSaveStorage, saveClash);
    } else if (isU2()) {
      toggleU2Overdrive(state);
      renderU2Header(state, { lastSaveAt, lastSaveStorage, saveClash });
    } else {
      toggleOverdrive(state);
      renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
    }
  });

  $('save-status').addEventListener('click', () => {
    if (saveClash) openSaveClashModal();
  });
  $('btn-close-clash').addEventListener('click', () => $('save-clash-modal').classList.add('hidden'));
  $('btn-clash-cancel').addEventListener('click', () => $('save-clash-modal').classList.add('hidden'));
  $('btn-clash-overwrite').addEventListener('click', () => {
    performSave({ force: true });
    $('save-clash-modal').classList.add('hidden');
    flashElement($('save-status'));
    showToast('Force-overwrote stored browser save with this tab.', 'warn');
    renderAll();
  });
  $('btn-clash-reload').addEventListener('click', () => {
    const loaded = loadFromCookies();
    if (loaded.state) {
      state = loaded.state;
      saveClash = null;
      lastSaveAt = Date.now();
      lastSaveStorage = loaded.storage;
      tutorialQueue = [];
      activeTutorialId = null;
      $('save-clash-modal').classList.add('hidden');
      showToast('Reloaded newer stored browser save!', 'success');
      renderAll();
    }
  });

  $('btn-build-construct').addEventListener('click', () => {
    const n = isU3() ? buildU3Constructs(state, 1) : isU2() ? buildU2Constructs(state, 1) : buildConstructs(state, 1);
    if (n > 0) flashElement($('btn-build-construct'));
    renderAll();
  });

  $('btn-build-construct-max').addEventListener('click', () => {
    const n = isU3() ? buildU3Constructs(state, 'max') : isU2() ? buildU2Constructs(state, 'max') : buildConstructs(state, 'max');
    if (n > 0) {
      flashElement($('btn-build-construct-max'));
      showToast(`Deployed +${n} Construct${n === 1 ? '' : 's'}.`, 'success');
    }
    renderAll();
  });

  $('btn-relic-buy-all').addEventListener('click', () => {
    const types = [
      { id: 'forge', key: 'relicForgeLvl' },
      { id: 'combat', key: 'relicCombatLvl' },
      { id: 'focus', key: 'relicFocusLvl' },
    ];
    const riftObj = isU2() ? state.u2.rift : state.rift;
    const costFn = isU2() ? getU2RelicUpgradeCost : getRelicUpgradeCost;
    const buyFn = isU2() ? buyU2RelicUpgrade : buyRelicUpgrade;
    let bought = 0;
    while (bought < 200) {
      let best = null;
      let bestCost = Infinity;
      for (const t of types) {
        const c = costFn(riftObj[t.key]);
        if (c < bestCost && riftObj.relicShards >= c) {
          bestCost = c;
          best = t.id;
        }
      }
      if (!best || !buyFn(state, best)) break;
      bought++;
    }
    if (bought > 0) {
      flashElement($('btn-relic-buy-all'));
      showToast(`Purchased +${bought} Relic Enhancement${bought === 1 ? '' : 's'}.`, 'success');
    }
    renderAll();
  });

  $('btn-grid-clear').addEventListener('click', () => {
    if (isU3()) clearU3Grid(state);
    else if (isU2()) clearU2Grid(state);
    else clearGrid(state);
    hoveredGridCell = null;
    if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
    else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
    else renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('btn-grid-traces').addEventListener('click', () => {
    const cur = state.settings.gridTraces === 'hover' ? 'hover' : 'subtle';
    state.settings.gridTraces = cur === 'subtle' ? 'hover' : 'subtle';
    flashElement($('btn-grid-traces'));
    performSave();
    if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
    else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
    else renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  window.addEventListener('resize', () => {
    invalidateGridSynergy();
    invalidateU2GridSynergy();
    invalidateU3GridSynergy();
    invalidateU3ConduitFlow();
    if (activeTab === 'grid') {
      if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
      else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
      else renderGrid(state, selectedNodeId, hoveredGridCell);
    } else if (activeTab === 'conduit' && isU3()) {
      renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
    }
  });

  $('btn-grid-copy-bp').addEventListener('click', async () => {
    const dim = isU2() ? getU2GridDimension(state) : getGridDimension(state);
    const code = isU2()
      ? encodeU2GridBlueprint(state.u2.grid.cells, dim)
      : encodeGridBlueprint(state.grid.cells, dim);
    try {
      await navigator.clipboard.writeText(code);
      flashElement($('btn-grid-copy-bp'));
      showToast(`Copied ${dim}×${dim} Circuit Blueprint!`, 'success');
    } catch {
      const fb = $('blueprint-feedback');
      fb.classList.remove('error');
      fb.textContent = 'Blueprint ready — press Ctrl+C to copy.';
      $('blueprint-textarea').value = code;
      $('blueprint-modal').classList.remove('hidden');
      $('blueprint-textarea').select();
    }
  });

  $('btn-grid-paste-bp').addEventListener('click', () => {
    blueprintModalMode = 'grid';
    const fb = $('blueprint-feedback');
    fb.classList.remove('error');
    fb.textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });

  $('btn-close-blueprint').addEventListener('click', () => $('blueprint-modal').classList.add('hidden'));
  $('btn-cancel-blueprint').addEventListener('click', () => $('blueprint-modal').classList.add('hidden'));

  $('btn-close-chal-confirm').addEventListener('click', () => {
    pendingChallengeId = null;
    $('challenge-confirm-modal').classList.add('hidden');
  });
  $('btn-cancel-chal-confirm').addEventListener('click', () => {
    pendingChallengeId = null;
    $('challenge-confirm-modal').classList.add('hidden');
  });
  $('btn-ok-chal-confirm').addEventListener('click', () => {
    if (!pendingChallengeId) return;
    const id = pendingChallengeId;
    pendingChallengeId = null;
    $('challenge-confirm-modal').classList.add('hidden');
    const started = isU2() ? startU2Challenge(state, id) : startChallenge(state, id);
    if (started) {
      performSave();
      switchTab('forge');
      renderAll();
    }
  });

  $('btn-apply-blueprint').addEventListener('click', () => {
    const raw = $('blueprint-textarea').value.trim();
    const fb = $('blueprint-feedback');
    let res;
    if (blueprintModalMode === 'conduit' || raw.startsWith('AFC3:')) {
      res = importU3ConduitPreset(state, raw);
    } else if (blueprintModalMode === 'astrolabe' || raw.startsWith('AFA3:')) {
      res = importU3AstrolabePreset(state, raw);
    } else if (isU3() || raw.startsWith('AFG3:')) {
      res = importU3GridBlueprint(state, raw);
    } else {
      res = isU2() ? importU2GridBlueprint(state, raw) : importGridBlueprint(state, raw);
    }
    if (!res.ok) {
      fb.classList.add('error');
      fb.textContent = res.error || 'Invalid blueprint code.';
      showToast(res.error || 'Invalid blueprint code.', 'warn');
      return;
    }
    fb.classList.remove('error');
    fb.textContent = '';
    $('blueprint-modal').classList.add('hidden');
    performSave();
    renderAll();
    showToast('Blueprint preset applied!', 'success');
  });

  $('loadout-bar').addEventListener('click', (e) => {
    const loadBtn = e.target.closest('[data-loadout-load]');
    if (loadBtn) {
      if (isU2()) loadU2GridLoadout(state, loadBtn.dataset.loadoutLoad);
      else loadGridLoadout(state, loadBtn.dataset.loadoutLoad);
      showToast(`Loaded "${loadBtn.dataset.loadoutLoad.toUpperCase()}" Grid Loadout.`);
      renderAll();
      return;
    }
    const saveBtn = e.target.closest('[data-loadout-save]');
    if (saveBtn) {
      if (isU2()) saveU2GridLoadout(state, saveBtn.dataset.loadoutSave);
      else saveGridLoadout(state, saveBtn.dataset.loadoutSave);
      showToast(`Saved "${saveBtn.dataset.loadoutSave.toUpperCase()}" Grid Loadout.`, 'success');
      renderAll();
    }
  });

  const executePrestige = (layer) => {
    let gained = 0;
    if (layer === 'collapse') {
      if (!canCollapse(state)) return;
      gained = doCollapse(state);
    } else if (layer === 'convergence') {
      if (!canConverge(state)) return;
      gained = doConverge(state);
    } else if (layer === 'eternity') {
      if (!canEternity(state)) return;
      gained = doEternity(state);
    } else if (layer === 'transcendence') {
      if (!canTranscend(state)) return;
      gained = doTranscend(state);
    } else if (layer === 'u2_void') {
      if (!isU2() || !canVoidCollapse(state)) return;
      gained = doVoidCollapse(state);
    } else if (layer === 'u2_fracture') {
      if (!isU2() || !canAstralFracture(state)) return;
      gained = doAstralFracture(state);
    } else if (layer === 'u2_reckoning') {
      if (!isU2() || !canReckoning(state)) return;
      gained = doReckoning(state);
    } else if (layer === 'u3_ascension') {
      if (!isU3() || !canSovereignAscend(state)) return;
      gained = doSovereignAscension(state);
    }
    if (gained > 0) {
      performSave();
      renderAll();
    }
  };

  const requestPrestige = (layer) => {
    const isU3Layer = layer === 'u3_ascension';
    const isU2Layer = layer === 'u2_void' || layer === 'u2_fracture' || layer === 'u2_reckoning';
    const mults = isU3Layer ? (isU3() ? computeU3Multipliers(state) : null) : isU2Layer ? (isU2() ? computeU2Multipliers(state) : null) : computeMultipliers(state);
    const fmt = (v) => formatNumber(v, state.settings.notation || 'standard', 0);
    const willHavePrismStartBoost = ((state.u2?.fracture?.count || 0) + 1) >= 3;
    const metaByLayer = {
      collapse: {
        can: () => canCollapse(state),
        reward: () => `+${fmt(getCollapseReward(state, mults))} Singularity Shards`,
        title: '✦ Confirm Singularity Collapse',
        theme: 'theme-purple',
        btnCls: 'btn-prestige',
        btnText: 'Trigger Collapse',
        resets: 'Aether, Conduits, Focus levels, Rift Zone, Constructs, Relic upgrades & Thermal Flux.',
        keeps: 'Resonance Grid & Loadouts, Focus Echo Memory, Incubator progress, Singularity Perks, Automation & Challenges.',
      },
      convergence: {
        can: () => canConverge(state),
        reward: () => `+${fmt(getConvergenceReward(state, mults))} Chronons`,
        title: '✺ Confirm Temporal Convergence',
        theme: 'theme-rose',
        btnCls: 'btn-converge',
        btnText: 'Trigger Convergence',
        resets: hasEternityMilestone(state, 'keep_perks')
          ? 'Run state, Singularity Shards (starts with 100), Collapse count, and 50% of non-automation Collapse Perk levels.'
          : 'Run state, Singularity Shards, Collapse count, and non-automation Collapse Perks.',
        keeps: hasEternityMilestone(state, 'keep_perks')
          ? '50% of Collapse Perk levels (Eternal Perks), Automation, Challenges, Incubator points, Grid & Loadouts, Chronons & Meta-Upgrades.'
          : 'Automation, Challenges, Incubator points, Resonance Grid & Loadouts, Chronons & Meta-Upgrades.',
      },
      eternity: {
        can: () => canEternity(state),
        reward: () => `+${fmt(getEternityReward(state, mults))} Eternity Essence`,
        title: '☀ Confirm Eternity Horizon',
        theme: 'theme-gold',
        btnCls: 'btn-eternity',
        btnText: 'Transcend to Eternity',
        resets: 'Run state, Collapse layer (Shards & non-automation Perks), and Convergence layer (Chronons & non-grid Meta-Upgrades).',
        keeps: 'Automation, Challenges, Incubator points, Grid Expansions (4×4/5×5) & Loadouts, Eternity Essence, Upgrades & Milestones.',
      },
      transcendence: {
        can: () => canTranscend(state),
        reward: () => `+${fmt(getTranscendenceReward(state, mults))} Cosmic Cores`,
        title: '🌌 Confirm Cosmic Transcendence',
        theme: 'theme-cosmic',
        btnCls: 'btn-transcend',
        btnText: 'Transcend Reality',
        resets: hasTranscendenceMilestone(state, 'keep_eternity')
          ? 'Run state, Collapse, Convergence (starts with 500 Chronons), and Eternity Upgrades (starts with 50 Essence).'
          : 'Run state, Collapse, Convergence, and Eternity layer (Essence, Upgrades & count).',
        keeps: hasTranscendenceMilestone(state, 'keep_eternity')
          ? 'Eternity Milestones (Eternal Memory), Automation, Challenges, Incubator points, Grid Expansions (4×4/5×5/6×6) & Loadouts, Cosmic Cores & Transcendence Milestones.'
          : 'Automation, Challenges, Incubator points, Grid Expansions (4×4/5×5/6×6) & Loadouts, Cosmic Cores, Upgrades & Transcendence Milestones.',
      },
      u2_void: {
        can: () => isU2() && canVoidCollapse(state),
        reward: () => `+${fmt(getVoidCollapseReward(state, mults))} Void Shards`,
        title: '✦ Confirm Void Collapse',
        theme: 'theme-purple',
        btnCls: 'btn-prestige',
        btnText: 'Trigger Void Collapse',
        resets: 'Astral Aether, Conduits, Focus levels, Void Dust, Void Armaments, Chassis Evolution progress, Rift Zone, Constructs & Relic upgrades.',
        keeps: 'Astral Circuit & Loadouts, Focus Echo Memory, Astral Sentinel XP & Milestones, Astral Modulators, Void Upgrades & Milestones, Automation & Shattered Trials.',
      },
      u2_fracture: {
        can: () => isU2() && canAstralFracture(state),
        reward: () => `+${fmt(getAstralFractureReward(state, mults))} Astral Prisms`,
        title: '◇ Confirm Astral Fracture',
        theme: 'theme-cosmic',
        btnCls: 'btn-transcend',
        btnText: 'Trigger Astral Fracture',
        resets: willHavePrismStartBoost
          ? 'Run state (Aether, Conduits, Focus, Void Dust, Void Armaments, Chassis & Rift Zone), Void Shards (starts with 100), Void Collapse count & non-automation/non-grid Void Upgrades.'
          : 'Run state (Aether, Conduits, Focus, Void Dust, Void Armaments, Chassis & Rift Zone), Void Shards, Void Collapse count & non-automation/non-grid Void Upgrades.',
        keeps: 'Astral Circuit, Grid Expansions (4×4/5×5) & Loadouts, Focus Echo Memory, Astral Sentinel XP & Milestones, Astral Modulators, Automation, Shattered Trials, Astral Prisms, Upgrades & Fracture Milestones.',
      },
      u2_reckoning: {
        can: () => isU2() && canReckoning(state),
        reward: () => `+${fmt(getReckoningReward(state, mults))} Entropy Pearls`,
        title: '✺ Confirm Singularity Reckoning',
        theme: 'theme-gold',
        btnCls: 'btn-eternity',
        btnText: 'Trigger Reckoning',
        resets: 'Run state (Aether, Conduits, Focus, Void Dust, Void Armaments, Chassis & Rift Zone), Astral Modulators, Void Collapse layer (Shards, count & non-automation/non-grid upgrades), and Astral Fracture layer (Prisms, count & non-automation/non-grid upgrades).',
        keeps: 'Astral Circuit, Grid Expansions (4×4–7×7) & Loadouts, Focus Echo Memory, Astral Sentinel XP & Milestones, Automation, Shattered Trials, Entropy Pearls, Upgrades & Reckoning Milestones.',
      },
      u3_ascension: {
        can: () => isU3() && canSovereignAscend(state),
        reward: () => `+${fmt(state.u3?.ascension?.bankedEchoes || 0)} Sovereign Echoes`,
        title: '♛ Confirm Sovereign Ascension',
        theme: 'theme-gold',
        btnCls: 'btn-eternity',
        btnText: 'Trigger Sovereign Ascension',
        resets: 'Sovereign Aether, Forge Tiers, Sovereign Dust, Armaments, Chassis Tier, Rift Zone & Constructs.',
        keeps: 'Claimed Sovereign Echoes, all Sovereign Perks & Automation, Sovereign Warden XP & Traits, Sovereign Circuit & Loadouts, Super-Boss Unlocks, Sovereign Trials, Harmonic Prism Conduit & Stellar Astrolabe progress.',
      },
    };
    const cfg = metaByLayer[layer];
    if (!cfg || !cfg.can()) return;

    if (state.settings?.confirmPrestige === false || state.settings?.skipPrestigeConfirm?.[layer]) {
      executePrestige(layer);
      return;
    }

    pendingPrestigeLayer = layer;
    $('pr-confirm-dialog').className = `modal prestige-confirm-modal ${cfg.theme}`;
    $('pr-confirm-title').textContent = cfg.title;
    $('pr-confirm-reward').textContent = cfg.reward();
    $('pr-confirm-resets').textContent = cfg.resets;
    $('pr-confirm-keeps').textContent = cfg.keeps;

    const chalWarn = $('pr-confirm-chal-warn');
    const activeChalId = isU3Layer ? state.u3?.trials?.active : isU2Layer ? state.u2?.challenges?.active : state.challenges?.active;
    if (activeChalId) {
      const chalList = isU3Layer ? U3_TRIALS : isU2Layer ? U2_CHALLENGES : CHALLENGES;
      const ch = chalList.find((c) => c.id === activeChalId);
      chalWarn.textContent = `⚠ Warning: Active ${isU3Layer || isU2Layer ? 'Trial' : 'Challenge'} (${ch?.name || activeChalId}) will be aborted!`;
      chalWarn.classList.remove('hidden');
    } else {
      chalWarn.classList.add('hidden');
    }

    const harvestTip = $('pr-confirm-harvest-tip');
    if (isU3Layer) {
      harvestTip.classList.add('hidden');
    } else {
      const hasHarvestLoadout = isU2Layer
        ? Boolean(state.u2?.grid?.loadouts?.harvest?.some(Boolean))
        : Boolean(state.grid.loadouts?.harvest?.some(Boolean));
      const activeLoadout = isU2Layer ? state.u2?.grid?.activeLoadout : state.grid.activeLoadout;
      const timeline3Active = isU2Layer
        ? (state.u2?.reckoning?.upgrades?.parallel_circuits_3 || 0) > 0
        : (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0;
      const showHarvestTip = hasHarvestLoadout && activeLoadout !== 'harvest' && !timeline3Active;
      harvestTip.classList.toggle('hidden', !showHarvestTip);
      if (showHarvestTip) {
        harvestTip.textContent =
          '💡 Tip: You have a saved Harvest Loadout — swapping to it before prestiging may increase your reward.';
      }
    }

    $('pr-skip-checkbox').checked = false;
    const okBtn = $('btn-ok-pr-confirm');
    okBtn.className = cfg.btnCls;
    okBtn.textContent = cfg.btnText;
    $('prestige-confirm-modal').classList.remove('hidden');
  };

  $('btn-collapse').addEventListener('click', () => requestPrestige('collapse'));
  $('btn-converge').addEventListener('click', () => requestPrestige('convergence'));
  $('btn-eternity').addEventListener('click', () => requestPrestige('eternity'));
  $('btn-transcend').addEventListener('click', () => requestPrestige('transcendence'));

  $('btn-close-pr-confirm').addEventListener('click', () => {
    pendingPrestigeLayer = null;
    $('prestige-confirm-modal').classList.add('hidden');
  });
  $('btn-cancel-pr-confirm').addEventListener('click', () => {
    pendingPrestigeLayer = null;
    $('prestige-confirm-modal').classList.add('hidden');
  });
  $('btn-ok-pr-confirm').addEventListener('click', () => {
    if (!pendingPrestigeLayer) return;
    const layer = pendingPrestigeLayer;
    pendingPrestigeLayer = null;
    if ($('pr-skip-checkbox').checked) {
      state.settings.skipPrestigeConfirm = state.settings.skipPrestigeConfirm || {};
      state.settings.skipPrestigeConfirm[layer] = true;
    }
    $('prestige-confirm-modal').classList.add('hidden');
    executePrestige(layer);
  });

  $('btn-reset-confirmations').addEventListener('click', () => {
    state.settings.skipPrestigeConfirm = {};
    performSave();
    flashElement($('btn-reset-confirmations'));
    showToast('Prestige confirmations re-enabled for all layers.', 'success');
    renderAll();
  });

  $('btn-harvest-all').addEventListener('click', () => {
    const mults = computeMultipliers(state);
    const n = harvestAllReadyIncubators(state, 0.25, mults.incubatorYieldMult);
    if (n > 0) {
      flashElement($('btn-harvest-all'));
      showToast(`Harvested ${n} ready Incubator${n === 1 ? '' : 's'}.`, 'success');
    }
    renderAll();
  });

  $('btn-abandon-challenge').addEventListener('click', () => {
    if (isU3()) abandonU3Trial(state);
    else if (isU2()) abandonU2Challenge(state);
    else abandonChallenge(state);
    renderAll();
  });

  // Universe II One-Way Portal Modal
  $('btn-open-u2-portal').addEventListener('click', () => {
    if (!canEnterUniverse2(state)) return;
    $('u2-enter-checkbox').checked = false;
    $('btn-confirm-u2-enter').disabled = true;
    $('u2-enter-modal').classList.remove('hidden');
  });
  $('btn-close-u2-enter').addEventListener('click', () => $('u2-enter-modal').classList.add('hidden'));
  $('btn-cancel-u2-enter').addEventListener('click', () => $('u2-enter-modal').classList.add('hidden'));
  $('u2-enter-checkbox').addEventListener('change', (e) => {
    $('btn-confirm-u2-enter').disabled = !e.target.checked;
  });
  $('btn-confirm-u2-enter').addEventListener('click', () => {
    if (!$('u2-enter-checkbox').checked || !canEnterUniverse2(state)) return;
    if (enterUniverse2(state)) {
      $('u2-enter-modal').classList.add('hidden');
      performSave({ force: true });
      switchTab('forge');
      showToast('Entered the Shattered Continuum! Veteran\'s Echo (1.25×) active.', 'success');
      renderAll();
    }
  });

  // Shattered Continuum Prestige Trigger Buttons (routed through confirmation modal)
  $('btn-u2-void').addEventListener('click', () => requestPrestige('u2_void'));
  $('btn-u2-fracture').addEventListener('click', () => requestPrestige('u2_fracture'));
  $('btn-u2-reckoning').addEventListener('click', () => requestPrestige('u2_reckoning'));

  // Sovereign Gate One-Way Entry Modal
  $('btn-open-u3-portal')?.addEventListener('click', () => {
    if (!canEnterUniverse3(state)) return;
    $('u3-enter-checkbox').checked = false;
    $('btn-confirm-u3-enter').disabled = true;
    $('u3-enter-modal').classList.remove('hidden');
  });
  $('btn-close-u3-enter')?.addEventListener('click', () => $('u3-enter-modal').classList.add('hidden'));
  $('btn-cancel-u3-enter')?.addEventListener('click', () => $('u3-enter-modal').classList.add('hidden'));
  $('u3-enter-checkbox')?.addEventListener('change', (e) => {
    $('btn-confirm-u3-enter').disabled = !e.target.checked;
  });
  $('btn-confirm-u3-enter')?.addEventListener('click', () => {
    if (!$('u3-enter-checkbox').checked || !canEnterUniverse3(state)) return;
    if (enterUniverse3(state)) {
      $('u3-enter-modal').classList.add('hidden');
      performSave({ force: true });
      switchTab('forge');
      showToast('Crossed the Sovereign Gate! Welcome to The Sovereign Expanse.', 'success');
      renderAll();
    }
  });

  // Sovereign Ascension Trigger Button
  $('btn-u3-ascend')?.addEventListener('click', () => requestPrestige('u3_ascension'));

  // Sovereign Armaments, Buy All Max, Auto-Armament Priority, Chassis & Warden Discipline
  $('btn-u3-arm-buy-all')?.addEventListener('click', () => {
    if (!isU3() || state.u3.trials?.active === 't_unarmed_expanse') return;
    const bought = buyAllU3ArmamentsMax(state);
    if (bought > 0) {
      flashElement($('btn-u3-arm-buy-all'));
      showToast(`Forged +${bought} Sovereign Armament level${bought === 1 ? '' : 's'} (Buy All Max).`, 'success');
      renderAll();
    }
  });

  $('u3-armaments-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const maxBtn = e.target.closest('[data-u3-arm-max]');
    if (maxBtn) {
      const n = buyU3ArmamentMax(state, maxBtn.dataset.u3ArmMax);
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Forged +${n} Sovereign Armament level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u3-arm]');
    if (!btn) return;
    if (buyU3Armament(state, btn.dataset.u3Arm)) flashElement(btn);
    renderAll();
  });

  $('u3-auto-arm-btns')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const btn = e.target.closest('[data-u3-arm-mode]');
    if (!btn) return;
    if (setU3AutoArmamentMode(state, btn.dataset.u3ArmMode)) {
      flashElement(btn);
      showToast(`Auto-Armament Priority: ${btn.textContent}`, 'info');
      renderAll();
    }
  });

  $('btn-u3-upgrade-chassis')?.addEventListener('click', () => {
    if (!isU3()) return;
    if (upgradeU3Chassis(state)) {
      flashElement($('btn-u3-upgrade-chassis'));
      showToast(`Upgraded Construct Chassis to Mk.${state.u3.chassisTier}!`, 'success');
      performSave();
      renderAll();
    }
  });

  $('u3-warden-disc-grid')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const btn = e.target.closest('[data-u3-warden-disc]');
    if (!btn) return;
    if (setU3WardenDiscipline(state, btn.dataset.u3WardenDisc)) {
      flashElement(btn);
      showToast(`Sovereign Warden Discipline: ${btn.querySelector('.u2-aura-name')?.textContent || btn.dataset.u3WardenDisc}`, 'info');
      renderAll();
    }
  });

  // Sovereign Circuit Loadouts, Auto-Loadout & AFG3 Blueprints
  $('u3-loadout-bar')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const loadBtn = e.target.closest('[data-u3-loadout-load]');
    if (loadBtn) {
      loadU3GridLoadout(state, loadBtn.dataset.u3LoadoutLoad);
      showToast(`Loaded "${loadBtn.dataset.u3LoadoutLoad.toUpperCase()}" Sovereign Loadout.`);
      renderAll();
      return;
    }
    const saveBtn = e.target.closest('[data-u3-loadout-save]');
    if (saveBtn) {
      saveU3GridLoadout(state, saveBtn.dataset.u3LoadoutSave);
      showToast(`Saved "${saveBtn.dataset.u3LoadoutSave.toUpperCase()}" Sovereign Loadout.`, 'success');
      performSave();
      renderAll();
    }
  });

  const copyPresetCode = async (code, btn, label) => {
    try {
      await navigator.clipboard.writeText(code);
      flashElement(btn);
      showToast(`Copied ${label}!`, 'success');
    } catch {
      const fb = $('blueprint-feedback');
      fb.classList.remove('error');
      fb.textContent = `${label} ready — press Ctrl+C to copy.`;
      $('blueprint-textarea').value = code;
      $('blueprint-modal').classList.remove('hidden');
      $('blueprint-textarea').select();
    }
  };

  $('btn-u3-grid-copy-bp')?.addEventListener('click', () => {
    if (!isU3()) return;
    copyPresetCode(encodeU3GridBlueprint(state), $('btn-u3-grid-copy-bp'), 'AFG3 Sovereign Circuit Blueprint');
  });
  $('btn-u3-grid-paste-bp')?.addEventListener('click', () => {
    blueprintModalMode = 'grid';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });

  $('btn-u3-auto-loadout-toggle')?.addEventListener('click', () => {
    if (!isU3()) return;
    state.u3.grid.autoLoadout.enabled = !state.u3.grid.autoLoadout.enabled;
    flashElement($('btn-u3-auto-loadout-toggle'));
    performSave();
    renderAll();
  });
  $('btn-u3-auto-loadout-set')?.addEventListener('click', () => {
    if (!isU3()) return;
    const fVal = Math.max(0, Math.min(300, Math.floor(Number($('input-u3-farm-until').value) || 0)));
    const hVal = Math.max(0, Math.min(300, Math.floor(Number($('input-u3-harvest-at').value) || 0)));
    state.u3.grid.autoLoadout.farmUntilZone = fVal;
    state.u3.grid.autoLoadout.harvestAtZone = hVal;
    flashElement($('btn-u3-auto-loadout-set'));
    showToast(`Auto-Loadout thresholds set: Farm ≤ Z${fVal}, Harvest ≥ Z${hVal}.`, 'success');
    performSave();
    renderAll();
  });

  // Sovereign Perks, Show Maxed, Auto-Perks % & Trials
  $('btn-u3-show-maxed')?.addEventListener('click', () => {
    u3ShowMaxedPerks = !u3ShowMaxedPerks;
    renderAll();
  });
  $('btn-u3-auto-perk-pct-set')?.addEventListener('click', () => {
    if (!isU3()) return;
    const v = Number($('input-u3-auto-perk-pct').value);
    if (setU3AutoPerkMaxPct(state, v)) {
      flashElement($('btn-u3-auto-perk-pct-set'));
      showToast(`Auto-Perks budget set to <= ${state.u3.automation.autoPerkMaxPct}%.`, 'success');
      performSave();
      renderAll();
    }
  });
  $('u3-perks-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const maxBtn = e.target.closest('[data-u3-perk-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU3Perk(state, maxBtn.dataset.u3PerkMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Upgraded Sovereign Perk +${n} level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u3-perk]');
    if (!btn) return;
    if (buyU3Perk(state, btn.dataset.u3Perk)) flashElement(btn);
    renderAll();
  });
  $('u3-trials-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const btn = e.target.closest('[data-u3-trial]');
    if (!btn || btn.disabled) return;
    if (startU3Trial(state, btn.dataset.u3Trial)) {
      performSave();
      switchTab('forge');
      renderAll();
    }
  });

  // Minigame 1: Harmonic Prism Conduit
  $('u3-conduit-palette')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-conduit-tile]');
    if (!btn) return;
    selectedConduitTile = selectedConduitTile === btn.dataset.conduitTile ? null : btn.dataset.conduitTile;
    renderU3Conduit(state, selectedConduitTile, selectedConduitCell);
  });
  $('u3-conduit-grid')?.addEventListener('pointerover', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    const next = cell ? Number(cell.dataset.conduitCell) : null;
    if (next !== hoveredConduitCell) {
      hoveredConduitCell = next;
      renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
    }
  });
  $('u3-conduit-grid')?.addEventListener('pointerleave', () => {
    if (hoveredConduitCell !== null) {
      hoveredConduitCell = null;
      if (isU3()) renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
    }
  });
  $('u3-conduit-grid')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    if (!cell) return;
    const idx = Number(cell.dataset.conduitCell);
    if (selectedConduitTile && state.u3.conduit.cells[idx] !== selectedConduitTile) {
      placeU3ConduitTile(state, idx, selectedConduitTile);
    }
    selectedConduitCell = idx;
    invalidateU3ConduitFlow();
    renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
  });
  $('u3-conduit-grid')?.addEventListener('contextmenu', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    if (!cell) return;
    e.preventDefault();
    const idx = Number(cell.dataset.conduitCell);
    if (placeU3ConduitTile(state, idx, null)) {
      invalidateU3ConduitFlow();
      performSave();
      renderAll();
    }
  });
  const clearConduitDragVisuals = () => {
    if (dragSourceEl) {
      dragSourceEl.classList.remove('dragging');
      dragSourceEl = null;
    }
    dragPayload = null;
    for (const el of $('u3-conduit-grid')?.querySelectorAll('.drag-over') || []) {
      el.classList.remove('drag-over');
    }
  };
  $('u3-conduit-grid')?.addEventListener('dragstart', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    if (!cell) return;
    const idx = Number(cell.dataset.conduitCell);
    if (!state.u3.conduit.cells[idx]) {
      e.preventDefault();
      return;
    }
    dragPayload = { type: 'conduit-cell', idx };
    dragSourceEl = cell;
    cell.classList.add('dragging');
    hideTooltip();
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    }
  });
  $('u3-conduit-palette')?.addEventListener('dragstart', (e) => {
    if (!isU3()) return;
    const item = e.target.closest('[data-conduit-tile]');
    if (!item) return;
    dragPayload = { type: 'conduit-palette', tileId: item.dataset.conduitTile };
    dragSourceEl = item;
    item.classList.add('dragging');
    hideTooltip();
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    }
  });
  $('u3-conduit-grid')?.addEventListener('dragover', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    if (!cell) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = dragPayload?.type === 'conduit-palette' ? 'copy' : 'move';
    }
    for (const el of $('u3-conduit-grid')?.querySelectorAll('.drag-over') || []) {
      if (el !== cell) el.classList.remove('drag-over');
    }
    cell.classList.add('drag-over');
  });
  $('u3-conduit-grid')?.addEventListener('dragleave', (e) => {
    const cell = e.target.closest('[data-conduit-cell]');
    if (cell && !cell.contains(e.relatedTarget)) {
      cell.classList.remove('drag-over');
    }
  });
  $('u3-conduit-grid')?.addEventListener('drop', (e) => {
    if (!isU3()) return;
    const cell = e.target.closest('[data-conduit-cell]');
    if (!cell) return;
    e.preventDefault();
    const toIdx = Number(cell.dataset.conduitCell);
    let payload = dragPayload;
    if (!payload && e.dataTransfer) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('text/plain'));
      } catch {
        payload = null;
      }
    }
    clearConduitDragVisuals();
    if (!payload) return;

    let changed = false;
    if (payload.type === 'conduit-cell' && Number.isInteger(payload.idx)) {
      changed = swapU3ConduitCells(state, payload.idx, toIdx);
      if (changed) {
        selectedConduitCell = toIdx;
        flashElement(cell);
        const srcCell = $('u3-conduit-grid')?.querySelector(`[data-conduit-cell="${payload.idx}"]`);
        if (srcCell && state.u3.conduit.cells[payload.idx]) flashElement(srcCell);
      }
    } else if (payload.type === 'conduit-palette' && payload.tileId) {
      changed = placeU3ConduitTile(state, toIdx, payload.tileId);
      if (changed) {
        selectedConduitCell = toIdx;
        flashElement(cell);
      }
    }
    if (changed) {
      hoveredConduitCell = null;
      invalidateU3ConduitFlow();
      performSave();
      renderAll();
    }
  });
  $('u3-conduit-grid')?.addEventListener('dragend', clearConduitDragVisuals);
  $('u3-conduit-palette')?.addEventListener('dragend', clearConduitDragVisuals);
  $('btn-u3-conduit-upgrade')?.addEventListener('click', () => {
    if (!isU3() || selectedConduitCell === null) return;
    if (upgradeU3ConduitTile(state, selectedConduitCell)) {
      flashElement($('btn-u3-conduit-upgrade'));
      renderAll();
    }
  });
  $('btn-u3-conduit-clear-cell')?.addEventListener('click', () => {
    if (!isU3() || selectedConduitCell === null) return;
    if (placeU3ConduitTile(state, selectedConduitCell, null)) {
      renderAll();
    }
  });
  $('u3-conduit-cores-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const maxBtn = e.target.closest('[data-u3-conduit-core-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU3ConduitCore(state, maxBtn.dataset.u3ConduitCoreMax));
      if (n > 0) flashElement(maxBtn);
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u3-conduit-core]');
    if (!btn) return;
    if (buyU3ConduitCore(state, btn.dataset.u3ConduitCore)) flashElement(btn);
    renderAll();
  });
  $('btn-u3-conduit-copy')?.addEventListener('click', () => {
    if (!isU3()) return;
    copyPresetCode(encodeU3ConduitPreset(state), $('btn-u3-conduit-copy'), 'AFC3 Conduit Preset');
  });
  $('btn-u3-conduit-paste')?.addEventListener('click', () => {
    blueprintModalMode = 'conduit';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });

  // Minigame 2: The Stellar Astrolabe
  $('u3-astrolabe-rings-list')?.addEventListener('change', (e) => {
    if (!isU3()) return;
    const bodySel = e.target.closest('[data-ast-ring-body]');
    if (bodySel) {
      setU3AstrolabeRing(state, Number(bodySel.dataset.astRingBody), { body: bodySel.value || null });
      renderAll();
      return;
    }
    const gearSel = e.target.closest('[data-ast-ring-gear]');
    if (gearSel) {
      setU3AstrolabeRing(state, Number(gearSel.dataset.astRingGear), { gear: gearSel.value });
      renderAll();
    }
  });
  $('u3-astrolabe-rings-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const btn = e.target.closest('[data-ast-slot-delta]');
    if (!btn) return;
    const r = Number(btn.dataset.astRing);
    const delta = Number(btn.dataset.astSlotDelta);
    const curSlot = state.u3.astrolabe.rings[r]?.startSlot || 0;
    setU3AstrolabeRing(state, r, { startSlot: curSlot + delta });
    renderAll();
  });
  $('u3-astrolabe-crowns-list')?.addEventListener('click', (e) => {
    if (!isU3()) return;
    const maxBtn = e.target.closest('[data-u3-ast-crown-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU3AstrolabeCrown(state, maxBtn.dataset.u3AstCrownMax));
      if (n > 0) flashElement(maxBtn);
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u3-ast-crown]');
    if (!btn) return;
    if (buyU3AstrolabeCrown(state, btn.dataset.u3AstCrown)) flashElement(btn);
    renderAll();
  });
  $('btn-u3-astrolabe-copy')?.addEventListener('click', () => {
    if (!isU3()) return;
    copyPresetCode(encodeU3AstrolabePreset(state), $('btn-u3-astrolabe-copy'), 'AFA3 Astrolabe Preset');
  });
  $('btn-u3-astrolabe-paste')?.addEventListener('click', () => {
    blueprintModalMode = 'astrolabe';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });

  // U2 Armaments, Prestige Upgrades, Auto-% inputs & U2 Challenges
  $('u2-armaments-list').addEventListener('click', (e) => {
    if (!isU2()) return;
    const maxBtn = e.target.closest('[data-u2-arm-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU2Armament(state, maxBtn.dataset.u2ArmMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Forged +${n} Armament level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u2-arm]');
    if (!btn) return;
    if (buyU2Armament(state, btn.dataset.u2Arm)) flashElement(btn);
    renderAll();
  });

  $('u2-modulators-list')?.addEventListener('click', (e) => {
    if (!isU2()) return;
    const maxBtn = e.target.closest('[data-u2-mod-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU2Modulator(state, maxBtn.dataset.u2ModMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Forged +${n} Astral Modulator level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u2-mod]');
    if (!btn) return;
    if (buyU2Modulator(state, btn.dataset.u2Mod)) flashElement(btn);
    renderAll();
  });

  const handleU2SentinelStanceClick = (e) => {
    if (!isU2()) return;
    const btn = e.target.closest('[data-u2-sentinel-stance]');
    if (!btn) return;
    const stanceId = btn.dataset.u2SentinelStance;
    if (setU2SentinelStance(state, stanceId)) {
      flashElement(btn);
      const label = stanceId === 'vanguard' ? 'Vanguard Aura (+60% ATK / -25% HP)' : stanceId === 'bastion' ? 'Bastion Aura (+80% HP / -20% ATK)' : 'Balanced Aura';
      showToast(`Astral Sentinel: ${label}`, 'info');
      renderAll();
    }
  };
  $('u2-sentinel-stance-grid')?.addEventListener('click', handleU2SentinelStanceClick);
  $('u2-expedition-aura-grid')?.addEventListener('click', handleU2SentinelStanceClick);

  $('u2-auto-arm-btns')?.addEventListener('click', (e) => {
    if (!isU2()) return;
    const btn = e.target.closest('[data-u2-arm-mode]');
    if (!btn) return;
    const mode = btn.dataset.u2ArmMode;
    if (setU2AutoArmamentMode(state, mode)) {
      flashElement(btn);
      showToast(`Auto-Armament Priority: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`, 'info');
      renderAll();
    }
  });

  const handleU2AutoToggle = (toggle) => {
    const k = toggle.dataset.u2AutoToggle;
    const prev = state.u2.autoEnabled[k] !== false;
    state.u2.autoEnabled[k] = !prev;
    flashElement(toggle);
    showToast(`Automation (${k}) ${state.u2.autoEnabled[k] ? 'ENABLED' : 'PAUSED'}.`, state.u2.autoEnabled[k] ? 'success' : 'info');
    renderAll();
  };

  $('u2-void-upgrades-list').addEventListener('click', (e) => {
    if (!isU2()) return;
    const toggle = e.target.closest('[data-u2-auto-toggle]');
    if (toggle) { handleU2AutoToggle(toggle); return; }
    const maxBtn = e.target.closest('[data-u2-void-up-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU2VoidUpgrade(state, maxBtn.dataset.u2VoidUpMax));
      if (n > 0) { flashElement(maxBtn); showToast(`Purchased +${n} Void Upgrade level${n === 1 ? '' : 's'}.`, 'success'); }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u2-void-up]');
    if (btn && buyU2VoidUpgrade(state, btn.dataset.u2VoidUp)) flashElement(btn);
    renderAll();
  });

  $('u2-prism-upgrades-list').addEventListener('click', (e) => {
    if (!isU2()) return;
    const toggle = e.target.closest('[data-u2-auto-toggle]');
    if (toggle) { handleU2AutoToggle(toggle); return; }
    const maxBtn = e.target.closest('[data-u2-prism-up-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU2PrismUpgrade(state, maxBtn.dataset.u2PrismUpMax));
      if (n > 0) { flashElement(maxBtn); showToast(`Purchased +${n} Astral Prism Upgrade level${n === 1 ? '' : 's'}.`, 'success'); }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u2-prism-up]');
    if (btn && buyU2PrismUpgrade(state, btn.dataset.u2PrismUp)) flashElement(btn);
    renderAll();
  });

  $('u2-pearl-upgrades-list').addEventListener('click', (e) => {
    if (!isU2()) return;
    const toggle = e.target.closest('[data-u2-auto-toggle]');
    if (toggle) { handleU2AutoToggle(toggle); return; }
    const maxBtn = e.target.closest('[data-u2-pearl-up-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU2PearlUpgrade(state, maxBtn.dataset.u2PearlUpMax));
      if (n > 0) { flashElement(maxBtn); showToast(`Purchased +${n} Entropy Pearl Upgrade level${n === 1 ? '' : 's'}.`, 'success'); }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u2-pearl-up]');
    if (btn && buyU2PearlUpgrade(state, btn.dataset.u2PearlUp)) flashElement(btn);
    renderAll();
  });

  const applyU2AutoVoidPct = () => {
    if (!isU2()) return;
    const inp = $('input-u2-auto-void-pct');
    const stored = setU2AutoVoidMaxPct(state, Number(inp.value));
    inp.value = String(stored);
    inp.blur();
    flashElement($('btn-u2-auto-void-pct-set'));
    showToast(`Auto-Void max spend set to <= ${stored}% of Void Shards.`, 'success');
    performSave();
    renderAll();
  };
  $('btn-u2-auto-void-pct-set').addEventListener('click', applyU2AutoVoidPct);
  $('input-u2-auto-void-pct').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyU2AutoVoidPct(); } });

  const applyU2AutoPrismPct = () => {
    if (!isU2()) return;
    const inp = $('input-u2-auto-prism-pct');
    const stored = setU2AutoPrismMaxPct(state, Number(inp.value));
    inp.value = String(stored);
    inp.blur();
    flashElement($('btn-u2-auto-prism-pct-set'));
    showToast(`Auto-Prisms max spend set to <= ${stored}% of Astral Prisms.`, 'success');
    performSave();
    renderAll();
  };
  $('btn-u2-auto-prism-pct-set').addEventListener('click', applyU2AutoPrismPct);
  $('input-u2-auto-prism-pct').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyU2AutoPrismPct(); } });

  const applyU2AutoPearlPct = () => {
    if (!isU2()) return;
    const inp = $('input-u2-auto-pearl-pct');
    const stored = setU2AutoPearlMaxPct(state, Number(inp.value));
    inp.value = String(stored);
    inp.blur();
    flashElement($('btn-u2-auto-pearl-pct-set'));
    showToast(`Auto-Pearls max spend set to <= ${stored}% of Entropy Pearls.`, 'success');
    performSave();
    renderAll();
  };
  $('btn-u2-auto-pearl-pct-set')?.addEventListener('click', applyU2AutoPearlPct);
  $('input-u2-auto-pearl-pct')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyU2AutoPearlPct(); } });

  $('u2-challenges-list').addEventListener('click', (e) => {
    if (!isU2()) return;
    const btn = e.target.closest('[data-u2-challenge]');
    if (!btn || btn.disabled) return;
    const ch = U2_CHALLENGES.find((c) => c.id === btn.dataset.u2Challenge);
    if (!ch) return;
    pendingChallengeId = ch.id;
    $('chal-confirm-title').textContent = `⚠ Enter ${ch.name}`;
    $('chal-confirm-desc').textContent = ch.desc;
    $('chal-confirm-goal').textContent = `Goal: Clear Astral Rift Zone ${ch.goalZone}`;
    $('chal-confirm-reward').textContent = `Permanent Reward: ${ch.rewardDesc}`;
    const notice = $('chal-confirm-shards');
    if (canVoidCollapse(state)) {
      const reward = getVoidCollapseReward(state);
      notice.className = 'chal-shard-notice safe';
      notice.textContent = `You will automatically harvest +${formatNumber(reward, state.settings.notation || 'standard', 0)} Void Shards before entering.`;
    } else {
      notice.className = 'chal-shard-notice warn';
      notice.textContent = `Warning: You haven't cleared Astral Zone ${U2_BALANCE.voidCollapseZone} yet — this run will yield 0 Void Shards!`;
    }
    $('challenge-confirm-modal').classList.remove('hidden');
  });

  $('notation-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-notation]');
    if (!btn) return;
    state.settings.notation = btn.dataset.notation;
    for (const el of $('notation-group').querySelectorAll('[data-notation]')) {
      el.classList.toggle('active', el.dataset.notation === state.settings.notation);
    }
    renderAll();
  });

  $('stats-metric-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-metric]');
    if (!btn) return;
    state.settings.graphMetric = btn.dataset.graphMetric;
    renderStatsAnalytics(state);
  });

  $('stats-scale-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-scale]');
    if (!btn) return;
    state.settings.graphScale = btn.dataset.graphScale;
    renderStatsAnalytics(state);
  });

  $('stats-compare-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-compare]');
    if (!btn) return;
    state.settings.graphCompare = btn.dataset.graphCompare;
    renderStatsAnalytics(state);
  });

  $('stats-xaxis-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-x]');
    if (!btn) return;
    state.settings.graphXAxis = btn.dataset.graphX;
    renderStatsAnalytics(state);
  });

  $('stats-layer-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-layer]');
    if (!btn) return;
    state.settings.graphLayer = btn.dataset.graphLayer;
    renderStatsAnalytics(state);
  });

  const statsSvg = $('stats-graph-svg');
  if (statsSvg) {
    statsSvg.addEventListener('mousemove', (e) => updateStatsGraphHover(e.clientX, e.clientY));
    statsSvg.addEventListener('mouseleave', () => clearStatsGraphHover());
  }

  // Open Spoiler-Free Wiki at current Phase
  $('btn-open-wiki').addEventListener('click', () => {
    performSave();
    const p = getCurrentPhaseNumber(state);
    window.open(`wiki.html?phase=${p}&maxPhase=${p}`, '_blank', 'noopener');
  });

  // Save / Import / Export Modal
  $('btn-open-save').addEventListener('click', () => {
    $('save-textarea').value = encodeSave(state);
    $('save-feedback').textContent = '';
    $('save-modal').classList.remove('hidden');
  });

  $('btn-close-save').addEventListener('click', () => $('save-modal').classList.add('hidden'));
  $('btn-close-offline').addEventListener('click', () => $('offline-modal').classList.add('hidden'));
  $('btn-ok-offline').addEventListener('click', () => $('offline-modal').classList.add('hidden'));

  // In-game Changelog modal (fetches ./CHANGELOG.md live, cached after first load)
  let cachedChangelogHtml = null;
  const escHtml = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  const fmtInlineMd = (raw) =>
    escHtml(raw)
      .replace(/`([^`]+)`/g, '<code class="cl-body-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  const renderChangelogMarkdown = (md) => {
    const lines = String(md || '').split(/\r?\n/);
    const releases = [];
    let curRel = null;
    let curSec = null;
    for (const line of lines) {
      const h2 = line.match(/^##\s+\[([^\]]+)\](?:\s*-\s*(.+))?$/);
      if (h2) {
        curRel = { version: h2[1].trim(), date: (h2[2] || '').trim(), sections: [] };
        releases.push(curRel);
        curSec = null;
        continue;
      }
      if (!curRel) continue;
      const h3 = line.match(/^###\s+(.+)$/);
      if (h3) {
        curSec = { title: h3[1].trim(), items: [] };
        curRel.sections.push(curSec);
        continue;
      }
      const sub = line.match(/^\s{2,}-\s+(.+)$/);
      if (sub && curSec && curSec.items.length > 0) {
        curSec.items[curSec.items.length - 1].sub.push(sub[1].trim());
        continue;
      }
      const bul = line.match(/^-\s+(.+)$/);
      if (bul) {
        const txt = bul[1].trim();
        if (/^_?no unreleased changes yet\.?_?$/i.test(txt)) continue;
        if (!curSec) {
          curSec = { title: 'Notes', items: [] };
          curRel.sections.push(curSec);
        }
        curSec.items.push({ text: txt, sub: [] });
      }
    }
    const htmlParts = [];
    for (const rel of releases) {
      const nonEmptySecs = rel.sections.filter((s) => s.items.length > 0);
      if (nonEmptySecs.length === 0) continue;
      const verLabel = rel.version.toLowerCase() === 'unreleased' ? 'Unreleased (Dev)' : `v${rel.version.replace(/^v/i, '')}`;
      const secHtml = nonEmptySecs
        .map((sec) => {
          const slug = sec.title.toLowerCase().replace(/[^a-z]/g, '');
          const itemsHtml = sec.items
            .map((it) => {
              const subHtml =
                it.sub.length > 0
                  ? `<ul class="cl-sublist">${it.sub.map((sb) => `<li>${fmtInlineMd(sb)}</li>`).join('')}</ul>`
                  : '';
              return `<li>${fmtInlineMd(it.text)}${subHtml}</li>`;
            })
            .join('');
          return `<div class="cl-section"><span class="cl-sec-pill cl-sec-${escHtml(slug)}">${escHtml(sec.title)}</span><ul class="cl-list">${itemsHtml}</ul></div>`;
        })
        .join('');
      htmlParts.push(
        `<article class="cl-release"><div class="cl-release-head"><span class="cl-ver-pill">${escHtml(verLabel)}</span>${rel.date ? `<span class="cl-date">${escHtml(rel.date)}</span>` : ''}</div>${secHtml}</article>`
      );
    }
    return htmlParts.join('') || '<p class="muted">No changelog entries found.</p>';
  };

  const openChangelogModal = async () => {
    const modal = $('changelog-modal');
    const body = $('changelog-body');
    const verBadge = $('changelog-current-ver');
    if (!modal || !body) return;
    if (verBadge) verBadge.textContent = `v${GAME_VERSION}`;
    modal.classList.remove('hidden');
    if (cachedChangelogHtml) {
      body.innerHTML = cachedChangelogHtml;
      return;
    }
    body.innerHTML = '<p class="muted">Loading release notes...</p>';
    try {
      const res = await fetch(`./CHANGELOG.md?v=${encodeURIComponent(GAME_VERSION)}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const md = await res.text();
      cachedChangelogHtml = renderChangelogMarkdown(md);
      body.innerHTML = cachedChangelogHtml;
    } catch {
      body.innerHTML = `<div class="cl-fallback"><p>Unable to load <code>CHANGELOG.md</code> directly from this origin.</p><p style="margin-top:8px;"><a href="https://github.com/mafhcow/aetherforge/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer" style="color:var(--cyan);">Open full Changelog on GitHub ↗</a></p></div>`;
    }
  };
  $('btn-open-changelog')?.addEventListener('click', openChangelogModal);
  $('btn-close-changelog')?.addEventListener('click', () => $('changelog-modal')?.classList.add('hidden'));
  $('btn-ok-changelog')?.addEventListener('click', () => $('changelog-modal')?.classList.add('hidden'));
  $('btn-close-combat-breakdown').addEventListener('click', () => $('combat-breakdown-modal').classList.add('hidden'));
  $('btn-ok-combat-breakdown').addEventListener('click', () => $('combat-breakdown-modal').classList.add('hidden'));
  $('btn-close-tutorial').addEventListener('click', dismissTutorial);
  $('btn-ok-tutorial').addEventListener('click', dismissTutorial);
  $('btn-tut-wiki').addEventListener('click', () => {
    const tut = activeTutorialId ? TUTORIALS[activeTutorialId] : null;
    const p = tut?.wikiPhase || getCurrentPhaseNumber(state);
    const maxP = Math.max(p, getCurrentPhaseNumber(state));
    performSave();
    window.open(`wiki.html?phase=${p}&maxPhase=${maxP}`, '_blank', 'noopener');
  });

  // Feature guide `?` replay buttons across all panels
  $('app').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tutorial]');
    if (!btn) return;
    e.stopPropagation();
    openTutorial(btn.dataset.tutorial);
  });

  // Rift Combat Breakdown modal triggers
  const openCombatBreakdown = () => {
    $('combat-breakdown-modal').classList.remove('hidden');
    if (isU3()) renderU3CombatBreakdown(state);
    else if (isU2()) renderU2CombatBreakdown(state);
    else renderCombatBreakdown(state);
  };
  for (const id of ['rift-construct-card', 'rift-enemy-card']) {
    const el = $(id);
    if (!el) continue;
    el.addEventListener('click', openCombatBreakdown);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCombatBreakdown();
      }
    });
  }

  // Backdrop click-to-close on all modals
  for (const backdrop of document.querySelectorAll('.modal-backdrop')) {
    backdrop.addEventListener('click', (e) => {
      if (e.target !== backdrop) return;
      if (backdrop.id === 'tutorial-modal') {
        dismissTutorial();
      } else {
        backdrop.classList.add('hidden');
      }
    });
  }

  // Automation status strip quick toggles
  $('auto-strip-pills').addEventListener('click', (e) => {
    const u3Btn = e.target.closest('[data-u3-auto-strip]');
    if (u3Btn && isU3()) {
      const k = u3Btn.dataset.u3AutoStrip;
      state.u3.automation[k] = state.u3.automation[k] === false ? true : false;
      const on = state.u3.automation[k];
      flashElement(u3Btn);
      showToast(`Automation (${k}) ${on ? 'ENABLED' : 'PAUSED'}.`, on ? 'success' : 'info');
      renderAll();
      return;
    }
    const u2Btn = e.target.closest('[data-u2-auto-toggle]');
    if (u2Btn && isU2()) {
      const k = u2Btn.dataset.u2AutoToggle;
      state.u2.autoEnabled[k] = state.u2.autoEnabled[k] === false ? true : false;
      const on = state.u2.autoEnabled[k];
      flashElement(u2Btn);
      showToast(`Automation (${k}) ${on ? 'ENABLED' : 'PAUSED'}.`, on ? 'success' : 'info');
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-auto-toggle]');
    if (!btn) return;
    const k = btn.dataset.autoToggle;
    const prev =
      k === 'relics' || k === 'perks' || k === 'convergence' || k === 'eternity'
        ? state.collapse.autoEnabled[k] !== false
        : Boolean(state.collapse.autoEnabled[k]);
    state.collapse.autoEnabled[k] = !prev;
    const on = state.collapse.autoEnabled[k];
    flashElement(btn);
    showToast(`Automation (${k.replace(/_/g, ' ')}) ${on ? 'ENABLED' : 'PAUSED'}.`, on ? 'success' : 'info');
    renderAll();
  });

  const applyAutoPerkPctInput = () => {
    const input = $('input-auto-perk-pct');
    const stored = setAutoPerkMaxPct(state, Number(input.value));
    input.value = String(stored);
    input.blur();
    flashElement($('btn-auto-perk-pct-set'));
    showToast(`Auto-Perks max spend set to <= ${stored}% of Shards.`, 'success');
    performSave();
    renderAll();
  };

  $('btn-auto-perk-pct-set').addEventListener('click', applyAutoPerkPctInput);
  $('input-auto-perk-pct').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyAutoPerkPctInput();
    }
  });

  const applyAutoConvPctInput = () => {
    const input = $('input-auto-conv-pct');
    const stored = setAutoConvergenceMaxPct(state, Number(input.value));
    input.value = String(stored);
    input.blur();
    flashElement($('btn-auto-conv-pct-set'));
    showToast(`Auto-Convergence max spend set to <= ${stored}% of Chronons.`, 'success');
    performSave();
    renderAll();
  };

  $('btn-auto-conv-pct-set').addEventListener('click', applyAutoConvPctInput);
  $('input-auto-conv-pct').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyAutoConvPctInput();
    }
  });

  const applyAutoEterPctInput = () => {
    const input = $('input-auto-eternity-pct');
    const stored = setAutoEternityMaxPct(state, Number(input.value));
    input.value = String(stored);
    input.blur();
    flashElement($('btn-auto-eternity-pct-set'));
    showToast(`Auto-Eternity max spend set to <= ${stored}% of Essence.`, 'success');
    performSave();
    renderAll();
  };

  $('btn-auto-eternity-pct-set').addEventListener('click', applyAutoEterPctInput);
  $('input-auto-eternity-pct').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyAutoEterPctInput();
    }
  });

  // Double-Check Wipe Save Modal
  const openWipeModal = () => {
    $('save-modal').classList.add('hidden');
    $('wipe-confirm-checkbox').checked = false;
    $('btn-confirm-wipe').disabled = true;
    $('wipe-backup-msg').textContent = '';
    $('wipe-modal').classList.remove('hidden');
  };

  $('btn-hard-reset').addEventListener('click', openWipeModal);
  $('btn-stats-wipe').addEventListener('click', openWipeModal);
  $('btn-close-wipe').addEventListener('click', () => $('wipe-modal').classList.add('hidden'));
  $('btn-cancel-wipe').addEventListener('click', () => $('wipe-modal').classList.add('hidden'));

  $('wipe-confirm-checkbox').addEventListener('change', (e) => {
    $('btn-confirm-wipe').disabled = !e.target.checked;
  });

  $('btn-wipe-backup').addEventListener('click', async () => {
    const code = encodeSave(state);
    try {
      await navigator.clipboard.writeText(code);
      $('wipe-backup-msg').textContent = 'Backup copied to clipboard!';
    } catch {
      $('save-textarea').value = code;
      $('wipe-backup-msg').textContent = 'Backup ready in Save/Import.';
    }
  });

  $('btn-confirm-wipe').addEventListener('click', () => {
    if (!$('wipe-confirm-checkbox').checked) return;
    clearSavedData();
    state = createInitialState(Date.now());
    tutorialQueue = [];
    activeTutorialId = null;
    performSave({ force: true });
    $('wipe-modal').classList.add('hidden');
    switchRiftSubTab('expeditions');
    switchPrestigeSubTab('collapse');
    switchTab('forge');
    renderAll();
    showToast('Save file wiped. Fresh Stellar Engine initialized.', 'warn');
  });

  // Keyboard Shortcuts (Escape closes any open modal even from inputs)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hasOpenModal()) {
      e.preventDefault();
      closeAllModals();
      return;
    }
    if (hasOpenModal()) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const key = e.key.toLowerCase();
    if (key === 'm') {
      const n = isU3() ? buyMaxU3Tiers(state) : isU2() ? buyMaxU2Tiers(state) : buyMaxTiers(state);
      if (n > 0) showToast(`Purchased ${n} Conduit${n === 1 ? '' : 's'} (Buy All).`, 'success');
      renderAll();
    } else if (key === 'b' && !isU3() && (isU2() || state.milestones.focusUnlocked)) {
      if (isU2()) {
        balanceAllU2Focus(state);
        renderU2Focus(state);
      } else {
        balanceAllFocus(state);
        renderFocus(state);
      }
      showToast('Balanced Focus Pool evenly across channels.');
    } else if (key === 'o') {
      const on = isU3() ? toggleU3Overdrive(state) : isU2() ? toggleU2Overdrive(state) : toggleOverdrive(state);
      showToast(on ? 'Temporal Overdrive ENGAGED (3.5×).' : 'Temporal Overdrive paused.');
      if (isU3()) renderU3Header(state, lastSaveAt, lastSaveStorage, saveClash);
      else if (isU2()) renderU2Header(state, { lastSaveAt, lastSaveStorage, saveClash });
      else renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
    } else if (e.code === 'Space' && activeTab === 'forge') {
      e.preventDefault();
      if (isU3()) {
        const m = computeU3Multipliers(state);
        const gain = U3_BALANCE.baseClickAether * (m?.forgeMult || 1);
        state.u3.aether += gain;
        state.u3.totalAetherRun += gain;
        state.u3.totalAetherAll += gain;
      } else if (isU2()) clickU2Aether(state);
      else clickAether(state);
      renderAll();
    } else if (key >= '1' && key <= '7') {
      const visibleTabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')];
      const idx = Number(key) - 1;
      if (visibleTabs[idx]) switchTab(visibleTabs[idx].dataset.tab);
    }
  });

  $('btn-manual-save').addEventListener('click', () => {
    const res = performSave();
    $('save-textarea').value = encodeSave(state);
    const fb = $('save-feedback');
    if (res.clash) {
      fb.classList.add('error');
      fb.textContent = 'Save blocked: another tab has a newer save! Click the top-right ⚠ Save Paused badge to force-overwrite or reload.';
    } else {
      fb.classList.remove('error');
      fb.textContent = `Saved ${res.bytes} bytes to ${res.storage === 'cookie' ? 'browser cookies' : 'localStorage'}.`;
    }
  });

  $('btn-export-copy').addEventListener('click', async () => {
    const code = encodeSave(state);
    $('save-textarea').value = code;
    try {
      await navigator.clipboard.writeText(code);
      $('save-feedback').textContent = 'Export string copied to clipboard!';
    } catch {
      $('save-textarea').select();
      $('save-feedback').textContent = 'Export string ready — press Ctrl+C to copy.';
    }
  });

  $('btn-export-file').addEventListener('click', () => {
    const code = encodeSave(state);
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aetherforge-save-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    $('save-feedback').textContent = 'Downloaded save file.';
  });

  $('btn-import-save').addEventListener('click', () => {
    const raw = $('save-textarea').value.trim();
    try {
      state = decodeSave(raw);
      tutorialQueue = [];
      activeTutorialId = null;
      performSave({ force: true });
      renderAll();
      $('save-feedback').textContent = 'Save imported successfully!';
      showToast('Save imported successfully!', 'success');
    } catch (err) {
      $('save-feedback').textContent = `Import failed: ${err.message}`;
    }
  });

  // Delegated dynamic controls
  $('tiers-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tier-buy]');
    if (!btn) return;
    if (isU3()) buyU3Tier(state, Number(btn.dataset.tierBuy), state.settings.buyMode);
    else if (isU2()) buyU2Tier(state, Number(btn.dataset.tierBuy), state.settings.buyMode);
    else buyTier(state, Number(btn.dataset.tierBuy), state.settings.buyMode);
    renderAll();
  });

  $('focus-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-focus-ch]');
    if (!btn) return;
    if (isU2()) {
      allocateU2Focus(state, btn.dataset.focusCh, Number(btn.dataset.focusDelta));
      renderU2Focus(state);
    } else {
      allocateFocus(state, btn.dataset.focusCh, Number(btn.dataset.focusDelta));
      renderFocus(state);
    }
  });

  $('sector-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sector]');
    if (!btn) return;
    const secId = btn.dataset.sector;
    const res = isU3() ? setU3Sector(state, secId) : isU2() ? setU2Sector(state, secId) : setSector(state, secId);
    const curZ = isU3() ? state.u3.rift.zone : isU2() ? state.u2.rift.zone : state.rift.zone;
    const secName = RIFT_SECTORS.find((s) => s.id === secId)?.name || secId;
    if (res === 'queued') {
      flashElement(btn);
      showToast(`Queued ${secName} — activates on next Zone clear or squad respawn.`, 'info');
    } else if (res === 'applied') {
      flashElement(btn);
      showToast(
        secId === 'nebula'
          ? `Switched to ${secName} immediately (Zone ${curZ} enemy refreshed).`
          : `Switched Rift Sector to ${secName}.`,
        'success'
      );
    }
    if (isU3()) renderU3Rift(state);
    else if (isU2()) renderU2Rift(state);
    else renderRift(state);
  });

  const applyAutoNebulaInput = () => {
    const input = $('input-auto-nebula');
    const raw = input.value.trim();
    const val = raw === '' ? 0 : Number(raw);
    const stored = isU3()
      ? setU3AutoNebulaZone(state, val)
      : isU2()
        ? setU2AutoNebulaZone(state, val)
        : setAutoNebulaZone(state, val);
    input.value = stored > 0 ? String(stored) : '';
    input.blur();
    flashElement($('btn-auto-nebula-set'));
    showToast(
      stored > 0 ? `Auto-Nebula set for Zone ${stored}.` : 'Auto-Nebula turned OFF.',
      stored > 0 ? 'success' : 'info'
    );
    performSave();
    renderAll();
  };

  $('btn-auto-nebula-set').addEventListener('click', applyAutoNebulaInput);
  $('input-auto-nebula').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyAutoNebulaInput();
    }
  });
  $('btn-auto-nebula-clear').addEventListener('click', () => {
    if (isU3()) setU3AutoNebulaZone(state, 0);
    else if (isU2()) setU2AutoNebulaZone(state, 0);
    else setAutoNebulaZone(state, 0);
    $('input-auto-nebula').value = '';
    flashElement($('btn-auto-nebula-clear'));
    showToast('Auto-Nebula turned OFF.', 'info');
    performSave();
    renderAll();
  });

  $('stance-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-stance]');
    if (!btn) return;
    if (isU3()) {
      setU3Stance(state, btn.dataset.stance);
      renderU3Rift(state);
    } else if (isU2()) {
      setU2Stance(state, btn.dataset.stance);
      renderU2Rift(state);
    } else {
      setStance(state, btn.dataset.stance);
      renderRift(state);
    }
  });

  $('relic-list').addEventListener('click', (e) => {
    const buyFn = isU2() ? buyU2RelicUpgrade : buyRelicUpgrade;
    const maxBtn = e.target.closest('[data-relic-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyFn(state, maxBtn.dataset.relicMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Upgraded Relic (${maxBtn.dataset.relicMax}) +${n}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-relic]');
    if (!btn) return;
    if (buyFn(state, btn.dataset.relic)) flashElement(btn);
    renderAll();
  });

  $('node-palette').addEventListener('click', (e) => {
    const item = e.target.closest('[data-node-id]');
    if (!item || item.classList.contains('locked')) return;
    const id = item.dataset.nodeId;
    selectedNodeId = selectedNodeId === id ? null : id;
    if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
    else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
    else renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('resonance-grid').addEventListener('pointerover', (e) => {
    const cell = e.target.closest('[data-cell]');
    const next = cell ? Number(cell.dataset.cell) : null;
    if (next !== hoveredGridCell) {
      hoveredGridCell = next;
      if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
      else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
      else renderGrid(state, selectedNodeId, hoveredGridCell);
    }
  });

  $('resonance-grid').addEventListener('pointerleave', () => {
    if (hoveredGridCell !== null) {
      hoveredGridCell = null;
      if (isU3()) renderU3Grid(state, selectedNodeId, hoveredGridCell);
      else if (isU2()) renderU2Grid(state, selectedNodeId, hoveredGridCell);
      else renderGrid(state, selectedNodeId, hoveredGridCell);
    }
  });

  const clearDragVisuals = () => {
    if (dragSourceEl) {
      dragSourceEl.classList.remove('dragging');
      dragSourceEl = null;
    }
    dragPayload = null;
    for (const el of $('resonance-grid').querySelectorAll('.drag-over')) {
      el.classList.remove('drag-over');
    }
  };

  $('resonance-grid').addEventListener('dragstart', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    const idx = Number(cell.dataset.cell);
    const cellsArr = isU3() ? state.u3.grid.cells : isU2() ? state.u2.grid.cells : state.grid.cells;
    if (!cellsArr[idx]) {
      e.preventDefault();
      return;
    }
    dragPayload = { type: 'cell', idx };
    dragSourceEl = cell;
    cell.classList.add('dragging');
    hideTooltip();
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    }
  });

  $('node-palette').addEventListener('dragstart', (e) => {
    const item = e.target.closest('[data-node-id]');
    if (!item || item.classList.contains('locked')) {
      e.preventDefault();
      return;
    }
    dragPayload = { type: 'palette', nodeId: item.dataset.nodeId };
    dragSourceEl = item;
    item.classList.add('dragging');
    hideTooltip();
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    }
  });

  $('resonance-grid').addEventListener('dragover', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = dragPayload?.type === 'palette' ? 'copy' : 'move';
    }
    for (const el of $('resonance-grid').querySelectorAll('.drag-over')) {
      if (el !== cell) el.classList.remove('drag-over');
    }
    cell.classList.add('drag-over');
  });

  $('resonance-grid').addEventListener('dragleave', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (cell && !cell.contains(e.relatedTarget)) {
      cell.classList.remove('drag-over');
    }
  });

  $('resonance-grid').addEventListener('drop', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    e.preventDefault();
    const toIdx = Number(cell.dataset.cell);
    let payload = dragPayload;
    if (!payload && e.dataTransfer) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('text/plain'));
      } catch {
        payload = null;
      }
    }
    clearDragVisuals();
    if (!payload) return;

    let changed = false;
    if (payload.type === 'cell' && Number.isInteger(payload.idx)) {
      changed = isU3()
        ? swapU3GridCells(state, payload.idx, toIdx)
        : isU2()
        ? swapU2GridCells(state, payload.idx, toIdx)
        : swapGridCells(state, payload.idx, toIdx);
      if (changed) {
        flashElement(cell);
        const srcCell = $('resonance-grid').querySelector(`[data-cell="${payload.idx}"]`);
        const cellsArr = isU3() ? state.u3.grid.cells : isU2() ? state.u2.grid.cells : state.grid.cells;
        if (srcCell && cellsArr[payload.idx]) flashElement(srcCell);
      }
    } else if (payload.type === 'palette' && payload.nodeId) {
      changed = isU3()
        ? placeU3GridNode(state, toIdx, payload.nodeId)
        : isU2()
        ? placeU2GridNode(state, toIdx, payload.nodeId)
        : placeGridNode(state, toIdx, payload.nodeId);
      if (changed) flashElement(cell);
    }

    if (changed) {
      hoveredGridCell = null;
      performSave();
      renderAll();
    }
  });

  $('resonance-grid').addEventListener('dragend', clearDragVisuals);
  $('node-palette').addEventListener('dragend', clearDragVisuals);

  $('resonance-grid').addEventListener('click', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    const idx = Number(cell.dataset.cell);
    const cellsArr = isU3() ? state.u3.grid.cells : isU2() ? state.u2.grid.cells : state.grid.cells;
    const placeFn = isU3() ? placeU3GridNode : isU2() ? placeU2GridNode : placeGridNode;
    if (selectedNodeId) placeFn(state, idx, selectedNodeId);
    else if (cellsArr[idx]) placeFn(state, idx, null);
    renderAll();
  });

  $('resonance-grid').addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    e.preventDefault();
    if (isU3()) placeU3GridNode(state, Number(cell.dataset.cell), null);
    else if (isU2()) placeU2GridNode(state, Number(cell.dataset.cell), null);
    else placeGridNode(state, Number(cell.dataset.cell), null);
    renderAll();
  });

  $('perks-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-auto-toggle]');
    if (toggle) {
      const k = toggle.dataset.autoToggle;
      state.collapse.autoEnabled[k] = !state.collapse.autoEnabled[k];
      flashElement(toggle);
      renderAll();
      return;
    }
    const maxBtn = e.target.closest('[data-perk-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyPerk(state, maxBtn.dataset.perkMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Purchased +${n} Perk level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-perk]');
    if (!btn) return;
    if (buyPerk(state, btn.dataset.perk)) flashElement(btn);
    renderAll();
  });

  $('challenges-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-challenge]');
    if (!btn || btn.disabled) return;
    const ch = CHALLENGES.find((c) => c.id === btn.dataset.challenge);
    if (!ch) return;
    pendingChallengeId = ch.id;
    $('chal-confirm-title').textContent = `⚠ Enter ${ch.name}`;
    $('chal-confirm-desc').textContent = ch.desc;
    $('chal-confirm-goal').textContent = `Goal: Clear Rift Zone ${ch.goalZone}`;
    $('chal-confirm-reward').textContent = `Permanent Reward: ${ch.rewardDesc}`;
    const notice = $('chal-confirm-shards');
    if (canCollapse(state)) {
      const reward = getCollapseReward(state);
      const rewardStr = formatNumber(reward, state.settings.notation || 'standard', 0);
      notice.className = 'chal-shard-notice safe';
      notice.textContent = `You will automatically harvest +${rewardStr} Singularity Shards before entering.`;
    } else {
      notice.className = 'chal-shard-notice warn';
      notice.textContent = `Warning: You haven't cleared Zone ${BALANCE.collapseUnlockZone} yet — this run will yield 0 Singularity Shards!`;
    }
    $('challenge-confirm-modal').classList.remove('hidden');
  });

  $('meta-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-auto-toggle]');
    if (toggle) {
      const k = toggle.dataset.autoToggle;
      const prev = state.collapse.autoEnabled[k] !== false;
      state.collapse.autoEnabled[k] = !prev;
      flashElement(toggle);
      renderAll();
      return;
    }
    const maxBtn = e.target.closest('[data-meta-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyMetaUpgrade(state, maxBtn.dataset.metaMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Purchased +${n} Meta-Upgrade level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-meta]');
    if (!btn) return;
    if (buyMetaUpgrade(state, btn.dataset.meta)) flashElement(btn);
    renderAll();
  });

  $('incubators-list').addEventListener('click', (e) => {
    const hBtn = e.target.closest('[data-inc-harvest]');
    if (hBtn) {
      const mults = computeMultipliers(state);
      harvestIncubator(state, hBtn.dataset.incHarvest, mults.incubatorYieldMult);
      renderAll();
      return;
    }
    const uBtn = e.target.closest('[data-inc-upgrade]');
    if (uBtn) {
      upgradeIncubatorTier(state, uBtn.dataset.incUpgrade);
      renderAll();
    }
  });

  $('eternity-upgrades-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-auto-toggle]');
    if (toggle) {
      const k = toggle.dataset.autoToggle;
      const prev = state.collapse.autoEnabled[k] !== false;
      state.collapse.autoEnabled[k] = !prev;
      flashElement(toggle);
      renderAll();
      return;
    }
    const maxBtn = e.target.closest('[data-eternity-up-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyEternityUpgrade(state, maxBtn.dataset.eternityUpMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Purchased +${n} Eternity Upgrade level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-eternity-up]');
    if (!btn) return;
    if (buyEternityUpgrade(state, btn.dataset.eternityUp)) flashElement(btn);
    renderAll();
  });

  $('transcend-upgrades-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-auto-toggle]');
    if (toggle) {
      const k = toggle.dataset.autoToggle;
      const prev = state.collapse.autoEnabled[k] !== false;
      state.collapse.autoEnabled[k] = !prev;
      flashElement(toggle);
      renderAll();
      return;
    }
    const maxBtn = e.target.closest('[data-transcend-up-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyTranscendenceUpgrade(state, maxBtn.dataset.transcendUpMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Purchased +${n} Transcendence Upgrade level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-transcend-up]');
    if (!btn) return;
    if (buyTranscendenceUpgrade(state, btn.dataset.transcendUp)) flashElement(btn);
    renderAll();
  });
}

boot();
