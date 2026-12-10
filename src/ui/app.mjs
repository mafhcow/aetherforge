/**
 * Browser application controller: bootstrap, 20 FPS tick loop, cookie autosave,
 * modal lifecycle, and delegated user input routing to engine actions.
 */

import { BALANCE, CHALLENGES, RIFT_SECTORS } from '../engine/config.mjs';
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
  renderIncubators,
  renderCollapse,
  renderConvergence,
  renderEternity,
  renderTranscendence,
  renderStats,
  renderSaveBadge,
} from './renderers.mjs';
import { initTooltipSystem, refreshTooltip, hideTooltip, showToast } from './tooltip.mjs';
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
  const tutId = tab === 'prestige' ? prestigeSubTab : tab === 'rift' && riftSubTab === 'incubators' ? 'incubators' : tab;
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
  const checks = [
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
    clickAether(state);
    renderAll();
  });

  $('buy-mode-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-buy]');
    if (!btn) return;
    state.settings.buyMode = btn.dataset.buy;
    for (const el of $('buy-mode-group').querySelectorAll('[data-buy]')) {
      el.classList.toggle('active', el.dataset.buy === state.settings.buyMode);
    }
    renderForge(state);
  });

  $('btn-buy-all').addEventListener('click', () => {
    const n = buyMaxTiers(state);
    if (n > 0) {
      flashElement($('btn-buy-all'));
      showToast(`Purchased ${n} Conduit${n === 1 ? '' : 's'} (Buy All).`, 'success');
    }
    renderAll();
  });

  $('btn-focus-balance').addEventListener('click', () => {
    balanceAllFocus(state);
    renderFocus(state);
  });

  $('btn-focus-clear').addEventListener('click', () => {
    clearAllFocus(state);
    renderFocus(state);
  });

  $('btn-overdrive').addEventListener('click', () => {
    toggleOverdrive(state);
    renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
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
    const n = buildConstructs(state, 1);
    if (n > 0) flashElement($('btn-build-construct'));
    renderAll();
  });

  $('btn-build-construct-max').addEventListener('click', () => {
    const n = buildConstructs(state, 'max');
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
    let bought = 0;
    while (bought < 200) {
      let best = null;
      let bestCost = Infinity;
      for (const t of types) {
        const c = getRelicUpgradeCost(state.rift[t.key]);
        if (c < bestCost && state.rift.relicShards >= c) {
          bestCost = c;
          best = t.id;
        }
      }
      if (!best || !buyRelicUpgrade(state, best)) break;
      bought++;
    }
    if (bought > 0) {
      flashElement($('btn-relic-buy-all'));
      showToast(`Purchased +${bought} Relic Enhancement${bought === 1 ? '' : 's'}.`, 'success');
    }
    renderAll();
  });

  $('btn-grid-clear').addEventListener('click', () => {
    clearGrid(state);
    hoveredGridCell = null;
    renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('btn-grid-traces').addEventListener('click', () => {
    const cur = state.settings.gridTraces === 'hover' ? 'hover' : 'subtle';
    state.settings.gridTraces = cur === 'subtle' ? 'hover' : 'subtle';
    flashElement($('btn-grid-traces'));
    performSave();
    renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  window.addEventListener('resize', () => {
    invalidateGridSynergy();
    if (activeTab === 'grid') {
      renderGrid(state, selectedNodeId, hoveredGridCell);
    }
  });

  $('btn-grid-copy-bp').addEventListener('click', async () => {
    const dim = getGridDimension(state);
    const code = encodeGridBlueprint(state.grid.cells, dim);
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
    if (startChallenge(state, id)) {
      performSave();
      switchTab('forge');
      renderAll();
    }
  });

  $('btn-apply-blueprint').addEventListener('click', () => {
    const raw = $('blueprint-textarea').value.trim();
    const fb = $('blueprint-feedback');
    const res = importGridBlueprint(state, raw);
    if (!res.ok) {
      fb.classList.add('error');
      fb.textContent = res.error;
      showToast(res.error, 'warn');
      return;
    }
    fb.classList.remove('error');
    fb.textContent = '';
    $('blueprint-modal').classList.add('hidden');
    performSave();
    renderAll();

    const skips = [];
    if (res.skippedLocked > 0) {
      skips.push(`${res.skippedLocked} locked node${res.skippedLocked === 1 ? '' : 's'} skipped`);
    }
    if (res.skippedCap > 0) {
      skips.push(`${res.skippedCap} over copy cap skipped`);
    }
    const suffix = skips.length > 0 ? ` (${skips.join(', ')})` : '';
    showToast(`Applied ${res.placed} node${res.placed === 1 ? '' : 's'}!${suffix}`, 'success');
  });

  $('loadout-bar').addEventListener('click', (e) => {
    const loadBtn = e.target.closest('[data-loadout-load]');
    if (loadBtn) {
      loadGridLoadout(state, loadBtn.dataset.loadoutLoad);
      showToast(`Loaded "${loadBtn.dataset.loadoutLoad.toUpperCase()}" Grid Loadout.`);
      renderAll();
      return;
    }
    const saveBtn = e.target.closest('[data-loadout-save]');
    if (saveBtn) {
      saveGridLoadout(state, saveBtn.dataset.loadoutSave);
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
    }
    if (gained > 0) {
      performSave();
      renderAll();
    }
  };

  const requestPrestige = (layer) => {
    const mults = computeMultipliers(state);
    const fmt = (v) => formatNumber(v, state.settings.notation || 'standard', 0);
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
    };
    const cfg = metaByLayer[layer];
    if (!cfg || !cfg.can()) return;

    if (state.settings?.skipPrestigeConfirm?.[layer]) {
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
    if (state.challenges.active) {
      const ch = CHALLENGES.find((c) => c.id === state.challenges.active);
      chalWarn.textContent = `⚠ Warning: Active Challenge (${ch?.name || state.challenges.active}) will be aborted!`;
      chalWarn.classList.remove('hidden');
    } else {
      chalWarn.classList.add('hidden');
    }

    const harvestTip = $('pr-confirm-harvest-tip');
    const hasHarvestLoadout = Boolean(state.grid.loadouts?.harvest?.some(Boolean));
    const timeline3Active = (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0;
    const showHarvestTip = hasHarvestLoadout && state.grid.activeLoadout !== 'harvest' && !timeline3Active;
    harvestTip.classList.toggle('hidden', !showHarvestTip);
    if (showHarvestTip) {
      harvestTip.textContent =
        '💡 Tip: You have a saved Harvest Loadout — swapping to it before prestiging may increase your reward.';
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
    abandonChallenge(state);
    renderAll();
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
    renderCombatBreakdown(state);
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
      const n = buyMaxTiers(state);
      if (n > 0) showToast(`Purchased ${n} Conduit${n === 1 ? '' : 's'} (Buy All).`, 'success');
      renderAll();
    } else if (key === 'b' && state.milestones.focusUnlocked) {
      balanceAllFocus(state);
      showToast('Balanced Focus Pool evenly across channels.');
      renderFocus(state);
    } else if (key === 'o') {
      const on = toggleOverdrive(state);
      showToast(on ? 'Temporal Overdrive ENGAGED (3.5×).' : 'Temporal Overdrive paused.');
      renderHeader(state, { lastSaveAt, lastSaveStorage, saveClash });
    } else if (e.code === 'Space' && activeTab === 'forge') {
      e.preventDefault();
      clickAether(state);
      renderAll();
    } else if (key >= '1' && key <= '5') {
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
    buyTier(state, Number(btn.dataset.tierBuy), state.settings.buyMode);
    renderAll();
  });

  $('focus-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-focus-ch]');
    if (!btn) return;
    allocateFocus(state, btn.dataset.focusCh, Number(btn.dataset.focusDelta));
    renderFocus(state);
  });

  $('sector-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sector]');
    if (!btn) return;
    const secId = btn.dataset.sector;
    const res = setSector(state, secId);
    const secName = RIFT_SECTORS.find((s) => s.id === secId)?.name || secId;
    if (res === 'queued') {
      flashElement(btn);
      showToast(
        secId === 'nebula'
          ? `Queued ${secName} — will stay on Zone ${state.rift.zone} after Boss clear or respawn.`
          : `Queued ${secName} — activates on next Zone clear or squad respawn.`,
        'info'
      );
    } else if (res === 'applied') {
      flashElement(btn);
      showToast(`Switched Rift Sector to ${secName}.`, 'success');
    }
    renderRift(state);
  });

  const applyAutoNebulaInput = () => {
    const input = $('input-auto-nebula');
    const raw = input.value.trim();
    const val = raw === '' ? 0 : Number(raw);
    const stored = setAutoNebulaZone(state, val);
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
    setAutoNebulaZone(state, 0);
    $('input-auto-nebula').value = '';
    flashElement($('btn-auto-nebula-clear'));
    showToast('Auto-Nebula turned OFF.', 'info');
    performSave();
    renderAll();
  });

  $('stance-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-stance]');
    if (!btn) return;
    setStance(state, btn.dataset.stance);
    renderRift(state);
  });

  $('relic-list').addEventListener('click', (e) => {
    const maxBtn = e.target.closest('[data-relic-max]');
    if (maxBtn) {
      const n = buyMaxLoop(() => buyRelicUpgrade(state, maxBtn.dataset.relicMax));
      if (n > 0) {
        flashElement(maxBtn);
        showToast(`Upgraded Relic (${maxBtn.dataset.relicMax}) +${n}.`, 'success');
      }
      renderAll();
      return;
    }
    const btn = e.target.closest('[data-relic]');
    if (!btn) return;
    if (buyRelicUpgrade(state, btn.dataset.relic)) flashElement(btn);
    renderAll();
  });

  $('node-palette').addEventListener('click', (e) => {
    const item = e.target.closest('[data-node-id]');
    if (!item || item.classList.contains('locked')) return;
    const id = item.dataset.nodeId;
    selectedNodeId = selectedNodeId === id ? null : id;
    renderGrid(state, selectedNodeId, hoveredGridCell);
  });

  $('resonance-grid').addEventListener('pointerover', (e) => {
    const cell = e.target.closest('[data-cell]');
    const next = cell ? Number(cell.dataset.cell) : null;
    if (next !== hoveredGridCell) {
      hoveredGridCell = next;
      renderGrid(state, selectedNodeId, hoveredGridCell);
    }
  });

  $('resonance-grid').addEventListener('pointerleave', () => {
    if (hoveredGridCell !== null) {
      hoveredGridCell = null;
      renderGrid(state, selectedNodeId, hoveredGridCell);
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
    if (!state.grid.cells[idx]) {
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
      changed = swapGridCells(state, payload.idx, toIdx);
      if (changed) {
        flashElement(cell);
        const srcCell = $('resonance-grid').querySelector(`[data-cell="${payload.idx}"]`);
        if (srcCell && state.grid.cells[payload.idx]) flashElement(srcCell);
      }
    } else if (payload.type === 'palette' && payload.nodeId) {
      changed = placeGridNode(state, toIdx, payload.nodeId);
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
    if (selectedNodeId) placeGridNode(state, idx, selectedNodeId);
    else if (state.grid.cells[idx]) placeGridNode(state, idx, null);
    renderAll();
  });

  $('resonance-grid').addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    e.preventDefault();
    placeGridNode(state, Number(cell.dataset.cell), null);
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
      notice.textContent = `Warning: You haven't reached Zone ${BALANCE.collapseUnlockZone} yet — this run will yield 0 Singularity Shards!`;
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
