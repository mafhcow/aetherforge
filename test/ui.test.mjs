import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { createInitialState } from '../src/engine/state.mjs';
import { encodeSave } from '../src/engine/save.mjs';
import { GRID_NODES } from '../src/engine/config.mjs';
import { enterUniverse2 } from '../src/engine/u2Engine.mjs';
import { U2_GRID_NODES } from '../src/engine/u2Config.mjs';
import { enterUniverse3 } from '../src/engine/u3Engine.mjs';
import { U3_GRID_NODES, U3_CONDUIT_TILES } from '../src/engine/u3Config.mjs';
import { bnFromME } from '../src/engine/bignum.mjs';
import {
  CONTINUUM_ADAPTERS,
  ADAPTER_REQUIRED_KEYS,
  getContinuumAdapter,
} from '../src/ui/continuumAdapters.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const ALL_TUTORIALS = {
  welcome: true, first_rift: true, first_collapse: true, first_grid: true, first_eternity: true,
  first_u2: true, u2_fracture: true, u2_grid: true, u2_reckoning: true, u2_overseer: true,
  first_u3: true, u3_grid: true, u3_conduit: true, u3_astrolabe: true, u3_ascension: true,
};

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chromium/Chrome/Edge executable found. Set CHROME_PATH env var.');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      rel = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
      const fullPath = path.join(REPO_ROOT, rel);
      if (!fullPath.startsWith(REPO_ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of (this.listeners.get(msg.method) || [])) fn(msg.params);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'CDP eval error');
    }
    return res.result?.value;
  }
}

function buildU1Save() {
  const s = createInitialState();
  s.aether = 1e16;
  s.totalAetherRun = 1e16;
  s.totalAetherAll = 1e16;
  s.rift.zone = 25;
  s.rift.cell = 10;
  s.rift.maxZone = 30;
  s.rift.maxZoneRun = 30;
  s.rift.maxZoneAll = 30;
  s.rift.constructs = 0;
  s.milestones.riftUnlocked = true;
  s.milestones.gridUnlocked = true;
  s.milestones.collapseUnlocked = true;
  s.collapse.count = 4;
  s.collapse.shards = 5000;
  const gIds = Object.keys(GRID_NODES);
  s.grid.size = 4;
  s.grid.unlockedNodes = gIds.slice(0, 6);
  s.grid.cells = Array(16).fill(null);
  s.grid.cells[0] = gIds[0];
  s.grid.cells[1] = gIds[1];
  s.seenTutorials = ALL_TUTORIALS;
  return encodeSave(s);
}

function buildU2Save() {
  const s = createInitialState();
  s.rift.maxZone = 205;
  s.rift.maxZoneAll = 205;
  s.transcendence.count = 3;
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.aether = 1e40;
  s.u2.totalAetherRun = 1e40;
  s.u2.totalAetherAll = 1e40;
  s.u2.rift.zone = 125;
  s.u2.rift.cell = 25;
  s.u2.rift.maxZoneRun = 125;
  s.u2.rift.maxZoneAll = 125;
  s.u2.rift.constructs = 0;
  s.u2.autoEnabled.construct = false;
  s.u2.fracture.count = 4;
  s.u2.fracture.voidShards = 5000;
  const gIds = Object.keys(U2_GRID_NODES);
  s.u2.grid.size = 5;
  s.u2.grid.cells = Array(25).fill(null);
  s.u2.grid.cells[0] = gIds[0];
  s.u2.grid.cells[1] = gIds[1];
  s.seenTutorials = ALL_TUTORIALS;
  return encodeSave(s);
}

function buildU3Save() {
  const s = createInitialState();
  s.rift.maxZone = 205;
  s.rift.maxZoneAll = 205;
  s.transcendence.count = 3;
  s.transcendence.omegaCleared = true;
  enterUniverse2(s);
  s.u2.rift.zone = 201;
  s.u2.rift.maxZoneRun = 201;
  s.u2.rift.maxZoneAll = 201;
  s.u2.reckoning.count = 10;
  s.u2.reckoning.trueOmegaCleared = true;
  enterUniverse3(s);
  s.u3.aether = 1e24;
  s.u3.dust = 1e12;
  s.u3.rift.zone = 275;
  s.u3.rift.cell = 20;
  s.u3.rift.maxZoneRun = 275;
  s.u3.rift.maxZoneAll = 275;
  s.u3.rift.constructs = 0;
  if (s.u3.auto) s.u3.auto.autoConstruct = false;
  s.u3.ascension.count = 3;
  s.u3.ascension.echoes = 5e6;
  s.u3.ascension.totalEchoes = 5e6;
  s.u3.ascension.bankedEchoes = 250000;
  s.u3.perks.auto_forge = 1;
  for (const sbId of ['sb_025', 'sb_050', 'sb_075', 'sb_100', 'sb_125', 'sb_150', 'sb_175', 'sb_200', 'sb_225', 'sb_250', 'sb_275']) {
    s.u3.superBossesCleared[sbId] = true;
  }

  const gIds = Object.keys(U3_GRID_NODES);
  s.u3.grid.size = 5;
  s.u3.grid.cells = Array(25).fill(null);
  s.u3.grid.cells[0] = gIds[0];
  s.u3.grid.cells[1] = gIds[1];
  s.u3.grid.cells[6] = gIds[2];

  const cIds = Object.keys(U3_CONDUIT_TILES);
  s.u3.conduit.unlocked = true;
  s.u3.conduit.lumens = 1e9;
  s.u3.conduit.cells = Array(30).fill(null);
  s.u3.conduit.levels = Array(30).fill(0);
  s.u3.conduit.cells[0] = cIds[0];
  s.u3.conduit.levels[0] = 4;
  s.u3.conduit.cells[1] = cIds[1];
  s.u3.conduit.levels[1] = 2;
  s.u3.conduit.cells[7] = cIds[2];
  s.u3.conduit.levels[7] = 3;

  s.u3.astrolabe.unlocked = true;
  s.u3.astrolabe.harmonics = 1e6;

  s.seenTutorials = ALL_TUTORIALS;
  return encodeSave(s);
}

const CONTINUA = [
  {
    universe: 1,
    label: 'U1 (First Continuum)',
    buildSave: buildU1Save,
    placedGridIds: [Object.keys(GRID_NODES)[0], Object.keys(GRID_NODES)[1]],
    prestigeBtnId: 'btn-collapse',
    lootExpectRe: /Relic Shard/i,
    expectedTabs: 5,
    loadoutSaveSel: '[data-loadout-save="push"]',
    loadoutLoadSel: '[data-loadout-load="push"]',
    copyBpBtnId: 'btn-grid-copy-bp',
    pasteBpBtnId: 'btn-grid-paste-bp',
    bpPrefix: 'AFG1:',
    chalBtnSel: '#challenges-list [data-challenge]:not([disabled])',
  },
  {
    universe: 2,
    label: 'U2 (Shattered Continuum)',
    buildSave: buildU2Save,
    placedGridIds: [Object.keys(U2_GRID_NODES)[0], Object.keys(U2_GRID_NODES)[1]],
    prestigeBtnId: 'btn-u2-fracture',
    lootExpectRe: /Void Dust/i,
    expectedTabs: 5,
    loadoutSaveSel: '[data-loadout-save="push"]',
    loadoutLoadSel: '[data-loadout-load="push"]',
    copyBpBtnId: 'btn-grid-copy-bp',
    pasteBpBtnId: 'btn-grid-paste-bp',
    bpPrefix: 'AFG2:',
    chalBtnSel: '#u2-challenges-list [data-u2-challenge]:not([disabled])',
  },
  {
    universe: 3,
    label: 'U3 (The Sovereign Expanse)',
    buildSave: buildU3Save,
    placedGridIds: [Object.keys(U3_GRID_NODES)[0], Object.keys(U3_GRID_NODES)[1], Object.keys(U3_GRID_NODES)[2]],
    prestigeBtnId: 'btn-u3-ascend',
    lootExpectRe: /Echo/i,
    expectedTabs: 7,
    loadoutSaveSel: '[data-u3-loadout-save="push"]',
    loadoutLoadSel: '[data-u3-loadout-load="push"]',
    copyBpBtnId: 'btn-u3-grid-copy-bp',
    pasteBpBtnId: 'btn-u3-grid-paste-bp',
    bpPrefix: 'AFG3:',
    chalBtnSel: '#u3-trials-list [data-u3-trial]:not([disabled])',
  },
];

