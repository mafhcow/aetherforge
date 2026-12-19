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
import {
  U3_PHASES,
  U3_TIERS,
  U3_ARMAMENTS,
  U3_CHASSIS,
  U3_BOSS_ARCHETYPES,
  U3_SUPER_BOSSES,
  U3_WARDEN_DISCIPLINES,
  U3_WARDEN_TRAITS,
  U3_GRID_NODES,
  U3_PERKS,
  U3_TRIALS,
  U3_CONDUIT_TILES,
  U3_CONDUIT_CORES,
  U3_ASTROLABE_BODIES,
  U3_ASTROLABE_CROWNS,
} from '../engine/u3Config.mjs';
import {
  U4_PHASES,
  U4_TIERS,
  U4_ARMAMENTS,
  U4_CHASSIS,
  U4_BOSS_ARCHETYPES,
  U4_SUPER_BOSSES,
  U4_WARDEN_DISCIPLINES,
  U4_WARDEN_TRAITS,
  U4_GRID_NODES,
  U4_PERKS,
  U4_CHALLENGES,
  U4_MANIFOLD_SIZE,
  U4_MANIFOLD_CENTER,
  U4_MANIFOLD_SINKS,
  U4_MANIFOLD_PIPES,
  U4_VAULT_STAGES,
  U4_VAULT_PLATES,
  U4_VAULT_BLESSINGS,
} from '../engine/u4Config.mjs';
import { formatNumber, formatDuration } from '../engine/format.mjs';
import { encodeGridBlueprint, getThermalCap } from '../engine/grid.mjs';
import { encodeU2GridBlueprint } from '../engine/u2Grid.mjs';
import { evaluateU3Grid } from '../engine/u3Grid.mjs';
import { evaluateU4Grid } from '../engine/u4Grid.mjs';
import {
  evaluateU4Manifold,
  isU4ManifoldWall,
  getU4ManifoldSinkAt,
  normalizeU4PipeId,
  getU4PipePorts,
  getU4PipeDirections,
} from '../engine/u4Manifold.mjs';
import {
  evaluateU4Vault,
  isU4VaultCellValid,
  getRotatedPlateCells,
} from '../engine/u4Vault.mjs';
import { getCurrentPhase } from '../engine/engine.mjs';
import { loadFromCookies } from '../engine/save.mjs';
import { PHASES, WIKI_TOPICS } from './wikiData.mjs';

const $ = (id) => document.getElementById(id);
const MAX_PHASE = PHASES.length;

