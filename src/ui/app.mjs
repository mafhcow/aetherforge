/**
 * Browser application controller: bootstrap, 20 FPS tick loop, cookie autosave,
 * modal lifecycle, and delegated user input routing to engine actions.
 */

import { BALANCE, CHALLENGES, RIFT_SECTORS, GAME_VERSION } from '../engine/config.mjs';
import { U2_BALANCE, U2_CHALLENGES } from '../engine/u2Config.mjs';
import { U3_BALANCE } from '../engine/u3Config.mjs';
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
  getU3CurrentPhase,
  computeU3Multipliers,
  buyU3Armament,
  buyU3ArmamentMax,
  buyAllU3ArmamentsMax,
  upgradeU3Chassis,
  setU3WardenDiscipline,
  setU3AutoArmamentMode,
  setU3AutoPerkMaxPct,
  buyU3Perk,
  canSovereignAscend,
  doSovereignAscension,
} from '../engine/u3Engine.mjs';
import { createInitialState } from '../engine/state.mjs';
import {
  tick,
  applyOfflineProgress,
  allocateFocus,
  clearAllFocus,
  balanceAllFocus,
  setAutoPerkMaxPct,
  setAutoConvergenceMaxPct,
  setAutoEternityMaxPct,
  getRelicUpgradeCost,
  buyRelicUpgrade,
  harvestIncubator,
  harvestAllReadyIncubators,
  upgradeIncubatorTier,
  computeMultipliers,
  getCurrentPhase,
  canCollapse,
  getCollapseReward,
  doCollapse,
  buyPerk,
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
  switchContinuum,
  computeU2Multipliers,
  allocateU2Focus,
  clearAllU2Focus,
  balanceAllU2Focus,
  buyU2Armament,
  isU2ModulatorsUnlocked,
  buyU2Modulator,
  setU2AutoArmamentMode,
  setU2SentinelStance,
  getU2RelicUpgradeCost,
  buyU2RelicUpgrade,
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
  renderFocus,
  renderStatsAnalytics,
  updateStatsGraphHover,
  clearStatsGraphHover,
  renderSaveBadge,
} from './renderers.mjs';
import { initTooltipSystem, refreshTooltip, hideTooltip, showToast } from './tooltip.mjs';
import { renderU2Focus } from './u2Renderers.mjs';
import {
  renderU3Conduit,
  renderU3Astrolabe,
  invalidateU3ConduitFlow,
} from './u3Renderers.mjs';
import {
  getU4CurrentPhase,
  computeU4Multipliers,
  buyU4Armament,
  buyAllU4ArmamentsMax,
  upgradeU4Chassis,
  setU4WardenDiscipline,
  buyU4Perk,
  canAxiomRealign,
  doAxiomRealignment,
} from '../engine/u4Engine.mjs';
import {
  placeU4ManifoldPipe,
  rotateU4ManifoldPipe,
  clearU4ManifoldCell,
  clearU4Manifold,
  saveU4ManifoldBlueprint,
  loadU4ManifoldBlueprint,
  encodeU4ManifoldBlueprint,
  importU4ManifoldBlueprint,
} from '../engine/u4Manifold.mjs';
import {
  getRotatedPlateCells,
  placeU4VaultPlate,
  removeU4VaultPlate,
  clearU4Vault,
  buyU4VaultBlessing,
  expandU4VaultStage,
  saveU4VaultBlueprint,
  loadU4VaultBlueprint,
  encodeU4VaultBlueprint,
  importU4VaultBlueprint,
} from '../engine/u4Vault.mjs';
import {
  renderU4Manifold,
  updateManifoldDragGhost,
  renderU4Vault,
  getVaultPlateGrabAnchor,
} from './u4Renderers.mjs';
import { CONTINUUM_ADAPTERS, getContinuumAdapter } from './continuumAdapters.mjs';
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
let lastSaveAttemptAt = Date.now();
let lastSaveStorage = 'cookie';
let saveClash = null;
let prevLogCount = 1;
let tutorialQueue = [];
let activeTutorialId = null;
let pendingChallengeId = null;
let pendingPrestigeLayer = null;
let lastRenderedUniverse = 1;
let selectedConduitTile = 'extractor';
let selectedConduitCell = null;
let hoveredConduitCell = null;
let selectedManifoldPipe = 'straight';
let manifoldPipeRot = 0;
let manifoldDrag = null;
let suppressManifoldClick = false;
let selectedVaultPlate = 'bar_a';
let vaultPlateRot = 0;
let hoveredVaultCell = null;
let vaultDrag = null;
let suppressVaultClick = false;
let blueprintModalMode = 'grid';

function isU2() {
  return (state?.universe || 1) === 2 && Boolean(state?.u2);
}

function isU3() {
  return (state?.universe || 1) === 3 && Boolean(state?.u3);
}

function isU4() {
  return (state?.universe || 1) === 4 && Boolean(state?.u4);
}

function syncUniverseTheme() {
  const curU = isU4() ? 4 : isU3() ? 3 : isU2() ? 2 : 1;
  document.body.classList.toggle('universe-2', curU === 2);
  document.body.classList.toggle('universe-3', curU === 3);
  document.body.classList.toggle('universe-4', curU === 4);
  const switcher = $('continuum-switcher');
  if (switcher) {
    for (const btn of switcher.querySelectorAll('[data-switch-u]')) {
      const active = Number(btn.dataset.switchU) === curU;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }
  if (curU !== lastRenderedUniverse) {
    lastRenderedUniverse = curU;
    for (const adapter of Object.values(CONTINUUM_ADAPTERS)) adapter.resetDomCache();
    selectedNodeId = null;
    hoveredGridCell = null;
    selectedConduitCell = null;
    hoveredVaultCell = null;
    manifoldDrag = null;
    updateManifoldDragGhost(null);
    vaultDrag = null;
    const forgeSub = $('forge-conduits-sub');
    if (forgeSub && curU !== 4) {
      forgeSub.textContent = 'Cascading tiers: each tier manufactures the tier below it. Every 10 bought boosts tier output.';
    }

    // Restore universe-specific visibility toggles cleanly
    if (curU !== 3 && curU !== 4) {
      $('u3-thermal-gauge')?.classList.add('hidden');
      $('u3-loadout-bar')?.classList.add('hidden');
      $('u3-auto-loadout-bar')?.classList.add('hidden');
      $('focus-card')?.classList.remove('hidden');
      $('relic-list')?.closest('.card')?.classList.remove('hidden');
      $('loadout-bar')?.classList.remove('hidden');
      $('prestige-subtabs')?.classList.remove('hidden');
      if ($('tab-btn-prestige')) $('tab-btn-prestige').textContent = 'Prestige';
    }
    if (curU !== 3) {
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
        'u3-expedition-warden-section',
        'u3-rift-right-card',
      ]) {
        $(id)?.classList.add('hidden');
      }
      if (activeTab === 'conduit' || activeTab === 'astrolabe') switchTab('forge');
    }
    if (curU !== 4) {
      for (const id of [
        'hdr-u4-dust-pill',
        'hdr-u4-shards-pill',
        'hdr-u4-essence-pill',
        'tab-btn-manifold',
        'tab-btn-vault',
        'subtab-rift-u4_warden',
        'subtab-prestige-u4_realignment',
        'u4-forge-overview-card',
        'u4-superboss-banner',
        'u4-zone-grid-wrap',
        'u4-expedition-warden-section',
        'u4-rift-right-card',
      ]) {
        $(id)?.classList.add('hidden');
      }
      $('rift-cells')?.classList.remove('hidden');
      if (activeTab === 'manifold' || activeTab === 'vault') switchTab('forge');
    }

    if (curU === 4) {
      if (riftSubTab !== 'expeditions' && riftSubTab !== 'u4_warden') switchRiftSubTab('expeditions');
      if (prestigeSubTab !== 'u4_realignment') switchPrestigeSubTab('u4_realignment');
    } else if (curU === 3) {
      if (riftSubTab === 'incubators' || riftSubTab === 'sentinel' || riftSubTab === 'u4_warden') switchRiftSubTab('expeditions');
      if (prestigeSubTab !== 'u3_ascension') switchPrestigeSubTab('u3_ascension');
    } else if (curU === 2) {
      if (riftSubTab === 'incubators' || riftSubTab === 'warden' || riftSubTab === 'u4_warden') switchRiftSubTab('expeditions');
      if (!prestigeSubTab.startsWith('u2_')) switchPrestigeSubTab('u2_void');
    } else {
      if (riftSubTab === 'sentinel' || riftSubTab === 'warden' || riftSubTab === 'u4_warden') switchRiftSubTab('expeditions');
      if (prestigeSubTab.startsWith('u2_') || prestigeSubTab === 'u3_ascension' || prestigeSubTab === 'u4_realignment') switchPrestigeSubTab('collapse');
    }
  }
}

