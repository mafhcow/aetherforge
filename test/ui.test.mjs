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

describe('Aetherforge Automated Browser UI & Interaction Regression Suite', { timeout: 120000 }, () => {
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

  it('1. Grid Drag-and-Drop & Swap works across all 3 Continua (U1, U2, U3)', async () => {
    const cases = [
      { label: 'U1', save: buildU1Save(), placed: [Object.keys(GRID_NODES)[0], Object.keys(GRID_NODES)[1]] },
      { label: 'U2', save: buildU2Save(), placed: [Object.keys(U2_GRID_NODES)[0], Object.keys(U2_GRID_NODES)[1]] },
      { label: 'U3', save: buildU3Save(), placed: [Object.keys(U3_GRID_NODES)[0], Object.keys(U3_GRID_NODES)[1], Object.keys(U3_GRID_NODES)[2]] },
    ];
    for (const tc of cases) {
      await loadSave(tc.save);
      const res = await cdp.eval(`(() => {
        document.querySelector('[data-tab="grid"]')?.click();
        const grid = document.getElementById('resonance-grid');
        const palette = document.getElementById('node-palette');
        const getCell = (idx) => grid.querySelector('[data-cell="' + idx + '"]');
        const cellLabel = (el) => (el?.querySelector('.grid-cell-name')?.textContent?.trim() || '') + '|' + (el?.querySelector('.grid-cell-symbol')?.textContent?.trim() || '');

        const isFilled = (el) => Boolean(el?.draggable) && (el.classList.contains('occupied') || el.classList.contains('filled'));
        const c0 = getCell(0), c1 = getCell(1), c2 = getCell(2);
        const c0Before = cellLabel(c0);
        const c1Before = cellLabel(c1);
        const flags = {
          c0Draggable: c0?.draggable,
          c1Draggable: c1?.draggable,
          c2Draggable: c2?.draggable,
          c0Occupied: isFilled(c0),
          c2Empty: !isFilled(c2),
        };

        const alreadyPlaced = new Set(${JSON.stringify(tc.placed)});
        const palItems = Array.from(palette.querySelectorAll('[data-node-id]'));
        const unlockedPal = palItems.find((el) => !el.disabled && !el.classList.contains('locked') && !alreadyPlaced.has(el.dataset.nodeId));
        flags.unlockedPalDraggable = unlockedPal?.draggable;

        function simDragDrop(fromEl, toEl) {
          const dt = new DataTransfer();
          fromEl.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
          toEl.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
          toEl.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
          fromEl.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
        }

        // Cell <-> Cell swap
        simDragDrop(getCell(0), getCell(1));
        const c0AfterSwap = cellLabel(getCell(0));
        const c1AfterSwap = cellLabel(getCell(1));

        // Cell -> Empty cell move
        simDragDrop(getCell(1), getCell(2));
        const c1OccupiedAfterMove = isFilled(getCell(1));
        const c2AfterMove = cellLabel(getCell(2));

        // Palette -> Empty cell drop
        simDragDrop(unlockedPal, getCell(3));
        const c3OccupiedAfterPal = isFilled(getCell(3));

        // Right-click clear
        getCell(3).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
        const c3OccupiedAfterClear = isFilled(getCell(3));

        return {
          flags,
          swapOk: c0AfterSwap === c1Before && c1AfterSwap === c0Before && c0Before !== c1Before,
          moveOk: !c1OccupiedAfterMove && c2AfterMove === c1AfterSwap,
          palOk: Boolean(c3OccupiedAfterPal),
          clearOk: !c3OccupiedAfterClear,
        };
      })()`);

      assert.equal(res.flags.c0Draggable, true, `${tc.label}: occupied cell 0 should be draggable`);
      assert.equal(res.flags.c1Draggable, true, `${tc.label}: occupied cell 1 should be draggable`);
      assert.equal(res.flags.c2Draggable, false, `${tc.label}: empty cell 2 should not be draggable`);
      assert.equal(res.flags.unlockedPalDraggable, true, `${tc.label}: unlocked palette item should be draggable`);
      assert.equal(res.swapOk, true, `${tc.label}: cell<->cell drag swap failed`);
      assert.equal(res.moveOk, true, `${tc.label}: cell->empty drag move failed`);
      assert.equal(res.palOk, true, `${tc.label}: palette->cell drag drop failed`);
      assert.equal(res.clearOk, true, `${tc.label}: right-click clear failed`);
    }
  });

  it('2. Harmonic Prism Conduit Drag-and-Drop & Swap preserves tile levels and renders SVG flow', async () => {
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

      return {
        flagsOk: c0Before.draggable && c1Before.draggable && !c2Before.draggable && Boolean(palItem?.draggable),
        swapOk: c0Swap.name === c1Before.name && c0Swap.lv === 'Lv.2' && c1Swap.name === c0Before.name && c1Swap.lv === 'Lv.4',
        moveOk: !c1Move.draggable && c2Move.draggable && c2Move.name === c1Swap.name && c2Move.lv === 'Lv.4',
        palOk: c3Pal.draggable && c3Pal.name.length > 0,
        clearOk: !c3Clear.draggable && c3Clear.name === '',
        svgCount,
      };
    })()`);

    assert.equal(res.flagsOk, true, 'Conduit draggable flags mismatch');
    assert.equal(res.swapOk, true, 'Conduit cell<->cell swap did not preserve tile type & level');
    assert.equal(res.moveOk, true, 'Conduit cell->empty move did not preserve tile type & level');
    assert.equal(res.palOk, true, 'Conduit palette->cell drag drop failed');
    assert.equal(res.clearOk, true, 'Conduit right-click clear failed');
    assert.ok(res.svgCount > 0, `Expected non-empty #u3-conduit-flow-svg, got ${res.svgCount} primitives`);
  });

  it('3. Stellar Astrolabe Interactive Controls (Body/Gear/Slot, Unique Body disabling, SVG clockwork)', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      document.querySelector('[data-tab="astrolabe"]')?.click();
      const svgCount = document.querySelectorAll('#u3-astrolabe-svg circle, #u3-astrolabe-svg line, #u3-astrolabe-svg text').length;

      const body0 = document.querySelector('[data-ast-ring-body="0"]');
      const body1 = document.querySelector('[data-ast-ring-body="1"]');
      const gear0 = document.querySelector('[data-ast-ring-gear="0"]');
      const plus0 = document.querySelector('[data-ast-slot-delta="1"][data-ast-ring="0"]');
      const slotVal0 = plus0?.closest('.u3-ring-slot-ctrl')?.querySelector('.ast-slot-val');

      // Pick a distinct body on ring 0
      const targetBody = Array.from(body0.options).find((o) => o.value && !o.disabled && o.value !== body1.value)?.value;
      body0.value = targetBody;
      body0.dispatchEvent(new Event('change', { bubbles: true }));

      // Verify Unique Body disabling on ring 1
      const ring1Opt = Array.from(body1.options).find((o) => o.value === targetBody);
      const uniqueDisabled = Boolean(ring1Opt?.disabled);

      // Change gear on ring 0
      const newGear = Array.from(gear0.options).find((o) => o.value !== gear0.value)?.value;
      gear0.value = newGear;
      gear0.dispatchEvent(new Event('change', { bubbles: true }));
      const gearUpdated = gear0.value === newGear;

      // Increment start slot on ring 0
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

  it('4. Prestige Confirmation Modals (open, Cancel preserves state, Confirm executes reset) across U1, U2, U3', async () => {
    const cases = [
      { label: 'U1 Collapse', save: buildU1Save(), btnId: 'btn-collapse' },
      { label: 'U2 Fracture', save: buildU2Save(), btnId: 'btn-u2-fracture' },
      { label: 'U3 Ascension', save: buildU3Save(), btnId: 'btn-u3-ascend' },
    ];
    for (const tc of cases) {
      await loadSave(tc.save);
      const res = await cdp.eval(`(() => {
        document.querySelector('[data-tab="prestige"]')?.click();
        const trigger = document.getElementById(${JSON.stringify(tc.btnId)});
        const modal = document.getElementById('prestige-confirm-modal');
        const btnCancel = document.getElementById('btn-cancel-pr-confirm');
        const btnOk = document.getElementById('btn-ok-pr-confirm');
        const zoneBefore = document.getElementById('hdr-zone')?.textContent?.trim() || '';

        trigger.click();
        const openedFirst = !modal.classList.contains('hidden');
        const titleText = document.getElementById('pr-confirm-title')?.textContent?.trim() || '';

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
          titleText,
          closedAfterCancel,
          cancelPreserved: zoneAfterCancel === zoneBefore,
          openedSecond,
          closedAfterConfirm,
          confirmResetZone: zoneAfterConfirm !== zoneBefore && /\\b1\\b/.test(zoneAfterConfirm),
          zoneBefore,
          zoneAfterConfirm,
        };
      })()`);

      assert.equal(res.openedFirst, true, `${tc.label}: confirmation modal did not open`);
      assert.equal(res.closedAfterCancel, true, `${tc.label}: Cancel did not close modal`);
      assert.equal(res.cancelPreserved, true, `${tc.label}: Cancel altered zone (${res.zoneBefore} -> ${res.zoneAfterConfirm})`);
      assert.equal(res.openedSecond, true, `${tc.label}: confirmation modal failed to reopen`);
      assert.equal(res.closedAfterConfirm, true, `${tc.label}: Confirm did not close modal`);
      assert.equal(res.confirmResetZone, true, `${tc.label}: Confirm did not reset to Zone 1 (before=${res.zoneBefore}, after=${res.zoneAfterConfirm})`);
    }
  });

  it('5. Combat Breakdown Modal renders engine-derived rows with 0 NaN/undefined & 0 mobile overflow across U1, U2, U3', async () => {
    const cases = [
      { label: 'U1', save: buildU1Save(), expectRe: /Relic Shard/i },
      { label: 'U2', save: buildU2Save(), expectRe: /Void Dust/i },
      { label: 'U3', save: buildU3Save(), expectRe: /Echo/i },
    ];
    for (const tc of cases) {
      await loadSave(tc.save);
      await cdp.eval(`
        document.querySelector('[data-tab="rift"]')?.click();
      `);
      await sleep(150);
      await cdp.eval(`document.getElementById('rift-enemy-card')?.click();`);
      await sleep(150);
      const info = await cdp.eval(`({
        open: !document.getElementById('combat-breakdown-modal')?.classList.contains('hidden'),
        rows: document.querySelectorAll('#combat-breakdown-modal .breakdown-row').length,
        lootText: document.getElementById('cb-loot-rows')?.innerText?.trim() || '',
        fullText: document.getElementById('combat-breakdown-modal')?.innerText?.trim() || '',
      })`);
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 480,
        height: 800,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await sleep(150);
      const mob = await cdp.eval(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`);

      assert.equal(info.open, true, `${tc.label}: Combat Breakdown modal did not open`);
      assert.ok(info.rows >= 3, `${tc.label}: expected >= 3 breakdown rows, got ${info.rows}`);
      assert.match(info.lootText, tc.expectRe, `${tc.label}: missing expected drop text`);
      assert.equal(/\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]/.test(info.fullText), false, `${tc.label}: invalid value in modal`);
      assert.ok(mob.sw <= mob.iw + 2, `${tc.label}: mobile 480x800 overflow (${mob.sw} > ${mob.iw})`);
    }
  });

  it('6. U3 Hotkeys (1-7 tabs, M, O, Space) execute cleanly', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      const closeModals = () => document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      const activeTab = () => document.querySelector('[data-tab].active')?.dataset?.tab;
      const hitKey = (key, code) => {
        closeModals();
        window.dispatchEvent(new KeyboardEvent('keydown', { key, code: code || key, bubbles: true, cancelable: true }));
      };
      const visibleTabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')].map((t) => t.dataset.tab);
      const visited = [];
      for (let i = 1; i <= 7; i++) {
        hitKey(String(i), 'Digit' + i);
        visited.push(activeTab());
      }
      hitKey('1', 'Digit1');
      hitKey(' ', 'Space');
      hitKey('o', 'KeyO');
      hitKey('m', 'KeyM');
      return { visibleTabs, visited };
    })()`);

    assert.equal(res.visibleTabs.length, 7, `Expected 7 visible U3 tabs, got ${res.visibleTabs.join(',')}`);
    assert.deepEqual(res.visited, res.visibleTabs, 'Hotkeys 1-7 did not visit every visible U3 tab in order');
  });

  it('7. Sovereign Expanse UI Parity Controls (Forge milestone bars, Auto-Deploy toggle, Armaments Buy All Max, Auto-Nebula, Prestige subtabs)', async () => {
    await loadSave(buildU3Save());
    const res = await cdp.eval(`(() => {
      // 1. Forge tab: milestone bars + .tier-prod + independent Auto-Deploy pill
      document.querySelector('[data-tab="forge"]')?.click();
      const milestoneBars = document.querySelectorAll('#tiers-list .tier-milestone-bar .tier-milestone-fill').length;
      const tierProds = document.querySelectorAll('#tiers-list .tier-prod').length;
      const autoForgeBtn = document.querySelector('[data-u3-auto-strip="autoForge"]:not(.hidden)');
      const autoDeployBtn = document.querySelector('[data-u3-auto-strip="autoDeploy"]:not(.hidden)');
      const deployBefore = autoDeployBtn?.classList.contains('on');
      autoDeployBtn?.click();
      const deployAfter = autoDeployBtn?.classList.contains('on');

      // 2. Rift tab: Armaments Buy All Max + Auto-Nebula target zone set & clear
      document.querySelector('[data-tab="rift"]')?.click();
      const armBuyAll = document.getElementById('btn-u3-arm-buy-all');
      const armBuyAllVisible = Boolean(armBuyAll && !armBuyAll.classList.contains('hidden'));
      const armBuyAllEnabledBefore = Boolean(armBuyAll && !armBuyAll.disabled);
      if (armBuyAllEnabledBefore) armBuyAll.click();

      const nebRow = document.getElementById('auto-nebula-row');
      const nebVisible = Boolean(nebRow && !nebRow.classList.contains('hidden'));
      const nebInput = document.getElementById('input-auto-nebula');
      const nebSet = document.getElementById('btn-auto-nebula-set');
      const nebClear = document.getElementById('btn-auto-nebula-clear');
      nebInput.value = '120';
      nebSet.click();
      const nebClearEnabledAfterSet = !nebClear.disabled;
      nebClear.click();
      const nebClearDisabledAfterClear = nebClear.disabled;

      // 3. Prestige tab: redundant single-pill #prestige-subtabs hidden in U3
      document.querySelector('[data-tab="prestige"]')?.click();
      const subtabsHidden = document.getElementById('prestige-subtabs')?.classList.contains('hidden');

      return {
        milestoneBars,
        tierProds,
        hasAutoForge: Boolean(autoForgeBtn),
        hasAutoDeploy: Boolean(autoDeployBtn),
        deployToggled: deployBefore !== deployAfter,
        armBuyAllVisible,
        armBuyAllEnabledBefore,
        nebVisible,
        nebClearEnabledAfterSet,
        nebClearDisabledAfterClear,
        subtabsHidden,
      };
    })()`);

    assert.ok(res.milestoneBars >= 1, `Expected Sovereign Forge milestone bars, got ${res.milestoneBars}`);
    assert.ok(res.tierProds >= 1, `Expected Sovereign Forge .tier-prod spans, got ${res.tierProds}`);
    assert.equal(res.hasAutoForge, true, 'Missing Auto-Forge toggle in U3 auto-strip');
    assert.equal(res.hasAutoDeploy, true, 'Missing independent Auto-Deploy toggle in U3 auto-strip');
    assert.equal(res.deployToggled, true, 'Clicking Auto-Deploy pill did not toggle state');
    assert.equal(res.armBuyAllVisible, true, 'Missing #btn-u3-arm-buy-all in Sovereign Rift');
    assert.equal(res.armBuyAllEnabledBefore, true, 'Expected #btn-u3-arm-buy-all to be enabled with 1e12 Dust');
    assert.equal(res.nebVisible, true, 'Missing #auto-nebula-row in Sovereign Rift');
    assert.equal(res.nebClearEnabledAfterSet, true, 'Setting Auto-Nebula zone 120 did not activate Clear button');
    assert.equal(res.nebClearDisabledAfterClear, true, 'Clearing Auto-Nebula did not disable Clear button');
    assert.equal(res.subtabsHidden, true, 'Expected redundant #prestige-subtabs to be hidden in Sovereign Expanse');
  });

  it('8. UI Health Gate: 0 unstyled buttons, 0 bad tooltips, 0 mobile overflow, Wiki 26 Phases / 39 Blueprints / 0 Meltdowns, 0 runtime errors', async () => {
    await loadSave(buildU3Save());
    const health = await cdp.eval(`(() => {
      const tabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')].map((t) => t.dataset.tab);
      const unstyledButtons = [];
      const badTooltips = [];
      const badRe = /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b|\\[object Object\\]|\\bU1\\b|\\bU2\\b|\\bU3\\b|\\bPhase \\d+\\b/i;

      for (const tab of tabs) {
        document.querySelector('[data-tab="' + tab + '"]')?.click();
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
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
      return { tabsCount: tabs.length, unstyledButtons, badTooltips };
    })()`);

    assert.equal(health.unstyledButtons.length, 0, `Unstyled default-white buttons: ${health.unstyledButtons.join(', ')}`);
    assert.equal(health.badTooltips.length, 0, `Bad tooltips found: ${health.badTooltips.join(', ')}`);

    // Mobile 480x800 overflow check across all 7 visible U3 tabs
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 480,
      height: 800,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await sleep(150);
    const mobOverflows = await cdp.eval(`(() => {
      const tabs = [...document.querySelectorAll('#main-tabs .tab:not(.hidden)')].map((t) => t.dataset.tab);
      const ov = [];
      for (const tab of tabs) {
        document.querySelector('[data-tab="' + tab + '"]')?.click();
        const sw = document.documentElement.scrollWidth;
        const iw = window.innerWidth;
        if (sw > iw + 2) ov.push(tab + ':' + sw + '/' + iw);
      }
      return ov;
    })()`);
    assert.equal(mobOverflows.length, 0, `Mobile 480x800 overflow on tabs: ${mobOverflows.join(', ')}`);

    // Wiki 26 Phases & 39 Blueprints with 0 Meltdowns (select Phase XXVI & walk all topics!)
    await loadSave(buildU3Save(), '/wiki.html');
    const wiki = await cdp.eval(`(() => {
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
      return { phaseCount: phaseBtns.length, bpCount: seenBlueprints.size, meltdownCount, hasPhase26, hasBad };
    })()`);

    assert.equal(wiki.hasPhase26, true, 'Wiki missing Phase XXVI');
    assert.ok(wiki.phaseCount >= 26, `Expected >= 26 phases in wiki, got ${wiki.phaseCount}`);
    assert.ok(wiki.bpCount >= 39, `Expected >= 39 blueprints in wiki, got ${wiki.bpCount}`);
    assert.equal(wiki.meltdownCount, 0, `Expected 0 Meltdown blueprints in wiki, got ${wiki.meltdownCount}`);
    assert.equal(wiki.hasBad, false, 'Wiki contains NaN/Infinity/undefined');

    // Global runtime error gate across the entire suite
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx errors: ${httpErrors.join(' | ')}`);
  });
});