describe('Aetherforge Automated Browser UI & Cross-Continuum Parity Suite', { timeout: 120000 }, () => {
  let server;
  let baseUrl;
  let chrome;
  let userDataDir;
  let ws;
  let cdp;
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  async function loadSave(saveStr, pagePath = '/') {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 960,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        document.cookie.split(';').forEach((c) => {
          const n = c.split('=')[0].trim();
          if (n) document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        });
        localStorage.clear();
        ${saveStr ? `localStorage.setItem('aetherforge_save_v1', ${JSON.stringify(saveStr)});` : ''}
      `,
    });
    await cdp.send('Page.navigate', { url: `${baseUrl}${pagePath}` });
    await sleep(900);
    await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await cdp.eval(`
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
    `);
  }

  before(async () => {
    const started = await startStaticServer();
    server = started.server;
    baseUrl = started.baseUrl;

    const browserExe = findBrowserExecutable();
    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'af-ui-test-'));
    const debugPort = 9400 + Math.floor(Math.random() * 400);

    chrome = spawn(browserExe, [
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--window-size=1280,960',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ], { stdio: 'ignore' });

    let wsUrl = null;
    for (let i = 0; i < 60; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {}
      await sleep(150);
    }
    assert.ok(wsUrl, 'Failed to connect to headless browser CDP endpoint');

    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    cdp = new CDPClient(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        consoleErrors.push(p.args.map((a) => a.value || a.description).join(' '));
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
    });
    cdp.on('Network.responseReceived', (p) => {
      if (p.response.status >= 400 && !p.response.url.endsWith('/favicon.ico')) {
        httpErrors.push(`${p.response.status} ${p.response.url}`);
      }
    });
  });

  after(async () => {
    try { ws?.close(); } catch {}
    try { chrome?.kill(); } catch {}
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (userDataDir) {
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
  });

  it('1. Continuum Adapter Registry Contract: U1, U2, U3 implement all required methods and fail loud on unknown universe', () => {
    assert.ok(ADAPTER_REQUIRED_KEYS.length >= 30, `Expected >= 30 required adapter keys, got ${ADAPTER_REQUIRED_KEYS.length}`);
    for (const u of [1, 2, 3]) {
      const adapter = getContinuumAdapter({ universe: u });
      assert.ok(adapter, `Missing adapter for universe ${u}`);
      for (const key of ADAPTER_REQUIRED_KEYS) {
        assert.equal(typeof adapter[key], 'function', `CONTINUUM_ADAPTERS[${u}].${key} must be a function`);
      }
      assert.equal(CONTINUUM_ADAPTERS[u], adapter);
    }
    assert.throws(() => getContinuumAdapter({ universe: 99 }), /Unknown continuum|adapter/i);
  });

  it('2. Parameterized [U1, U2, U3] Shared UI Parity Contract: Forge, Rift, Auto-Nebula, Breakdown, Grid D&D, Hotkeys, Tooltips & Mobile', async () => {
    for (const ctx of CONTINUA) {
      await loadSave(ctx.buildSave());

      // A. Forge Parity + Hotkeys Parity + UI Health Sweep across all visible tabs
      const forgeAndHealth = await cdp.eval(`(() => {
        const closeModals = () => document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        const activeTab = () => document.querySelector('[data-tab].active')?.dataset?.tab;
        const hitKey = (key, code) => {
          closeModals();
          window.dispatchEvent(new KeyboardEvent('keydown', { key, code: code || key, bubbles: true, cancelable: true }));
        };

        document.querySelector('[data-tab="forge"]')?.click();
        const milestoneBars = document.querySelectorAll('#tiers-list .tier-milestone-bar .tier-milestone-fill').length;
        const tierProds = document.querySelectorAll('#tiers-list .tier-prod').length;
        const hasBuyModeActive = Boolean(document.querySelector('#buy-mode-group .chip.active, #buy-mode-group .active'));
        const hasBuyAllBtn = Boolean(document.getElementById('btn-buy-all'));

        // Switch buy modes (x1 -> x10 -> Max) & click individual Forge Tier 0 buy button
        const buyModeBtns = Array.from(document.querySelectorAll('#buy-mode-group [data-buy-mode], #buy-mode-group button'));
        const buyModesSwitched = [];
        for (const bm of buyModeBtns) {
          bm.click();
          if (bm.classList.contains('active')) buyModesSwitched.push(bm.textContent.trim());
        }
        const tier0Btn = document.querySelector('#tiers-list [data-tier-buy="0"]');
        const tier0Row = tier0Btn?.closest('.tier-row');
        const tier0Before = tier0Row?.textContent || '';
        const tier0Enabled = Boolean(tier0Btn && !tier0Btn.disabled);
        if (tier0Enabled) tier0Btn.click();
        const tier0After = tier0Row?.textContent || '';

        const visibleTabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')].map((t) => t.dataset.tab);
        const visitedTabs = [];
        for (let i = 1; i <= visibleTabs.length; i++) {
          hitKey(String(i), 'Digit' + i);
          visitedTabs.push(activeTab());
        }
        hitKey('1', 'Digit1');
        hitKey(' ', 'Space');
        hitKey('o', 'KeyO');
        hitKey('m', 'KeyM');

        const unstyledButtons = [];
        const badTooltips = [];
        for (const tab of visibleTabs) {
          document.querySelector('[data-tab="' + tab + '"]')?.click();
          closeModals();
          for (const btn of document.querySelectorAll('button')) {
            const r = btn.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            const bg = getComputedStyle(btn).backgroundColor;
            if (bg === 'rgb(255, 255, 255)' || bg === 'rgb(239, 239, 239)') {
              unstyledButtons.push(tab + ':' + (btn.id || btn.className || btn.textContent.trim().slice(0, 20)));
            }
          }
          for (const el of document.querySelectorAll('[data-tip-title], [data-tip-body], [data-tip-meta]')) {
            const text = [el.dataset.tipTitle, el.dataset.tipBody, el.dataset.tipMeta].filter(Boolean).join(' ');
            if (/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]|\\bU[123]\\b/.test(text)) {
              badTooltips.push(tab + ':' + text.slice(0, 80));
            }
          }
        }
        return {
          milestoneBars,
          tierProds,
          hasBuyModeActive,
          hasBuyAllBtn,
          buyModesCount: buyModesSwitched.length,
          tier0BoughtChanged: !tier0Enabled || tier0Before !== tier0After,
          visibleTabs,
          visitedTabs,
          unstyledButtons,
          badTooltips,
        };
      })()`);

      assert.ok(forgeAndHealth.milestoneBars >= 1, `${ctx.label}: missing Forge milestone progress bars`);
      assert.ok(forgeAndHealth.tierProds >= 1, `${ctx.label}: missing Forge .tier-prod output spans`);
      assert.equal(forgeAndHealth.hasBuyModeActive, true, `${ctx.label}: missing active buy-mode chip`);
      assert.equal(forgeAndHealth.hasBuyAllBtn, true, `${ctx.label}: missing #btn-buy-all`);
      assert.ok(forgeAndHealth.buyModesCount >= 3, `${ctx.label}: expected >= 3 buy modes switched, got ${forgeAndHealth.buyModesCount}`);
      assert.equal(forgeAndHealth.tier0BoughtChanged, true, `${ctx.label}: clicking [data-tier-buy="0"] did not update tier row`);
      assert.equal(forgeAndHealth.visibleTabs.length, ctx.expectedTabs, `${ctx.label}: expected ${ctx.expectedTabs} visible tabs, got ${forgeAndHealth.visibleTabs.join(',')}`);
      assert.deepEqual(forgeAndHealth.visitedTabs, forgeAndHealth.visibleTabs, `${ctx.label}: digit hotkeys did not visit every visible tab`);
      assert.equal(forgeAndHealth.unstyledButtons.length, 0, `${ctx.label}: unstyled white buttons: ${forgeAndHealth.unstyledButtons.join(', ')}`);
      assert.equal(forgeAndHealth.badTooltips.length, 0, `${ctx.label}: bad tooltips: ${forgeAndHealth.badTooltips.join(', ')}`);

      // B. Grid Drag-and-Drop & Swap Parity
      const gridRes = await cdp.eval(`(() => {
        document.querySelector('[data-tab="grid"]')?.click();
        const grid = document.getElementById('resonance-grid');
        const gridWrap = grid?.closest('.resonance-grid-wrap');
        const palette = document.getElementById('node-palette');
        const getCell = (idx) => grid.querySelector('[data-cell="' + idx + '"]');
        const cellLabel = (el) => (el?.querySelector('.grid-cell-name')?.textContent?.trim() || '') + '|' + (el?.querySelector('.grid-cell-symbol')?.textContent?.trim() || '');
        const isFilled = (el) => Boolean(el?.draggable) && el.classList.contains('filled');

        const dim = Math.round(Math.sqrt(grid.querySelectorAll('[data-cell]').length));
        const wrapHasDimClass = Boolean(gridWrap && gridWrap.classList.contains('dim-' + dim));
        const powerSpanCount = grid.querySelectorAll('.grid-cell .grid-cell-power').length;
        const heatSpanCount = grid.querySelectorAll('.grid-cell .grid-cell-heat').length;
        const summaryStatBoxCount = document.querySelectorAll('#grid-summary .stat-box').length;
        const c0 = getCell(0), c1 = getCell(1), c2 = getCell(2);
        const c0Before = cellLabel(c0);
        const c1Before = cellLabel(c1);
        const c0HeatText = c0?.querySelector('.grid-cell-heat')?.textContent?.trim() ?? '';
        const c2HeatText = c2?.querySelector('.grid-cell-heat')?.textContent?.trim() ?? '';
        const flags = {
          c0Draggable: c0?.draggable,
          c1Draggable: c1?.draggable,
          c2Draggable: c2?.draggable,
          c0FilledClass: Boolean(c0?.classList.contains('filled')),
          wrapHasDimClass,
          powerSpanCount,
          heatSpanCount,
          c0HeatText,
          c2HeatText,
          summaryStatBoxCount,
          dim,
          hasClearBtn: Boolean(document.getElementById('btn-grid-clear')),
        };

        const alreadyPlaced = new Set(${JSON.stringify(ctx.placedGridIds)});
        const palItems = Array.from(palette.querySelectorAll('[data-node-id]'));
        const visibleLockedCount = palItems.filter((el) => el.classList.contains('locked') && !el.classList.contains('hidden')).length;
        const unlockedPal = palItems.find((el) => !el.disabled && !el.classList.contains('locked') && !alreadyPlaced.has(el.dataset.nodeId));
        flags.unlockedPalDraggable = unlockedPal?.draggable;
        flags.visibleLockedCount = visibleLockedCount;

        function simDragDrop(fromEl, toEl) {
          const dt = new DataTransfer();
          fromEl.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
          toEl.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
          toEl.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
          fromEl.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
        }

        simDragDrop(getCell(0), getCell(1));
        const c0AfterSwap = cellLabel(getCell(0));
        const c1AfterSwap = cellLabel(getCell(1));

        simDragDrop(getCell(1), getCell(2));
        const c1AfterMoveFilled = isFilled(getCell(1));
        const c2AfterMove = cellLabel(getCell(2));

        simDragDrop(unlockedPal, getCell(3));
        const c3AfterPalFilled = isFilled(getCell(3));

        getCell(3).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
        const c3AfterClearFilled = isFilled(getCell(3));

        // Loadout save -> Clear Grid (disabled when empty) -> Loadout load restores -> Copy Blueprint (AFG1/2/3)
        let copiedBp = '';
        try {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async (t) => { copiedBp = t; } },
          });
        } catch {}
        document.querySelector(${JSON.stringify(ctx.loadoutSaveSel)})?.click();
        const clearBtn = document.getElementById('btn-grid-clear');
        clearBtn?.click();
        const clearDisabledWhenEmpty = Boolean(clearBtn?.disabled);
        const filledAfterClear = Array.from(grid.querySelectorAll('[data-cell]')).filter(isFilled).length;
        document.querySelector(${JSON.stringify(ctx.loadoutLoadSel)})?.click();
        const filledAfterLoad = Array.from(grid.querySelectorAll('[data-cell]')).filter(isFilled).length;
        document.getElementById(${JSON.stringify(ctx.copyBpBtnId)})?.click();
        const bpInputVal = document.getElementById('bp-code-input')?.value || copiedBp;
        const expectedLabelsBeforePaste = Array.from(grid.querySelectorAll('[data-cell]')).map(cellLabel);

        // Clear Grid, then Paste Blueprint via #blueprint-modal -> Apply and verify exact nodes land on #resonance-grid
        clearBtn?.click();
        const filledBeforePaste = Array.from(grid.querySelectorAll('[data-cell]')).filter(isFilled).length;
        document.getElementById(${JSON.stringify(ctx.pasteBpBtnId)})?.click();
        const bpModal = document.getElementById('blueprint-modal');
        const bpModalOpened = Boolean(bpModal && !bpModal.classList.contains('hidden'));
        const bpTextarea = document.getElementById('blueprint-textarea');
        if (bpTextarea) bpTextarea.value = bpInputVal;
        document.getElementById('btn-apply-blueprint')?.click();
        const bpModalClosed = Boolean(bpModal && bpModal.classList.contains('hidden'));
        const labelsAfterPaste = Array.from(grid.querySelectorAll('[data-cell]')).map(cellLabel);
        const pasteMatchedExact =
          filledBeforePaste === 0 &&
          expectedLabelsBeforePaste.length === labelsAfterPaste.length &&
          expectedLabelsBeforePaste.every((v, idx) => v === labelsAfterPaste[idx]);

        const hasSynergySvg = Boolean(document.getElementById('grid-synergy-svg'));

        return {
          flags,
          swapOk: c0AfterSwap === c1Before && c1AfterSwap === c0Before && c0Before !== c1Before,
          moveOk: !c1AfterMoveFilled && c2AfterMove === c1AfterSwap,
          palOk: c3AfterPalFilled,
          clearOk: !c3AfterClearFilled,
          clearDisabledWhenEmpty,
          filledAfterClear,
          filledAfterLoad,
          copiedBp: bpInputVal,
          bpModalOpened,
          bpModalClosed,
          pasteMatchedExact,
          hasSynergySvg,
        };
      })()`);

      assert.equal(gridRes.flags.c0Draggable, true, `${ctx.label}: occupied cell 0 must be draggable`);
      assert.equal(gridRes.flags.c1Draggable, true, `${ctx.label}: occupied cell 1 must be draggable`);
      assert.equal(gridRes.flags.c2Draggable, false, `${ctx.label}: empty cell 2 must not be draggable`);
      assert.equal(gridRes.flags.c0FilledClass, true, `${ctx.label}: occupied cell 0 must use unified .grid-cell.filled class`);
      assert.equal(gridRes.flags.wrapHasDimClass, true, `${ctx.label}: .resonance-grid-wrap missing .dim-${gridRes.flags.dim} class`);
      assert.equal(gridRes.flags.powerSpanCount, gridRes.flags.dim * gridRes.flags.dim, `${ctx.label}: expected ${gridRes.flags.dim * gridRes.flags.dim} .grid-cell-power spans, got ${gridRes.flags.powerSpanCount}`);
      assert.equal(gridRes.flags.heatSpanCount, gridRes.flags.dim * gridRes.flags.dim, `${ctx.label}: expected ${gridRes.flags.dim * gridRes.flags.dim} .grid-cell-heat spans, got ${gridRes.flags.heatSpanCount}`);
      assert.match(gridRes.flags.c0HeatText, /^[+-]?\d+$/, `${ctx.label}: placed cell 0 .grid-cell-heat should show signed heat, got "${gridRes.flags.c0HeatText}"`);
      assert.equal(gridRes.flags.c2HeatText, '', `${ctx.label}: empty cell 2 .grid-cell-heat should be empty, got "${gridRes.flags.c2HeatText}"`);
      assert.ok(gridRes.flags.summaryStatBoxCount >= 4, `${ctx.label}: expected >= 4 unified #grid-summary .stat-box cards, got ${gridRes.flags.summaryStatBoxCount}`);
      assert.equal(gridRes.flags.unlockedPalDraggable, true, `${ctx.label}: unlocked palette item must be draggable`);
      assert.ok(gridRes.flags.visibleLockedCount <= 2, `${ctx.label}: expected <= 2 visible locked Grid nodes, got ${gridRes.flags.visibleLockedCount}`);
      assert.equal(gridRes.flags.hasClearBtn, true, `${ctx.label}: missing #btn-grid-clear`);
      assert.equal(gridRes.swapOk, true, `${ctx.label}: cell<->cell drag swap failed`);
      assert.equal(gridRes.moveOk, true, `${ctx.label}: cell->empty drag move failed`);
      assert.equal(gridRes.palOk, true, `${ctx.label}: palette->cell drag drop failed`);
      assert.equal(gridRes.clearOk, true, `${ctx.label}: right-click clear failed`);
      assert.equal(gridRes.filledAfterClear, 0, `${ctx.label}: Clear Grid did not empty all cells`);
      assert.equal(gridRes.clearDisabledWhenEmpty, true, `${ctx.label}: #btn-grid-clear should be disabled when empty`);
      assert.ok(gridRes.filledAfterLoad >= 2, `${ctx.label}: Loadout Load did not restore saved circuit (filled=${gridRes.filledAfterLoad})`);
      assert.equal(gridRes.hasSynergySvg, true, `${ctx.label}: missing #grid-synergy-svg`);
      assert.ok(gridRes.copiedBp.startsWith(ctx.bpPrefix), `${ctx.label}: Copy Blueprint did not produce ${ctx.bpPrefix} (got "${gridRes.copiedBp.slice(0, 20)}")`);
      assert.equal(gridRes.bpModalOpened, true, `${ctx.label}: #blueprint-modal did not open`);
      assert.equal(gridRes.bpModalClosed, true, `${ctx.label}: #btn-apply-blueprint did not close modal`);
      assert.equal(gridRes.pasteMatchedExact, true, `${ctx.label}: Blueprint Paste did not restore exact expected nodes on #resonance-grid`);

      // C. Rift Deploy Construct + Auto-Nebula + Combat Breakdown Modal + Mobile 480x800 Overflow Parity
      await cdp.eval(`document.querySelector('[data-tab="rift"]')?.click();`);
      await sleep(120);
      const nebRes = await cdp.eval(`(() => {
        const buildBtn = document.getElementById('btn-build-construct');
        const hasBuildBtn = Boolean(buildBtn && !buildBtn.classList.contains('hidden'));
        const row = document.getElementById('auto-nebula-row');
        const inp = document.getElementById('input-auto-nebula');
        const setBtn = document.getElementById('btn-auto-nebula-set');
        const clrBtn = document.getElementById('btn-auto-nebula-clear');
        const visible = Boolean(row && !row.classList.contains('hidden'));
        inp.value = '20';
        setBtn.click();
        const enabledAfterSet = !clrBtn.disabled;
        clrBtn.click();
        const disabledAfterClear = clrBtn.disabled;

        // Stance & Sector click-paths
        const stanceBtns = Array.from(document.querySelectorAll('#stance-grid [data-stance]'));
        const stancesActivated = [];
        for (const sb of stanceBtns) {
          sb.click();
          if (sb.classList.contains('active')) stancesActivated.push(sb.dataset.stance);
        }
        const nebulaBtn = document.querySelector('#sector-grid [data-sector="nebula"]');
        const coreBtn = document.querySelector('#sector-grid [data-sector="core"]');
        nebulaBtn?.click();
        const nebulaActive = Boolean(nebulaBtn?.classList.contains('active'));
        coreBtn?.click();
        const coreActive = Boolean(coreBtn?.classList.contains('active'));

        return {
          hasBuildBtn,
          visible,
          enabledAfterSet,
          disabledAfterClear,
          stanceCount: stanceBtns.length,
          stancesActivated: stancesActivated.length,
          nebulaActive,
          coreActive,
        };
      })()`);
      assert.equal(nebRes.hasBuildBtn, true, `${ctx.label}: missing #btn-build-construct`);
      assert.equal(nebRes.visible, true, `${ctx.label}: missing #auto-nebula-row`);
      assert.equal(nebRes.enabledAfterSet, true, `${ctx.label}: Auto-Nebula Set did not activate Clear`);
      assert.equal(nebRes.disabledAfterClear, true, `${ctx.label}: Auto-Nebula Clear did not disable Clear`);
      assert.ok(nebRes.stanceCount >= 3 && nebRes.stancesActivated === nebRes.stanceCount, `${ctx.label}: Stance buttons failed to activate (${nebRes.stancesActivated}/${nebRes.stanceCount})`);
      assert.equal(nebRes.nebulaActive, true, `${ctx.label}: Sector click -> nebula did not activate`);
      assert.equal(nebRes.coreActive, true, `${ctx.label}: Sector click -> core did not activate`);

      await cdp.eval(`document.getElementById('rift-enemy-card')?.click();`);
      await sleep(120);
      const cbInfo = await cdp.eval(`({
        open: !document.getElementById('combat-breakdown-modal')?.classList.contains('hidden'),
        rows: document.querySelectorAll('#combat-breakdown-modal .breakdown-row').length,
        lootText: document.getElementById('cb-loot-rows')?.innerText?.trim() || '',
        fullText: document.getElementById('combat-breakdown-modal')?.innerText?.trim() || '',
      })`);
      assert.equal(cbInfo.open, true, `${ctx.label}: Combat Breakdown modal did not open`);
      assert.ok(cbInfo.rows >= 3, `${ctx.label}: expected >= 3 breakdown rows, got ${cbInfo.rows}`);
      assert.match(cbInfo.lootText, ctx.lootExpectRe, `${ctx.label}: missing expected drop text`);
      assert.equal(/\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]/.test(cbInfo.fullText), false, `${ctx.label}: invalid text in Breakdown modal`);

      // Mobile 480x800 check (modal + every visible tab)
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 480,
        height: 800,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await sleep(120);
      const mobRes = await cdp.eval(`(() => {
        const modalOv = document.documentElement.scrollWidth > window.innerWidth + 2 ? ('modal:' + document.documentElement.scrollWidth + '/' + window.innerWidth) : null;
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        const tabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')].map((t) => t.dataset.tab);
        const tabOvs = [];
        for (const tab of tabs) {
          document.querySelector('[data-tab="' + tab + '"]')?.click();
          const sw = document.documentElement.scrollWidth;
          const iw = window.innerWidth;
          if (sw > iw + 2) tabOvs.push(tab + ':' + sw + '/' + iw);
        }
        return { modalOv, tabOvs };
      })()`);
      assert.equal(mobRes.modalOv, null, `${ctx.label}: mobile 480x800 Combat Breakdown overflow (${mobRes.modalOv})`);
      assert.equal(mobRes.tabOvs.length, 0, `${ctx.label}: mobile 480x800 tab overflow (${mobRes.tabOvs.join(', ')})`);

      // D. Prestige Confirmation Modal Parity (Cancel preserves state, Confirm resets to Zone 1)
      const prRes = await cdp.eval(`(() => {
        document.querySelector('[data-tab="prestige"]')?.click();
        const trigger = document.getElementById(${JSON.stringify(ctx.prestigeBtnId)});
        const modal = document.getElementById('prestige-confirm-modal');
        const btnCancel = document.getElementById('btn-cancel-pr-confirm');
        const btnOk = document.getElementById('btn-ok-pr-confirm');
        const zoneBefore = document.getElementById('hdr-zone')?.textContent?.trim() || '';

        trigger.click();
        const openedFirst = !modal.classList.contains('hidden');
        btnCancel.click();
        const closedAfterCancel = modal.classList.contains('hidden');
        const zoneAfterCancel = document.getElementById('hdr-zone')?.textContent?.trim() || '';

        trigger.click();
        const openedSecond = !modal.classList.contains('hidden');
        btnOk.click();
        const closedAfterConfirm = modal.classList.contains('hidden');
        const zoneAfterConfirm = document.getElementById('hdr-zone')?.textContent?.trim() || '';

        return {
          openedFirst,
          closedAfterCancel,
          cancelPreserved: zoneAfterCancel === zoneBefore,
          openedSecond,
          closedAfterConfirm,
          confirmResetZone: zoneAfterConfirm !== zoneBefore && /\\b1\\b/.test(zoneAfterConfirm),
          zoneBefore,
          zoneAfterConfirm,
        };
      })()`);
      assert.equal(prRes.openedFirst, true, `${ctx.label}: prestige confirm modal did not open`);
      assert.equal(prRes.closedAfterCancel, true, `${ctx.label}: Cancel did not close prestige modal`);
      assert.equal(prRes.cancelPreserved, true, `${ctx.label}: Cancel altered zone`);
      assert.equal(prRes.openedSecond, true, `${ctx.label}: prestige modal failed to reopen`);
      assert.equal(prRes.closedAfterConfirm, true, `${ctx.label}: Confirm did not close prestige modal`);
      assert.equal(prRes.confirmResetZone, true, `${ctx.label}: Confirm did not reset to Zone 1 (${prRes.zoneBefore} -> ${prRes.zoneAfterConfirm})`);

      // E. Challenge / Trial Confirmation Modal + Abandon Parity
      const chalRes = await cdp.eval(`(() => {
        document.querySelector('[data-tab="prestige"]')?.click();
        const startBtn = document.querySelector(${JSON.stringify(ctx.chalBtnSel)});
        const modal = document.getElementById('challenge-confirm-modal');
        const okBtn = document.getElementById('btn-ok-chal-confirm');
        if (!startBtn) return { foundBtn: false };
        startBtn.click();
        const opened = !modal.classList.contains('hidden');
        okBtn.click();
        const closed = modal.classList.contains('hidden');
        const banner = document.getElementById('challenge-banner');
        const bannerVisible = Boolean(banner && !banner.classList.contains('hidden'));
        const abandonBtn = document.getElementById('btn-abandon-challenge');
        abandonBtn?.click();
        const bannerHiddenAfterAbandon = Boolean(banner && banner.classList.contains('hidden'));
        return { foundBtn: true, opened, closed, bannerVisible, bannerHiddenAfterAbandon };
      })()`);
      assert.equal(chalRes.foundBtn, true, `${ctx.label}: no enabled Challenge/Trial button found (${ctx.chalBtnSel})`);
      assert.equal(chalRes.opened, true, `${ctx.label}: #challenge-confirm-modal did not open`);
      assert.equal(chalRes.closed, true, `${ctx.label}: #btn-ok-chal-confirm did not close modal`);
      assert.equal(chalRes.bannerVisible, true, `${ctx.label}: active Challenge/Trial banner did not appear after confirm`);
      assert.equal(chalRes.bannerHiddenAfterAbandon, true, `${ctx.label}: #btn-abandon-challenge did not clear active Challenge/Trial`);

      // F. Stats Analytics Graph Metric & X-Axis Toggle Clicks (exercises renderStatsAnalytics directly)
      const statsRes = await cdp.eval(`(() => {
        document.querySelector('[data-tab="stats"]')?.click();
        const metricBtns = Array.from(document.querySelectorAll('#stats-metric-group button:not(.hidden)'));
        const xaxisBtns = Array.from(document.querySelectorAll('#stats-xaxis-group button:not(.hidden)'));
        let metricClicks = 0;
        for (const mb of metricBtns) {
          mb.click();
          if (mb.classList.contains('active')) metricClicks++;
        }
        let xaxisClicks = 0;
        for (const xb of xaxisBtns) {
          xb.click();
          if (xb.classList.contains('active')) xaxisClicks++;
        }
        const svg = document.getElementById('stats-graph-svg');
        const svgValid = Boolean(svg && svg.getAttribute('viewBox') && svg.innerHTML.trim().length > 0);
        return { metricTotal: metricBtns.length, metricClicks, xaxisTotal: xaxisBtns.length, xaxisClicks, svgValid };
      })()`);
      assert.ok(statsRes.metricTotal >= 2 && statsRes.metricClicks >= 2, `${ctx.label}: Stats metric toggles failed (${statsRes.metricClicks}/${statsRes.metricTotal})`);
      assert.ok(statsRes.xaxisTotal >= 2 && statsRes.xaxisClicks >= 2, `${ctx.label}: Stats X-axis toggles failed (${statsRes.xaxisClicks}/${statsRes.xaxisTotal})`);
      assert.equal(statsRes.svgValid, true, `${ctx.label}: #stats-graph-svg invalid after metric/X-axis toggles`);
    }
  });

  it('3. Harmonic Prism Conduit Drag-and-Drop & Swap preserves tile levels and renders SVG flow', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      document.querySelector('[data-tab="conduit"]')?.click();
      const grid = document.getElementById('u3-conduit-grid');
      const palette = document.getElementById('u3-conduit-palette');
      const getCell = (idx) => grid.querySelector('[data-conduit-cell="' + idx + '"]');
      const readCell = (el) => ({
        name: el?.querySelector('.u3-conduit-name')?.textContent?.trim() || '',
        lv: el?.querySelector('.u3-conduit-lv')?.textContent?.trim() || '',
        draggable: Boolean(el?.draggable),
      });

      const c0Before = readCell(getCell(0));
      const c1Before = readCell(getCell(1));
      const c2Before = readCell(getCell(2));
      const palItem = palette.querySelector('[data-conduit-tile]:not([disabled])');

      function simDragDrop(fromEl, toEl) {
        const dt = new DataTransfer();
        fromEl.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
        toEl.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        toEl.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
        fromEl.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
      }

      simDragDrop(getCell(0), getCell(1));
      const c0Swap = readCell(getCell(0));
      const c1Swap = readCell(getCell(1));

      simDragDrop(getCell(1), getCell(2));
      const c1Move = readCell(getCell(1));
      const c2Move = readCell(getCell(2));

      simDragDrop(palItem, getCell(3));
      const c3Pal = readCell(getCell(3));

      getCell(3).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
      const c3Clear = readCell(getCell(3));

      const svgCount = document.querySelectorAll('#u3-conduit-flow-svg path, #u3-conduit-flow-svg line, #u3-conduit-flow-svg polyline, #u3-conduit-flow-svg circle').length;

      // Select placed cell 2 (Extractor Lv.4) and verify #btn-u3-conduit-upgrade hover tooltip shows exact +Lumens/hr gain
      const upBtn = document.getElementById('btn-u3-conduit-upgrade');
      const tipUnselected = [upBtn?.dataset?.tipTitle, upBtn?.dataset?.tipBody].filter(Boolean).join(' ');
      getCell(2).click();
      const tipTitle = upBtn?.dataset?.tipTitle || '';
      const tipBody = upBtn?.dataset?.tipBody || '';
      const tipFormula = upBtn?.dataset?.tipFormula || upBtn?.dataset?.tipMeta || '';

      return {
        flagsOk: c0Before.draggable && c1Before.draggable && !c2Before.draggable && Boolean(palItem?.draggable),
        swapOk: c0Swap.name === c1Before.name && c0Swap.lv === 'Lv.2' && c1Swap.name === c0Before.name && c1Swap.lv === 'Lv.4',
        moveOk: !c1Move.draggable && c2Move.draggable && c2Move.name === c1Swap.name && c2Move.lv === 'Lv.4',
        palOk: c3Pal.draggable && c3Pal.name.length > 0,
        clearOk: !c3Clear.draggable && c3Clear.name === '',
        svgCount,
        tipUnselected,
        tipTitle,
        tipBody,
        tipFormula,
      };
    })()`);

    assert.equal(res.flagsOk, true, 'Conduit draggable flags mismatch');
    assert.equal(res.swapOk, true, 'Conduit cell<->cell swap did not preserve tile type & level');
    assert.equal(res.moveOk, true, 'Conduit cell->empty move did not preserve tile type & level');
    assert.equal(res.palOk, true, 'Conduit palette->cell drag drop failed');
    assert.equal(res.clearOk, true, 'Conduit right-click clear failed');
    assert.ok(res.svgCount > 0, `Expected non-empty #u3-conduit-flow-svg, got ${res.svgCount} primitives`);
    assert.match(res.tipUnselected, /Select a placed Conduit tile/i, `Unexpected unselected upgrade tooltip: "${res.tipUnselected}"`);
    assert.match(res.tipTitle, /Lv\.4\s*→\s*Lv\.5/, `Expected Lv.4 -> Lv.5 in upgrade tooltip title, got "${res.tipTitle}"`);
    assert.match(res.tipBody, /Base Output:.*→/i, `Expected tile-level scaling (Base Output: Now -> Next) in upgrade tooltip body, got "${res.tipBody}"`);
    assert.match(res.tipBody, /Chamber Output:.*\/hr\s*→.*\/hr\s*\(\+.*\/hr,\s*\+.*%\)/, `Expected exact +Lumens/hr gain preview in upgrade tooltip body, got "${res.tipBody}"`);
    assert.match(res.tipFormula, /Cost:.*Lumens/i, `Expected Cost in Lumens in upgrade tooltip formula, got "${res.tipFormula}"`);
  });

  it('4. Stellar Astrolabe Interactive Controls (Body/Gear/Slot, Unique Body disabling, SVG clockwork)', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      document.querySelector('[data-tab="astrolabe"]')?.click();
      const svgCount = document.querySelectorAll('#u3-astrolabe-svg circle, #u3-astrolabe-svg line, #u3-astrolabe-svg text').length;

      const body0 = document.querySelector('[data-ast-ring-body="0"]');
      const body1 = document.querySelector('[data-ast-ring-body="1"]');
      const gear0 = document.querySelector('[data-ast-ring-gear="0"]');
      const plus0 = document.querySelector('[data-ast-slot-delta="1"][data-ast-ring="0"]');
      const slotVal0 = plus0?.closest('.u3-ring-slot-ctrl')?.querySelector('.ast-slot-val');

      const targetBody = Array.from(body0.options).find((o) => o.value && !o.disabled && o.value !== body1.value)?.value;
      body0.value = targetBody;
      body0.dispatchEvent(new Event('change', { bubbles: true }));

      const ring1Opt = Array.from(body1.options).find((o) => o.value === targetBody);
      const uniqueDisabled = Boolean(ring1Opt?.disabled);

      const newGear = Array.from(gear0.options).find((o) => o.value !== gear0.value)?.value;
      gear0.value = newGear;
      gear0.dispatchEvent(new Event('change', { bubbles: true }));
      const gearUpdated = gear0.value === newGear;

      const slotBefore = slotVal0?.textContent?.trim();
      plus0.click();
      const slotAfter = slotVal0?.textContent?.trim();

      return {
        svgCount,
        targetBody,
        uniqueDisabled,
        gearUpdated,
        slotChanged: slotBefore !== slotAfter,
      };
    })()`);

    assert.ok(res.svgCount >= 12, `Expected Stellar Astrolabe SVG clockwork primitives, got ${res.svgCount}`);
    assert.equal(res.uniqueDisabled, true, `Expected body ${res.targetBody} to be disabled on Ring 2`);
    assert.equal(res.gearUpdated, true, 'Expected gear select change to persist');
    assert.equal(res.slotChanged, true, 'Expected slot + stepper to advance ring slot');
  });

  it('5. Sovereign Expanse Unique Controls (Auto-Deploy, Armaments Buy All Max, Aegis Formula, Chassis Aether, Conduit Lumens, Grid <= 2 Locked)', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      document.querySelector('[data-tab="forge"]')?.click();
      const autoForgeBtn = document.querySelector('[data-u3-auto-strip="autoForge"]:not(.hidden)');
      const autoDeployBtn = document.querySelector('[data-u3-auto-strip="autoDeploy"]:not(.hidden)');
      const deployBefore = autoDeployBtn?.classList.contains('on');
      autoDeployBtn?.click();
      const deployAfter = autoDeployBtn?.classList.contains('on');

      document.querySelector('[data-tab="rift"]')?.click();
      const armBuyAll = document.getElementById('btn-u3-arm-buy-all');
      const armBuyAllVisible = Boolean(armBuyAll && !armBuyAll.classList.contains('hidden'));
      const armBuyAllEnabledBefore = Boolean(armBuyAll && !armBuyAll.disabled);
      if (armBuyAllEnabledBefore) armBuyAll.click();

      // Chassis upgrade button explicitly mentions Aether
      const chassisBtnText = document.getElementById('btn-u3-upgrade-chassis')?.textContent?.trim() || '';

      // Expedition Panel Sovereign Warden Discipline switcher (3 disciplines, clickable, updates active)
      const wardenSec = document.getElementById('u3-expedition-warden-section');
      const wardenSecVisible = Boolean(wardenSec && !wardenSec.classList.contains('hidden'));
      const wardenBtns = Array.from(document.querySelectorAll('#u3-expedition-warden-grid [data-u3-discipline], #u3-expedition-warden-grid button'));
      let wardenActivated = 0;
      for (const wb of wardenBtns) {
        wb.click();
        if (wb.classList.contains('active')) wardenActivated++;
      }

      // Sovereign Aegis hover tooltip includes diminishing-returns formula
      const aegisRow = document.querySelector('[data-u3-arm="aegis"]')?.closest('[data-tip-meta], .upgrade-row');
      const aegisTipText = [aegisRow?.dataset?.tipTitle, aegisRow?.dataset?.tipBody, aegisRow?.dataset?.tipMeta].filter(Boolean).join(' ');

      // Conduit Harmonic Core buy buttons explicitly mention Lumens
      document.querySelector('[data-tab="conduit"]')?.click();
      const coreBtnTexts = Array.from(document.querySelectorAll('#u3-conduit-cores-list button[data-u3-conduit-core]')).map((b) => b.textContent.trim());
      const coresMentionLumens = coreBtnTexts.length > 0 && coreBtnTexts.every((t) => /Lumens|MAXED/i.test(t));

      document.querySelector('[data-tab="prestige"]')?.click();
      const subtabsHidden = document.getElementById('prestige-subtabs')?.classList.contains('hidden');
      const wb1Row = document.querySelector('[data-u3-perk="wall_breaker_1"]')?.closest('[data-tip-formula], .upgrade-row');
      const wb1Formula = wb1Row?.dataset?.tipFormula || '';
      const scalingPerkRows = Array.from(document.querySelectorAll('#u3-perks-list .upgrade-row:not(.hidden)')).filter((r) => r.querySelector('[data-u3-perk-max]'));
      const missingFormulaPerks = scalingPerkRows
        .filter((r) => {
          const f = r.dataset?.tipFormula || '';
          return !f.includes('→') || /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(f);
        })
        .map((r) => r.querySelector('[data-u3-perk]')?.dataset?.u3Perk || 'unknown');

      return {
        hasAutoForge: Boolean(autoForgeBtn),
        hasAutoDeploy: Boolean(autoDeployBtn),
        deployToggled: deployBefore !== deployAfter,
        armBuyAllVisible,
        armBuyAllEnabledBefore,
        chassisBtnText,
        wardenSecVisible,
        wardenCount: wardenBtns.length,
        wardenActivated,
        aegisTipText,
        coresMentionLumens,
        subtabsHidden,
        wb1Formula,
        scalingPerkCount: scalingPerkRows.length,
        missingFormulaPerks,
      };
    })()`);

    assert.equal(res.hasAutoForge, true, 'Missing Auto-Forge toggle in U3 auto-strip');
    assert.equal(res.hasAutoDeploy, true, 'Missing independent Auto-Deploy toggle in U3 auto-strip');
    assert.equal(res.deployToggled, true, 'Clicking Auto-Deploy pill did not toggle state');
    assert.equal(res.armBuyAllVisible, true, 'Missing #btn-u3-arm-buy-all in Sovereign Rift');
    assert.equal(res.armBuyAllEnabledBefore, true, 'Expected #btn-u3-arm-buy-all to be enabled with 1e12 Dust');
    assert.match(res.chassisBtnText, /Aether/i, `Expected Chassis button to explicitly state Aether, got "${res.chassisBtnText}"`);
    assert.equal(res.wardenSecVisible, true, 'Missing #u3-expedition-warden-section in Sovereign Rift');
    assert.equal(res.wardenCount, 3, `Expected 3 Sovereign Warden Discipline buttons in Expedition panel, got ${res.wardenCount}`);
    assert.equal(res.wardenActivated, 3, `Expected all 3 Warden Discipline buttons to activate on click, got ${res.wardenActivated}`);
    assert.match(res.aegisTipText, /lv\s*\/\s*\(lv\s*\+\s*25\)|45%/i, `Expected Sovereign Aegis hover tooltip formula, got "${res.aegisTipText}"`);
    assert.equal(res.coresMentionLumens, true, 'Expected Conduit Harmonic Core buttons to explicitly state Lumens');
    assert.equal(res.subtabsHidden, true, 'Expected redundant #prestige-subtabs to be hidden in Sovereign Expanse');
    assert.match(res.wb1Formula, /Z1–30:.*×\s*→.*×\/Z.*floor/i, `Expected Expanse Breaker wall reduction formula on hover, got "${res.wb1Formula}"`);
    assert.ok(res.scalingPerkCount >= 18, `Expected >= 18 visible scaling Sovereign Perks, got ${res.scalingPerkCount}`);
    assert.deepEqual(res.missingFormulaPerks, [], `Scaling Sovereign Perks missing live Now -> Next formula on hover: ${res.missingFormulaPerks.join(', ')}`);

    // Early U3 (Zone 10): prove progressive disclosure caps 10+ locked Grid nodes to <= 2 visible
    const earlyU3 = createInitialState();
    earlyU3.rift.maxZone = 205; earlyU3.rift.maxZoneAll = 205; earlyU3.transcendence.count = 3; earlyU3.transcendence.omegaCleared = true;
    enterUniverse2(earlyU3);
    earlyU3.u2.rift.zone = 201; earlyU3.u2.rift.maxZoneRun = 201; earlyU3.u2.rift.maxZoneAll = 201;
    earlyU3.u2.reckoning.count = 10; earlyU3.u2.reckoning.trueOmegaCleared = true;
    enterUniverse3(earlyU3);
    earlyU3.u3.rift.zone = 10; earlyU3.u3.rift.maxZoneRun = 10; earlyU3.u3.rift.maxZoneAll = 10;
    earlyU3.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(earlyU3));
    const earlyLocked = await cdp.eval(`(() => {
      document.querySelector('[data-tab="grid"]')?.click();
      const hiddenCount = document.querySelectorAll('#node-palette [data-node-id].hidden').length;
      const visibleLocked = document.querySelectorAll('#node-palette [data-node-id].locked:not(.hidden)').length;
      return { hiddenCount, visibleLocked };
    })()`);
    assert.ok(earlyLocked.hiddenCount >= 5, `Expected >= 5 hidden future U3 Grid nodes at Z10, got ${earlyLocked.hiddenCount}`);
    assert.equal(earlyLocked.visibleLocked, 2, `Expected exactly 2 visible locked U3 Grid nodes at Z10, got ${earlyLocked.visibleLocked}`);

    // Live 1e450 Aether BigNum browser check (Header, Forge buy, Rift deploy, Stats, 0 NaN/Infinity)
    const bnU3 = createInitialState();
    bnU3.rift.maxZone = 205; bnU3.rift.maxZoneAll = 205; bnU3.transcendence.count = 3; bnU3.transcendence.omegaCleared = true;
    enterUniverse2(bnU3);
    bnU3.u2.rift.zone = 201; bnU3.u2.rift.maxZoneRun = 201; bnU3.u2.rift.maxZoneAll = 201;
    bnU3.u2.reckoning.count = 10; bnU3.u2.reckoning.trueOmegaCleared = true;
    enterUniverse3(bnU3);
    bnU3.u3.aether = bnFromME(1.23, 450);
    bnU3.u3.totalAetherRun = bnFromME(1.23, 450);
    bnU3.u3.totalAetherAll = bnFromME(1.23, 450);
    bnU3.u3.tiers[0].bought = 1200;
    bnU3.u3.tiers[0].amount = bnFromME(4.56, 380);
    bnU3.u3.dust = 1e18;
    bnU3.u3.rift.zone = 275; bnU3.u3.rift.maxZoneRun = 275; bnU3.u3.rift.maxZoneAll = 275;
    bnU3.u3.ascension.count = 10; bnU3.u3.ascension.echoes = 1e9;
    bnU3.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(bnU3));
    const bnRes = await cdp.eval(`(() => {
      document.querySelector('[data-tab="forge"]')?.click();
      const hdrAether = document.getElementById('hdr-aether')?.textContent?.trim() || '';
      const hdrRate = document.getElementById('hdr-aether-rate')?.textContent?.trim() || '';
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      document.querySelector('#tiers-list [data-tier-buy="0"]')?.click();
      document.getElementById('btn-buy-all')?.click();
      const forgeText = document.getElementById('panel-forge')?.innerText || '';

      document.querySelector('[data-tab="rift"]')?.click();
      document.getElementById('btn-build-construct')?.click();
      const riftText = document.getElementById('panel-rift')?.innerText || '';

      document.querySelector('[data-tab="stats"]')?.click();
      const statsText = document.getElementById('panel-stats')?.innerText || '';

      const combined = hdrAether + ' ' + hdrRate + ' ' + forgeText + ' ' + riftText + ' ' + statsText;
      return {
        hdrAether,
        hdrRate,
        hasBigExp: /e\+?450|e\+?44[89]|e\+?45\d/i.test(hdrAether),
        hasBad: /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]/.test(combined),
      };
    })()`);
    assert.equal(bnRes.hasBigExp, true, `Expected #hdr-aether to format 1e450 BigNum cleanly, got "${bnRes.hdrAether}"`);
    assert.equal(bnRes.hasBad, false, `Found NaN/Infinity/undefined in live 1e450 Aether UI (hdr="${bnRes.hdrAether}", rate="${bnRes.hdrRate}")`);
  });

  it('6. Zero-Jitter Layout Stabilization (Δ0px): Rift Bosses/Super-Bosses (U1/U2/U3), U3 Grid Thermal Regimes, Conduit Selection & Astrolabe Eclipse', async () => {
    // A. U1 Rift: Normal (Z24 C1) vs Boss (Z25 C10)
    const u1A = createInitialState();
    u1A.aether = 1e16; u1A.rift.zone = 24; u1A.rift.cell = 1; u1A.rift.maxZone = 30; u1A.rift.maxZoneRun = 30; u1A.rift.maxZoneAll = 30;
    u1A.rift.constructs = 0; u1A.milestones.riftUnlocked = true; u1A.seenTutorials = ALL_TUTORIALS;
    const u1B = structuredClone(u1A); u1B.rift.zone = 25; u1B.rift.cell = 10;

    async function measureRift(saveObj) {
      await loadSave(encodeSave(saveObj));
      await cdp.eval(`document.querySelector('[data-tab="rift"]')?.click();`);
      await sleep(120);
      return cdp.eval(`(() => {
        const arena = document.querySelector('.combat-arena')?.getBoundingClientRect();
        const enemy = document.getElementById('rift-enemy-card')?.getBoundingClientRect();
        const sector = document.getElementById('sector-grid')?.getBoundingClientRect();
        return {
          arenaTop: Math.round(arena?.top || 0),
          arenaH: Math.round(arena?.height || 0),
          enemyH: Math.round(enemy?.height || 0),
          sectorTop: Math.round(sector?.top || 0),
        };
      })()`);
    }
    const mU1A = await measureRift(u1A);
    const mU1B = await measureRift(u1B);
    assert.deepEqual(mU1A, mU1B, `U1 Rift Normal vs Boss layout shift: ${JSON.stringify(mU1A)} vs ${JSON.stringify(mU1B)}`);

    // B. U2 Rift: Normal (Z124 C1) vs Juggernaut (Z125 C25) vs Leech (Z127 C25)
    const u2Base = createInitialState();
    u2Base.rift.maxZone = 205; u2Base.rift.maxZoneAll = 205; u2Base.transcendence.count = 3; u2Base.transcendence.omegaCleared = true;
    enterUniverse2(u2Base);
    u2Base.u2.aether = 1e40; u2Base.u2.rift.maxZoneRun = 130; u2Base.u2.rift.maxZoneAll = 130;
    u2Base.u2.rift.constructs = 0; u2Base.u2.autoEnabled.construct = false; u2Base.seenTutorials = ALL_TUTORIALS;
    const u2Norm = structuredClone(u2Base); u2Norm.u2.rift.zone = 124; u2Norm.u2.rift.cell = 1;
    const u2Boss = structuredClone(u2Base); u2Boss.u2.rift.zone = 127; u2Boss.u2.rift.cell = 25;
    const mU2A = await measureRift(u2Norm);
    const mU2B = await measureRift(u2Boss);
    assert.deepEqual(mU2A, mU2B, `U2 Rift Normal vs Leech Boss layout shift: ${JSON.stringify(mU2A)} vs ${JSON.stringify(mU2B)}`);

    // C. U3 Rift: Normal (Z24 C1) vs Standard Boss (Z24 C20) vs Named Super-Boss (Z25 C20) vs Apex Super-Boss (Z275 C20)
    const u3Base = createInitialState();
    u3Base.rift.maxZone = 205; u3Base.rift.maxZoneAll = 205; u3Base.transcendence.count = 3; u3Base.transcendence.omegaCleared = true;
    enterUniverse2(u3Base);
    u3Base.u2.rift.zone = 201; u3Base.u2.rift.maxZoneRun = 201; u3Base.u2.rift.maxZoneAll = 201;
    u3Base.u2.reckoning.count = 10; u3Base.u2.reckoning.trueOmegaCleared = true;
    enterUniverse3(u3Base);
    u3Base.u3.aether = 1e24; u3Base.u3.dust = 1e12; u3Base.u3.rift.maxZoneRun = 275; u3Base.u3.rift.maxZoneAll = 275;
    u3Base.u3.rift.constructs = 0; if (u3Base.u3.auto) u3Base.u3.auto.autoConstruct = false;
    u3Base.u3.conduit.unlocked = true; u3Base.u3.astrolabe.unlocked = true;
    u3Base.seenTutorials = ALL_TUTORIALS;

    const u3Norm = structuredClone(u3Base); u3Norm.u3.rift.zone = 24; u3Norm.u3.rift.cell = 1;
    const u3StdBoss = structuredClone(u3Base); u3StdBoss.u3.rift.zone = 24; u3StdBoss.u3.rift.cell = 20;
    const u3Super25 = structuredClone(u3Base); u3Super25.u3.rift.zone = 25; u3Super25.u3.rift.cell = 20;
    const u3Super275 = structuredClone(u3Base); u3Super275.u3.rift.zone = 275; u3Super275.u3.rift.cell = 20;

    const mU3Norm = await measureRift(u3Norm);
    const mU3Std = await measureRift(u3StdBoss);
    const mU3S25 = await measureRift(u3Super25);
    const mU3S275 = await measureRift(u3Super275);
    assert.deepEqual(mU3Norm, mU3Std, `U3 Rift Normal vs Boss shift: ${JSON.stringify(mU3Norm)} vs ${JSON.stringify(mU3Std)}`);
    assert.deepEqual(mU3Norm, mU3S25, `U3 Rift Normal vs Z25 Super-Boss shift: ${JSON.stringify(mU3Norm)} vs ${JSON.stringify(mU3S25)}`);
    assert.deepEqual(mU3Norm, mU3S275, `U3 Rift Normal vs Z275 Super-Boss shift: ${JSON.stringify(mU3Norm)} vs ${JSON.stringify(mU3S275)}`);

    // D. U3 Grid Thermal Regimes (Cryo vs Temperate vs Pyro), Conduit Selection Bar, & Astrolabe Eclipse Badge
    await loadSave(buildU3Save());
    const u3Panels = await cdp.eval(`(() => {
      // Grid: Temperate (empty) vs Pyro (place pyro_core)
      document.querySelector('[data-tab="grid"]')?.click();
      document.getElementById('btn-grid-clear')?.click();
      const gridTopTemp = Math.round(document.getElementById('resonance-grid')?.getBoundingClientRect().top || 0);
      document.querySelector('#node-palette [data-node-id="pyro_core"]')?.click();
      document.querySelector('#resonance-grid [data-cell="0"]')?.click();
      document.querySelector('#resonance-grid [data-cell="1"]')?.click();
      const gridTopPyro = Math.round(document.getElementById('resonance-grid')?.getBoundingClientRect().top || 0);

      // Conduit: unselected vs selected tile
      document.querySelector('[data-tab="conduit"]')?.click();
      const condTopUnsel = Math.round(document.getElementById('u3-conduit-grid')?.getBoundingClientRect().top || 0);
      document.querySelector('#u3-conduit-grid [data-conduit-cell="0"]')?.click();
      const condTopSel = Math.round(document.getElementById('u3-conduit-grid')?.getBoundingClientRect().top || 0);

      // Astrolabe: non-eclipse vs eclipse (solar_core + lunar_prism on different gears)
      document.querySelector('[data-tab="astrolabe"]')?.click();
      const body0 = document.querySelector('[data-ast-ring-body="0"]');
      const body1 = document.querySelector('[data-ast-ring-body="1"]');
      const gear0 = document.querySelector('[data-ast-ring-gear="0"]');
      const gear1 = document.querySelector('[data-ast-ring-gear="1"]');
      body0.value = 'solar_core'; body0.dispatchEvent(new Event('change', { bubbles: true }));
      body1.value = 'gravity_well'; body1.dispatchEvent(new Event('change', { bubbles: true }));
      gear0.value = 'g1'; gear0.dispatchEvent(new Event('change', { bubbles: true }));
      gear1.value = 'g2'; gear1.dispatchEvent(new Event('change', { bubbles: true }));
      const astTopNoEc = Math.round(document.getElementById('u3-astrolabe-svg')?.getBoundingClientRect().top || 0);
      body1.value = 'lunar_prism'; body1.dispatchEvent(new Event('change', { bubbles: true }));
      const astTopEc = Math.round(document.getElementById('u3-astrolabe-svg')?.getBoundingClientRect().top || 0);

      return { gridTopTemp, gridTopPyro, condTopUnsel, condTopSel, astTopNoEc, astTopEc };
    })()`);

    assert.equal(u3Panels.gridTopTemp, u3Panels.gridTopPyro, `U3 Grid top shifted on Temperate->Pyro: ${u3Panels.gridTopTemp} vs ${u3Panels.gridTopPyro}`);
    assert.equal(u3Panels.condTopUnsel, u3Panels.condTopSel, `U3 Conduit grid shifted on tile selection: ${u3Panels.condTopUnsel} vs ${u3Panels.condTopSel}`);
    assert.equal(u3Panels.astTopNoEc, u3Panels.astTopEc, `U3 Astrolabe SVG shifted on Eclipse toggle: ${u3Panels.astTopNoEc} vs ${u3Panels.astTopEc}`);
  });

  it('7. Free Independent 3-Continuum Switcher (Day-1 I -> II -> III -> I, Frozen Inactive State, Tab Fallback & Mobile 0-Overflow)', async () => {
    const fresh = createInitialState();
    fresh.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(fresh));

    const res = await cdp.eval(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const closeModals = () => document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      const btnU = (u) => document.querySelector('#continuum-switcher [data-switch-u="' + u + '"]');
      const condense = (n) => {
        for (let i = 0; i < n; i++) {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
        }
      };

      const switcherVisible = Boolean(document.getElementById('continuum-switcher') && btnU(1) && btnU(2) && btnU(3));
      const u1ActiveStart = Boolean(btnU(1)?.classList.contains('active') && btnU(1)?.getAttribute('aria-pressed') === 'true');

      // Condense in U1 and record exact Aether
      condense(3);
      const u1AetherBefore = document.getElementById('hdr-aether')?.textContent?.trim() || '';

      // Switch Day-1 -> U2, condense, record exact Aether
      btnU(2).click();
      closeModals();
      const u2Active = Boolean(btnU(2)?.classList.contains('active') && btnU(2)?.getAttribute('aria-pressed') === 'true');
      condense(3);
      const u2AetherBefore = document.getElementById('hdr-aether')?.textContent?.trim() || '';

      // Switch -> U3, condense, wait 400ms so U3 ticks while U1 & U2 stay frozen
      btnU(3).click();
      closeModals();
      const u3Active = Boolean(btnU(3)?.classList.contains('active') && btnU(3)?.getAttribute('aria-pressed') === 'true');
      condense(3);
      await wait(400);

      // Switch -> U1 and verify U1 Aether stayed frozen & preserved
      btnU(1).click();
      closeModals();
      const u1AetherAfter = document.getElementById('hdr-aether')?.textContent?.trim() || '';
      const activeTabInU1 = document.querySelector('[data-tab].active')?.dataset?.tab;

      // Switch -> U2 and verify U2 Aether stayed frozen & preserved
      btnU(2).click();
      closeModals();
      const u2AetherAfter = document.getElementById('hdr-aether')?.textContent?.trim() || '';

      // Verify no Save Clash banner appeared when switching U3 -> U1 -> U2
      const saveStatus = document.getElementById('save-status')?.textContent?.trim() || '';

      return {
        switcherVisible,
        u1ActiveStart,
        u2Active,
        u3Active,
        u1AetherBefore,
        u1AetherAfter,
        u2AetherBefore,
        u2AetherAfter,
        activeTabInU1,
        hasSaveClash: /clash/i.test(saveStatus),
      };
    })()`);

    assert.equal(res.switcherVisible, true, 'Missing #continuum-switcher or I/II/III buttons in header');
    assert.equal(res.u1ActiveStart, true, 'Expected I · First to be active on fresh save');
    assert.equal(res.u2Active, true, 'Expected II · Shattered to activate on click');
    assert.equal(res.u3Active, true, 'Expected III · Sovereign to activate on click');
    assert.ok(res.u1AetherBefore !== '0', `Expected U1 Aether > 0 after condense, got "${res.u1AetherBefore}"`);
    assert.equal(res.u1AetherAfter, res.u1AetherBefore, `U1 Aether changed while inactive (${res.u1AetherBefore} -> ${res.u1AetherAfter})`);
    assert.ok(res.u2AetherBefore !== '0', `Expected U2 Aether > 0 after condense, got "${res.u2AetherBefore}"`);
    assert.equal(res.u2AetherAfter, res.u2AetherBefore, `U2 Aether changed while inactive (${res.u2AetherBefore} -> ${res.u2AetherAfter})`);
    assert.equal(res.activeTabInU1, 'forge', `Expected active tab 'forge' after switching to U1, got "${res.activeTabInU1}"`);
    assert.equal(res.hasSaveClash, false, 'Switching U3 -> U1 triggered a false Save Clash');

    // Verify U3-only tab (conduit) -> U1 cleanly falls back to 'forge' and 0px mobile overflow
    await loadSave(buildU3Save());
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 480, height: 800, deviceScaleFactor: 1, mobile: true });
    await sleep(120);
    const fallbackRes = await cdp.eval(`(() => {
      document.querySelector('[data-tab="conduit"]')?.click();
      const mobU3 = { sw: document.documentElement.scrollWidth, iw: window.innerWidth };
      document.querySelector('#continuum-switcher [data-switch-u="1"]')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      const tabAfterSwitch = document.querySelector('[data-tab].active')?.dataset?.tab;
      const mobU1 = { sw: document.documentElement.scrollWidth, iw: window.innerWidth };
      return { tabAfterSwitch, mobU3, mobU1 };
    })()`);
    assert.equal(fallbackRes.tabAfterSwitch, 'forge', `Leaving U3 Conduit -> U1 should fall back to 'forge', got "${fallbackRes.tabAfterSwitch}"`);
    assert.ok(fallbackRes.mobU3.sw <= fallbackRes.mobU3.iw + 2, `Mobile 480x800 overflow with switcher in U3 (${fallbackRes.mobU3.sw}/${fallbackRes.mobU3.iw})`);
    assert.ok(fallbackRes.mobU1.sw <= fallbackRes.mobU1.iw + 2, `Mobile 480x800 overflow with switcher in U1 (${fallbackRes.mobU1.sw}/${fallbackRes.mobU1.iw})`);
  });

  it('8. 26-Phase Codex Wiki (41+ Blueprints, 0 Meltdowns) & Global Runtime Error Gate', async () => {
    await loadSave(buildU3Save(), '/wiki.html');
    const wiki = await cdp.eval(`(() => {
      const initialActivePhase = document.querySelector('#phase-pills [data-phase].active')?.dataset?.phase || '';
      const phaseBtns = Array.from(document.querySelectorAll('#phase-pills [data-phase]'));
      const phase26Btn = document.querySelector('#phase-pills [data-phase="26"]');
      if (phase26Btn) phase26Btn.click();
      const topicIds = Array.from(document.querySelectorAll('#wiki-nav [data-topic]')).map((b) => b.dataset.topic);
      const seenBlueprints = new Set();
      let meltdownCount = 0;
      let hasBad = false;
      for (const tid of topicIds) {
        document.querySelector('#wiki-nav [data-topic="' + tid + '"]')?.click();
        const bpBtns = document.querySelectorAll('[data-copy-blueprint]');
        for (const btn of bpBtns) {
          const code = btn.dataset.copyBlueprint || '';
          if (code && !seenBlueprints.has(code)) {
            seenBlueprints.add(code);
            const card = btn.closest('.circuit-card, .wiki-card, article, section') || btn.parentElement;
            if (/MELTDOWN/i.test(card?.textContent || '')) meltdownCount++;
          }
        }
        const txt = document.body.innerText || '';
        if (/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(txt)) hasBad = true;
      }
      const hasPhase26 = Boolean(phase26Btn) && /XXVI\\b/i.test(phase26Btn.textContent || '');
      return { initialActivePhase, phaseCount: phaseBtns.length, bpCount: seenBlueprints.size, meltdownCount, hasPhase26, hasBad };
    })()`);

    assert.equal(wiki.initialActivePhase, '25', `Expected wiki.html to auto-select Phase 25 for U3 Z275 save, got "${wiki.initialActivePhase}"`);
    assert.equal(wiki.hasPhase26, true, 'Wiki missing Phase XXVI');
    assert.ok(wiki.phaseCount >= 26, `Expected >= 26 phases in wiki, got ${wiki.phaseCount}`);
    assert.ok(wiki.bpCount >= 41, `Expected >= 41 blueprints in wiki, got ${wiki.bpCount}`);
    assert.equal(wiki.meltdownCount, 0, `Expected 0 Meltdown blueprints in wiki, got ${wiki.meltdownCount}`);
    assert.equal(wiki.hasBad, false, 'Wiki contains NaN/Infinity/undefined');

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx errors: ${httpErrors.join(' | ')}`);
  });
});