const RESUME_OFFLINE_MODAL_SEC = 60;

function advanceToNow({ showModal = true } = {}) {
  if (!state) return { elapsedSec: 0, usedOffline: false };
  const nowMs = Date.now();
  const prevMs = Number.isFinite(state.lastTickAt) ? state.lastTickAt : nowMs;
  const elapsedMs = nowMs - prevMs;
  if (elapsedMs <= 0) {
    // Sync lastTickAt on backwards clock adjustments (e.g. NTP) so ticking resumes cleanly
    state.lastTickAt = nowMs;
    return { elapsedSec: 0, usedOffline: false };
  }

  const elapsedSec = elapsedMs / 1000;
  const firstLogBefore = state.log[0]?.text;

  if (elapsedSec >= RESUME_OFFLINE_MODAL_SEC) {
    const offline = applyOfflineProgress(state, nowMs);
    const offSec = offline.elapsedSec ?? offline.elapsed ?? 0;
    if (showModal && !document.hidden && offSec >= RESUME_OFFLINE_MODAL_SEC) {
      showOfflineModal(offline);
    }
    return { elapsedSec: offSec, usedOffline: true };
  }

  state.lastTickAt = nowMs;
  tick(state, elapsedSec);
  if (!document.hidden && state.log[0]?.text && state.log[0].text !== firstLogBefore) {
    showToast(state.log[0].text, 'success');
  }
  return { elapsedSec, usedOffline: false };
}

function boot() {
  const loaded = loadFromCookies();
  if (loaded.state) {
    state = loaded.state;
    lastSaveStorage = loaded.storage;
    const offline = applyOfflineProgress(state, Date.now());
    const elapsedSec = offline.elapsedSec ?? offline.elapsed ?? 0;
    if (elapsedSec >= 10) {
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

  setInterval(() => {
    if (document.hidden) return;
    advanceToNow({ showModal: true });
    checkTutorialTriggers();
    renderAll();

    if (Date.now() - lastSaveAttemptAt >= (state.settings.autosaveSec || 10) * 1000) {
      performSave();
    }
  }, 50);

  const handleHide = () => {
    advanceToNow({ showModal: false });
    performSave();
  };

  const handleResume = () => {
    if (document.hidden) return;
    const res = advanceToNow({ showModal: true });
    checkTutorialTriggers();
    renderAll();
    if (res.elapsedSec >= 1) {
      performSave();
    }
  };

  window.addEventListener('beforeunload', handleHide);
  window.addEventListener('pagehide', handleHide);
  window.addEventListener('pageshow', handleResume);
  window.addEventListener('focus', handleResume);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      handleHide();
    } else {
      handleResume();
    }
  });
}

function getCurrentPhaseNumber(s) {
  if (s?.universe === 4 && s?.u4) return getU4CurrentPhase(s.u4).phase;
  if (s?.universe === 3 && s?.u3) return getU3CurrentPhase(s.u3).phase;
  return getCurrentPhase(s);
}

function performSave(options = {}) {
  const nowMs = Date.now();
  lastSaveAttemptAt = nowMs;
  if (!Number.isFinite(state.lastTickAt)) {
    state.lastTickAt = nowMs;
  }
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
    lastSaveAt = nowMs;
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
  const elapsedSec = report.elapsedSec ?? report.elapsed ?? 0;
  const lines = [
    `You were away for <strong>${formatDuration(elapsedSec)}</strong>.`,
    `Aether gathered: <strong>+${fmt(report.aetherGained || 0)}</strong>`,
  ];
  if (report.dustGained > 0) lines.push(`Void Dust gathered: <strong>+${fmt(report.dustGained)}</strong>`);
  if (report.essenceGained > 0) lines.push(`Vault Essence distilled: <strong>+${fmt(report.essenceGained)}</strong>`);
  if (report.shardsBanked > 0) lines.push(`Axiom Shards banked: <strong>+${formatNumber(report.shardsBanked, state.settings.notation || 'standard', 0)}</strong>`);
  if (report.zonesGained > 0) lines.push(`Zones advanced: <strong>+${report.zonesGained}</strong>`);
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
  const tutId = isU4()
    ? tab === 'prestige'
      ? 'u4_realignment'
      : tab === 'manifold'
      ? 'u4_manifold'
      : tab === 'vault'
      ? 'u4_vault'
      : tab === 'grid'
      ? 'u4_grid'
      : tab === 'rift'
      ? 'first_u4'
      : tab
    : tab === 'prestige'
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
    state.universe === 4 && state.u4
      ? [
          ['first_u4', (state.u4.rift?.maxZoneAll || 1) >= 2],
          ['u4_vault', (state.u4.rift?.maxZoneAll || 1) >= 10],
          ['u4_realignment', canAxiomRealign(state) || (state.u4.realignment?.count || 0) > 0],
        ]
      : state.universe === 3 && state.u3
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
  const adapter = getContinuumAdapter(state);
  adapter.renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
  adapter.renderAutomationStrip(state);
  adapter.renderTabs(state, activeTab, { riftSubTab, prestigeSubTab });
  if (activeTab === 'forge') {
    adapter.renderForge(state);
  } else if (activeTab === 'rift') {
    adapter.renderRift(state, { riftSubTab });
  } else if (activeTab === 'grid') {
    adapter.renderGrid(state, selectedNodeId, hoveredGridCell);
  } else if (activeTab === 'conduit' && isU3()) {
    renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
  } else if (activeTab === 'astrolabe' && isU3()) {
    renderU3Astrolabe(state);
  } else if (activeTab === 'manifold' && isU4()) {
    renderU4Manifold(state, selectedManifoldPipe, manifoldPipeRot, manifoldDrag);
  } else if (activeTab === 'vault' && isU4()) {
    renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
  } else if (activeTab === 'prestige') {
    adapter.renderPrestige(state, {
      prestigeSubTab,
      u3ShowMaxedPerks: state.settings.u3ShowMaxedPerks !== false,
      u4ShowMaxedPerks: state.settings.u4ShowMaxedPerks !== false,
      u4SmartPerks: Boolean(state.settings.u4SmartPerks),
    });
  } else if (activeTab === 'stats') {
    adapter.renderStats(state);
  }
  adapter.renderCombatBreakdown(state);
  refreshTooltip();
}