function detectPhaseFromState(state) {
  if (!state) return 1;
  if (state.universe === 4) {
    const z = Math.max(1, state.u4?.rift?.maxZoneAll || state.u4?.rift?.zone || 1);
    for (let i = U4_PHASES.length - 1; i >= 0; i--) {
      if (z >= U4_PHASES[i].minZone) return U4_PHASES[i].phase;
    }
    return U4_PHASES[0].phase;
  }
  if (state.universe === 3) {
    const z = Math.max(1, state.u3?.rift?.maxZoneAll || state.u3?.rift?.zone || 1);
    for (let i = U3_PHASES.length - 1; i >= 0; i--) {
      if (z >= U3_PHASES[i].minZone) return U3_PHASES[i].phase;
    }
    return U3_PHASES[0].phase;
  }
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

function u3PhaseForUnlockZone(zone) {
  if (zone >= 276) return 26;
  if (zone >= 241) return 25;
  if (zone >= 196) return 24;
  if (zone >= 151) return 23;
  if (zone >= 106) return 22;
  if (zone >= 66) return 21;
  if (zone >= 31) return 20;
  return 19;
}

function u4PhaseForUnlockZone(zone) {
  for (let i = U4_PHASES.length - 1; i >= 0; i--) {
    if (zone >= U4_PHASES[i].minZone) return U4_PHASES[i].phase;
  }
  return U4_PHASES[0].phase;
}

function formatU4PerkUnlock(req) {
  if (!req || req.type === 'always') return 'Start';
  if (req.type === 'zone') return `Clear Z${req.value}`;
  if (req.type === 'superBoss') {
    const sb = U4_SUPER_BOSSES.find((b) => b.id === req.value);
    return sb ? `Defeat Z${sb.zone} Super-Boss` : 'Super-Boss';
  }
  return 'Progression';
}

function u4PhaseForPerk(perk) {
  const req = perk.unlockReq;
  if (!req || req.type === 'always') return 27;
  if (req.type === 'zone') return u4PhaseForUnlockZone(req.value);
  if (req.type === 'superBoss') {
    const sb = U4_SUPER_BOSSES.find((b) => b.id === req.value);
    return sb ? u4PhaseForUnlockZone(sb.zone) : 27;
  }
  return 27;
}

function formatU3PerkUnlock(req) {
  if (!req || req.type === 'always') return 'Start';
  if (req.type === 'zone') return `Clear Z${req.value}`;
  if (req.type === 'ascensions') return `${req.value} Ascension${req.value === 1 ? '' : 's'}`;
  if (req.type === 'superBoss') {
    const sb = U3_SUPER_BOSSES.find((b) => b.id === req.value);
    return sb ? `Defeat Z${sb.zone} Super-Boss` : `Super-Boss`;
  }
  if (req.type === 'trial') {
    const tr = U3_TRIALS.find((t) => t.id === req.value);
    return tr ? `Clear ${tr.name.replace('Sovereign Trial: ', '')}` : 'Sovereign Trial';
  }
  if (req.type === 'conduitTier') return `Conduit Core Lv.${req.value}+`;
  if (req.type === 'astrolabeCrown') return `Astrolabe Crown Lv.${req.value}+`;
  return 'Progression';
}

function u3PhaseForPerk(perk) {
  const req = perk.unlockReq;
  if (!req || req.type === 'always' || req.type === 'ascensions') return 19;
  if (req.type === 'zone') return u3PhaseForUnlockZone(req.value);
  if (req.type === 'superBoss') {
    const sb = U3_SUPER_BOSSES.find((b) => b.id === req.value);
    return sb ? u3PhaseForUnlockZone(sb.zone) : 19;
  }
  if (req.type === 'trial') {
    const tr = U3_TRIALS.find((t) => t.id === req.value);
    return tr ? u3PhaseForUnlockZone(tr.unlockZone) : 20;
  }
  if (req.type === 'conduitTier') return 20;
  if (req.type === 'astrolabeCrown') return 21;
  return 19;
}

const SINK_ICONS = {
  forge_sink: '⚒',
  vanguard_sink: '⚔',
  axiom_sink: '◈',
  dust_sink: '✦',
  vault_sink: '❖',
  circuit_sink: '⊞',
  aegis_sink: '🛡',
  bounty_sink: '★',
  armament_sink: '⚡',
  ascendant_sink: '♛',
};

function flowTierColor(flow) {
  if (flow >= 2.5) return '#f472b6';
  if (flow >= 1.6) return '#fbbf24';
  if (flow >= 1.0) return '#34d399';
  if (flow >= 0.5) return '#2dd4bf';
  if (flow > 0) return '#38bdf8';
  return '#475569';
}

function renderManifoldSvg(blueprint) {
  if (!blueprint || !blueprint.startsWith('AFM4:')) return '';
  const parts = blueprint.split(':');
  const rad = Math.max(2, Math.min(6, Number(parts[1]) || 2));
  const entriesStr = parts.slice(2).join(':');
  const cells = new Array(U4_MANIFOLD_SIZE * U4_MANIFOLD_SIZE).fill(null);
  if (entriesStr) {
    for (const token of entriesStr.split(',')) {
      if (!token) continue;
      const [idxStr, rawPipeId, rotStr] = token.split(':');
      const idx = Number(idxStr);
      const pipeId = normalizeU4PipeId(rawPipeId);
      if (Number.isInteger(idx) && idx >= 0 && idx < cells.length && pipeId && U4_MANIFOLD_PIPES[pipeId]) {
        cells[idx] = { id: pipeId, rot: ((Number(rotStr) || 0) % 4 + 4) % 4 };
      }
    }
  }
  const sb = {};
  if (rad >= 3) sb.sb_020 = true;
  if (rad >= 4) sb.sb_060 = true;
  if (rad >= 5) sb.sb_120 = true;
  if (rad >= 6) sb.sb_180 = true;
  const mockU4 = { superBossesCleared: sb, manifold: { cells }, challenges: { active: null } };
  const ev = evaluateU4Manifold(mockU4, 1.0);

  const minRC = U4_MANIFOLD_CENTER - rad;
  const dim = rad * 2 + 1;
  const cs = 40;
  const pad = 8;
  const W = dim * cs + pad * 2;
  const toXY = (r, c) => [pad + (c - minRC) * cs, pad + (r - minRC) * cs];

  let bg = '';
  let pipesSvg = '';
  let chevronsSvg = '';
  let overlaysSvg = '';

  // 1. Tiles, Walls, Source, Sinks
  for (let r = minRC; r <= U4_MANIFOLD_CENTER + rad; r++) {
    for (let c = minRC; c <= U4_MANIFOLD_CENTER + rad; c++) {
      const [x, y] = toXY(r, c);
      const isCenter = r === U4_MANIFOLD_CENTER && c === U4_MANIFOLD_CENTER;
      const isWall = isU4ManifoldWall(r, c);
      const sink = getU4ManifoldSinkAt(r, c);
      if (isWall) {
        bg += `<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>`;
        bg += `<path d="M${x + 6} ${y + 6} L${x + cs - 6} ${y + cs - 6} M${x + cs - 6} ${y + 6} L${x + 6} ${y + cs - 6}" stroke="#334155" stroke-width="1.4"/>`;
      } else {
        bg += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="4" fill="#0b1220" stroke="#1e293b" stroke-width="0.9"/>`;
      }

      if (isCenter) {
        const cx = x + cs / 2;
        const cy = y + cs / 2;
        overlaysSvg += `
          <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${y + cs}" stroke="#334155" stroke-width="10" stroke-linecap="butt"/>
          <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${y + cs}" stroke="#38bdf8" stroke-width="5" stroke-linecap="butt"/>
          <circle cx="${cx}" cy="${cy}" r="13" fill="#0c4a6e" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="${cx}" cy="${cy}" r="6.5" fill="#e0f2fe"/>
        `;
      } else if (sink) {
        const sData = ev.sinks[sink.id];
        const pct = Math.round((sData?.fillRatio || 0) * 100);
        const col = pct >= 90 ? '#fbbf24' : pct >= 50 ? '#34d399' : pct > 0 ? '#38bdf8' : '#64748b';
        const icon = SINK_ICONS[sink.id] || '◈';
        const barW = Math.max(0, Math.round(((cs - 10) * Math.min(100, pct)) / 100));
        overlaysSvg += `
          <rect x="${x + 2.5}" y="${y + 2.5}" width="${cs - 5}" height="${cs - 5}" rx="6" fill="#0f172a" stroke="${col}" stroke-width="1.6"/>
          <text x="${x + cs / 2}" y="${y + 18}" text-anchor="middle" fill="${col}" font-size="13" font-weight="700">${icon}</text>
          <text x="${x + cs / 2}" y="${y + 29}" text-anchor="middle" fill="#e2e8f0" font-size="8.5" font-weight="600">${pct}%</text>
          <rect x="${x + 5}" y="${y + cs - 7}" width="${cs - 10}" height="3" rx="1.5" fill="#1e293b"/>
          <rect x="${x + 5}" y="${y + cs - 7}" width="${barW}" height="3" rx="1.5" fill="${col}"/>
        `;
      }
    }
  }

  // 2. Pipes (2-layer casing + 5-tier flow core, Bezier elbows, Dual-Bridge, Aura crystals)
  const portCoords = (x, y) => [
    [x + cs / 2, y],
    [x + cs, y + cs / 2],
    [x + cs / 2, y + cs],
    [x, y + cs / 2],
  ];

  for (let r = minRC; r <= U4_MANIFOLD_CENTER + rad; r++) {
    for (let c = minRC; c <= U4_MANIFOLD_CENTER + rad; c++) {
      const idx = r * U4_MANIFOLD_SIZE + c;
      const cell = cells[idx];
      if (!cell) continue;
      const def = U4_MANIFOLD_PIPES[cell.id];
      if (!def) continue;
      const [x, y] = toXY(r, c);
      const cx = x + cs / 2;
      const cy = y + cs / 2;
      const flow = ev.cellFlow[idx] || 0;
      const col = flowTierColor(flow);

      if (def.cat === 'aura') {
        const isDiag = cell.id === 'diagonal_harm';
        const auraCol = def.color || '#a855f7';
        if (isDiag) {
          pipesSvg += `<polygon points="${cx},${cy - 12} ${cx + 4},${cy - 4} ${cx + 12},${cy} ${cx + 4},${cy + 4} ${cx},${cy + 12} ${cx - 4},${cy + 4} ${cx - 12},${cy} ${cx - 4},${cy - 4}" fill="${auraCol}33" stroke="${auraCol}" stroke-width="1.6"/>`;
        } else {
          pipesSvg += `<polygon points="${cx},${cy - 11} ${cx + 11},${cy} ${cx},${cy + 11} ${cx - 11},${cy}" fill="${auraCol}33" stroke="${auraCol}" stroke-width="1.6"/>`;
        }
        pipesSvg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${auraCol}"/>`;
        continue;
      }

      const dirsVec = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const pDirs = getU4PipeDirections(cell.id, cell.rot);
      const drawWikiArrows = (outList) => {
        for (const d of outList) {
          const [dx, dy] = dirsVec[d];
          const px = -dy;
          const py = dx;
          const ax = cx + dx * (cs * 0.32);
          const ay = cy + dy * (cs * 0.32);
          const tipX = (ax + dx * 3.1).toFixed(1);
          const tipY = (ay + dy * 3.1).toFixed(1);
          const lwX = (ax - dx * 2.2 + px * 2.9).toFixed(1);
          const lwY = (ay - dy * 2.2 + py * 2.9).toFixed(1);
          const nX = (ax - dx * 0.7).toFixed(1);
          const nY = (ay - dy * 0.7).toFixed(1);
          const rwX = (ax - dx * 2.2 - px * 2.9).toFixed(1);
          const rwY = (ay - dy * 2.2 - py * 2.9).toFixed(1);
          pipesSvg += `<polygon points="${tipX},${tipY} ${lwX},${lwY} ${nX},${nY} ${rwX},${rwY}" fill="#f8fafc" fill-opacity="0.92" stroke="#020617" stroke-width="0.9" stroke-linejoin="round"/>`;
        }
      };

      if (cell.id === 'dual_bridge') {
        pipesSvg += `<line x1="${cx}" y1="${y}" x2="${cx}" y2="${y + cs}" stroke="#334155" stroke-width="10"/>`;
        pipesSvg += `<line x1="${cx}" y1="${y}" x2="${cx}" y2="${y + cs}" stroke="${col}" stroke-width="4.5"/>`;
        pipesSvg += `<line x1="${x}" y1="${cy}" x2="${x + cs}" y2="${cy}" stroke="#0b1220" stroke-width="13"/>`;
        pipesSvg += `<line x1="${x}" y1="${cy}" x2="${x + cs}" y2="${cy}" stroke="#334155" stroke-width="10"/>`;
        pipesSvg += `<line x1="${x}" y1="${cy}" x2="${x + cs}" y2="${cy}" stroke="${col}" stroke-width="4.5"/>`;
        pipesSvg += `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" rx="2" fill="#14b8a6" stroke="#0f172a" stroke-width="1"/>`;
        drawWikiArrows(pDirs.outPorts);
        continue;
      }

      const ports = getU4PipePorts(cell.id, cell.rot);
      const activeDirs = [];
      for (let d = 0; d < 4; d++) if (ports[d]) activeDirs.push(d);
      const pts = portCoords(x, y);

      if (activeDirs.length === 2 && (activeDirs[0] + activeDirs[1]) % 2 === 1) {
        // 90° Elbow with smooth quadratic Bezier + true t=0.5 midpoint gem
        const [x1, y1] = pts[activeDirs[0]];
        const [x2, y2] = pts[activeDirs[1]];
        const dPath = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
        const gx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
        const gy = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        pipesSvg += `<path d="${dPath}" fill="none" stroke="#334155" stroke-width="10" stroke-linecap="butt"/>`;
        pipesSvg += `<path d="${dPath}" fill="none" stroke="${col}" stroke-width="4.8" stroke-linecap="butt"/>`;
        const gemCol = def.cat === 'conditional' ? '#fb923c' : def.cat === 'multiplier' ? '#38bdf8' : '#94a3b8';
        pipesSvg += `<circle cx="${gx}" cy="${gy}" r="3.6" fill="${gemCol}" stroke="#0f172a" stroke-width="1"/>`;
      } else {
        for (const d of activeDirs) {
          const [px, py] = pts[d];
          pipesSvg += `<line x1="${cx}" y1="${cy}" x2="${px}" y2="${py}" stroke="#334155" stroke-width="10" stroke-linecap="round"/>`;
        }
        for (const d of activeDirs) {
          const [px, py] = pts[d];
          pipesSvg += `<line x1="${cx}" y1="${cy}" x2="${px}" y2="${py}" stroke="${col}" stroke-width="4.8" stroke-linecap="round"/>`;
        }
        const hubCol = def.cat === 'conditional' ? '#f59e0b' : def.cat === 'multiplier' ? '#38bdf8' : '#64748b';
        pipesSvg += `<circle cx="${cx}" cy="${cy}" r="${activeDirs.length >= 3 ? 5 : 3.4}" fill="${hubCol}" stroke="#0f172a" stroke-width="1"/>`;
      }
      drawWikiArrows(pDirs.outPorts);
    }
  }

  // 3. Directional flow chevrons on active edges
  for (const edge of ev.flowEdges || []) {
    if (edge.flow <= 0) continue;
    const r1 = Math.floor(edge.from / U4_MANIFOLD_SIZE);
    const c1 = edge.from % U4_MANIFOLD_SIZE;
    const r2 = Math.floor(edge.to / U4_MANIFOLD_SIZE);
    const c2 = edge.to % U4_MANIFOLD_SIZE;
    const [x1, y1] = toXY(r1, c1);
    const [x2, y2] = toXY(r2, c2);
    const mx = (x1 + x2 + cs) / 2;
    const my = (y1 + y2 + cs) / 2;
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    chevronsSvg += `<path d="M-2.5,-2.5 L2.5,0 L-2.5,2.5" fill="none" stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(${mx},${my}) rotate(${ang})"/>`;
  }

  return `
    <div class="wiki-svg-wrap">
      <svg class="wiki-manifold-svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="Flux Manifold ${dim}x${dim} pipe routing diagram">
        <rect x="0" y="0" width="${W}" height="${W}" rx="8" fill="#060b16"/>
        ${bg}
        ${pipesSvg}
        ${chevronsSvg}
        ${overlaysSvg}
      </svg>
    </div>
  `;
}

function renderVaultSvg(blueprint) {
  if (!blueprint || !blueprint.startsWith('AFV4:')) return '';
  const parts = blueprint.split(':');
  const stageNum = Math.max(1, Math.min(4, Number(parts[1]) || 1));
  const stageDef = U4_VAULT_STAGES.find((s) => s.stage === stageNum) || U4_VAULT_STAGES[0];
  const dim = stageDef.dim;
  const placements = [];
  const entriesStr = parts.slice(2).join(':');
  if (entriesStr) {
    for (const token of entriesStr.split(',')) {
      if (!token) continue;
      const [id, rStr, cStr, rotStr] = token.split('/');
      if (id) {
        placements.push({
          id,
          r: Number(rStr) || 0,
          c: Number(cStr) || 0,
          rot: ((Number(rotStr) || 0) % 4 + 4) % 4,
        });
      }
    }
  }
  const mockU4 = {
    rift: { maxZoneAll: 240 },
    vault: { stage: stageNum, placements },
  };
  const ev = evaluateU4Vault(mockU4, 1.0);

  const cs = 42;
  const pad = 10;
  const W = dim * cs + pad * 2;
  const gap = 3;

  // Map every cell to its owning plate
  const cellOwner = new Map();
  const plateCells = new Map();
  for (const pl of placements) {
    const rel = getRotatedPlateCells(pl.id, pl.rot);
    const abs = [];
    for (const [dr, dc] of rel) {
      const r = pl.r + dr;
      const c = pl.c + dc;
      if (isU4VaultCellValid(dim, r, c)) {
        cellOwner.set(`${r},${c}`, pl.id);
        abs.push([r, c]);
      }
    }
    plateCells.set(pl.id, abs);
  }

  let bgSvg = '';
  let socketsSvg = '';
  let platesSvg = '';
  let rimsSvg = '';
  let labelsSvg = '';

  // 1. Chamfered octagonal board tiles
  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      if (!isU4VaultCellValid(dim, r, c)) continue;
      const x = pad + c * cs;
      const y = pad + r * cs;
      bgSvg += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cs - 3}" height="${cs - 3}" rx="5" fill="#0d1526" stroke="#1e293b" stroke-width="1"/>`;
    }
  }

  // 2. Floor Sockets
  const socketIcons = { solar: ['☀', '#f59e0b'], bridge: ['◈', '#38bdf8'], crown: ['♛', '#facc15'] };
  for (const s of stageDef.sockets || []) {
    const x = pad + s.c * cs;
    const y = pad + s.r * cs;
    const [sym, col] = socketIcons[s.type] || ['◈', '#38bdf8'];
    socketsSvg += `
      <rect x="${x + 3.5}" y="${y + 3.5}" width="${cs - 7}" height="${cs - 7}" rx="5" fill="${col}18" stroke="${col}88" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="${x + cs / 2}" y="${y + cs / 2 + 4.5}" text-anchor="middle" fill="${col}" font-size="13" opacity="0.85">${sym}</text>
    `;
  }

  // 3. Seamless gemstone polyomino fills + crisp 2px outer perimeter rims + score badges
  for (const pl of placements) {
    const def = U4_VAULT_PLATES.find((p) => p.id === pl.id);
    const abs = plateCells.get(pl.id) || [];
    if (!def || !abs.length) continue;
    const col = def.color || '#38bdf8';

    let sumX = 0;
    let sumY = 0;
    for (const [r, c] of abs) {
      const x = pad + c * cs;
      const y = pad + r * cs;
      const sameN = cellOwner.get(`${r - 1},${c}`) === pl.id;
      const sameS = cellOwner.get(`${r + 1},${c}`) === pl.id;
      const sameW = cellOwner.get(`${r},${c - 1}`) === pl.id;
      const sameE = cellOwner.get(`${r},${c + 1}`) === pl.id;

      const x0 = x + (sameW ? 0 : gap);
      const y0 = y + (sameN ? 0 : gap);
      const x1 = x + cs - (sameE ? 0 : gap);
      const y1 = y + cs - (sameS ? 0 : gap);
      platesSvg += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${col}42"/>`;

      if (!sameN) rimsSvg += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      if (!sameS) rimsSvg += `<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      if (!sameW) rimsSvg += `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      if (!sameE) rimsSvg += `<line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;

      sumX += x + cs / 2;
      sumY += y + cs / 2;
    }

    // Place score badge on the plate cell closest to centroid so it always sits inside the polyomino
    const avgX = sumX / abs.length;
    const avgY = sumY / abs.length;
    let bestCell = abs[0];
    let bestDist = Infinity;
    for (const [r, c] of abs) {
      const cx = pad + c * cs + cs / 2;
      const cy = pad + r * cs + cs / 2;
      const d = (cx - avgX) ** 2 + (cy - avgY) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestCell = [r, c];
      }
    }
    const bx = pad + bestCell[1] * cs + cs / 2;
    const by = pad + bestCell[0] * cs + cs / 2;
    const sc = ev.plateScores?.[pl.id]?.score;
    const scText = Number.isFinite(sc) ? sc.toFixed(0) : `${def.baseScore}`;
    labelsSvg += `
      <rect x="${bx - 12}" y="${by - 7.5}" width="24" height="15" rx="4" fill="#060b16cc" stroke="${col}99" stroke-width="0.9"/>
      <text x="${bx}" y="${by + 3.2}" text-anchor="middle" fill="#f8fafc" font-size="9" font-weight="700">${scText}</text>
    `;
  }

  return `
    <div class="wiki-svg-wrap">
      <svg class="wiki-vault-svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="Tessellation Vault Stage ${stageNum} polyomino packing diagram">
        <rect x="0" y="0" width="${W}" height="${W}" rx="8" fill="#060b16"/>
        ${bgSvg}
        ${platesSvg}
        ${socketsSvg}
        ${rimsSvg}
        ${labelsSvg}
      </svg>
    </div>
  `;
}

function buildCircuitCard(circuit) {
  // Minigame 1: Harmonic Prism Conduit preset card (AFC3)
  if (circuit.kind === 'conduit') {
    const cols = circuit.cols;
    const rows = circuit.rows;
    const blueprint = circuit.blueprint;
    const cellHtml = circuit.cells
      .map((id) => {
        const tile = id ? U3_CONDUIT_TILES[id] : null;
        if (!tile) return `<div class="circuit-cell empty" title="Empty chamber cell">·</div>`;
        const shortName = tile.name.split(' ').slice(-1)[0];
        const heatStr = tile.heat > 0 ? `+${tile.heat}` : `${tile.heat}`;
        return `
          <div class="circuit-cell filled" style="border-color:${tile.color}55;background:${tile.color}14" title="${tile.name} (Heat ${heatStr}) — ${tile.desc}">
            <span class="circuit-sym" style="color:${tile.color}">${tile.symbol}</span>
            <span class="circuit-lbl">${shortName}</span>
            <span class="circuit-heat ${tile.heat < 0 ? 'cool' : tile.heat > 0 ? 'warm' : ''}">${heatStr}</span>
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
              <span class="circuit-badge cool">✦ ${cols}×${rows} Chamber</span>
            </div>
          </div>
          <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy AFC3 preset to paste into the Harmonic Prism Conduit">📋 Copy Blueprint</button>
        </div>
        <p class="circuit-note">${circuit.note}</p>
        <div class="circuit-mini-grid dim-${cols}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">
          ${cellHtml}
        </div>
      </div>
    `;
  }

  // Minigame 2: The Stellar Astrolabe preset card (AFA3)
  if (circuit.kind === 'astrolabe') {
    const blueprint = circuit.blueprint;
    const ringsHtml = circuit.rings
      .map((r, idx) => {
        const body = U3_ASTROLABE_BODIES[r.body];
        const color = body ? body.color : '#fbbf24';
        const sym = body ? body.symbol : '◎';
        const name = body ? body.name : r.body;
        const desc = body ? body.desc : '';
        return `
          <div class="astrolabe-ring-chip" style="border-color:${color}55;background:${color}14" title="${name} — ${desc}">
            <span><strong style="color:${color}">${sym} R${idx + 1}</strong> ${name}</span>
            <span class="astrolabe-ring-meta">${r.gear.toUpperCase()} · Slot ${r.slot}</span>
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
              <span class="circuit-badge cool">✦ ${circuit.rings.length} Rings</span>
            </div>
          </div>
          <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy AFA3 preset to paste into The Stellar Astrolabe">📋 Copy Blueprint</button>
        </div>
        <p class="circuit-note">${circuit.note}</p>
        <div class="astrolabe-ring-list">${ringsHtml}</div>
      </div>
    `;
  }

  // Part 4 Minigame 1: The Flux Manifold preset card (AFM4)
  if (circuit.kind === 'manifold') {
    const blueprint = circuit.blueprint;
    const svgHtml = renderManifoldSvg(blueprint);
    return `
      <div class="circuit-card">
        <div class="circuit-card-head">
          <div>
            <div class="circuit-title">${circuit.name}</div>
            <div class="circuit-meta">
              <span class="circuit-role">${circuit.role}</span>
              <span class="circuit-badge cool">✦ ${circuit.badge || 'Flux Manifold'}</span>
            </div>
          </div>
          <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy AFM4 blueprint to paste into The Flux Manifold">📋 Copy Blueprint</button>
        </div>
        <p class="circuit-note">${circuit.note}</p>
        ${svgHtml}
      </div>
    `;
  }

  // Part 4 Minigame 2: The Tessellation Vault preset card (AFV4)
  if (circuit.kind === 'vault') {
    const blueprint = circuit.blueprint;
    const svgHtml = renderVaultSvg(blueprint);
    const platesHtml = (circuit.plateIds || [])
      .map((pid) => {
        const p = U4_VAULT_PLATES.find((x) => x.id === pid);
        if (!p) return '';
        return `<div class="astrolabe-ring-chip" style="border-color:${p.color}55;background:${p.color}14" title="${p.name} — ${p.desc}"><span><strong style="color:${p.color}">${p.name}</strong></span><span class="astrolabe-ring-meta">Base ${p.baseScore}</span></div>`;
      })
      .join('');
    return `
      <div class="circuit-card">
        <div class="circuit-card-head">
          <div>
            <div class="circuit-title">${circuit.name}</div>
            <div class="circuit-meta">
              <span class="circuit-role">${circuit.role}</span>
              <span class="circuit-badge cool">✦ ${circuit.badge || 'Tessellation Vault'}</span>
            </div>
          </div>
          <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy AFV4 blueprint to paste into The Tessellation Vault">📋 Copy Blueprint</button>
        </div>
        <p class="circuit-note">${circuit.note}</p>
        ${svgHtml}
        ${platesHtml ? `<div class="astrolabe-ring-list">${platesHtml}</div>` : ''}
      </div>
    `;
  }

  const dim = circuit.dim;
  const isU4 = circuit.universe === 4;
  const isU3 = circuit.universe === 3;
  const isU2 = circuit.universe === 2;
  const nodeCatalog = isU4 ? U4_GRID_NODES : isU3 ? U3_GRID_NODES : isU2 ? U2_GRID_NODES : GRID_NODES;
  const blueprint = circuit.blueprint || (isU4
    ? `AFG4:${dim}:${circuit.cells.map((c) => c || '').join(',')}`
    : isU3
      ? `AFG3:${dim}:${circuit.cells.map((c) => c || '').join(',')}`
      : isU2
        ? encodeU2GridBlueprint(circuit.cells, dim)
        : encodeGridBlueprint(circuit.cells, dim));

  let heatBadge = '';
  if (isU4) {
    const evalU4 = {
      grid: { dim, cells: circuit.cells },
      perks: {
        grid_expand_5_u4: dim >= 5 ? 1 : 0,
        grid_expand_6_u4: dim >= 6 ? 1 : 0,
        grid_expand_7_u4: dim >= 7 ? 1 : 0,
      },
      warden: { level: circuit.wardenLevel || 0 },
    };
    const ev = evaluateU4Grid(evalU4, { manifoldBonusSum: 4.0, vaultScore: 250 });
    const netHeat = ev.netHeat;
    const netStr = netHeat > 0 ? `+${netHeat}` : `${netHeat}`;
    const reg = ev.regime || ev.thermalRegime;
    heatBadge = ev.isMeltdown
      ? `<span class="circuit-badge hot">⚠ Meltdown (Net ${netStr})</span>`
      : reg === 'temperate' || Math.abs(netHeat) <= 2
        ? `<span class="circuit-badge cool">✦ Temperate (Net ${netStr})</span>`
        : reg === 'cryo' || netHeat < 0
          ? `<span class="circuit-badge cool">❄ Cryo (Net ${netStr})</span>`
          : `<span class="circuit-badge hot">🔥 Pyro (Net ${netStr})</span>`;
  } else if (isU3) {
    const evalCtx = circuit.wardenLevel ? { warden: { level: circuit.wardenLevel } } : null;
    const ev = evaluateU3Grid(evalCtx, circuit.cells, dim);
    const netHeat = ev.netHeat;
    const netStr = netHeat > 0 ? `+${netHeat}` : `${netHeat}`;
    heatBadge = ev.isMeltdown
      ? `<span class="circuit-badge hot">⚠ Meltdown (Net ${netStr})</span>`
      : ev.thermalRegime === 'temperate'
        ? `<span class="circuit-badge cool">✦ Temperate (Net ${netStr})</span>`
        : ev.thermalRegime === 'cryo'
          ? `<span class="circuit-badge cool">❄ Cryo (Net ${netStr})</span>`
          : `<span class="circuit-badge hot">🔥 Pyro (Net ${netStr})</span>`;
  } else if (isU2) {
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
      const sym = node.symbol || node.short || '◆';
      const heatStr = node.heat > 0 ? `+${node.heat}` : `${node.heat}`;
      return `
        <div class="circuit-cell filled" style="border-color:${node.color}55;background:${node.color}14" title="${node.name} (Heat ${heatStr}) — ${node.desc}">
          <span class="circuit-sym" style="color:${node.color}">${sym}</span>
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
        <button class="btn-ghost circuit-copy-btn" data-copy-blueprint="${blueprint}" title="Copy ${isU4 ? 'AFG4' : isU3 ? 'AFG3' : isU2 ? 'AFG2' : 'AFG1'} blueprint to paste into the ${isU4 ? 'Axiom Circuit' : isU3 ? 'Sovereign Circuit' : isU2 ? 'Astral Circuit' : 'Resonance Grid'}">📋 Copy Blueprint</button>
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

  if (tableType === 'u3_tiers') {
    const rows = U3_TIERS.filter((t) => u3PhaseForUnlockZone(t.unlockZone) <= phaseLimit);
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

  if (tableType === 'u3_armaments') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Armament</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U3_ARMAMENTS.map(
            (a) =>
              `<tr><td><span style="color:${a.color}">${a.symbol}</span> <strong>${a.name}</strong></td><td>${formatNumber(a.baseAether)} Aether + ${formatNumber(a.baseDust)} Dust</td><td>${Number.isFinite(a.maxLevel) ? a.maxLevel : '∞'}</td><td>${a.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_chassis') {
    const rows = U3_CHASSIS.filter((c) => u3PhaseForUnlockZone(c.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Chassis</th><th>Unlock</th><th>Cost</th><th>Combat &amp; Echo Ability</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) =>
                `<tr><td><strong>${c.name}</strong></td><td>${c.unlockZone > 1 ? `Clear Z${c.unlockZone}` : 'Start'}</td><td>${c.costAether > 0 ? `${formatNumber(c.costAether)} Aether` : 'Free'}</td><td>${c.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_boss_archetypes') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Archetype</th><th>Rotation</th><th>HP / ATK</th><th>Special Mechanic</th></tr></thead>
        <tbody>
          ${U3_BOSS_ARCHETYPES.map(
            (b) =>
              `<tr><td><strong style="color:${b.color}">${b.name}</strong></td><td>Zone % 6 = ${b.zoneMod}</td><td>${b.hpMult}× HP / ${b.atkMult}× ATK</td><td>${b.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_super_bosses') {
    const rows = U3_SUPER_BOSSES.filter((b) => u3PhaseForUnlockZone(b.zone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Zone</th><th>Super-Boss</th><th>Traits</th><th>Permanent First-Clear Reward</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (b) =>
                `<tr><td><strong>Z${b.zone}</strong></td><td><strong>${b.name}</strong></td><td>${b.desc}</td><td style="color:#34d399">${b.rewardDesc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_warden_disciplines') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Discipline</th><th>Modifiers</th><th>Role</th></tr></thead>
        <tbody>
          ${U3_WARDEN_DISCIPLINES.map(
            (d) =>
              `<tr><td><strong>${d.name}</strong></td><td>${d.atkMult.toFixed(2)}× ATK · ${d.hpMult.toFixed(2)}× HP · ${d.echoMult.toFixed(2)}× Echoes</td><td>${d.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_warden_traits') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Warden Trait</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${U3_WARDEN_TRAITS.map((t) => `<tr><td><strong>${t.title}</strong></td><td>${t.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_nodes') {
    const rows = Object.values(U3_GRID_NODES).filter((n) => u3PhaseForUnlockZone(n.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Node</th><th>Heat</th><th>Max</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (n) =>
                `<tr><td><span style="color:${n.color}">${n.symbol || n.short || '◆'}</span> <strong>${n.name}</strong></td><td>${n.heat > 0 ? `+${n.heat}` : n.heat}</td><td>${n.maxCopies}</td><td>Zone ${n.unlockZone}</td><td>${n.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_perks') {
    const rows = U3_PERKS.filter((p) => u3PhaseForPerk(p) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Sovereign Perk</th><th>Base Cost</th><th>Max Lv</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) =>
                `<tr><td><strong>${p.name}</strong></td><td>${formatNumber(p.baseCost)} SE</td><td>${p.maxLevel}</td><td>${formatU3PerkUnlock(p.unlockReq)}</td><td>${p.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_trials') {
    const rows = U3_TRIALS.filter((t) => u3PhaseForUnlockZone(t.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Sovereign Trial</th><th>Tier</th><th>Goal</th><th>Constraint</th><th>Permanent Reward</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (t) =>
                `<tr><td><strong>${t.name}</strong></td><td>T${t.tier}</td><td>Clear Z${t.goalZone}</td><td>${t.desc}</td><td style="color:#34d399">${t.rewardDesc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_conduit_tiles') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Conduit Tile</th><th>Heat</th><th>Base Cost</th><th>Effect</th></tr></thead>
        <tbody>
          ${Object.values(U3_CONDUIT_TILES)
            .map(
              (t) =>
                `<tr><td><span style="color:${t.color}">${t.symbol}</span> <strong>${t.name}</strong></td><td>${t.heat > 0 ? `+${t.heat}` : t.heat}</td><td>${formatNumber(t.baseCost)} Lumens</td><td>${t.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_conduit_cores') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Harmonic Core</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U3_CONDUIT_CORES.map(
            (c) =>
              `<tr><td><strong>${c.name}</strong></td><td>${formatNumber(c.baseCost)} Lumens</td><td>${c.maxLevel}</td><td>${c.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_astrolabe_bodies') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Celestial Body</th><th>Base Harmonics</th><th>Alignment Affinity</th></tr></thead>
        <tbody>
          ${Object.values(U3_ASTROLABE_BODIES)
            .map(
              (b) =>
                `<tr><td><span style="color:${b.color}">${b.symbol}</span> <strong>${b.name}</strong></td><td>${b.baseHarmonics}</td><td>${b.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u3_astrolabe_crowns') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Celestial Crown</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U3_ASTROLABE_CROWNS.map(
            (c) =>
              `<tr><td><strong>${c.name}</strong></td><td>${formatNumber(c.baseCost)} Harmonics</td><td>${c.maxLevel}</td><td>${c.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_tiers') {
    const rows = U4_TIERS.filter((t) => u4PhaseForUnlockZone(t.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Tier</th><th>Name</th><th>Base Cost</th><th>Unlock Zone</th><th>Milestone (×/25)</th></tr></thead>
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

  if (tableType === 'u4_armaments') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Armament</th><th>Base Cost</th><th>Max Lv</th><th>Effect</th></tr></thead>
        <tbody>
          ${U4_ARMAMENTS.map(
            (a) =>
              `<tr><td><strong>${a.name}</strong></td><td>${formatNumber(a.baseAether)} Aether + ${formatNumber(a.baseDust)} Dust</td><td>${a.maxLevel}</td><td>${a.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_chassis') {
    const rows = U4_CHASSIS.filter((c) => u4PhaseForUnlockZone(c.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Chassis</th><th>Unlock</th><th>Cost</th><th>Linear Bonus</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) =>
                `<tr><td><strong>${c.name}</strong></td><td>${c.unlockZone > 1 ? `Clear Z${c.unlockZone}` : 'Start'}</td><td>${c.costAether > 0 ? `${formatNumber(c.costAether)} Aether` : 'Free'}</td><td>${c.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_boss_archetypes') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Archetype</th><th>Tag</th><th>HP / ATK</th><th>Lethal Mechanic</th></tr></thead>
        <tbody>
          ${U4_BOSS_ARCHETYPES.map(
            (b) =>
              `<tr><td><strong>${b.name}</strong></td><td>${b.tag}</td><td>${b.hpMult}× HP / ${b.atkMult}× ATK</td><td>${b.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_super_bosses') {
    const rows = U4_SUPER_BOSSES.filter((b) => u4PhaseForUnlockZone(b.zone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Zone</th><th>Super-Boss</th><th>Archetypes &amp; Stats</th><th>Permanent First-Clear Reward</th></tr></thead>
        <tbody>
          ${rows
            .map((b) => {
              const archNames = (b.archetypes || [])
                .map((id) => {
                  const a = U4_BOSS_ARCHETYPES.find((x) => x.id === id);
                  return a ? `${a.name} (${a.tag})` : id;
                })
                .join(' + ');
              return `<tr><td><strong>Z${b.zone}</strong></td><td><strong>${b.name}</strong></td><td>${archNames} · ${b.hpMult}× HP / ${b.atkMult}× ATK</td><td style="color:#34d399">${b.rewardDesc}</td></tr>`;
            })
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_warden_disciplines') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Discipline</th><th>Modifiers</th><th>Role</th></tr></thead>
        <tbody>
          ${U4_WARDEN_DISCIPLINES.map(
            (d) =>
              `<tr><td><strong>${d.name}</strong></td><td>${d.atkMult.toFixed(2)}× ATK · ${d.hpMult.toFixed(2)}× HP · ${d.shardMult.toFixed(2)}× Shards</td><td>${d.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_warden_traits') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Level</th><th>Trait</th><th>Permanent Effect</th></tr></thead>
        <tbody>
          ${U4_WARDEN_TRAITS.map((t) => `<tr><td><strong>Lv.${t.level}</strong></td><td><strong>${t.title}</strong></td><td>${t.desc}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_nodes') {
    const rows = Object.values(U4_GRID_NODES).filter((n) => u4PhaseForUnlockZone(n.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Node</th><th>Heat</th><th>Max</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (n) =>
                `<tr><td><span style="color:${n.color}">${n.symbol || n.short || '◆'}</span> <strong>${n.name}</strong></td><td>${n.heat > 0 ? `+${n.heat}` : n.heat}</td><td>${n.maxCopies}</td><td>Zone ${n.unlockZone}</td><td>${n.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_perks') {
    const rows = U4_PERKS.filter((p) => u4PhaseForPerk(p) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Axiom Perk</th><th>Base Cost</th><th>Max Lv</th><th>Unlock</th><th>Effect</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) =>
                `<tr><td><strong>${p.name}</strong></td><td>${formatNumber(p.baseCost)} Shards</td><td>${p.maxLevel}</td><td>${formatU4PerkUnlock(p.unlockReq)}</td><td>${p.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_challenges') {
    const rows = U4_CHALLENGES.filter((c) => u4PhaseForUnlockZone(c.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Axiom Challenge</th><th>Goal</th><th>Constraint</th><th>Permanent Reward</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) =>
                `<tr><td><strong>${c.name}</strong></td><td>Clear Z${c.goalZone}</td><td>${c.desc}</td><td style="color:#34d399">${c.rewardDesc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_manifold_sinks') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Flux Sink</th><th>Ring</th><th>Flow Cap</th><th>Max Bonus</th><th>Effect</th></tr></thead>
        <tbody>
          ${U4_MANIFOLD_SINKS.map(
            (s) =>
              `<tr><td><strong>${s.name}</strong></td><td>Ring ${s.ringRadius}</td><td>${s.flowCap}</td><td>+${Math.round(s.maxBonus * 100)}%</td><td>${s.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_manifold_pipes') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Pipe</th><th>Category</th><th>Effect</th></tr></thead>
        <tbody>
          ${Object.values(U4_MANIFOLD_PIPES)
            .map(
              (p) =>
                `<tr><td><span style="color:${p.color}"><strong>${p.short}</strong></span> <strong>${p.name}</strong></td><td>${p.cat}</td><td>${p.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_vault_stages') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Stage</th><th>Chamber</th><th>Sockets</th><th>Unlock</th><th>Details</th></tr></thead>
        <tbody>
          ${U4_VAULT_STAGES.map(
            (s) =>
              `<tr><td><strong>Stage ${s.stage}</strong></td><td>${s.dim}×${s.dim} (${s.cells} cells)</td><td>${s.sockets.length}</td><td>Zone ${s.unlockZone}${s.costEssence > 0 ? ` · ${formatNumber(s.costEssence)} Essence` : ''}</td><td>${s.desc}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_vault_plates') {
    const rows = U4_VAULT_PLATES.filter((p) => u4PhaseForUnlockZone(p.unlockZone) <= phaseLimit);
    return `
      <table class="wiki-table">
        <thead><tr><th>Polyomino Plate</th><th>Base Score</th><th>Unlock</th><th>Synergy Rule</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) =>
                `<tr><td><strong style="color:${p.color}">${p.name}</strong></td><td>${p.baseScore}</td><td>Zone ${p.unlockZone}</td><td>${p.desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  if (tableType === 'u4_vault_blessings') {
    return `
      <table class="wiki-table">
        <thead><tr><th>Vault Blessing</th><th>Base Cost</th><th>Effect</th></tr></thead>
        <tbody>
          ${U4_VAULT_BLESSINGS.map(
            (b) =>
              `<tr><td><strong>${b.name}</strong></td><td>${formatNumber(b.baseCost)} Essence</td><td>${b.desc}</td></tr>`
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

  // All Phase pills (I–X First Continuum, XI–XVIII Shattered Continuum, XIX–XXVI Sovereign Expanse, XXVII–XXXIV Axiom Citadel)
  $('phase-pills').innerHTML = PHASES.map((p) => {
    const isCurrent = p.id === maxUnlockedPhase;
    const isAhead = p.id > maxUnlockedPhase;
    const tierCls = p.universe === 4 ? ' u4-pill' : p.universe === 3 ? ' u3-pill' : p.universe === 2 ? ' u2-pill' : '';
    return `
      <button class="chip${tierCls} ${p.id === effectivePhase ? 'active' : ''}" data-phase="${p.id}" title="${isCurrent ? 'Your current phase' : isAhead ? `Peek ahead to Phase ${p.roman} (${p.name})` : `Phase ${p.roman} (${p.name})`}">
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
