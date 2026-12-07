/**
 * Spoiler-free Phase-Gated Wiki Engine (Phases I–X).
 * Reads ?phase=N&maxPhase=M (or detects player's current phase from cookie save)
 * and dynamically filters sections & live config reference tables to prevent spoilers.
 */

import {
  GAME_VERSION,
  FORGE_TIERS,
  GRID_NODES,
  RIFT_SECTORS,
  INCUBATORS,
  CHALLENGES,
  ETERNITY_MILESTONES,
  TRANSCENDENCE_UPGRADES,
  TRANSCENDENCE_MILESTONES,
} from '../engine/config.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { loadFromCookies } from '../engine/save.mjs';
import { PHASES, WIKI_TOPICS } from './wikiData.mjs';

const $ = (id) => document.getElementById(id);
const MAX_PHASE = PHASES.length;

function detectPhaseFromState(state) {
  if (!state) return 1;
  if (state.transcendence?.omegaCleared || (state.rift?.maxZoneAll || 0) >= 166) return 10;
  if ((state.rift?.maxZoneAll || 0) >= 135 || (state.transcendence?.upgrades?.parallel_timeline_3 || 0) > 0) return 9;
  if ((state.transcendence?.count || 0) > 0 || state.milestones?.transcendenceUnlocked) return 8;
  if (state.eternity?.spireCleared || (state.rift?.maxZoneAll || 0) >= 95) return 7;
  if ((state.eternity?.count || 0) > 0 || state.milestones?.eternityUnlocked) return 6;
  if ((state.rift?.maxZoneAll || 0) >= 60) return 5;
  if ((state.convergence?.count || 0) > 0 || state.milestones?.convergenceUnlocked) return 4;
  if ((state.collapse?.count || 0) > 0 || state.milestones?.collapseUnlocked) return 3;
  if (state.milestones?.gridUnlocked) return 2;
  return 1;
}

const params = new URLSearchParams(window.location.search);
const saved = loadFromCookies();
const detectedPhase = detectPhaseFromState(saved.state);

let maxUnlockedPhase = Math.min(MAX_PHASE, Math.max(1, Number(params.get('maxPhase')) || detectedPhase));
let selectedPhase = Math.min(MAX_PHASE, Math.max(1, Number(params.get('phase')) || maxUnlockedPhase));
let activeTopicId = 'overview';
let searchQuery = '';

function phaseForUnlockZone(zone) {
  if (zone >= 166) return 10;
  if (zone >= 135) return 9;
  if (zone >= 100) return 8;
  if (zone >= 82) return 7;
  if (zone >= 62) return 6;
  if (zone >= 32) return 5;
  if (zone >= 24) return 4;
  if (zone >= 10) return 3;
  if (zone >= 4) return 2;
  return 1;
}