function bindEvents() {
  $('continuum-switcher')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-switch-u]');
    if (!btn) return;
    const targetU = Number(btn.dataset.switchU);
    if (![1, 2, 3, 4].includes(targetU) || targetU === (state.universe || 1)) return;
    if (!switchContinuum(state, targetU)) return;
    for (const adapter of Object.values(CONTINUUM_ADAPTERS)) adapter.resetDomCache();
    syncUniverseTheme();
    const validTabs = getContinuumAdapter(state).getTabHotkeys(state);
    if (!validTabs.includes(activeTab)) switchTab('forge');
    state.lastTickAt = Date.now();
    performSave();
    renderAll();
    const names = { 1: 'First Continuum (I)', 2: 'Shattered Continuum (II)', 3: 'The Sovereign Expanse (III)', 4: 'The Axiom Citadel (IV)' };
    showToast(`Switched to ${names[targetU]}. Other Continua are frozen.`, 'info');
  });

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
    getContinuumAdapter(state).condenseAether(state);
    renderAll();
  });

  $('buy-mode-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-buy]');
    if (!btn) return;
    state.settings.buyMode = btn.dataset.buy;
    for (const el of $('buy-mode-group').querySelectorAll('[data-buy]')) {
      el.classList.toggle('active', el.dataset.buy === state.settings.buyMode);
    }
    getContinuumAdapter(state).renderForge(state);
  });

  $('btn-buy-all').addEventListener('click', () => {
    const n = getContinuumAdapter(state).buyAllTiers(state);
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
    const adapter = getContinuumAdapter(state);
    adapter.activateOverdrive(state);
    adapter.renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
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
      state.lastTickAt = Date.now();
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
    const n = getContinuumAdapter(state).buildConstruct(state, 1);
    if (n > 0) flashElement($('btn-build-construct'));
    renderAll();
  });

  $('btn-build-construct-max').addEventListener('click', () => {
    const n = getContinuumAdapter(state).buildConstruct(state, 'max');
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
    const adapter = getContinuumAdapter(state);
    adapter.clearGrid(state);
    hoveredGridCell = null;
    adapter.renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('btn-grid-traces').addEventListener('click', () => {
    const cur = state.settings.gridTraces === 'hover' ? 'hover' : 'subtle';
    state.settings.gridTraces = cur === 'subtle' ? 'hover' : 'subtle';
    flashElement($('btn-grid-traces'));
    performSave();
    getContinuumAdapter(state).renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  window.addEventListener('resize', () => {
    for (const adapter of Object.values(CONTINUUM_ADAPTERS)) adapter.invalidateGridSynergy();
    invalidateU3ConduitFlow();
    if (activeTab === 'grid') {
      getContinuumAdapter(state).renderGrid(state, selectedNodeId, hoveredGridCell);
    } else if (activeTab === 'conduit' && isU3()) {
      renderU3Conduit(state, selectedConduitTile, selectedConduitCell, hoveredConduitCell);
    }
  });

  $('btn-grid-copy-bp').addEventListener('click', async () => {
    const adapter = getContinuumAdapter(state);
    const dim = adapter.getGridDimension(state);
    const code = adapter.encodeGridBlueprint(state);
    try {
      await navigator.clipboard.writeText(code);
      flashElement($('btn-grid-copy-bp'));
      showToast(`Copied ${dim}×${dim} Circuit Blueprint!`, 'success');
    } catch {
      const prefix = isU2() ? 'AFG2' : 'AFG1';
      if ($('bp-modal-title')) $('bp-modal-title').textContent = '📋 Copy Circuit Blueprint';
      if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = `Copy this <code>${prefix}:...</code> circuit blueprint string to share or back up your layout.`;
      $('blueprint-textarea').placeholder = `${prefix}:...`;
      if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Blueprint';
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
    const prefix = isU2() ? 'AFG2' : 'AFG1';
    if ($('bp-modal-title')) $('bp-modal-title').textContent = '📥 Paste Circuit Blueprint';
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = `Paste a shareable <code>${prefix}:...</code> circuit blueprint string. Locked nodes or copies above your current cap are safely skipped.`;
    $('blueprint-textarea').placeholder = `${prefix}:...`;
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Blueprint';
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
    const started = getContinuumAdapter(state).startChallenge(state, id);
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
    } else if (blueprintModalMode === 'manifold' || raw.startsWith('AFM4:')) {
      res = importU4ManifoldBlueprint(state, raw);
    } else if (blueprintModalMode === 'vault' || raw.startsWith('AFV4:')) {
      res = importU4VaultBlueprint(state, raw);
    } else if (raw.startsWith('AFG4:')) {
      res = CONTINUUM_ADAPTERS[4].importGridBlueprint(state, raw);
    } else if (raw.startsWith('AFG3:')) {
      res = CONTINUUM_ADAPTERS[3].importGridBlueprint(state, raw);
    } else {
      res = getContinuumAdapter(state).importGridBlueprint(state, raw);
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
      getContinuumAdapter(state).loadGridLoadout(state, loadBtn.dataset.loadoutLoad);
      showToast(`Loaded "${loadBtn.dataset.loadoutLoad.toUpperCase()}" Grid Loadout.`);
      renderAll();
      return;
    }
    const saveBtn = e.target.closest('[data-loadout-save]');
    if (saveBtn) {
      getContinuumAdapter(state).saveGridLoadout(state, saveBtn.dataset.loadoutSave);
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
    } else if (layer === 'u4_realignment') {
      if (!isU4() || !canAxiomRealign(state)) return;
      gained = doAxiomRealignment(state);
    }
    if (gained > 0) {
      performSave();
      renderAll();
    }
  };

  const requestPrestige = (layer) => {
    const isU4Layer = layer === 'u4_realignment';
    const isU3Layer = layer === 'u3_ascension';
    const isU2Layer = layer === 'u2_void' || layer === 'u2_fracture' || layer === 'u2_reckoning';
    const mults = isU4Layer
      ? (isU4() ? computeU4Multipliers(state) : null)
      : isU3Layer
        ? (isU3() ? computeU3Multipliers(state) : null)
        : isU2Layer
          ? (isU2() ? computeU2Multipliers(state) : null)
          : computeMultipliers(state);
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
      u4_realignment: {
        can: () => isU4() && canAxiomRealign(state),
        reward: () => `+${fmt(state.u4?.realignment?.bankedShards || 0)} Axiom Shards`,
        title: '⟐ Confirm Axiom Realignment',
        theme: 'theme-emerald',
        btnCls: 'btn-primary',
        btnText: 'Trigger Axiom Realignment',
        resets: 'Axiom Aether, Forge Tiers, Void Dust, Armaments, Chassis Tier, In-Run Row Upgrades, Citadel Zone & Constructs.',
        keeps: 'Claimed Axiom Shards, all Axiom Perks & Automation, Axiom Warden XP & Traits, Axiom Circuit & Loadouts, Super-Boss Unlocks, Citadel Trials, Flux Manifold pipes & blueprints, Tessellation Vault plates, Essence & Blessings.',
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
    const activeChalId = isU4Layer
      ? state.u4?.challenges?.active
      : isU3Layer
        ? state.u3?.trials?.active
        : isU2Layer
          ? state.u2?.challenges?.active
          : state.challenges?.active;
    if (activeChalId) {
      const ch = getContinuumAdapter(state).getChallengeById(activeChalId);
      chalWarn.textContent = `⚠ Warning: Active ${isU4Layer || isU3Layer || isU2Layer ? 'Trial' : 'Challenge'} (${ch?.name || activeChalId}) will be aborted!`;
      chalWarn.classList.remove('hidden');
    } else {
      chalWarn.classList.add('hidden');
    }

    const harvestTip = $('pr-confirm-harvest-tip');
    if (isU3Layer || isU4Layer) {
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
    getContinuumAdapter(state).abandonChallenge(state);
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

  const handleU3WardenDisciplineClick = (e) => {
    if (!isU3()) return;
    const btn = e.target.closest('[data-u3-warden-disc]');
    if (!btn || btn.disabled) return;
    if (setU3WardenDiscipline(state, btn.dataset.u3WardenDisc)) {
      flashElement(btn);
      showToast(`Sovereign Warden Discipline: ${btn.querySelector('.u2-aura-name')?.textContent || btn.dataset.u3WardenDisc}`, 'info');
      renderAll();
    }
  };
  $('u3-warden-disc-grid')?.addEventListener('click', handleU3WardenDisciplineClick);
  $('u3-expedition-warden-grid')?.addEventListener('click', handleU3WardenDisciplineClick);

  // Sovereign / Axiom Circuit Loadouts, Auto-Loadout & AFG3/AFG4 Blueprints
  $('u3-loadout-bar')?.addEventListener('click', (e) => {
    if (!isU3() && !isU4()) return;
    const loadBtn = e.target.closest('[data-u3-loadout-load]');
    if (loadBtn) {
      getContinuumAdapter(state).loadGridLoadout(state, loadBtn.dataset.u3LoadoutLoad);
      showToast(`Loaded "${loadBtn.dataset.u3LoadoutLoad.toUpperCase()}" Circuit Loadout.`);
      renderAll();
      return;
    }
    const saveBtn = e.target.closest('[data-u3-loadout-save]');
    if (saveBtn) {
      getContinuumAdapter(state).saveGridLoadout(state, saveBtn.dataset.u3LoadoutSave);
      showToast(`Saved "${saveBtn.dataset.u3LoadoutSave.toUpperCase()}" Circuit Loadout.`, 'success');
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
      if ($('bp-modal-title')) $('bp-modal-title').textContent = `📋 Copy ${label}`;
      if ($('bp-modal-desc')) $('bp-modal-desc').textContent = `Copy this ${label} string to share or back up your layout.`;
      const fb = $('blueprint-feedback');
      fb.classList.remove('error');
      fb.textContent = `${label} ready — press Ctrl+C to copy.`;
      $('blueprint-textarea').value = code;
      $('blueprint-modal').classList.remove('hidden');
      $('blueprint-textarea').select();
    }
  };

  $('btn-u3-grid-copy-bp')?.addEventListener('click', () => {
    if (!isU3() && !isU4()) return;
    const lbl = isU4() ? 'AFG4 Axiom Circuit Blueprint' : 'AFG3 Sovereign Circuit Blueprint';
    copyPresetCode(getContinuumAdapter(state).encodeGridBlueprint(state), $('btn-u3-grid-copy-bp'), lbl);
  });
  $('btn-u3-grid-paste-bp')?.addEventListener('click', () => {
    blueprintModalMode = 'grid';
    const prefix = isU4() ? 'AFG4' : 'AFG3';
    const label = isU4() ? 'Axiom Circuit' : 'Sovereign Circuit';
    if ($('bp-modal-title')) $('bp-modal-title').textContent = `📥 Paste ${label} Blueprint`;
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = `Paste a shareable <code>${prefix}:...</code> ${label.toLowerCase()} blueprint string. Locked nodes or copies above your current cap are safely skipped.`;
    $('blueprint-textarea').placeholder = `${prefix}:...`;
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Circuit';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });

  $('btn-u3-auto-loadout-toggle')?.addEventListener('click', () => {
    const gObj = isU4() ? state.u4?.grid : isU3() ? state.u3?.grid : null;
    if (!gObj) return;
    gObj.autoLoadout.enabled = !gObj.autoLoadout.enabled;
    flashElement($('btn-u3-auto-loadout-toggle'));
    performSave();
    renderAll();
  });
  $('btn-u3-auto-loadout-set')?.addEventListener('click', () => {
    const gObj = isU4() ? state.u4?.grid : isU3() ? state.u3?.grid : null;
    if (!gObj) return;
    const maxZ = isU4() ? 240 : 300;
    const fVal = Math.max(0, Math.min(maxZ, Math.floor(Number($('input-u3-farm-until').value) || 0)));
    const hVal = Math.max(0, Math.min(maxZ, Math.floor(Number($('input-u3-harvest-at').value) || 0)));
    gObj.autoLoadout.farmUntilZone = fVal;
    gObj.autoLoadout.harvestAtZone = hVal;
    flashElement($('btn-u3-auto-loadout-set'));
    showToast(`Auto-Loadout thresholds set: Farm ≤ Z${fVal}, Harvest ≥ Z${hVal}.`, 'success');
    performSave();
    renderAll();
  });

  // ============================================================================
  // PART 4 — THE AXIOM CITADEL EVENT HANDLERS
  // ============================================================================
  $('btn-u4-realign')?.addEventListener('click', () => requestPrestige('u4_realignment'));

  $('btn-u4-arm-buy-all')?.addEventListener('click', () => {
    if (!isU4() || state.u4.challenges?.active === 'c_iron_axiom') return;
    const bought = buyAllU4ArmamentsMax(state);
    if (bought > 0) {
      flashElement($('btn-u4-arm-buy-all'));
      showToast(`Forged +${bought} Axiom Armament level${bought === 1 ? '' : 's'} (Buy All Max).`, 'success');
      renderAll();
    }
  });
  $('u4-armaments-list')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const maxBtn = e.target.closest('[data-u4-arm-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU4Armament(state, maxBtn.dataset.u4ArmMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Forged +${n} Axiom Armament level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u4-arm]');
    if (!btn) return;
    if (buyU4Armament(state, btn.dataset.u4Arm)) flashElement(btn);
    renderAll();
  });
  $('u4-auto-arm-btns')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const btn = e.target.closest('[data-u4-arm-mode]');
    if (!btn) return;
    state.u4.autoArmamentMode = btn.dataset.u4ArmMode;
    flashElement(btn);
    showToast(`Auto-Armament Priority: ${btn.textContent}`, 'info');
    renderAll();
  });
  $('btn-u4-upgrade-chassis')?.addEventListener('click', () => {
    if (!isU4()) return;
    if (upgradeU4Chassis(state)) {
      flashElement($('btn-u4-upgrade-chassis'));
      const chNames = ['Mk.I', 'Mk.II', 'Mk.III', 'Mk.IV', 'Mk.V', 'Mk.VI'];
      const tierLbl = chNames[(state.u4.chassisTier || 1) - 1] || `Mk.${state.u4.chassisTier}`;
      showToast(`Evolved Construct Chassis to ${tierLbl}!`, 'success');
      performSave();
      renderAll();
    }
  });
  const handleU4WardenDisciplineClick = (e) => {
    if (!isU4()) return;
    const btn = e.target.closest('[data-u4-warden-disc]');
    if (!btn || btn.disabled) return;
    if (setU4WardenDiscipline(state, btn.dataset.u4WardenDisc)) {
      flashElement(btn);
      showToast(`Axiom Warden Discipline: ${btn.querySelector('.u2-aura-name')?.textContent || btn.dataset.u4WardenDisc}`, 'info');
      renderAll();
    }
  };
  $('u4-warden-disc-grid')?.addEventListener('click', handleU4WardenDisciplineClick);
  $('u4-expedition-warden-grid')?.addEventListener('click', handleU4WardenDisciplineClick);

  $('btn-u4-show-maxed')?.addEventListener('click', () => {
    state.settings.u4ShowMaxedPerks = !(state.settings.u4ShowMaxedPerks !== false);
    performSave();
    renderAll();
  });
  $('btn-u4-smart-perks')?.addEventListener('click', () => {
    state.settings.u4SmartPerks = !state.settings.u4SmartPerks;
    performSave();
    renderAll();
  });
  $('btn-u4-auto-perk-pct-set')?.addEventListener('click', () => {
    if (!isU4()) return;
    const v = Math.max(1, Math.min(100, Math.floor(Number($('input-u4-auto-perk-pct').value) || 100)));
    state.u4.automation.autoPerkMaxPct = v;
    flashElement($('btn-u4-auto-perk-pct-set'));
    showToast(`Auto-Perks budget set to <= ${v}%.`, 'success');
    performSave();
    renderAll();
  });
  $('u4-perks-list')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const maxBtn = e.target.closest('[data-u4-perk-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU4Perk(state, maxBtn.dataset.u4PerkMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Upgraded Axiom Perk +${n} level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u4-perk]');
    if (!btn) return;
    if (buyU4Perk(state, btn.dataset.u4Perk)) flashElement(btn);
    renderAll();
  });
  $('u4-challenges-list')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const btn = e.target.closest('[data-u4-challenge]');
    if (!btn || btn.disabled) return;
    const ch = getContinuumAdapter(state).getChallengeById(btn.dataset.u4Challenge);
    if (!ch) return;
    pendingChallengeId = ch.id;
    $('chal-confirm-title').textContent = `⚠ Enter ${ch.name}`;
    $('chal-confirm-desc').textContent = ch.desc;
    $('chal-confirm-goal').textContent = `Goal: Clear Citadel Zone ${ch.goalZone}`;
    $('chal-confirm-reward').textContent = `Permanent Reward: ${ch.rewardDesc}`;
    const resetNote = $('chal-confirm-reset-note');
    if (resetNote) {
      resetNote.innerHTML = '<strong>Starting a Trial resets your current run</strong> (Axiom Aether, Forge Tiers, Void Dust, Armaments, Chassis Tier, In-Run Row Upgrades, Citadel Zone, and Constructs).';
    }
    const notice = $('chal-confirm-shards');
    const banked = state.u4?.realignment?.bankedShards || 0;
    if (banked > 0) {
      notice.className = 'chal-shard-notice safe';
      notice.textContent = `You will automatically claim +${formatNumber(banked, state.settings.notation || 'standard', 0)} Axiom Shards via Realignment before entering this Trial.`;
    } else {
      notice.className = 'chal-shard-notice';
      notice.textContent = 'Warning: You have 0 banked Axiom Shards — entering now resets your current run for 0 Shards!';
    }
    $('challenge-confirm-modal').classList.remove('hidden');
  });

  // Part 4 Minigame 1: The Flux Manifold (Click + Pointer Drag-and-Drop + Mid-Drag R Rotate)
  $('u4-manifold-palette')?.addEventListener('click', (e) => {
    if (suppressManifoldClick) {
      suppressManifoldClick = false;
      return;
    }
    const btn = e.target.closest('[data-mf-pipe]');
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.classList.contains('locked')) return;
    selectedManifoldPipe = btn.dataset.mfPipe;
    renderAll();
  });
  $('u4-manifold-palette')?.addEventListener('pointerdown', (e) => {
    if (!isU4() || e.button !== 0) return;
    const btn = e.target.closest('[data-mf-pipe]');
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.classList.contains('locked')) return;
    manifoldDrag = {
      pipeId: btn.dataset.mfPipe,
      rot: manifoldPipeRot,
      source: 'palette',
      origIdx: null,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      hoverIdx: null,
    };
  });
  $('btn-u4-manifold-rotate')?.addEventListener('click', () => {
    manifoldPipeRot = (manifoldPipeRot + 1) % 4;
    if (manifoldDrag) manifoldDrag.rot = manifoldPipeRot;
    if (isU4() && activeTab === 'manifold') renderU4Manifold(state, selectedManifoldPipe, manifoldPipeRot, manifoldDrag);
  });
  $('btn-u4-manifold-clear')?.addEventListener('click', () => {
    if (!isU4()) return;
    clearU4Manifold(state);
    performSave();
    renderAll();
  });
  $('u4-manifold-bar')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const loadBtn = e.target.closest('[data-mf-bp-load]');
    if (loadBtn) {
      const slot = Number(loadBtn.dataset.mfBpLoad);
      const res = loadU4ManifoldBlueprint(state, slot);
      if (res?.ok) {
        showToast(`Loaded Manifold Blueprint ${slot + 1}.`);
        renderAll();
      } else {
        showToast(res?.error || `Manifold Blueprint ${slot + 1} is empty.`, 'warn');
      }
      return;
    }
    const saveBtn = e.target.closest('[data-mf-bp-save]');
    if (saveBtn) {
      saveU4ManifoldBlueprint(state, Number(saveBtn.dataset.mfBpSave));
      showToast(`Saved Manifold Blueprint ${Number(saveBtn.dataset.mfBpSave) + 1}.`, 'success');
      performSave();
      renderAll();
    }
  });
  $('btn-u4-manifold-copy')?.addEventListener('click', () => {
    if (!isU4()) return;
    copyPresetCode(encodeU4ManifoldBlueprint(state.u4), $('btn-u4-manifold-copy'), 'AFM4 Flux Manifold Blueprint');
  });
  $('btn-u4-manifold-paste')?.addEventListener('click', () => {
    blueprintModalMode = 'manifold';
    if ($('bp-modal-title')) $('bp-modal-title').textContent = '📥 Paste Flux Manifold Blueprint';
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = 'Paste a shareable <code>AFM4:...</code> Flux Manifold blueprint string. Pipes outside your unlocked Ring or stock are safely skipped.';
    $('blueprint-textarea').placeholder = 'AFM4:...';
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Manifold';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });
  $('u4-manifold-grid')?.addEventListener('pointerdown', (e) => {
    if (!isU4() || e.button !== 0) return;
    const cell = e.target.closest('[data-mf-cell]');
    if (!cell || cell.disabled || cell.getAttribute('aria-disabled') === 'true') return;
    const idx = Number(cell.dataset.mfCell);
    const existing = state.u4.manifold.cells[idx];
    if (!existing || !existing.id) return;
    e.preventDefault();
    // Do NOT overwrite selectedManifoldPipe / manifoldPipeRot until drag activates (dist >= 5px)
    // so simple clicking a placed pipe with a different pipe selected cleanly replaces it!
    manifoldDrag = {
      pipeId: existing.id,
      rot: existing.rot || 0,
      source: 'board',
      origIdx: idx,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      hoverIdx: idx,
    };
  });
  window.addEventListener('pointermove', (e) => {
    if (!manifoldDrag) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el?.closest?.('[data-mf-cell]');
    const nextIdx = cell ? Number(cell.dataset.mfCell) : null;
    const dist = Math.hypot(e.clientX - manifoldDrag.startX, e.clientY - manifoldDrag.startY);
    const cellChanged = nextIdx !== manifoldDrag.hoverIdx;
    const becameMoved = !manifoldDrag.moved && (dist >= 5 || (cellChanged && nextIdx !== null));
    if (becameMoved) {
      manifoldDrag.moved = true;
      selectedManifoldPipe = manifoldDrag.pipeId;
      manifoldPipeRot = manifoldDrag.rot;
    }
    if (manifoldDrag.moved) {
      manifoldDrag.clientX = e.clientX;
      manifoldDrag.clientY = e.clientY;
      updateManifoldDragGhost(manifoldDrag, e.clientX, e.clientY);
    }
    if (becameMoved || (manifoldDrag.moved && cellChanged)) {
      manifoldDrag.hoverIdx = nextIdx;
      if (isU4() && activeTab === 'manifold') renderU4Manifold(state, selectedManifoldPipe, manifoldPipeRot, manifoldDrag);
    }
  });
  const finishManifoldDrag = (e) => {
    if (!manifoldDrag) return;
    const drag = manifoldDrag;
    manifoldDrag = null;
    updateManifoldDragGhost(null);
    if (e.type === 'pointerup' && drag.moved) {
      suppressManifoldClick = true;
      setTimeout(() => { suppressManifoldClick = false; }, 0);
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el?.closest?.('[data-mf-cell]');
      const targetCell = cell || (drag.hoverIdx !== null ? document.querySelector(`[data-mf-cell="${drag.hoverIdx}"]`) : null);
      const targetValid = targetCell && !targetCell.disabled && targetCell.getAttribute('aria-disabled') !== 'true';
      if (targetValid) {
        const targetIdx = Number(targetCell.dataset.mfCell);
        if (drag.source === 'board' && drag.origIdx !== null) {
          if (targetIdx === drag.origIdx) {
            if (state.u4.manifold.cells[drag.origIdx]) {
              state.u4.manifold.cells[drag.origIdx].rot = ((drag.rot % 4) + 4) % 4;
              performSave();
            }
          } else {
            // Atomic move or swap between two playable cells (never trips inventory cap!)
            const dst = state.u4.manifold.cells[targetIdx] || null;
            state.u4.manifold.cells[drag.origIdx] = dst;
            state.u4.manifold.cells[targetIdx] = { id: drag.pipeId, rot: ((drag.rot % 4) + 4) % 4 };
            performSave();
          }
        } else if (drag.source === 'palette') {
          if (placeU4ManifoldPipe(state, targetIdx, drag.pipeId, drag.rot)) {
            performSave();
          }
        }
      }
      renderAll();
    } else if (isU4() && activeTab === 'manifold') {
      renderU4Manifold(state, selectedManifoldPipe, manifoldPipeRot, null);
    }
  };
  window.addEventListener('pointerup', finishManifoldDrag);
  window.addEventListener('pointercancel', finishManifoldDrag);

  $('u4-manifold-grid')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    if (suppressManifoldClick) {
      suppressManifoldClick = false;
      return;
    }
    const cell = e.target.closest('[data-mf-cell]');
    if (!cell || cell.disabled || cell.getAttribute('aria-disabled') === 'true') return;
    const idx = Number(cell.dataset.mfCell);
    const existing = state.u4.manifold.cells[idx];
    if (existing) {
      if (selectedManifoldPipe && existing.id !== selectedManifoldPipe) {
        if (!placeU4ManifoldPipe(state, idx, selectedManifoldPipe, manifoldPipeRot)) {
          rotateU4ManifoldPipe(state, idx, 1);
        }
      } else {
        rotateU4ManifoldPipe(state, idx, 1);
      }
    } else if (selectedManifoldPipe) {
      placeU4ManifoldPipe(state, idx, selectedManifoldPipe, manifoldPipeRot);
    }
    performSave();
    renderAll();
  });
  $('u4-manifold-grid')?.addEventListener('contextmenu', (e) => {
    if (!isU4()) return;
    const cell = e.target.closest('[data-mf-cell]');
    if (!cell || cell.disabled || cell.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault();
    clearU4ManifoldCell(state, Number(cell.dataset.mfCell));
    performSave();
    renderAll();
  });

  // Part 4 Minigame 2: The Tessellation Vault (Click-to-Place + Pointer Drag-and-Drop + Mid-Drag R Rotate)
  $('u4-vault-palette')?.addEventListener('click', (e) => {
    if (suppressVaultClick) {
      suppressVaultClick = false;
      return;
    }
    const btn = e.target.closest('[data-vt-plate]');
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.classList.contains('locked')) return;
    selectedVaultPlate = selectedVaultPlate === btn.dataset.vtPlate ? null : btn.dataset.vtPlate;
    renderAll();
  });
  $('u4-vault-palette')?.addEventListener('pointerdown', (e) => {
    if (!isU4() || e.button !== 0) return;
    const btn = e.target.closest('[data-vt-plate]');
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.classList.contains('locked')) return;
    const [grabDr, grabDc] = getVaultPlateGrabAnchor(btn.dataset.vtPlate, vaultPlateRot);
    vaultDrag = {
      plateId: btn.dataset.vtPlate,
      rot: vaultPlateRot,
      source: 'palette',
      origR: null,
      origC: null,
      origRot: vaultPlateRot,
      grabDr,
      grabDc,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      hoverCell: null,
    };
  });
  $('btn-u4-vault-rotate')?.addEventListener('click', () => {
    vaultPlateRot = (vaultPlateRot + 1) % 4;
    if (vaultDrag) {
      vaultDrag.rot = vaultPlateRot;
      const [gDr, gDc] = getVaultPlateGrabAnchor(vaultDrag.plateId, vaultDrag.rot);
      vaultDrag.grabDr = gDr;
      vaultDrag.grabDc = gDc;
    }
    if (isU4() && activeTab === 'vault') renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
  });
  $('btn-u4-vault-clear')?.addEventListener('click', () => {
    if (!isU4()) return;
    clearU4Vault(state);
    performSave();
    renderAll();
  });
  $('btn-u4-vault-expand')?.addEventListener('click', () => {
    if (!isU4()) return;
    if (expandU4VaultStage(state)) {
      flashElement($('btn-u4-vault-expand'));
      showToast(`Expanded Tessellation Vault to Stage ${state.u4.vault.stage}!`, 'success');
      performSave();
      renderAll();
    }
  });
  $('u4-vault-bar')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const loadBtn = e.target.closest('[data-vt-bp-load]');
    if (loadBtn) {
      const slot = Number(loadBtn.dataset.vtBpLoad);
      const res = loadU4VaultBlueprint(state, slot);
      if (res?.ok) {
        showToast(`Loaded Vault Blueprint ${slot + 1}.`);
        renderAll();
      } else {
        showToast(res?.error || `Vault Blueprint ${slot + 1} is empty.`, 'warn');
      }
      return;
    }
    const saveBtn = e.target.closest('[data-vt-bp-save]');
    if (saveBtn) {
      saveU4VaultBlueprint(state, Number(saveBtn.dataset.vtBpSave));
      showToast(`Saved Vault Blueprint ${Number(saveBtn.dataset.vtBpSave) + 1}.`, 'success');
      performSave();
      renderAll();
    }
  });
  $('btn-u4-vault-copy')?.addEventListener('click', () => {
    if (!isU4()) return;
    copyPresetCode(encodeU4VaultBlueprint(state.u4), $('btn-u4-vault-copy'), 'AFV4 Tessellation Vault Blueprint');
  });
  $('btn-u4-vault-paste')?.addEventListener('click', () => {
    blueprintModalMode = 'vault';
    if ($('bp-modal-title')) $('bp-modal-title').textContent = '📥 Paste Tessellation Vault Blueprint';
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = 'Paste a shareable <code>AFV4:...</code> Tessellation Vault blueprint string. Locked plates or out-of-bounds placements are safely skipped.';
    $('blueprint-textarea').placeholder = 'AFV4:...';
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Vault';
    $('blueprint-feedback').textContent = '';
    $('blueprint-textarea').value = '';
    $('blueprint-modal').classList.remove('hidden');
    $('blueprint-textarea').focus();
  });
  $('u4-vault-grid')?.addEventListener('pointerdown', (e) => {
    if (!isU4() || e.button !== 0) return;
    const cell = e.target.closest('[data-vt-r]');
    if (!cell || cell.disabled) return;
    const r = Number(cell.dataset.vtR);
    const c = Number(cell.dataset.vtC);
    const pl = state.u4.vault.placements.find((p) => {
      const cells = getRotatedPlateCells(p.id, p.rot);
      return cells.some(([dr, dc]) => p.r + dr === r && p.c + dc === c);
    });
    if (!pl) return;
    e.preventDefault();
    // Do NOT alter selectedVaultPlate or activate drag until pointer moves >= 6px
    // so clicking an occupied cell with another plate selected cleanly rejects overlap!
    vaultDrag = {
      plateId: pl.id,
      rot: pl.rot,
      source: 'board',
      origR: pl.r,
      origC: pl.c,
      origRot: pl.rot,
      grabDr: r - pl.r,
      grabDc: c - pl.c,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      hoverCell: { r, c },
    };
  });
  window.addEventListener('pointermove', (e) => {
    if (!vaultDrag) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el?.closest?.('[data-vt-r]');
    const nextHover = cell && !cell.disabled ? { r: Number(cell.dataset.vtR), c: Number(cell.dataset.vtC) } : null;
    const dist = Math.hypot(e.clientX - vaultDrag.startX, e.clientY - vaultDrag.startY);
    const cellChanged = nextHover?.r !== vaultDrag.hoverCell?.r || nextHover?.c !== vaultDrag.hoverCell?.c;
    const becameMoved = !vaultDrag.moved && dist >= 6;
    if (becameMoved) {
      vaultDrag.moved = true;
      selectedVaultPlate = vaultDrag.plateId;
      vaultPlateRot = vaultDrag.rot;
    }
    if (becameMoved || (vaultDrag.moved && cellChanged)) {
      vaultDrag.hoverCell = nextHover;
      hoveredVaultCell = nextHover;
      if (isU4() && activeTab === 'vault') renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
    }
  });
  const finishVaultDrag = (e) => {
    if (!vaultDrag) return;
    const drag = vaultDrag;
    vaultDrag = null;
    if (e.type === 'pointerup' && drag.moved) {
      suppressVaultClick = true;
      setTimeout(() => { suppressVaultClick = false; }, 0);
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el?.closest?.('[data-vt-r]');
      const dropCell = cell && !cell.disabled ? { r: Number(cell.dataset.vtR), c: Number(cell.dataset.vtC) } : drag.hoverCell;
      if (dropCell) {
        const anchorR = dropCell.r - drag.grabDr;
        const anchorC = dropCell.c - drag.grabDc;
        if (placeU4VaultPlate(state, drag.plateId, anchorR, anchorC, drag.rot)) {
          performSave();
        }
      }
      selectedVaultPlate = null;
      renderAll();
    } else if (isU4() && activeTab === 'vault') {
      renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, null);
    }
  };
  window.addEventListener('pointerup', finishVaultDrag);
  window.addEventListener('pointercancel', finishVaultDrag);

  $('u4-vault-grid')?.addEventListener('pointerover', (e) => {
    if (!isU4() || vaultDrag?.moved) return;
    const cell = e.target.closest('[data-vt-r]');
    const next = cell && !cell.disabled ? { r: Number(cell.dataset.vtR), c: Number(cell.dataset.vtC) } : null;
    if (next?.r !== hoveredVaultCell?.r || next?.c !== hoveredVaultCell?.c) {
      hoveredVaultCell = next;
      renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
    }
  });
  $('u4-vault-grid')?.addEventListener('pointerleave', () => {
    if (vaultDrag?.moved) return;
    if (hoveredVaultCell) {
      hoveredVaultCell = null;
      if (isU4() && activeTab === 'vault') renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
    }
  });
  $('u4-vault-grid')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    if (suppressVaultClick) {
      suppressVaultClick = false;
      return;
    }
    const cell = e.target.closest('[data-vt-r]');
    if (!cell || cell.disabled || !selectedVaultPlate) return;
    const r = Number(cell.dataset.vtR);
    const c = Number(cell.dataset.vtC);
    const [gDr, gDc] = getVaultPlateGrabAnchor(selectedVaultPlate, vaultPlateRot);
    if (placeU4VaultPlate(state, selectedVaultPlate, r - gDr, c - gDc, vaultPlateRot)) {
      selectedVaultPlate = null;
      performSave();
      renderAll();
    } else if (cell.classList.contains('vt-occupied')) {
      showToast('Cannot overlap existing plate — right-click to remove or drag to move.', 'warn');
    }
  });
  $('u4-vault-grid')?.addEventListener('contextmenu', (e) => {
    if (!isU4()) return;
    const cell = e.target.closest('[data-vt-r]');
    if (!cell || cell.disabled) return;
    e.preventDefault();
    const r = Number(cell.dataset.vtR);
    const c = Number(cell.dataset.vtC);
    const pl = state.u4.vault.placements.find((p) => {
      const cells = getRotatedPlateCells(p.id, p.rot);
      return cells.some(([dr, dc]) => p.r + dr === r && p.c + dc === c);
    });
    if (pl) {
      removeU4VaultPlate(state, pl.id);
      performSave();
      renderAll();
    }
  });
  $('u4-vault-blessings-list')?.addEventListener('click', (e) => {
    if (!isU4()) return;
    const maxBtn = e.target.closest('[data-u4-vault-blessing-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyU4VaultBlessing(state, maxBtn.dataset.u4VaultBlessingMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Upgraded Vault Blessing +${n} level${n === 1 ? '' : 's'}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-u4-vault-blessing]');
    if (!btn) return;
    if (buyU4VaultBlessing(state, btn.dataset.u4VaultBlessing)) flashElement(btn);
    renderAll();
  });

  // Sovereign Perks, Show Maxed, Auto-Perks % & Trials
  $('btn-u3-show-maxed')?.addEventListener('click', () => {
    state.settings.u3ShowMaxedPerks = !(state.settings.u3ShowMaxedPerks !== false);
    performSave();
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
    const tr = getContinuumAdapter(state).getChallengeById(btn.dataset.u3Trial);
    if (!tr) return;
    pendingChallengeId = tr.id;
    $('chal-confirm-title').textContent = `⚠ Enter ${tr.name}`;
    $('chal-confirm-desc').textContent = tr.desc;
    $('chal-confirm-goal').textContent = `Goal: Clear Sovereign Zone ${tr.goalZone}`;
    $('chal-confirm-reward').textContent = `Permanent Reward: ${tr.rewardDesc}`;
    const resetNote = $('chal-confirm-reset-note');
    if (resetNote) {
      resetNote.innerHTML = '<strong>Starting a Trial triggers Sovereign Ascension</strong> (resets Aether, Generators, Focus, Sovereign Zone, Construct Squad, and Armaments; keeps Echoes, Perks, Warden XP, Circuit, Conduit, and Astrolabe).';
    }
    const notice = $('chal-confirm-shards');
    const banked = state.u3?.ascension?.bankedEchoes || 0;
    if (banked > 0) {
      notice.className = 'chal-shard-notice safe';
      notice.textContent = `You will automatically claim +${formatNumber(banked, state.settings.notation || 'standard', 0)} Sovereign Echoes via Sovereign Ascension before entering this Trial.`;
    } else {
      notice.className = 'chal-shard-notice';
      notice.textContent = `Warning: You have 0 banked Sovereign Echoes — entering now resets your current run for 0 Echoes!`;
    }
    $('challenge-confirm-modal').classList.remove('hidden');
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
    if ($('bp-modal-title')) $('bp-modal-title').textContent = '📥 Paste Conduit Preset';
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = 'Paste a shareable <code>AFC3:...</code> Harmonic Prism Conduit preset string.';
    $('blueprint-textarea').placeholder = 'AFC3:...';
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Conduit';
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
    if ($('bp-modal-title')) $('bp-modal-title').textContent = '📥 Paste Astrolabe Preset';
    if ($('bp-modal-desc')) $('bp-modal-desc').innerHTML = 'Paste a shareable <code>AFA3:...</code> Stellar Astrolabe preset string.';
    $('blueprint-textarea').placeholder = 'AFA3:...';
    if ($('btn-apply-blueprint')) $('btn-apply-blueprint').textContent = 'Apply Astrolabe';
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
    const resetNote = $('chal-confirm-reset-note');
    if (resetNote) {
      resetNote.innerHTML = '<strong>Starting a Trial triggers Void Collapse</strong> (resets Astral Aether, Generators, Focus, Rift Zone, Construct Squad, and Armaments).';
    }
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

  $('stats-rate-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-graph-rate]');
    if (!btn) return;
    state.settings.graphRateMode = btn.dataset.graphRate;
    if (state.settings.graphMetric === 'prestige_hr') {
      state.settings.graphMetric = 'prestige';
    }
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
    let tid = btn.dataset.tutorial;
    if (isU4()) {
      if (tid === 'rift') tid = 'first_u4';
      else if (tid === 'grid') tid = 'u4_grid';
    } else if (isU3()) {
      if (tid === 'grid') tid = 'u3_grid';
    }
    openTutorial(tid);
  });

  // Rift Combat Breakdown modal triggers
  const openCombatBreakdown = () => {
    $('combat-breakdown-modal').classList.remove('hidden');
    getContinuumAdapter(state).renderCombatBreakdown(state);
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
    const u4Btn = e.target.closest('[data-u4-auto-strip]');
    if (u4Btn && isU4()) {
      const k = u4Btn.dataset.u4AutoStrip;
      state.u4.automation[k] = state.u4.automation[k] === false ? true : false;
      const on = state.u4.automation[k];
      const lbl = u4Btn.dataset.tipTitle || k.replace(/^auto/, 'Auto-');
      flashElement(u4Btn);
      showToast(`${lbl} ${on ? 'ENABLED' : 'PAUSED'}.`, on ? 'success' : 'info');
      renderAll();
      return;
    }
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
    const adapter = getContinuumAdapter(state);
    if (key === 'm') {
      const n = adapter.buyAllTiers(state);
      if (n > 0) showToast(`Purchased ${n} Conduit${n === 1 ? '' : 's'} (Buy All).`, 'success');
      renderAll();
    } else if (key === 'b' && !isU3() && !isU4() && (isU2() || state.milestones.focusUnlocked)) {
      if (isU2()) {
        balanceAllU2Focus(state);
        renderU2Focus(state);
      } else {
        balanceAllFocus(state);
        renderFocus(state);
      }
      showToast('Balanced Focus Pool evenly across channels.');
    } else if (key === 'r' && isU4()) {
      if (activeTab === 'manifold') {
        if (manifoldDrag) {
          manifoldDrag.rot = (manifoldDrag.rot + 1) % 4;
          manifoldPipeRot = manifoldDrag.rot;
          manifoldDrag.moved = true;
          selectedManifoldPipe = manifoldDrag.pipeId;
          updateManifoldDragGhost(manifoldDrag, manifoldDrag.clientX ?? null, manifoldDrag.clientY ?? null);
        } else {
          manifoldPipeRot = (manifoldPipeRot + 1) % 4;
        }
        renderU4Manifold(state, selectedManifoldPipe, manifoldPipeRot, manifoldDrag);
      } else if (activeTab === 'vault') {
        if (vaultDrag) {
          vaultDrag.rot = (vaultDrag.rot + 1) % 4;
          vaultPlateRot = vaultDrag.rot;
          const [gDr, gDc] = getVaultPlateGrabAnchor(vaultDrag.plateId, vaultDrag.rot);
          vaultDrag.grabDr = gDr;
          vaultDrag.grabDc = gDc;
          vaultDrag.moved = true;
          selectedVaultPlate = vaultDrag.plateId;
        } else {
          vaultPlateRot = (vaultPlateRot + 1) % 4;
        }
        renderU4Vault(state, selectedVaultPlate, vaultPlateRot, hoveredVaultCell, vaultDrag);
      }
    } else if (key === 'o') {
      const wasOn = isU4()
        ? Boolean(state.u4?.overdrive?.active)
        : isU3()
        ? Boolean(state.u3?.overdrive?.active)
        : isU2()
        ? Boolean(state.u2?.overdrive?.active)
        : Boolean(state.overdrive?.active);
      const on = adapter.activateOverdrive(state);
      if (on) {
        showToast(isU4() ? 'Temporal Overdrive ENGAGED (2.0× Forge & ATK).' : 'Temporal Overdrive ENGAGED (3.5×).');
      } else if (wasOn) {
        showToast('Temporal Overdrive paused.');
      } else if (isU4() && state.u4?.challenges?.active === 'c_narrow_matrix') {
        showToast('Overdrive is disabled during the Trial of the Narrow Matrix.', 'warn');
      } else {
        showToast('Not enough Overdrive banked yet (need >= 1s).', 'warn');
      }
      adapter.renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
    } else if (e.code === 'Space' && activeTab === 'forge') {
      e.preventDefault();
      adapter.condenseAether(state);
      renderAll();
    } else if (key >= '1' && key <= String(adapter.getTabHotkeys(state).length)) {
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
      state.lastTickAt = Date.now();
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
    getContinuumAdapter(state).buyTier(state, Number(btn.dataset.tierBuy), state.settings.buyMode);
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
    const adapter = getContinuumAdapter(state);
    const res = adapter.setSector(state, secId);
    const curZ = adapter.getRiftZone(state);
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
    adapter.renderRift(state, { riftSubTab });
  });

  const applyAutoNebulaInput = () => {
    const input = $('input-auto-nebula');
    const raw = input.value.trim();
    const val = raw === '' ? 0 : Number(raw);
    const stored = getContinuumAdapter(state).setAutoNebulaZone(state, val);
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
    getContinuumAdapter(state).setAutoNebulaZone(state, 0);
    $('input-auto-nebula').value = '';
    flashElement($('btn-auto-nebula-clear'));
    showToast('Auto-Nebula turned OFF.', 'info');
    performSave();
    renderAll();
  });

  $('stance-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-stance]');
    if (!btn) return;
    const adapter = getContinuumAdapter(state);
    adapter.setStance(state, btn.dataset.stance);
    adapter.renderRift(state, { riftSubTab });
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
    getContinuumAdapter(state).renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('resonance-grid').addEventListener('pointerover', (e) => {
    const cell = e.target.closest('[data-cell]');
    const next = cell ? Number(cell.dataset.cell) : null;
    if (next !== hoveredGridCell) {
      hoveredGridCell = next;
      getContinuumAdapter(state).renderGrid(state, selectedNodeId, hoveredGridCell);
    }
  });

  $('resonance-grid').addEventListener('pointerleave', () => {
    if (hoveredGridCell !== null) {
      hoveredGridCell = null;
      getContinuumAdapter(state).renderGrid(state, selectedNodeId, hoveredGridCell);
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
    const cellsArr = getContinuumAdapter(state).getGridCells(state);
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
    const adapter = getContinuumAdapter(state);
    if (payload.type === 'cell' && Number.isInteger(payload.idx)) {
      changed = adapter.swapGridCells(state, payload.idx, toIdx);
      if (changed) {
        flashElement(cell);
        const srcCell = $('resonance-grid').querySelector(`[data-cell="${payload.idx}"]`);
        const cellsArr = adapter.getGridCells(state);
        if (srcCell && cellsArr[payload.idx]) flashElement(srcCell);
      }
    } else if (payload.type === 'palette' && payload.nodeId) {
      changed = adapter.placeGridNode(state, toIdx, payload.nodeId);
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
    const adapter = getContinuumAdapter(state);
    const cellsArr = adapter.getGridCells(state);
    if (selectedNodeId) adapter.placeGridNode(state, idx, selectedNodeId);
    else if (cellsArr[idx]) adapter.placeGridNode(state, idx, null);
    renderAll();
  });

  $('resonance-grid').addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    e.preventDefault();
    getContinuumAdapter(state).placeGridNode(state, Number(cell.dataset.cell), null);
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
    const resetNote = $('chal-confirm-reset-note');
    if (resetNote) {
      resetNote.innerHTML = '<strong>Starting a challenge resets your current run</strong> (Aether, Conduits, Focus levels, Rift Zone, Constructs, and Relic upgrades).';
    }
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
