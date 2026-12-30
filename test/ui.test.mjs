import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { createInitialState } from '../src/engine/state.mjs';
import { encodeSave, decodeSave } from '../src/engine/save.mjs';
import { GRID_NODES } from '../src/engine/config.mjs';
import { enterUniverse2 } from '../src/engine/u2Engine.mjs';
import { U2_GRID_NODES } from '../src/engine/u2Config.mjs';
import { enterUniverse3 } from '../src/engine/u3Engine.mjs';
import { U3_GRID_NODES, U3_CONDUIT_TILES } from '../src/engine/u3Config.mjs';
import { switchContinuum } from '../src/engine/engine.mjs';
import { U4_GRID_NODES } from '../src/engine/u4Config.mjs';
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
  first_u4: true, u4_grid: true, u4_manifold: true, u4_vault: true, u4_realignment: true,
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

function buildU4Save(opts = {}) {
  const s = createInitialState();
  switchContinuum(s, 4);
  const z = opts.zone ?? 210;
  s.u4.aether = 1e24;
  s.u4.totalAetherRun = 1e24;
  s.u4.totalAetherAll = 1e24;
  s.u4.dust = 1e12;
  s.u4.rift.zone = z;
  s.u4.rift.cell = opts.cell ?? (z % 20 === 0 ? 64 : 36);
  s.u4.rift.maxZoneRun = Math.max(z, 210);
  s.u4.rift.maxZoneAll = Math.max(z, 210);
  s.u4.rift.constructs = 0;
  s.u4.automation.autoDeploy = false;
  s.u4.realignment.count = 5;
  s.u4.realignment.shards = 1e6;
  s.u4.realignment.totalShards = 1e6;
  s.u4.realignment.bankedShards = 50000;
  s.u4.perks.auto_forge = 1;
  for (const sbId of ['sb4_020', 'sb4_040', 'sb4_060', 'sb4_080', 'sb4_100', 'sb4_120', 'sb4_140', 'sb4_160', 'sb4_180', 'sb4_200']) {
    s.u4.superBossesCleared[sbId] = true;
  }
  const gIds = Object.keys(U4_GRID_NODES);
  s.u4.grid.cells = Array(49).fill(null);
  s.u4.grid.cells[0] = gIds[0];
  s.u4.grid.cells[1] = gIds[1];
  s.u4.grid.cells[5] = gIds[2];
  s.u4.vault.stage = 3;
  s.u4.vault.essence = 5000;
  s.u4.vault.totalEssence = 5000;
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
  {
    universe: 4,
    label: 'U4 (The Axiom Citadel)',
    buildSave: buildU4Save,
    placedGridIds: [Object.keys(U4_GRID_NODES)[0], Object.keys(U4_GRID_NODES)[1], Object.keys(U4_GRID_NODES)[2]],
    prestigeBtnId: 'btn-u4-realign',
    lootExpectRe: /Dust|Axiom/i,
    expectedTabs: 7,
    loadoutSaveSel: '[data-u3-loadout-save="push"]',
    loadoutLoadSel: '[data-u3-loadout-load="push"]',
    copyBpBtnId: 'btn-u3-grid-copy-bp',
    pasteBpBtnId: 'btn-u3-grid-paste-bp',
    bpPrefix: 'AFG4:',
    chalBtnSel: '#u4-challenges-list [data-u4-challenge]:not([disabled])',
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

  async function loadSave(saveStr, pagePath = '/', opts = {}) {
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
    if (!opts.keepModals) {
      await cdp.eval(`
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      `);
    }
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

  it('1. Continuum Adapter Registry Contract: U1, U2, U3, U4 implement all required methods and fail loud on unknown universe', () => {
    assert.ok(ADAPTER_REQUIRED_KEYS.length >= 30, `Expected >= 30 required adapter keys, got ${ADAPTER_REQUIRED_KEYS.length}`);
    for (const u of [1, 2, 3, 4]) {
      const adapter = getContinuumAdapter({ universe: u });
      assert.ok(adapter, `Missing adapter for universe ${u}`);
      for (const key of ADAPTER_REQUIRED_KEYS) {
        assert.equal(typeof adapter[key], 'function', `CONTINUUM_ADAPTERS[${u}].${key} must be a function`);
      }
      assert.equal(CONTINUUM_ADAPTERS[u], adapter);
    }
    assert.throws(() => getContinuumAdapter({ universe: 99 }), /Unknown continuum|adapter/i);
  });

  it('2. Parameterized [U1, U2, U3, U4] Shared UI Parity Contract: Forge, Rift, Auto-Nebula, Breakdown, Grid D&D, Hotkeys, Tooltips & Mobile', async () => {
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
            if (/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]|\\bU[1234]\\b/.test(text)) {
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
        if (!unlockedPal) throw new Error('No unlockedPal found! count=' + palItems.length + ' sample=' + palItems.slice(0, 5).map(e => e.dataset.nodeId + ':' + e.disabled + ':' + e.className).join(','));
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
        constructRows: document.querySelectorAll('#cb-construct-rows .breakdown-row, #cb-construct-rows > div').length,
        speedRows: document.querySelectorAll('#cb-speed-rows .breakdown-row, #cb-speed-rows > div').length,
        enemyRows: document.querySelectorAll('#cb-enemy-rows .breakdown-row, #cb-enemy-rows > div').length,
        lootRows: document.querySelectorAll('#cb-loot-rows .breakdown-row, #cb-loot-rows > div').length,
        lootText: document.getElementById('cb-loot-rows')?.innerText?.trim() || '',
        fullText: document.getElementById('combat-breakdown-modal')?.innerText?.trim() || '',
      })`);
      assert.equal(cbInfo.open, true, `${ctx.label}: Combat Breakdown modal did not open`);
      assert.ok(cbInfo.rows >= 3, `${ctx.label}: expected >= 3 breakdown rows, got ${cbInfo.rows}`);
      assert.ok(cbInfo.constructRows > 0, `${ctx.label}: #cb-construct-rows is empty`);
      assert.ok(cbInfo.speedRows > 0, `${ctx.label}: #cb-speed-rows is empty`);
      assert.ok(cbInfo.enemyRows > 0, `${ctx.label}: #cb-enemy-rows is empty`);
      assert.ok(cbInfo.lootRows > 0, `${ctx.label}: #cb-loot-rows is empty`);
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

      // F. Stats Analytics Graph Metric, Rate (Per Hr / Cumulative) & X-Axis Toggle Clicks (exercises renderStatsAnalytics directly)
      const statsRes = await cdp.eval(`(() => {
        document.querySelector('[data-tab="stats"]')?.click();
        const metricBtns = Array.from(document.querySelectorAll('#stats-metric-group button:not(.hidden)'));
        const xaxisBtns = Array.from(document.querySelectorAll('#stats-xaxis-group button:not(.hidden)'));
        let metricClicks = 0;
        for (const mb of metricBtns) {
          mb.click();
          if (mb.classList.contains('active')) metricClicks++;
        }
        // Switch back to Prestige (or Warden/Sentinel XP) so #stats-rate-group is visible and test Per Hr / Cumulative
        document.querySelector('#stats-metric-group [data-graph-metric="prestige"]')?.click();
        const rateBtns = Array.from(document.querySelectorAll('#stats-rate-group button:not(.hidden)'));
        let rateClicks = 0;
        for (const rb of rateBtns) {
          rb.click();
          if (rb.classList.contains('active')) rateClicks++;
        }
        let xaxisClicks = 0;
        for (const xb of xaxisBtns) {
          xb.click();
          if (xb.classList.contains('active')) xaxisClicks++;
        }
        const svg = document.getElementById('stats-graph-svg');
        const svgValid = Boolean(svg && svg.getAttribute('viewBox') && svg.innerHTML.trim().length > 0);
        return { metricTotal: metricBtns.length, metricClicks, rateTotal: rateBtns.length, rateClicks, xaxisTotal: xaxisBtns.length, xaxisClicks, svgValid };
      })()`);
      assert.ok(statsRes.metricTotal >= 2 && statsRes.metricClicks >= 2, `${ctx.label}: Stats metric toggles failed (${statsRes.metricClicks}/${statsRes.metricTotal})`);
      assert.ok(statsRes.rateTotal === 2 && statsRes.rateClicks === 2, `${ctx.label}: Stats rate toggles failed (${statsRes.rateClicks}/${statsRes.rateTotal})`);
      assert.ok(statsRes.xaxisTotal >= 2 && statsRes.xaxisClicks >= 2, `${ctx.label}: Stats X-axis toggles failed (${statsRes.xaxisClicks}/${statsRes.xaxisTotal})`);
      assert.equal(statsRes.svgValid, true, `${ctx.label}: #stats-graph-svg invalid after metric/rate/X-axis toggles`);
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
    const u3Panels = await cdp.eval(`(async () => {
      // Grid: Temperate (empty, netHeat === 0) vs Pyro (place pyro_core)
      document.querySelector('[data-tab="grid"]')?.click();
      document.getElementById('btn-grid-clear')?.click();
      await new Promise((r) => setTimeout(r, 220));
      const gridTopTemp = Math.round(document.getElementById('resonance-grid')?.getBoundingClientRect().top || 0);
      const tgMarker = document.getElementById('u3-tg-marker');
      const tgCenter = document.querySelector('.u3-tg-center');
      const tgMarkerLeft = tgMarker?.style?.left || '';
      const mRect = tgMarker?.getBoundingClientRect();
      const cRect = tgCenter?.getBoundingClientRect();
      const tgCenterDeltaPx = mRect && cRect ? Math.abs((mRect.left + mRect.width / 2) - (cRect.left + cRect.width / 2)) : 999;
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

      return { gridTopTemp, gridTopPyro, tgMarkerLeft, tgCenterDeltaPx, condTopUnsel, condTopSel, astTopNoEc, astTopEc };
    })()`);

    assert.equal(u3Panels.gridTopTemp, u3Panels.gridTopPyro, `U3 Grid top shifted on Temperate->Pyro: ${u3Panels.gridTopTemp} vs ${u3Panels.gridTopPyro}`);
    assert.equal(parseFloat(u3Panels.tgMarkerLeft), 50, `Expected #u3-tg-marker at 50% when netHeat===0, got "${u3Panels.tgMarkerLeft}"`);
    assert.ok(u3Panels.tgCenterDeltaPx <= 1, `Expected #u3-tg-marker aligned with .u3-tg-center (<=1px), got ${u3Panels.tgCenterDeltaPx}px`);
    assert.equal(u3Panels.condTopUnsel, u3Panels.condTopSel, `U3 Conduit grid shifted on tile selection: ${u3Panels.condTopUnsel} vs ${u3Panels.condTopSel}`);
    assert.equal(u3Panels.astTopNoEc, u3Panels.astTopEc, `U3 Astrolabe SVG shifted on Eclipse toggle: ${u3Panels.astTopNoEc} vs ${u3Panels.astTopEc}`);
  });

  it('7. Free Independent 4-Continuum Switcher (Day-1 I -> II -> III -> IV -> I, Frozen Inactive State, Tab Fallback & Mobile 0-Overflow)', async () => {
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

      const switcherVisible = Boolean(document.getElementById('continuum-switcher') && btnU(1) && btnU(2) && btnU(3) && btnU(4));
      const u1ActiveStart = Boolean(btnU(1)?.classList.contains('active') && btnU(1)?.getAttribute('aria-pressed') === 'true');
      const inspectTierRow = () => {
        const row = document.querySelector('#tiers-list .tier-row:not(.hidden)');
        return {
          hasTop: Boolean(row?.querySelector('.tier-top')),
          hasTag: Boolean(row?.querySelector('.tier-top .tier-tag')?.textContent?.trim()),
          hasName: Boolean(row?.querySelector('.tier-top .tier-name')?.textContent?.trim()),
          hasMutedCounts: Boolean(row?.querySelector('.tier-top .tier-counts.muted')),
          hasMeta: Boolean(row?.querySelector('.tier-meta .tier-desc') && row?.querySelector('.tier-meta .tier-prod')),
          hasBuyBtn: Boolean(row?.querySelector('button.btn-primary.btn-buy-tier')),
        };
      };
      const tierParity = { u1: inspectTierRow() };

      // Condense in U1 and record exact Aether
      condense(3);
      const u1AetherBefore = document.getElementById('hdr-aether')?.textContent?.trim() || '';

      // Switch Day-1 -> U2, condense, record exact Aether
      btnU(2).click();
      closeModals();
      tierParity.u2 = inspectTierRow();
      const u2Active = Boolean(btnU(2)?.classList.contains('active') && btnU(2)?.getAttribute('aria-pressed') === 'true');
      condense(3);
      const u2AetherBefore = document.getElementById('hdr-aether')?.textContent?.trim() || '';

      // Switch -> U3, condense
      btnU(3).click();
      closeModals();
      tierParity.u3 = inspectTierRow();
      const u3Active = Boolean(btnU(3)?.classList.contains('active') && btnU(3)?.getAttribute('aria-pressed') === 'true');
      condense(3);

      // Switch -> U4 (IV · Axiom), condense, wait 400ms so U4 ticks while U1 & U2 stay frozen
      btnU(4).click();
      closeModals();
      tierParity.u4 = inspectTierRow();
      const u4Active = Boolean(btnU(4)?.classList.contains('active') && btnU(4)?.getAttribute('aria-pressed') === 'true');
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

      // Verify no Save Clash banner appeared when switching U4 -> U1 -> U2
      const saveStatus = document.getElementById('save-status')?.textContent?.trim() || '';

      return {
        switcherVisible,
        u1ActiveStart,
        u2Active,
        u3Active,
        u4Active,
        u1AetherBefore,
        u1AetherAfter,
        u2AetherBefore,
        u2AetherAfter,
        activeTabInU1,
        hasSaveClash: /clash/i.test(saveStatus),
        tierParity,
      };
    })()`);

    for (const uKey of ['u1', 'u2', 'u3', 'u4']) {
      const tp = res.tierParity[uKey];
      assert.deepEqual(
        tp,
        { hasTop: true, hasTag: true, hasName: true, hasMutedCounts: true, hasMeta: true, hasBuyBtn: true },
        `Forge .tier-row DOM parity mismatch in ${uKey.toUpperCase()}: ${JSON.stringify(tp)}`
      );
    }

    assert.equal(res.switcherVisible, true, 'Missing #continuum-switcher or I/II/III/IV buttons in header');
    assert.equal(res.u1ActiveStart, true, 'Expected I · First to be active on fresh save');
    assert.equal(res.u2Active, true, 'Expected II · Shattered to activate on click');
    assert.equal(res.u3Active, true, 'Expected III · Sovereign to activate on click');
    assert.equal(res.u4Active, true, 'Expected IV · Axiom to activate on click');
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

  it('8. Part 4 (The Axiom Citadel): 6x6/8x8 Zone Grids, Flux Manifold, Tessellation Vault, Symmetric Gauge, Rule 5 Perks & Δ0px Zero-Jitter', async () => {
    // A. Standard 6x6 Zone Grid (Z19) vs Super-Boss 8x8 Zone Grid (Z20) + Zero-Jitter
    await loadSave(buildU4Save({ zone: 19, cell: 1 }));
    const z19 = await cdp.eval(`(() => {
      document.querySelector('[data-tab="rift"]')?.click();
      const grid = document.getElementById('u4-zone-grid');
      const cells = grid ? grid.querySelectorAll('.u4-zcell').length : 0;
      const rowBadges = grid ? grid.querySelectorAll('.u4-zrow-reward, [data-tip-title*="Row"]').length : 0;
      const hasBreach = Boolean(document.querySelector('#sector-grid [data-sector="breach"]'));
      const wardenBtns = Array.from(document.querySelectorAll('#u4-expedition-warden-grid button'));
      let wardenActivated = 0;
      for (const wb of wardenBtns) {
        wb.click();
        if (wb.classList.contains('active')) wardenActivated++;
      }
      const arena = document.querySelector('.combat-arena')?.getBoundingClientRect();
      const enemy = document.getElementById('rift-enemy-card')?.getBoundingClientRect();
      const archBadge = document.getElementById('u2-boss-archetype-badge');
      const okReadout = document.getElementById('u4-overkill-readout');
      const armColoredSymbols = document.querySelectorAll('#u4-armaments-list .upgrade-row h4 span[style*="color"]').length;

      // Verify #rift-subtabs & #subtab-rift-u4_warden are visible and open #rift-sub-u4_warden cleanly (#1003/#1004)
      const riftSubtabs = document.getElementById('rift-subtabs');
      const wardenSubtab = document.getElementById('subtab-rift-u4_warden');
      const riftSubtabsVisible = Boolean(riftSubtabs && !riftSubtabs.classList.contains('hidden'));
      const wardenSubtabVisible = Boolean(wardenSubtab && !wardenSubtab.classList.contains('hidden'));
      wardenSubtab?.click();
      const wardenPanel = document.getElementById('rift-sub-u4_warden');
      const wardenPanelVisible = Boolean(wardenPanel && !wardenPanel.classList.contains('hidden'));
      const wardenPowerText = document.getElementById('u4-warden-power-badge')?.textContent?.trim() || '';
      const wardenPanelText = wardenPanel?.innerText || '';
      const wardenHasBadText = /\\b(undefined|NaN|Infinity)\\b/.test(wardenPanelText);
      const wardenTraitRows = wardenPanel ? wardenPanel.querySelectorAll('.milestone-row, [class*="trait"]').length : 0;
      document.getElementById('subtab-rift-expeditions')?.click();

      return {
        cells,
        rowBadges,
        hasBreach,
        wardenCount: wardenBtns.length,
        wardenActivated,
        armColoredSymbols,
        riftSubtabsVisible,
        wardenSubtabVisible,
        wardenPanelVisible,
        wardenPowerText,
        wardenHasBadText,
        wardenTraitRows,
        archTipTitle: archBadge?.dataset?.tipTitle?.trim() || '',
        archTipBody: archBadge?.dataset?.tipBody?.trim() || '',
        okTipTitle: okReadout?.dataset?.tipTitle?.trim() || '',
        okTipBody: okReadout?.dataset?.tipBody?.trim() || '',
        okTipFormula: okReadout?.dataset?.tipFormula?.trim() || '',
        arenaTop: Math.round(arena?.top || 0),
        arenaH: Math.round(arena?.height || 0),
        enemyH: Math.round(enemy?.height || 0),
      };
    })()`);
    assert.equal(z19.cells, 36, `Expected 6x6 (36) cells in standard U4 zone Z19, got ${z19.cells}`);
    assert.ok(z19.rowBadges >= 6, `Expected >= 6 deterministic Row-Clear Reward badges in 6x6 zone, got ${z19.rowBadges}`);
    assert.equal(z19.hasBreach, false, 'Part 4 must NOT show Anomaly Breach sector button');
    assert.equal(z19.wardenCount, 3, `Expected 3 Expedition Warden Discipline buttons in U4, got ${z19.wardenCount}`);
    assert.equal(z19.wardenActivated, 3, `Expected all 3 U4 Warden Disciplines to activate, got ${z19.wardenActivated}`);
    assert.ok(z19.armColoredSymbols >= 1, `Expected U4 Rift Armaments to render colored symbol spans matching U3 (#980), got ${z19.armColoredSymbols}`);
    assert.equal(z19.riftSubtabsVisible, true, 'Expected #rift-subtabs to be visible in Part 4 (#1003)');
    assert.equal(z19.wardenSubtabVisible, true, 'Expected #subtab-rift-u4_warden to be visible in Part 4 (#1003)');
    assert.equal(z19.wardenPanelVisible, true, 'Expected clicking #subtab-rift-u4_warden to show #rift-sub-u4_warden (#1003)');
    assert.equal(z19.wardenHasBadText, false, 'Found undefined/NaN/Infinity inside #rift-sub-u4_warden');
    assert.ok(!/^0(\.0+)?×/.test(z19.wardenPowerText) && /\d/.test(z19.wardenPowerText), `Expected non-zero (>= 1.00×) Warden Power in #u4-warden-power-badge (#1004), got "${z19.wardenPowerText}"`);
    assert.ok(z19.wardenTraitRows >= 1, `Expected visible Axiom Warden traits in #rift-sub-u4_warden, got ${z19.wardenTraitRows}`);
    assert.ok(z19.archTipTitle.length > 0 && z19.archTipBody.length > 0, `Expected non-empty #u2-boss-archetype-badge tooltip on Z19 Cell 1 (non-boss), got title="${z19.archTipTitle}" body="${z19.archTipBody}"`);
    assert.ok(z19.okTipTitle.length > 0 && z19.okTipBody.length > 0 && /Ceiling\s*=/.test(z19.okTipFormula), `Expected rich #u4-overkill-readout tooltip with Ceiling formula (#1006), got title="${z19.okTipTitle}" formula="${z19.okTipFormula}"`);

    // Also verify Z20 Super-Boss zone non-boss cell (cell === 1) has non-empty #u2-boss-archetype-badge tooltip (#973)
    await loadSave(buildU4Save({ zone: 20, cell: 1 }));
    const z20Cell1 = await cdp.eval(`(() => {
      document.querySelector('[data-tab="rift"]')?.click();
      const archBadge = document.getElementById('u2-boss-archetype-badge');
      return {
        archTipTitle: archBadge?.dataset?.tipTitle?.trim() || '',
        archTipBody: archBadge?.dataset?.tipBody?.trim() || '',
      };
    })()`);
    assert.ok(z20Cell1.archTipTitle.length > 0 && z20Cell1.archTipBody.length > 0, `Expected non-empty #u2-boss-archetype-badge tooltip on Z20 Super-Boss Cell 1, got title="${z20Cell1.archTipTitle}" body="${z20Cell1.archTipBody}"`);

    await loadSave(buildU4Save({ zone: 20, cell: 64 }));
    const z20 = await cdp.eval(`(() => {
      document.querySelector('[data-tab="rift"]')?.click();
      const grid = document.getElementById('u4-zone-grid');
      const cells = grid ? grid.querySelectorAll('.u4-zcell').length : 0;
      const rowBadges = grid ? grid.querySelectorAll('.u4-zrow-reward, [data-tip-title*="Row"]').length : 0;
      const arena = document.querySelector('.combat-arena')?.getBoundingClientRect();
      const enemy = document.getElementById('rift-enemy-card')?.getBoundingClientRect();
      return {
        cells,
        rowBadges,
        arenaTop: Math.round(arena?.top || 0),
        arenaH: Math.round(arena?.height || 0),
        enemyH: Math.round(enemy?.height || 0),
      };
    })()`);
    assert.equal(z20.cells, 64, `Expected 8x8 (64) cells in Super-Boss U4 zone Z20, got ${z20.cells}`);
    assert.ok(z20.rowBadges >= 8, `Expected >= 8 deterministic Row-Clear Reward badges in 8x8 Super-Boss zone, got ${z20.rowBadges}`);
    assert.equal(z19.arenaTop, z20.arenaTop, `U4 Rift .combat-arena top shifted Z19->Z20: ${z19.arenaTop} vs ${z20.arenaTop}`);
    assert.equal(z19.arenaH, z20.arenaH, `U4 Rift .combat-arena height shifted Z19->Z20: ${z19.arenaH} vs ${z20.arenaH}`);
    assert.equal(z19.enemyH, z20.enemyH, `U4 Rift #rift-enemy-card height shifted Z19->Z20: ${z19.enemyH} vs ${z20.enemyH}`);

    // B. Flux Manifold (13x13 SVG, place/rotate/remove, AFM4 paste, live Sinks, zero levelling UI)
    await loadSave(buildU4Save());
    const mfRes = await cdp.eval(`(() => {
      document.querySelector('[data-tab="manifold"]')?.click();
      const svg = document.getElementById('u4-manifold-svg');
      const sinks = document.querySelectorAll('#u4-manifold-sinks-list .u4-mf-sink-row, #u4-manifold-sinks-list > div').length;
      const rotBefore = document.getElementById('u4-manifold-rot-label')?.textContent?.trim() || '';
      document.getElementById('btn-u4-manifold-rotate')?.click();
      const rotAfter = document.getElementById('u4-manifold-rot-label')?.textContent?.trim() || '';

      // Select first available pipe and place on an open playable cell adjacent to center (6,6 -> idx 84, so 85 = (6,7))
      const pipeBtn = document.querySelector('#u4-manifold-palette [data-mf-pipe]:not([disabled])');
      if (pipeBtn && !pipeBtn.classList.contains('selected')) pipeBtn.click();
      const targetCell = document.querySelector('#u4-manifold-grid [data-mf-cell="85"]');
      const cellHasPipe = () => Boolean(targetCell && (targetCell.classList.contains('mf-pipe') || /Rot \\d+°/.test(targetCell.dataset?.tipTitle || '')));
      targetCell?.click();
      const placedOk = cellHasPipe();

      // Copy AFM4, clear, paste AFM4 via #blueprint-modal
      let copied = '';
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      } catch {}
      document.getElementById('btn-u4-manifold-copy')?.click();
      document.getElementById('btn-u4-manifold-clear')?.click();
      const clearedOk = !cellHasPipe();
      document.getElementById('btn-u4-manifold-paste')?.click();
      const bpModal = document.getElementById('blueprint-modal');
      const bpOpened = Boolean(bpModal && !bpModal.classList.contains('hidden'));
      const ta = document.getElementById('blueprint-textarea');
      if (ta) ta.value = copied || 'AFM4:85:straight:0';
      document.getElementById('btn-apply-blueprint')?.click();
      const pastedOk = cellHasPipe();

      // Right-click remove
      targetCell?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
      const removedOk = !cellHasPipe();

      const panelText = document.getElementById('panel-manifold')?.innerText || '';
      const hasLevelUpUi = /Upgrade Pipe|Level Up Pipe|Upgrade Sink/i.test(panelText);
      const hasBracketPrefixes = /\\[(ST|EL|TJ|CR|AS|PE|BT|OC|WH|CT|MT|MC|OR|RN|DH|DB)\\]/.test(panelText);
      const pipeIconSvgs = document.querySelectorAll('#u4-manifold-palette .u4-mf-pipe-card:not(.hidden) svg.u4-mf-pipe-icon').length;

      return {
        hasSvg: Boolean(svg),
        sinks,
        rotChanged: rotBefore !== rotAfter,
        placedOk: placedOk && clearedOk,
        copiedPrefixOk: copied.startsWith('AFM4:'),
        bpOpened,
        pastedOk,
        removedOk,
        hasLevelUpUi,
        hasBracketPrefixes,
        pipeIconSvgs,
      };
    })()`);
    assert.equal(mfRes.hasSvg, true, 'Missing #u4-manifold-svg');
    assert.ok(mfRes.sinks >= 10, `Expected >= 10 Flux Manifold Sinks, got ${mfRes.sinks}`);
    assert.equal(mfRes.rotChanged, true, 'Flux Manifold rotate button did not update rotation');
    assert.equal(mfRes.placedOk, true, 'Failed to place pipe on Flux Manifold cell (6,7)');
    assert.equal(mfRes.copiedPrefixOk, true, 'Flux Manifold copy did not produce AFM4: blueprint');
    assert.equal(mfRes.bpOpened, true, 'Flux Manifold paste modal did not open');
    assert.equal(mfRes.pastedOk, true, 'AFM4: blueprint paste did not restore pipe');
    assert.equal(mfRes.removedOk, true, 'Right-click did not remove pipe from Flux Manifold');
    assert.equal(mfRes.hasLevelUpUi, false, 'Flux Manifold must have ZERO pipe/sink levelling UI');
    assert.equal(mfRes.hasBracketPrefixes, false, 'Flux Manifold pipe cards must NOT show [ST]/[WH] bracket prefixes');
    assert.ok(mfRes.pipeIconSvgs >= 4, `Expected >= 4 mini SVG pipe preview icons in Manifold palette, got ${mfRes.pipeIconSvgs}`);

    // B2. Early Part 4 (Z10, Ring 2 5x5) Progressive Disclosure on Flux Manifold Pipe Inventory (<= 2 locked pipes!)
    const earlyU4 = createInitialState();
    switchContinuum(earlyU4, 4);
    earlyU4.u4.rift.zone = 10;
    earlyU4.u4.rift.maxZoneRun = 10;
    earlyU4.u4.rift.maxZoneAll = 10;
    earlyU4.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(earlyU4));
    const earlyMf = await cdp.eval(`(() => {
      document.querySelector('[data-tab="manifold"]')?.click();
      const visibleCards = Array.from(document.querySelectorAll('#u4-manifold-palette .u4-mf-pipe-card:not(.hidden)'));
      const lockedVisible = visibleCards.filter((c) => c.classList.contains('locked')).length;
      const unlockedVisible = visibleCards.filter((c) => !c.classList.contains('locked')).length;
      return { totalVisible: visibleCards.length, lockedVisible, unlockedVisible };
    })()`);
    assert.ok(earlyMf.unlockedVisible >= 2, `Expected >= 2 unlocked starter pipes at U4 Z10, got ${earlyMf.unlockedVisible}`);
    assert.ok(earlyMf.lockedVisible <= 2, `Expected <= 2 locked Manifold pipes at U4 Z10 (progressive disclosure), got ${earlyMf.lockedVisible}`);

    // B3. Live CDP hover tooltips on Flux Manifold Source, Wall, Sink, Placed Pipe & Locked Pipe Card (verifies aria-disabled never swallows mouseover!) + Δ0px Rotate toolbar stability
    await cdp.eval(`(() => {
      const pipeBtn = document.querySelector('#u4-manifold-palette .u4-mf-pipe-card:not(.locked):not(.hidden)');
      if (pipeBtn && !pipeBtn.classList.contains('selected')) pipeBtn.click();
      document.querySelector('#u4-manifold-grid [data-mf-cell="85"]')?.click();
    })()`);
    const hoverTipCheck = async (selector, label) => {
      const pt = await cdp.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      })()`);
      assert.ok(pt, `Hover target not found for ${label}: ${selector}`);
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
      await sleep(30);
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
      await sleep(560);
      const tip = await cdp.eval(`(() => {
        const box = document.getElementById('af-tooltip');
        return {
          visible: Boolean(box && !box.classList.contains('hidden')),
          title: box?.querySelector('.af-tip-title')?.textContent?.trim() || '',
          body: box?.querySelector('.af-tip-body')?.textContent?.trim() || '',
        };
      })()`);
      assert.equal(tip.visible, true, `Tooltip #af-tooltip did not appear when hovering ${label} (${selector})`);
      assert.ok(tip.title.length > 0 && tip.body.length > 0, `Tooltip empty when hovering ${label}: ${JSON.stringify(tip)}`);
    };
    await hoverTipCheck('#u4-manifold-grid .mf-source', 'Manifold Source');
    await hoverTipCheck('#u4-manifold-grid .mf-wall', 'Manifold Wall');
    await hoverTipCheck('#u4-manifold-grid .mf-sink', 'Manifold Sink');
    await hoverTipCheck('#u4-manifold-grid [data-mf-cell="85"]', 'Manifold Placed Pipe');
    await hoverTipCheck('#u4-manifold-palette .u4-mf-pipe-card.locked:not(.hidden)', 'Manifold Locked Pipe Card');
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 });

    const mfRotJitter = await cdp.eval(`(() => {
      const elbowBtn = document.querySelector('#u4-manifold-palette [data-mf-pipe="elbow_ccw"]:not(.locked)') || document.querySelector('#u4-manifold-palette [data-mf-pipe="elbow"]:not(.locked)');
      if (elbowBtn && !elbowBtn.classList.contains('selected')) elbowBtn.click();
      const btn = document.getElementById('btn-u4-manifold-rotate');
      const adj = document.getElementById('btn-u4-manifold-clear');
      const prev = document.getElementById('u4-manifold-active-preview');
      const prevSvg = document.getElementById('u4-manifold-preview-svg');
      const xs = [];
      const hs = [];
      const svgs = [];
      for (let i = 0; i < 4; i++) {
        xs.push(Math.round(adj.getBoundingClientRect().left));
        hs.push(Math.round(prev?.getBoundingClientRect().height || 0));
        svgs.push(prevSvg?.innerHTML || '');
        btn.click();
      }
      return { xs, uniqueX: new Set(xs).size, hs, uniqueH: new Set(hs).size, uniqueSvgs: new Set(svgs.filter(Boolean)).size };
    })()`);
    assert.equal(mfRotJitter.uniqueX, 1, `Manifold Rotate button shifted adjacent Clear button across 0°->270°: ${JSON.stringify(mfRotJitter.xs)}`);
    assert.equal(mfRotJitter.uniqueH, 1, `Manifold Active Piece Preview height jittered across 0°->270°: ${JSON.stringify(mfRotJitter.hs)}`);
    assert.ok(mfRotJitter.uniqueSvgs >= 4, `Expected #u4-manifold-preview-svg to render 4 distinct orientations for Elbow across 0°->270°, got ${mfRotJitter.uniqueSvgs}`);

    // Restore late U4 save for Vault & Grid checks below
    await loadSave(buildU4Save());

    // C. Tessellation Vault (chamfered octagonal SVG, Floor Sockets, place/rotate, AFV4 paste, Blessings)
    const vtRes = await cdp.eval(`(() => {
      document.querySelector('[data-tab="vault"]')?.click();
      const svg = document.getElementById('u4-vault-svg');
      const sockets = document.querySelectorAll('#u4-vault-grid .u4-vt-cell.has-socket, #u4-vault-grid [class*="socket"]').length;
      const blessings = document.querySelectorAll('#u4-vault-blessings-list [data-u4-vault-blessing]').length;
      const rotBefore = document.getElementById('u4-vault-rot-label')?.textContent?.trim() || '';
      document.getElementById('btn-u4-vault-rotate')?.click();
      const rotAfter = document.getElementById('u4-vault-rot-label')?.textContent?.trim() || '';

      // Select a plate (only click if not already selected, since clicking toggles off!) and place on a valid interior cell
      const plateBtn = document.querySelector('#u4-vault-palette [data-vt-plate]:not([disabled])');
      if (plateBtn && !plateBtn.classList.contains('selected')) plateBtn.click();
      let placed = false;
      const validCells = Array.from(document.querySelectorAll('#u4-vault-grid [data-vt-r]:not(.void)'));
      for (const vc of validCells) {
        vc.click();
        if (document.getElementById('u4-vault-density-badge')?.textContent && !/0\\//.test(document.getElementById('u4-vault-density-badge').textContent)) {
          placed = true;
          break;
        }
      }

      let copied = '';
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      } catch {}
      document.getElementById('btn-u4-vault-copy')?.click();
      document.getElementById('btn-u4-vault-clear')?.click();
      const densityCleared = document.getElementById('u4-vault-density-badge')?.textContent || '';
      document.getElementById('btn-u4-vault-paste')?.click();
      const ta = document.getElementById('blueprint-textarea');
      if (ta) ta.value = copied;
      document.getElementById('btn-apply-blueprint')?.click();
      const densityAfterPaste = document.getElementById('u4-vault-density-badge')?.textContent || '';

      return {
        hasSvg: Boolean(svg),
        sockets,
        blessings,
        rotChanged: rotBefore !== rotAfter,
        placed,
        copiedPrefixOk: copied.startsWith('AFV4:'),
        clearedOk: /0\\//.test(densityCleared),
        pastedOk: !/0\\//.test(densityAfterPaste),
      };
    })()`);
    assert.equal(vtRes.hasSvg, true, 'Missing #u4-vault-svg');
    assert.ok(vtRes.sockets >= 1, `Expected >= 1 Floor Socket in Tessellation Vault, got ${vtRes.sockets}`);
    assert.ok(vtRes.blessings >= 6, `Expected >= 6 Vault Blessings, got ${vtRes.blessings}`);
    assert.equal(vtRes.rotChanged, true, 'Tessellation Vault rotate button did not update rotation');
    assert.equal(vtRes.placed, true, 'Failed to place polyomino plate in Tessellation Vault');
    assert.equal(vtRes.copiedPrefixOk, true, 'Tessellation Vault copy did not produce AFV4: blueprint');
    assert.equal(vtRes.clearedOk, true, 'Tessellation Vault Clear did not reset density to 0');
    assert.equal(vtRes.pastedOk, true, 'AFV4: blueprint paste did not restore placed plate');

    // C1b. Pointer-Based Drag-and-Drop + Mid-Drag 'R' Rotation + Overlap Rejection in Tessellation Vault
    const vtDragRes = await cdp.eval(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // Paste a clean 2-plate Stage-3 layout: bar_a at (0,2) rot=0 (3 horizontal cells: (0,2),(0,3),(0,4)) & core_a at (4,2) rot=0 (2x2: (4,2),(4,3),(5,2),(5,3))
      document.getElementById('btn-u4-vault-paste')?.click();
      const ta = document.getElementById('blueprint-textarea');
      if (ta) ta.value = 'AFV4:3:bar_a/0/2/0,core_a/4/2/0';
      document.getElementById('btn-apply-blueprint')?.click();
      await wait(60);

      let copied = '';
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      } catch {}
      const readBp = () => {
        copied = '';
        document.getElementById('btn-u4-vault-copy')?.click();
        return copied;
      };
      const cellCenter = (r, c) => {
        const el = document.querySelector('#u4-vault-grid [data-vt-r="' + r + '"][data-vt-c="' + c + '"]');
        el?.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = el.getBoundingClientRect();
        return { el, x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
      };

      const bpInitial = readBp();
      // 1. Valid drag of bar_a from (0,2) -> (1,5) while pressing 'r' mid-drag (rot 0 -> 1 = vertical!)
      const startPt = cellCenter(0, 2);
      const validDst = cellCenter(1, 5);
      startPt.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: startPt.x, clientY: startPt.y }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 1, clientX: validDst.x, clientY: validDst.y }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true, cancelable: true }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 1, clientX: validDst.x, clientY: validDst.y }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: validDst.x, clientY: validDst.y }));
      await wait(60);
      const bpAfterValidDrag = readBp();

      // 2. Invalid overlapping drag of bar_a from (1,5) directly onto core_a at (4,2) -> must REJECT, preserve bpAfterValidDrag, AND deselect cleanly (#949)!
      const newStart = cellCenter(1, 5);
      const badDst = cellCenter(4, 2);
      newStart.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 2, clientX: newStart.x, clientY: newStart.y }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 2, clientX: badDst.x, clientY: badDst.y }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 2, clientX: badDst.x, clientY: badDst.y }));
      await wait(60);
      const bpAfterBadDrag = readBp();
      const deselectedAfterBadDrag = document.querySelectorAll('#u4-vault-palette .u4-vt-plate-card.selected').length === 0;

      // 3. Click-to-place (<6px) with unplaced crook_l1 selected onto occupied core_a cell (4,2) -> must REJECT without moving or selecting core_a!
      const crookBtn = document.querySelector('#u4-vault-palette [data-vt-plate="crook_l1"]:not(.locked)');
      if (crookBtn && !crookBtn.classList.contains('selected')) crookBtn.click();
      const occCell = cellCenter(4, 2);
      occCell.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 3, clientX: occCell.x, clientY: occCell.y }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 3, clientX: occCell.x, clientY: occCell.y }));
      occCell.el.click();
      await wait(60);
      const bpAfterBadClick = readBp();
      const crookStillSelected = Boolean(crookBtn?.classList.contains('selected'));

      // 4. Verify 0px Vault SVG-vs-Grid rect alignment & uniform row heights across all rows!
      const svgRect = document.getElementById('u4-vault-svg')?.getBoundingClientRect();
      const gridRect = document.getElementById('u4-vault-grid')?.getBoundingClientRect();
      const rowHeights = [];
      for (let r = 0; r < 7; r++) {
        const cEl = document.querySelector('#u4-vault-grid [data-vt-r="' + r + '"][data-vt-c="3"]');
        if (cEl) rowHeights.push(cEl.getBoundingClientRect().height);
      }
      const rowHeightSpread = rowHeights.length ? Math.max(...rowHeights) - Math.min(...rowHeights) : 99;
      const svgDelta = svgRect && gridRect
        ? Math.max(Math.abs(svgRect.left - gridRect.left), Math.abs(svgRect.top - gridRect.top), Math.abs(svgRect.width - gridRect.width), Math.abs(svgRect.height - gridRect.height))
        : 99;

      // 5. Verify placing a plate deselects it cleanly + hovering cross_p1 at (3,3) highlights (3,3) itself (centroid-cell anchor, not empty air!)
      document.getElementById('btn-u4-vault-clear')?.click();
      await wait(40);
      const crossBtn = document.querySelector('#u4-vault-palette [data-vt-plate="cross_p1"]:not(.locked)');
      if (crossBtn && !crossBtn.classList.contains('selected')) crossBtn.click();
      const midCell = document.querySelector('#u4-vault-grid [data-vt-r="3"][data-vt-c="3"]');
      midCell?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, cancelable: true }));
      await wait(30);
      const crossCenterIsGhost = Boolean(midCell && (midCell.classList.contains('vt-ghost-ok') || midCell.classList.contains('vt-ghost-bad')));
      midCell?.click();
      await wait(40);
      const deselectedAfterPlace = document.querySelectorAll('#u4-vault-palette .u4-vt-plate-card.selected').length === 0;

      return { bpInitial, bpAfterValidDrag, bpAfterBadDrag, deselectedAfterBadDrag, bpAfterBadClick, crookStillSelected, rowHeightSpread, svgDelta, crossCenterIsGhost, deselectedAfterPlace };
    })()`);
    assert.ok(vtDragRes.bpAfterValidDrag.includes('bar_a/0/5/1'), `Expected pointer-drag + mid-drag R (centroid-anchored) to move & rotate bar_a to (0,5) rot=1, got "${vtDragRes.bpAfterValidDrag}"`);
    assert.equal(vtDragRes.bpAfterBadDrag, vtDragRes.bpAfterValidDrag, `Expected overlapping Vault drop to reject cleanly and preserve placement: "${vtDragRes.bpAfterValidDrag}" vs "${vtDragRes.bpAfterBadDrag}"`);
    assert.equal(vtDragRes.deselectedAfterBadDrag, true, 'Failed/overlapping Vault drag drop must deselect cleanly (#949)');
    assert.equal(vtDragRes.bpAfterBadClick, vtDragRes.bpAfterValidDrag, `Expected clicking occupied Vault cell with another plate selected to reject cleanly: "${vtDragRes.bpAfterValidDrag}" vs "${vtDragRes.bpAfterBadClick}"`);
    assert.equal(vtDragRes.crookStillSelected, true, 'Clicking occupied Vault cell with crook_l1 selected must NOT steal selection to the existing plate');
    assert.ok(vtDragRes.svgDelta <= 1.5, `Expected #u4-vault-svg aligned <=1.5px with #u4-vault-grid, got ${vtDragRes.svgDelta}px`);
    assert.ok(vtDragRes.rowHeightSpread <= 1.5, `Expected uniform Vault row heights (<=1.5px spread), got ${vtDragRes.rowHeightSpread}px`);
    assert.equal(vtDragRes.crossCenterIsGhost, true, 'Hovering cross_p1 at (3,3) must highlight (3,3) itself (centroid-cell anchor, not empty corner air)');
    assert.equal(vtDragRes.deselectedAfterPlace, true, 'Placing a Vault polyomino must deselect it cleanly after placement');

    // C2. Early Part 4 (Z25, Stage 1 5x5) Progressive Disclosure on Vault Plate Inventory (<= 2 locked plates + SVG silhouettes!)
    const earlyVtU4 = createInitialState();
    switchContinuum(earlyVtU4, 4);
    earlyVtU4.u4.rift.zone = 25;
    earlyVtU4.u4.rift.maxZoneRun = 25;
    earlyVtU4.u4.rift.maxZoneAll = 25;
    earlyVtU4.u4.vault.stage = 1;
    earlyVtU4.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(earlyVtU4));
    const earlyVt = await cdp.eval(`(() => {
      document.querySelector('[data-tab="vault"]')?.click();
      const visibleCards = Array.from(document.querySelectorAll('#u4-vault-palette .u4-vt-plate-card:not(.hidden)'));
      const lockedVisible = visibleCards.filter((c) => c.classList.contains('locked')).length;
      const unlockedVisible = visibleCards.filter((c) => !c.classList.contains('locked')).length;
      const svgIcons = visibleCards.filter((c) => c.querySelector('svg')).length;
      return { totalVisible: visibleCards.length, lockedVisible, unlockedVisible, svgIcons };
    })()`);
    assert.ok(earlyVt.unlockedVisible >= 2, `Expected >= 2 unlocked Vault plates at U4 Z25, got ${earlyVt.unlockedVisible}`);
    assert.ok(earlyVt.lockedVisible <= 2, `Expected <= 2 locked Vault plates at U4 Z25 (progressive disclosure), got ${earlyVt.lockedVisible}`);
    assert.equal(earlyVt.svgIcons, earlyVt.totalVisible, `Expected every visible Vault plate card to render an SVG silhouette (${earlyVt.svgIcons}/${earlyVt.totalVisible})`);
    const vtRotJitter = await cdp.eval(`(() => {
      const lBtn = document.querySelector('#u4-vault-palette [data-vt-plate="crook_l1"]:not(.locked)') || document.querySelector('#u4-vault-palette .u4-vt-plate-card:not(.locked)');
      if (lBtn && !lBtn.classList.contains('selected')) lBtn.click();
      const btn = document.getElementById('btn-u4-vault-rotate');
      const adj = document.getElementById('btn-u4-vault-clear');
      const prev = document.getElementById('u4-vault-active-preview');
      const prevSvg = document.getElementById('u4-vault-preview-svg');
      const xs = [];
      const hs = [];
      const svgs = [];
      for (let i = 0; i < 4; i++) {
        xs.push(Math.round(adj.getBoundingClientRect().left));
        hs.push(Math.round(prev?.getBoundingClientRect().height || 0));
        svgs.push(prevSvg?.innerHTML || '');
        btn.click();
      }
      return { xs, uniqueX: new Set(xs).size, hs, uniqueH: new Set(hs).size, uniqueSvgs: new Set(svgs.filter(Boolean)).size };
    })()`);
    assert.equal(vtRotJitter.uniqueX, 1, `Vault Rotate button shifted adjacent Clear button across 0°->270°: ${JSON.stringify(vtRotJitter.xs)}`);
    assert.equal(vtRotJitter.uniqueH, 1, `Vault Active Piece Preview height jittered across 0°->270°: ${JSON.stringify(vtRotJitter.hs)}`);
    assert.ok(vtRotJitter.uniqueSvgs >= 2, `Expected #u4-vault-preview-svg to update orientation across 0°->270°, got ${vtRotJitter.uniqueSvgs}`);
    await loadSave(buildU4Save());

    // D. Axiom Circuit SVG Traces (>0 lines on populated grid), Symmetric Thermal Gauge (50% at 0 Heat) & Rule 5 Hover-Formula Guardrail on all visible scaling Axiom Perks
    const u4Extra = await cdp.eval(`(async () => {
      document.querySelector('[data-tab="grid"]')?.click();
      // Paste a 4x4 blueprint with perimeter_anchor + war_spire + knight_relay + diagonal_lens to verify SVG traces render!
      document.getElementById('btn-grid-paste-bp')?.click();
      const bpTa = document.getElementById('blueprint-textarea');
      if (bpTa) bpTa.value = 'AFG4:4:war_spire,perimeter_anchor,war_spire,war_spire,perimeter_anchor,bastion_core,war_spire,bastion_core,war_spire,bastion_core,war_spire,perimeter_anchor,pyro_igniter,bastion_core,perimeter_anchor,bastion_core';
      document.getElementById('btn-apply-blueprint')?.click();
      await new Promise((r) => setTimeout(r, 120));
      const traceLines = document.querySelectorAll('#grid-synergy-svg line').length;

      document.getElementById('btn-grid-clear')?.click();
      await new Promise((r) => setTimeout(r, 220));
      const tgMarkerLeft = document.getElementById('u3-tg-marker')?.style?.left || '';

      document.querySelector('[data-tab="prestige"]')?.click();
      const scalingPerks = Array.from(document.querySelectorAll('#u4-perks-list .upgrade-row:not(.hidden)')).filter((r) => r.querySelector('[data-u4-perk-max]'));
      const missingFormulas = scalingPerks
        .filter((r) => {
          const f = r.dataset?.tipFormula || '';
          return !f.includes('→') || /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(f);
        })
        .map((r) => r.querySelector('[data-u4-perk]')?.dataset?.u4Perk || 'unknown');
      return { traceLines, tgMarkerLeft, scalingCount: scalingPerks.length, missingFormulas };
    })()`);
    assert.ok(u4Extra.traceLines > 0, `Expected #grid-synergy-svg line count > 0 on populated Axiom Circuit Grid, got ${u4Extra.traceLines}`);
    assert.equal(parseFloat(u4Extra.tgMarkerLeft), 50, `Expected U4 Thermal Gauge marker at 50% at 0 Heat, got "${u4Extra.tgMarkerLeft}"`);
    assert.ok(u4Extra.scalingCount >= 10, `Expected >= 10 visible scaling Axiom Perks, got ${u4Extra.scalingCount}`);
    assert.deepEqual(u4Extra.missingFormulas, [], `Scaling Axiom Perks missing Rule 5 Now -> Next formula on hover: ${u4Extra.missingFormulas.join(', ')}`);

    // E. Flux Manifold Pointer-Event Drag-and-Drop + Mid-Drag 'R' Rotation + Wall Rejection (#933),
    //    Zero undefined/NaN in visible .tab-panel.active innerText across ALL Part 4 tabs,
    //    Styled #tiers-list buttons (no default white browser buttons), Every-25 Forge subtitle,
    //    & Scientific Notation respected by #gather-amount (#934)!
    const mfDragAndAudit = await cdp.eval(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('[data-tab="manifold"]')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      document.getElementById('btn-u4-manifold-paste')?.click();
      const ta = document.getElementById('blueprint-textarea');
      if (ta) ta.value = 'AFM4:6:97:elbow_ccw:0';
      document.getElementById('btn-apply-blueprint')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      await wait(60);

      let copied = '';
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      } catch {}
      const readBp = () => {
        copied = '';
        document.getElementById('btn-u4-manifold-copy')?.click();
        return copied;
      };
      const centerOf = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        return { el, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };

      // 1. Valid pointer-drag 97 -> 98 with mid-drag 'R' rotation (rot 0 -> 1) + verify cursor-following #u4-mf-drag-ghost SVG!
      const src = centerOf('#u4-manifold-grid [data-mf-cell="97"]');
      const dst = centerOf('#u4-manifold-grid [data-mf-cell="98"]');
      src.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 11, clientX: src.x, clientY: src.y }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 11, clientX: dst.x, clientY: dst.y }));
      const ghostEl = document.getElementById('u4-mf-drag-ghost');
      const ghostVisibleMidDrag = Boolean(ghostEl && !ghostEl.classList.contains('hidden') && ghostEl.innerHTML.trim().length > 0);
      const ghostSvgBeforeR = ghostEl?.innerHTML || '';
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true, cancelable: true }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 11, clientX: dst.x, clientY: dst.y }));
      const ghostSvgAfterR = ghostEl?.innerHTML || '';
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 11, clientX: dst.x, clientY: dst.y }));
      await wait(60);
      const ghostHiddenAfterDrop = Boolean(!ghostEl || ghostEl.classList.contains('hidden'));
      const bpAfterDrag = readBp();

      // 2. Invalid pointer-drag 98 -> .mf-wall must reject cleanly and preserve bpAfterDrag
      const src2 = centerOf('#u4-manifold-grid [data-mf-cell="98"]');
      const wall = centerOf('#u4-manifold-grid .mf-wall');
      src2.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 12, clientX: src2.x, clientY: src2.y }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 12, clientX: wall.x, clientY: wall.y }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 12, clientX: wall.x, clientY: wall.y }));
      await wait(60);
      const bpAfterWall = readBp();

      // 2b. Click-to-replace different pipe vs click-same-to-rotate (#966):
      //     Cell 98 currently holds elbow_ccw; select 'straight' and click cell 98 -> replaces with 'straight'!
      //     Click cell 98 again with 'straight' still selected -> rotates 90°!
      const strBtn = document.querySelector('#u4-manifold-palette [data-mf-pipe="straight"]:not(.locked)');
      if (strBtn && !strBtn.classList.contains('selected')) strBtn.click();
      const cell98 = document.querySelector('#u4-manifold-grid [data-mf-cell="98"]');
      cell98?.click();
      await wait(40);
      const bpAfterReplace = readBp();
      cell98?.click();
      await wait(40);
      const bpAfterSameRotate = readBp();

      // 3. Sweep all visible Part 4 tabs for undefined / NaN / Infinity in visible .tab-panel.active innerText
      //    AND verify every visible [data-tip-title] element has a non-empty dataset.tipBody (#973)!
      const badPanelTexts = [];
      const emptyTipBodies = [];
      const tabBtns = Array.from(document.querySelectorAll('.tabs [data-tab]:not(.hidden)'));
      for (const tb of tabBtns) {
        tb.click();
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        await wait(30);
        const panel = document.querySelector('.tab-panel.active');
        const txt = panel?.innerText || '';
        const m = txt.match(/\\b(undefined|NaN|Infinity)\\b/);
        if (m) badPanelTexts.push({ tab: tb.dataset.tab, match: m[0] });
        for (const tipEl of Array.from(panel?.querySelectorAll('[data-tip-title]') || [])) {
          if (tipEl.classList.contains('hidden') || tipEl.closest('.hidden')) continue;
          const title = (tipEl.dataset.tipTitle || '').trim();
          const body = (tipEl.dataset.tipBody || '').trim();
          if (title && !body) {
            emptyTipBodies.push({ tab: tb.dataset.tab, id: tipEl.id || tipEl.className.slice(0, 30), title });
          }
        }
      }

      // 4. Check Forge #tiers-list buttons are styled (no default white browser button) + Every 25 subtitle
      document.querySelector('[data-tab="forge"]')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      await wait(30);
      const forgeSub = document.getElementById('forge-conduits-sub')?.textContent?.trim() || '';
      const unstyledTierBtns = Array.from(document.querySelectorAll('#tiers-list button'))
        .filter((b) => {
          const cs = getComputedStyle(b);
          const bg = cs.backgroundColor;
          const img = cs.backgroundImage;
          return img === 'none' && (bg === 'rgb(239, 239, 239)' || bg === 'rgb(255, 255, 255)' || bg === 'rgba(0, 0, 0, 0)');
        })
        .map((b) => b.textContent?.trim());

      return {
        bpAfterDrag,
        bpAfterWall,
        bpAfterReplace,
        bpAfterSameRotate,
        ghostVisibleMidDrag,
        ghostRotatedOnR: ghostSvgBeforeR !== ghostSvgAfterR && ghostSvgAfterR.length > 0,
        ghostHiddenAfterDrop,
        badPanelTexts,
        emptyTipBodies,
        forgeSub,
        unstyledTierBtns,
      };
    })()`);
    assert.equal(mfDragAndAudit.ghostVisibleMidDrag, true, 'Expected floating cursor-following #u4-mf-drag-ghost SVG to appear during Manifold drag');
    assert.equal(mfDragAndAudit.ghostRotatedOnR, true, 'Expected #u4-mf-drag-ghost SVG to rotate live on mid-drag R');
    assert.equal(mfDragAndAudit.ghostHiddenAfterDrop, true, 'Expected #u4-mf-drag-ghost to hide cleanly on pointerup');
    assert.ok(mfDragAndAudit.bpAfterDrag.includes('98:elbow_ccw:1'), `Expected Manifold pointer-drag + mid-drag R to move & rotate elbow_ccw to 98:elbow_ccw:1, got "${mfDragAndAudit.bpAfterDrag}"`);
    assert.equal(mfDragAndAudit.bpAfterWall, mfDragAndAudit.bpAfterDrag, `Expected Manifold drop onto Wall to reject cleanly: "${mfDragAndAudit.bpAfterDrag}" vs "${mfDragAndAudit.bpAfterWall}"`);
    assert.ok(mfDragAndAudit.bpAfterReplace.includes('98:straight:'), `Expected clicking placed elbow_ccw with straight selected to replace it, got "${mfDragAndAudit.bpAfterReplace}"`);
    assert.notEqual(mfDragAndAudit.bpAfterSameRotate, mfDragAndAudit.bpAfterReplace, `Expected clicking placed straight with straight selected to rotate it 90°: "${mfDragAndAudit.bpAfterReplace}" vs "${mfDragAndAudit.bpAfterSameRotate}"`);
    assert.deepEqual(mfDragAndAudit.badPanelTexts, [], `Found undefined/NaN/Infinity in visible Part 4 tab text: ${JSON.stringify(mfDragAndAudit.badPanelTexts)}`);
    assert.deepEqual(mfDragAndAudit.emptyTipBodies, [], `Found visible [data-tip-title] elements with empty dataset.tipBody in Part 4: ${JSON.stringify(mfDragAndAudit.emptyTipBodies)}`);
    assert.ok(/Every 25 bought/i.test(mfDragAndAudit.forgeSub), `Expected U4 Forge subtitle to mention "Every 25 bought", got "${mfDragAndAudit.forgeSub}"`);
    assert.deepEqual(mfDragAndAudit.unstyledTierBtns, [], `Found unstyled white/transparent #tiers-list buttons in U4: ${JSON.stringify(mfDragAndAudit.unstyledTierBtns)}`);

    // F. Scientific Notation respected by #gather-amount (Condense Aether) in Part 4 + non-zero gain + Space never produces NaN!
    const sciU4 = createInitialState();
    switchContinuum(sciU4, 4);
    sciU4.settings.notation = 'scientific';
    sciU4.u4.perks.axiom_forge_amp = 100;
    sciU4.u4.rift.maxZoneRun = 200;
    sciU4.u4.rift.maxZoneAll = 200;
    for (let i = 0; i < sciU4.u4.tiers.length; i++) sciU4.u4.tiers[i] = { amount: 50, bought: 50 };
    sciU4.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(sciU4));
    const sciGather = await cdp.eval(`(() => {
      document.querySelector('[data-tab="forge"]')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      const gatherText = document.getElementById('gather-amount')?.textContent?.trim() || '';
      const gatherTip = document.getElementById('btn-gather')?.dataset?.tipFormula || '';
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      const hdrAetherAfterSpace = document.getElementById('hdr-aether')?.textContent?.trim() || '';
      return { gatherText, gatherTip, hdrAetherAfterSpace };
    })()`);
    assert.ok(!/^\+0\b/.test(sciGather.gatherText), `Expected #gather-amount > 0 in Part 4, got "${sciGather.gatherText}"`);
    assert.ok(!/\b(undefined|NaN|Infinity)\b/.test(sciGather.gatherTip), `Found undefined/NaN in #btn-gather tooltip: "${sciGather.gatherTip}"`);
    assert.ok(!/\bNaN\b/.test(sciGather.hdrAetherAfterSpace) && sciGather.hdrAetherAfterSpace !== '0', `Pressing Space in Part 4 corrupted or zeroed Aether: "${sciGather.hdrAetherAfterSpace}"`);
    assert.ok(/e\+\d+/i.test(sciGather.gatherText) || !/\d+(K|M|B|T|Qa|Qi|Sx)\b/.test(sciGather.gatherText), `Expected #gather-amount to respect scientific notation (no standard K/M/Qa suffix), got "${sciGather.gatherText}"`);

    // G. Fresh Part 4 Z1 (0 Realignments): Citadel Trials card must show >= 1 upcoming locked Trial row with disabled button (#974)
    const freshU4 = createInitialState();
    switchContinuum(freshU4, 4);
    freshU4.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(freshU4));
    const freshTrials = await cdp.eval(`(() => {
      document.querySelector('[data-tab="prestige"]')?.click();
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      const rows = Array.from(document.querySelectorAll('#u4-challenges-list .challenge-row:not(.hidden), #u4-challenges-list > div:not(.hidden)'));
      const lockedRows = rows.filter((r) => r.classList.contains('locked'));
      const firstBtn = lockedRows[0]?.querySelector('button');
      return {
        visibleCount: rows.length,
        lockedCount: lockedRows.length,
        firstBtnDisabled: Boolean(firstBtn && firstBtn.disabled),
        firstRowText: lockedRows[0]?.textContent?.trim()?.slice(0, 80) || '',
      };
    })()`);
    assert.ok(freshTrials.visibleCount >= 1 && freshTrials.lockedCount >= 1, `Expected fresh U4 Z1 Citadel Trials card to show >= 1 upcoming locked Trial row, got ${JSON.stringify(freshTrials)}`);
    assert.equal(freshTrials.firstBtnDisabled, true, `Expected upcoming locked Trial button at fresh U4 Z1 to be disabled: ${JSON.stringify(freshTrials)}`);

    // H. SVG Favicon check on index.html (#996)
    const idxFav = await cdp.eval(`(async () => {
      const link = document.querySelector('head link[rel="icon"]');
      const href = link?.href || '';
      const type = link?.getAttribute('type') || '';
      if (!href) return { hasLink: false };
      const resp = await fetch(href);
      const ct = resp.headers.get('content-type') || '';
      const body = await resp.text();
      return { hasLink: true, type, status: resp.status, ct, isSvg: /<svg\\b/i.test(body) };
    })()`);
    assert.equal(idxFav.hasLink, true, 'index.html missing <link rel="icon">');
    assert.equal(idxFav.type, 'image/svg+xml', `index.html favicon type mismatch: "${idxFav.type}"`);
    assert.equal(idxFav.status, 200, `index.html favicon HTTP status ${idxFav.status}`);
    assert.ok(/image\/svg\+xml/i.test(idxFav.ct), `index.html favicon Content-Type not image/svg+xml: "${idxFav.ct}"`);
    assert.equal(idxFav.isSvg, true, 'index.html favicon body does not contain <svg');
  });

  it('9. 34-Phase Codex Wiki (Auto-Detect U4 Phase 33, 62+ Blueprints, 0 Meltdowns) & Global Runtime Error Gate', async () => {
    await loadSave(buildU4Save({ zone: 210 }), '/wiki.html');
    const wiki = await cdp.eval(`(() => {
      const initialActivePhase = document.querySelector('#phase-pills [data-phase].active')?.dataset?.phase || '';
      const phaseBtns = Array.from(document.querySelectorAll('#phase-pills [data-phase]'));
      const phase34Btn = document.querySelector('#phase-pills [data-phase="34"]');
      if (phase34Btn) phase34Btn.click();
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
            const hotBadge = card?.querySelector('.circuit-badge.hot');
            if (hotBadge && /MELTDOWN/i.test(hotBadge.textContent || '')) meltdownCount++;
          }
        }
        const txt = document.body.innerText || '';
        const badM = txt.match(/.{0,30}(\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b).{0,30}/);
        if (badM) hasBad = tid + ': ' + badM[0];
      }
      const hasPhase34 = Boolean(phase34Btn) && /XXXIV\\b/i.test(phase34Btn.textContent || '');
      return { initialActivePhase, phaseCount: phaseBtns.length, bpCount: seenBlueprints.size, meltdownCount, hasPhase34, hasBad };
    })()`);

    assert.equal(wiki.initialActivePhase, '33', `Expected wiki.html to auto-select Phase 33 for U4 Z210 save, got "${wiki.initialActivePhase}"`);
    assert.equal(wiki.hasPhase34, true, 'Wiki missing Phase XXXIV');
    assert.ok(wiki.phaseCount >= 34, `Expected >= 34 phases in wiki, got ${wiki.phaseCount}`);
    assert.ok(wiki.bpCount >= 62, `Expected >= 62 blueprints in wiki, got ${wiki.bpCount}`);
    assert.equal(wiki.meltdownCount, 0, `Expected 0 Meltdown blueprints in wiki, got ${wiki.meltdownCount}`);
    assert.equal(wiki.hasBad, false, `Wiki contains NaN/Infinity/undefined: ${wiki.hasBad}`);

    // SVG Favicon check on wiki.html (#996)
    const wikiFav = await cdp.eval(`(async () => {
      const link = document.querySelector('head link[rel="icon"]');
      const href = link?.href || '';
      const type = link?.getAttribute('type') || '';
      if (!href) return { hasLink: false };
      const resp = await fetch(href);
      const ct = resp.headers.get('content-type') || '';
      const body = await resp.text();
      return { hasLink: true, type, status: resp.status, ct, isSvg: /<svg\\b/i.test(body) };
    })()`);
    assert.equal(wikiFav.hasLink, true, 'wiki.html missing <link rel="icon">');
    assert.equal(wikiFav.type, 'image/svg+xml', `wiki.html favicon type mismatch: "${wikiFav.type}"`);
    assert.equal(wikiFav.status, 200, `wiki.html favicon HTTP status ${wikiFav.status}`);
    assert.ok(/image\/svg\+xml/i.test(wikiFav.ct), `wiki.html favicon Content-Type not image/svg+xml: "${wikiFav.ct}"`);
    assert.equal(wikiFav.isSvg, true, 'wiki.html favicon body does not contain <svg');

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx errors: ${httpErrors.join(' | ')}`);
  });

  it('10. Baseline Time Advancement: Live Foreground Ticking & Boot Offline Progress Modal', async () => {
    const buildClockSave = (lastTickAt) => {
      const s = createInitialState(lastTickAt);
      s.aether = 100;
      s.tiers[0].amount = 5;
      s.tiers[0].bought = 5;
      s.overdrive.bankSeconds = 60;
      s.overdrive.active = true;
      s.lastTickAt = lastTickAt;
      s.seenTutorials = ALL_TUTORIALS;
      return encodeSave(s);
    };

    // A. Live foreground ticking advances Aether smoothly (~5/s base, ~10/s with Overdrive)
    await loadSave(buildClockSave(Date.now()));
    const readSavedState = async () => {
      const raw = await cdp.eval(`(() => {
        document.getElementById('btn-manual-save')?.click();
        return localStorage.getItem('aetherforge_save_v1') || '';
      })()`);
      assert.ok(raw.length > 0, 'Expected localStorage save after clicking Save');
      return decodeSave(raw);
    };
    const beforeLive = await readSavedState();
    await sleep(350);
    const afterLive = await readSavedState();
    assert.ok(afterLive.aether > beforeLive.aether + 1, `Expected foreground ticking to advance Aether (${beforeLive.aether} -> ${afterLive.aether})`);

    // B. Reloading a 5-minute-old save applies offline progress and opens #offline-modal
    await loadSave(buildClockSave(Date.now() - 300_000), '/', { keepModals: true });
    const bootOff = await cdp.eval(`(() => {
      const modal = document.getElementById('offline-modal');
      const summary = document.getElementById('offline-summary')?.textContent || '';
      const raw = localStorage.getItem('aetherforge_save_v1') || '';
      return { modalOpen: Boolean(modal && !modal.classList.contains('hidden')), summary, raw };
    })()`);
    assert.equal(bootOff.modalOpen, true, 'Expected #offline-modal to open on boot after 5m offline');
    assert.match(bootOff.summary, /5m/, `Expected offline summary to mention 5m, got "${bootOff.summary}"`);
    const bootState = decodeSave(bootOff.raw);
    assert.ok(bootState.aether >= 1_200, `Expected 5m boot offline progress to grant >= 1,200 Aether, got ${bootState.aether}`);

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx errors: ${httpErrors.join(' | ')}`);
  });

  it('11. Mobile Background Resume: Short Tab Switch (25s), Phone Lock (10m), pagehide/pageshow & Backwards Clock Skew', async () => {
    const s = createInitialState(Date.now());
    s.aether = 100;
    s.tiers[0].amount = 5;
    s.tiers[0].bought = 5;
    s.overdrive.bankSeconds = 60;
    s.overdrive.active = true;
    s.lastTickAt = Date.now();
    s.seenTutorials = ALL_TUTORIALS;
    await loadSave(encodeSave(s));

    // Install controllable wall clock (Date.now), frozen monotonic clock (performance.now), and document.hidden
    await cdp.eval(`(() => {
      const origDateNow = Date.now.bind(Date);
      const origPerfNow = performance.now.bind(performance);
      window.__clockOffsetMs = 0;
      window.__freezePerf = false;
      window.__frozenPerfVal = origPerfNow();
      window.__mockHidden = false;
      Date.now = () => origDateNow() + window.__clockOffsetMs;
      performance.now = () => (window.__freezePerf ? window.__frozenPerfVal : origPerfNow());
      window.__setHidden = (hidden) => {
        window.__mockHidden = hidden;
        if (hidden) {
          window.__frozenPerfVal = origPerfNow();
          window.__freezePerf = true;
        } else {
          window.__freezePerf = false;
        }
        document.dispatchEvent(new Event('visibilitychange'));
      };
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => window.__mockHidden,
      });
    })()`);

    const readState = async (clickSave = true) => {
      const raw = await cdp.eval(`(() => {
        ${clickSave ? "document.getElementById('btn-manual-save')?.click();" : ''}
        return localStorage.getItem('aetherforge_save_v1') || '';
      })()`);
      return decodeSave(raw);
    };

    // A. Short 25s background tab switch (performance.now frozen, Date.now +25s)
    // With 5 T1 (~10/s under Overdrive), 25s yields ~250 Aether (vs ~10 if clamped to 1s).
    await cdp.eval(`window.__setHidden(true)`);
    const beforeShort = await readState(false);
    await cdp.eval(`window.__clockOffsetMs += 25_000; window.__setHidden(false);`);
    await sleep(100);
    const shortDom = await cdp.eval(`(() => {
      const modal = document.getElementById('offline-modal');
      return { modalOpen: Boolean(modal && !modal.classList.contains('hidden')) };
    })()`);
    const afterShort = await readState(true);
    const shortGain = afterShort.aether - beforeShort.aether;
    assert.ok(shortGain >= 100, `Expected 25s background tab switch to gain >= 100 Aether (not clamped to 1s), got ${shortGain}`);
    assert.equal(shortDom.modalOpen, false, 'Short 25s tab switch should NOT open #offline-modal');
    assert.equal(afterShort.overdrive.active, true, 'Short 25s tab switch should keep Overdrive active');

    // B. Long 10-minute phone lock suspend (performance.now frozen, Date.now +600s)
    // With 5 T1 (~5/s base), 10m yields ~3,000 Aether and opens #offline-modal.
    await cdp.eval(`window.__setHidden(true)`);
    const beforeLong = await readState(false);
    await cdp.eval(`window.__clockOffsetMs += 600_000; window.__setHidden(false);`);
    await sleep(100);
    const longDom = await cdp.eval(`(() => {
      const modal = document.getElementById('offline-modal');
      const summary = document.getElementById('offline-summary')?.textContent || '';
      return { modalOpen: Boolean(modal && !modal.classList.contains('hidden')), summary };
    })()`);
    const afterLong = await readState(true);
    const longGain = afterLong.aether - beforeLong.aether;
    assert.ok(longGain >= 2_500, `Expected 10m phone lock to gain >= 2,500 Aether, got ${longGain}`);
    assert.equal(longDom.modalOpen, true, 'Long 10m phone lock should open #offline-modal');
    assert.match(longDom.summary, /10m/, `Expected offline modal summary to mention 10m, got "${longDom.summary}"`);
    await cdp.eval(`document.getElementById('btn-ok-offline')?.click()`);

    // C. pagehide save flush + pageshow bfcache restore after 2 minutes (~600 Aether)
    await cdp.eval(`window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))`);
    const beforePageShow = await readState(false);
    await cdp.eval(`window.__clockOffsetMs += 120_000; window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));`);
    await sleep(100);
    const afterPageShow = await readState(true);
    const pageShowGain = afterPageShow.aether - beforePageShow.aether;
    assert.ok(pageShowGain >= 500, `Expected 2m pageshow restore to gain >= 500 Aether, got ${pageShowGain}`);
    await cdp.eval(`document.getElementById('btn-ok-offline')?.click()`);

    // D. Backwards NTP clock jump (-30s) must never produce NaN or reduce Aether
    const beforeBack = await readState(true);
    await cdp.eval(`window.__clockOffsetMs -= 30_000`);
    await sleep(150);
    const afterBack = await readState(true);
    assert.ok(Number.isFinite(afterBack.aether) && afterBack.aether >= beforeBack.aether, `Backwards clock jump corrupted Aether (${beforeBack.aether} -> ${afterBack.aether})`);

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx errors: ${httpErrors.join(' | ')}`);
  });
});