function buildDynamicTable(tableType, phaseLimit) {
  if (tableType === 'tiers') {
    const rows = FORGE_TIERS.filter((t) => phaseForUnlockZone(t.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Tier</th><th>Name</th><th>Base Cost</th><th>Unlock Zone</th><th>Milestone (×/10)</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (t) =>
                `<tr><td>${t.short}</td><td><strong>${t.name}</strong></td><td>${formatNumber(t.baseCost)}</td><td>Zone ${t.unlockZone}</td><td>${t.milestoneMult}×</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'sectors') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Sector</th><th>Enemies</th><th>Relic Loot</th><th>Zone Advance</th><th>Overdrive</th></tr></thead>
        <tbody>
          ${RIFT_SECTORS.map(
            (s) =>
              `<tr><td><strong>${s.name}</strong></td><td>${s.hpMult}× HP / ${s.atkMult}× ATK</td><td>${s.lootMult}×</td><td>+${s.zoneSkip}</td><td>${s.odMult}×</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'nodes') {
    const rows = Object.values(GRID_NODES).filter((n) => phaseForUnlockZone(n.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Node</th><th>Heat</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (n) =>
                `<tr><td><span style="color:${n.color}">${n.symbol}</span> <strong>${n.name}</strong></td><td>${n.heat > 0 ? `+${n.heat}` : n.heat}</td><td>Zone ${n.unlockZone}</td><td>${n.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'incubators') {
    const rows = INCUBATORS.filter((inc) => phaseForUnlockZone(inc.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Incubator</th><th>Cycle</th><th>Unlock</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (inc) =>
                `<tr><td><strong style="color:${inc.color}">${inc.name}</strong></td><td>${formatDuration(inc.cycleSeconds)}</td><td>Zone ${inc.unlockZone}</td><td>${inc.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'challenges') {
    const rows = CHALLENGES.filter((c) => phaseForUnlockZone(c.unlockZone || 10) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Challenge</th><th>Tier</th><th>Goal</th><th>Constraint</th><th>Permanent Reward</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) =>
                `<tr><td><strong>${c.name}</strong></td><td>T${c.tier || 1}</td><td>Zone ${c.goalZone}</td><td>${c.desc}</td><td style="color:#34d399">${c.rewardDesc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Milestone</th><th>Effect</th></tr></thead>
        <tbody>
          ${ETERNITY_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'transcendence_milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Transcendence Milestone</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${TRANSCENDENCE_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'transcendence_upgrades') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Upgrade</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${TRANSCENDENCE_UPGRADES.map(
            (u) =>
              `<tr><td><strong>${u.name}</strong></td><td>${formatNumber(u.baseCost)} Cores</td><td>${u.maxLevel}</td><td>${u.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  return '';
}

function render() {
  const effectivePhase = selectedPhase;
  const currentPhaseInfo = PHASES.find((p) => p.id === effectivePhase) || PHASES[0];
  const playerPhaseInfo = PHASES.find((p) => p.id === maxUnlockedPhase) || PHASES[0];

  // Count hidden future sections for the spoiler shield banner
  let hiddenCount = 0;
  for (const topic of WIKI_TOPICS) {
    for (const sec of topic.sections) {
      if (sec.minPhase > effectivePhase) hiddenCount++;
    }
  }

  const peekDelta = effectivePhase - maxUnlockedPhase;
  const peekNote =
    peekDelta > 0
      ? ` (Peeking +${peekDelta} phase${peekDelta === 1 ? '' : 's'} ahead of your current Phase ${playerPhaseInfo.roman})`
      : '';

  $('spoiler-status').textContent =
    hiddenCount > 0
      ? `Viewing Phase ${currentPhaseInfo.roman} (${currentPhaseInfo.name})${peekNote} · ${hiddenCount} later section${hiddenCount === 1 ? '' : 's'} hidden`
      : `Viewing All ${MAX_PHASE} Phases${peekNote}`;

  // All Phase pills (Phase I through Phase X) are freely clickable so players can peek ahead anytime
  $('phase-pills').innerHTML = PHASES.map((p) => {
    const isCurrent = p.id === maxUnlockedPhase;
    const isAhead = p.id > maxUnlockedPhase;
    return `
      <button class="chip ${p.id === effectivePhase ? 'active' : ''}" data-phase="${p.id}" title="${isCurrent ? 'Your current phase' : isAhead ? `Peek ahead to Phase ${p.roman} (${p.name})` : `Phase ${p.roman} (${p.name})`}">
        Phase ${p.roman}${isCurrent ? ' ★' : ''}
      </button>
    `;
  }).join('');

  // Visible topics
  const visibleTopics = WIKI_TOPICS.filter((t) => t.minPhase <= effectivePhase);
  if (!visibleTopics.some((t) => t.id === activeTopicId)) {
    activeTopicId = visibleTopics[0]?.id || 'overview';
  }

  $('wiki-nav').innerHTML = visibleTopics
    .map(
      (t) => `
        <button class="wiki-nav-item ${t.id === activeTopicId ? 'active' : ''}" data-topic="${t.id}">
          <span>${t.icon}</span>
          <span>${t.title}</span>
        </button>
      `
    )
    .join('');

  // Render content (either active topic or search results across all unlocked sections)
  const q = searchQuery.trim().toLowerCase();
  const topicsToRender = q
    ? visibleTopics
    : visibleTopics.filter((t) => t.id === activeTopicId);

  let html = '';
  for (const topic of topicsToRender) {
    const unlockedSections = topic.sections.filter((s) => s.minPhase <= effectivePhase);
    const matched = q
      ? unlockedSections.filter(
          (s) =>
            topic.title.toLowerCase().includes(q) ||
            s.heading.toLowerCase().includes(q) ||
            s.body.toLowerCase().includes(q) ||
            (s.tips || []).some((tip) => tip.toLowerCase().includes(q))
        )
      : unlockedSections;

    if (matched.length === 0) continue;

    const lockedInTopic = topic.sections.length - unlockedSections.length;
    html += `<article class="wiki-article">`;
    html += `<h2>${topic.icon} ${topic.title}</h2>`;
    for (const sec of matched) {
      const pInfo = PHASES.find((p) => p.id === sec.minPhase);
      const tableTypes = sec.tableTypes || (sec.tableType ? [sec.tableType] : []);
      html += `
        <section class="wiki-section">
          <div class="wiki-sec-head">
            <h3>${sec.heading}</h3>
            <span class="phase-tag">Phase ${pInfo.roman}+</span>
          </div>
          <p>${sec.body}</p>
          ${
            sec.tips && sec.tips.length
              ? `<div class="wiki-tips"><strong>Strategy Tips</strong><ul>${sec.tips.map((t) => `<li>${t}</li>`).join('')}</ul></div>`
              : ''
          }
          ${tableTypes.map((tt) => buildDynamicTable(tt, effectivePhase)).join('')}
        </section>
      `;
    }
    if (!q && lockedInTopic > 0) {
      html += `<div class="spoiler-lock-note">🔒 ${lockedInTopic} advanced section${lockedInTopic === 1 ? '' : 's'} in this article will automatically unlock as you reach later Phases.</div>`;
    }
    html += `</article>`;
  }

  $('wiki-content').innerHTML = html || `<div class="spoiler-lock-note">No unlocked wiki entries match "${searchQuery}".</div>`;
}

function bindEvents() {
  $('phase-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-phase]');
    if (!btn) return;
    selectedPhase = Number(btn.dataset.phase);
    render();
  });

  $('wiki-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-topic]');
    if (!btn) return;
    activeTopicId = btn.dataset.topic;
    searchQuery = '';
    $('wiki-search').value = '';
    render();
  });

  $('wiki-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });
}

const wikiVerEl = $('wiki-version');
if (wikiVerEl) wikiVerEl.textContent = `v${GAME_VERSION}`;

bindEvents();
render();
