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
import {
  U2_FORGE_TIERS,
  U2_ARMAMENTS,
  U2_MODULATORS,
  U2_CHASSIS_EVOLUTIONS,
  U2_GRID_NODES,
  U2_SENTINEL_MILESTONES,
  U2_VOID_UPGRADES,
  U2_VOID_MILESTONES,
  U2_PRISM_UPGRADES,
  U2_PRISM_MILESTONES,
  U2_PEARL_UPGRADES,
  U2_PEARL_MILESTONES,
  U2_CHALLENGES,
  U2_BOSS_ARCHETYPES,
  U2_SENTINEL_STANCES,
} from '../engine/u2Config.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { encodeGridBlueprint, getThermalCap } from '../engine/grid.mjs';
import { encodeU2GridBlueprint } from '../engine/u2Grid.mjs';
import { getCurrentPhase } from '../engine/engine.mjs';
import { loadFromCookies } from '../engine/save.mjs';
import { PHASES, WIKI_TOPICS } from './wikiData.mjs';

const $ = (id) => document.getElementById(id);
const MAX_PHASE = PHASES.length;

function detectPhaseFromState(state) {
  if (!state) return 1;
  return getCurrentPhase(state);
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

function u2PhaseForUnlockZone(zone) {
  if (zone >= 185) return 18;
  if (zone >= 165) return 17;
  if (zone >= 140) return 16;
  if (zone >= 110) return 15;
  if (zone >= 80) return 14;
  if (zone >= 45) return 13;
  if (zone >= 15) return 12;
  return 11;
}

function buildCircuitCard(circuit) {
  const dim = circuit.dim;
  const isU2 = circuit.universe === 2;
  const nodeCatalog = isU2 ? U2_GRID_NODES : GRID_NODES;
  const blueprint = isU2
    ? encodeU2GridBlueprint(circuit.cells, dim)
    : encodeGridBlueprint(circuit.cells, dim);

  let heatBadge = '';
  if (isU2) {
    // Compute U2 Net Heat including Cryo Sink orthogonal neighbor chilling (-1 Heat each, min 0)
    let netHeat = 0;
    for (let i = 0; i < circuit.cells.length; i++) {
      const id = circuit.cells[i];
      const node = id ? nodeCatalog[id] : null;
      if (!node) continue;
      let h = node.heat || 0;
      if (h > 0) {
        const r = Math.floor(i / dim);
        const c = i % dim;
        let chill = 0;
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < dim && nc >= 0 && nc < dim) {
            const nid = circuit.cells[nr * dim + nc];
            if (nid && nodeCatalog[nid]?.chillNeighbors) chill += nodeCatalog[nid].chillNeighbors;
          }
        }
        h = Math.max(0, h - chill);
      }
      netHeat += h;
    }
    const netStr = netHeat > 0 ? `+${netHeat}` : `${netHeat}`;
    heatBadge =
      netHeat <= -3
        ? `<span class="circuit-badge cool">❄ Supercooled (Net ${netStr})</span>`
        : netHeat >= 6
          ? `<span class="circuit-badge hot">🔥 Throttled (Net ${netStr})</span>`
          : netHeat > 0
            ? `<span class="circuit-badge hot">⚠ Overheated (Net ${netStr})</span>`
            : `<span class="circuit-badge cool">✦ Balanced (Net ${netStr})</span>`;
  } else {
    const cap = getThermalCap(dim);
    let totalHeat = 0;
    for (const id of circuit.cells) {
      if (id && nodeCatalog[id]) totalHeat += nodeCatalog[id].heat || 0;
    }
    const over = Math.max(0, totalHeat - cap);
    heatBadge =
      over > 0
        ? `<span class="circuit-badge hot">🔥 Overheated +${over} (${totalHeat}/${cap})</span>`
        : `<span class="circuit-badge cool">❄ Stable (${totalHeat}/${cap})</span>`;
  }

  const cellHtml = circuit.cells
    .map((id) => {
      const node = id ? nodeCatalog[id] : null;
      if (!node) {
        return `<div class="circuit-cell empty" title="Empty slot">·</div>`;
      }
      const shortName = node.name.split(' ').slice(-1)[0];
      const heatStr = node.heat > 0 ? `+${node.heat}` : `${node.heat}`;
      return `
        <div class="circuit-cell filled" style="border-color:${node.color}55;background:${node.color}14" title="${node.name} (Heat ${heatStr}) — ${node.desc}">
          <span class="circuit-sym" style="color:${node.color}">${node.symbol}</span>
          <span class="circuit-lbl">${shortName}</span>
          <span class="circuit-heat ${node.heat < 0 ? 'cool' : node.heat > 0 ? 'warm' : ''}">${heatStr}</span>
        </div>
      `;
    })
    .join('');

  return `
    <div class="circuit-card">
      <div class="circuit-card-head">
        <div>
          <div class="circuit-title">${circuit.name}</div>
          <div class="circuit-meta">
            <span class="circuit-role">${circuit.role}</span>
            ${heatBadge}
          </div>
        </div>
        <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy ${isU2 ? 'AFG2' : 'AFG1'} blueprint to paste into the ${isU2 ? 'Astral Circuit' : 'Resonance Grid'}">📋 Copy Blueprint</button>
      </div>
      <p class="circuit-note">${circuit.note}</p>
      <div class="circuit-mini-grid dim-${dim}" style="grid-template-columns:repeat(${dim},minmax(0,1fr))">
        ${cellHtml}
      </div>
    </div>
  `;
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
                `<tr><td><strong>${c.name}</strong></td><td>T${c.tier || 1}</td><td>Clear Z${c.goalZone}</td><td>${c.desc}</td><td style="color:#34d399">${c.rewardDesc}</td></tr>`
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

  if (tableType === 'u2_tiers') {
    const rows = U2_FORGE_TIERS.filter((t) => u2PhaseForUnlockZone(t.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Tier</th><th>Name</th><th>Base Cost</th><th>Unlock Zone</th><th>Milestone (×/10)</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (t) =>
                `<tr><td>${t.short}</td><td><strong>${t.name}</strong></td><td>${formatNumber(t.baseCost)}</td><td>Astral Zone ${t.unlockZone}</td><td>${t.milestoneMult}×</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_armaments') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Armament</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U2_ARMAMENTS.map(
            (a) =>
              `<tr><td><span style="color:${a.color}">${a.symbol}</span> <strong>${a.name}</strong></td><td>${formatNumber(a.baseAether)} Aether + ${formatNumber(a.baseDust)} Dust</td><td>${Number.isFinite(a.maxLevel) ? a.maxLevel : '∞'}</td><td>${a.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_modulators') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Modulator</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U2_MODULATORS.map(
            (m) =>
              `<tr><td><span style="color:${m.color}">${m.symbol}</span> <strong>${m.name}</strong></td><td>${formatNumber(m.baseDust)} Dust + ${formatNumber(m.basePrisms)} Prisms</td><td>${m.maxLevel}</td><td>${m.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_chassis') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Chassis</th><th>Unlock</th><th>Combat Ability</th></tr></thead>
        <tbody>
          ${U2_CHASSIS_EVOLUTIONS.map(
            (c) =>
              `<tr><td><strong>${c.name}</strong></td><td>${c.reqZone > 0 ? `Clear Z${c.reqZone}` : 'Start'} · ${c.reqArmaments} Armament Lvs</td><td>${c.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_sentinel_milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Sentinel Level</th><th>Permanent Perk</th></tr></thead>
        <tbody>
          ${U2_SENTINEL_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_nodes') {
    const rows = Object.values(U2_GRID_NODES).filter((n) => u2PhaseForUnlockZone(n.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Node</th><th>Heat</th><th>Max</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (n) =>
                `<tr><td><span style="color:${n.color}">${n.symbol}</span> <strong>${n.name}</strong></td><td>${n.heat > 0 ? `+${n.heat}` : n.heat}</td><td>${n.maxCopies}</td><td>Astral Z${n.unlockZone}</td><td>${n.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_void_upgrades') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Void Upgrade</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U2_VOID_UPGRADES.map(
            (u) =>
              `<tr><td><strong>${u.name}</strong></td><td>${formatNumber(u.baseCost)} Shards</td><td>${u.maxLevel}</td><td>${u.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_void_milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Void Collapse Milestone</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${U2_VOID_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_prism_upgrades') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Fracture Upgrade</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U2_PRISM_UPGRADES.map(
            (u) =>
              `<tr><td><strong>${u.name}</strong></td><td>${formatNumber(u.baseCost)} Prisms</td><td>${u.maxLevel}</td><td>${u.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_prism_milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Astral Fracture Milestone</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${U2_PRISM_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_pearl_upgrades') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Reckoning Upgrade</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U2_PEARL_UPGRADES.map(
            (u) =>
              `<tr><td><strong>${u.name}</strong></td><td>${formatNumber(u.baseCost)} Pearls</td><td>${u.maxLevel}</td><td>${u.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_pearl_milestones') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Singularity Reckoning Milestone</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${U2_PEARL_MILESTONES.map((m) => `<tr><td><strong>${m.title}</strong></td><td>${m.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_challenges') {
    const rows = U2_CHALLENGES.filter((c) => u2PhaseForUnlockZone(c.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Shattered Trial</th><th>Tier</th><th>Goal</th><th>Constraint</th><th>Permanent Reward</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) =>
                `<tr><td><strong>${c.name}</strong></td><td>T${c.tier}</td><td>Clear Astral Z${c.goalZone}</td><td>${c.desc}</td><td style="color:#34d399">${c.rewardDesc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_boss_archetypes') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Archetype</th><th>Rotation</th><th>HP / ATK</th><th>Special Mechanic</th></tr></thead>
        <tbody>
          ${U2_BOSS_ARCHETYPES.map((b, idx) => {
            const mod = idx === 3 ? 'Zone % 4 = 0' : `Zone % 4 = ${idx + 1}`;
            const extras = [];
            if (b.regenPct) extras.push(`Regens ${(b.regenPct * 100).toFixed(1)}% HP/s`);
            if (b.lootMult && b.lootMult > 1) extras.push(`${b.lootMult}× Void Dust`);
            if (b.xpMult && b.xpMult > 1) extras.push(`${b.xpMult}× Sentinel XP`);
            return `<tr><td><strong>${b.name}</strong></td><td>${mod}</td><td>${b.hpMult}× HP / ${b.atkMult}× ATK</td><td>${extras.length ? extras.join(' · ') : b.desc}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u2_sentinel_stances') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Tactical Aura</th><th>ATK / HP</th><th>Best Against</th></tr></thead>
        <tbody>
          ${U2_SENTINEL_STANCES.map(
            (s) =>
              `<tr><td><strong>${s.name}</strong></td><td>${s.atkMult.toFixed(2)}× ATK / ${s.hpMult.toFixed(2)}× HP</td><td>${s.desc}</td></tr>`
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

  // All Phase pills (Phase I–X for U1, Phase XI–XV for U2) are freely clickable so players can peek ahead anytime
  $('phase-pills').innerHTML = PHASES.map((p) => {
    const isCurrent = p.id === maxUnlockedPhase;
    const isAhead = p.id > maxUnlockedPhase;
    const u2Cls = p.universe === 2 ? ' u2-pill' : '';
    return `
      <button class="chip${u2Cls} ${p.id === effectivePhase ? 'active' : ''}" data-phase="${p.id}" title="${isCurrent ? 'Your current phase' : isAhead ? `Peek ahead to Phase ${p.roman} (${p.name})` : `Phase ${p.roman} (${p.name})`}">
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
          ${
            sec.circuits && sec.circuits.length
              ? `<div class="circuit-gallery">${sec.circuits.map((c) => buildCircuitCard(c)).join('')}</div>`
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

  $('wiki-content').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-blueprint]');
    if (!btn) return;
    const code = btn.dataset.copyBlueprint;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        copied = true;
      } catch {
        copied = false;
      }
      ta.remove();
    }
    btn.textContent = copied ? '✓ Copied!' : 'Copy Failed';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = '📋 Copy Blueprint';
      btn.classList.remove('copied');
    }, 1800);
  });
}

const wikiVerEl = $('wiki-version');
if (wikiVerEl) wikiVerEl.textContent = `v${GAME_VERSION}`;

bindEvents();
render();
