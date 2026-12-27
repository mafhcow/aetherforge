/**
 * Delayed Rich Tooltip & Toast Notification Manager.
 * Tooltips only appear after hovering an element for HOVER_DELAY_MS (500ms)
 * so casual mouse movement is never interrupted by flickering popups.
 */

const HOVER_DELAY_MS = 500;

let tipEl = null;
let tipTitleEl = null;
let tipBodyEl = null;
let tipFormulaEl = null;
let hoverTimer = null;
let activeTarget = null;
let lastPointer = { x: 0, y: 0 };

function ensureTooltipEl() {
  if (tipEl) return tipEl;
  tipEl = document.createElement('div');
  tipEl.id = 'af-tooltip';
  tipEl.className = 'af-tooltip hidden';
  tipEl.innerHTML = `
    <div class="af-tip-title"></div>
    <div class="af-tip-body"></div>
    <div class="af-tip-formula"></div>
  `;
  tipTitleEl = tipEl.querySelector('.af-tip-title');
  tipBodyEl = tipEl.querySelector('.af-tip-body');
  tipFormulaEl = tipEl.querySelector('.af-tip-formula');
  document.body.appendChild(tipEl);
  return tipEl;
}

function positionTooltip(x, y) {
  if (!tipEl || tipEl.classList.contains('hidden')) return;
  const pad = 14;
  const rect = tipEl.getBoundingClientRect();
  let left = x + 16;
  let top = y + 16;

  if (left + rect.width + pad > window.innerWidth) {
    left = Math.max(pad, x - rect.width - 16);
  }
  if (top + rect.height + pad > window.innerHeight) {
    top = Math.max(pad, y - rect.height - 16);
  }

  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
}

function syncTooltipContent(target) {
  const title = target.dataset.tipTitle || '';
  const body = target.dataset.tipBody || '';
  const formula = target.dataset.tipFormula || '';
  if (!title && !body) return false;

  ensureTooltipEl();
  let changed = false;
  if (tipTitleEl.textContent !== title) {
    tipTitleEl.textContent = title;
    changed = true;
  }
  if (tipBodyEl.textContent !== body) {
    tipBodyEl.textContent = body;
    changed = true;
  }
  if (tipFormulaEl.textContent !== formula) {
    tipFormulaEl.textContent = formula;
    changed = true;
  }
  tipFormulaEl.classList.toggle('hidden', !formula);
  return changed;
}

function showTooltipFor(target) {
  if (!target || !document.contains(target)) return;
  const title = target.dataset.tipTitle || '';
  const body = target.dataset.tipBody || '';
  if (!title && !body) return;

  ensureTooltipEl();
  syncTooltipContent(target);
  tipEl.classList.remove('hidden');
  positionTooltip(lastPointer.x, lastPointer.y);
}

/**
 * Live-refresh an already visible tooltip on the render tick so dynamic values
 * (Focus progress/levels, Overdrive bank, Tier output, etc.) never go stale.
 */
export function refreshTooltip() {
  if (!tipEl || tipEl.classList.contains('hidden')) return;
  if (!activeTarget || !document.contains(activeTarget)) {
    hideTooltip();
    return;
  }
  const title = activeTarget.dataset.tipTitle || '';
  const body = activeTarget.dataset.tipBody || '';
  if (!title && !body) {
    hideTooltip();
    return;
  }
  const changed = syncTooltipContent(activeTarget);
  if (changed) {
    positionTooltip(lastPointer.x, lastPointer.y);
  }
}

export function hideTooltip() {
  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }
  activeTarget = null;
  if (tipEl) tipEl.classList.add('hidden');
}

export function initTooltipSystem() {
  ensureTooltipEl();

  document.addEventListener('pointermove', (e) => {
    lastPointer = { x: e.clientX, y: e.clientY };
    const target = e.target?.closest?.('[data-tip-title], [data-tip-body]') || null;

    if (target !== activeTarget) {
      hideTooltip();
      activeTarget = target;
      if (target) {
        hoverTimer = setTimeout(() => {
          showTooltipFor(target);
        }, HOVER_DELAY_MS);
      }
    } else if (tipEl && !tipEl.classList.contains('hidden')) {
      positionTooltip(e.clientX, e.clientY);
    }
  });

  document.addEventListener('pointerdown', () => hideTooltip());
  window.addEventListener('scroll', () => hideTooltip(), true);
  window.addEventListener('blur', () => hideTooltip());
}

/**
 * Non-blocking toast notification for unlocks, harvests, loadouts, and saves.
 */
export function showToast(message, tone = 'info') {
  let host = document.getElementById('af-toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'af-toast-host';
    host.className = 'af-toast-host';
    document.body.appendChild(host);
  }
  const item = document.createElement('div');
  item.className = `af-toast ${tone}`;
  item.textContent = message;
  host.appendChild(item);
  while (host.children.length > 6) {
    host.firstElementChild?.remove();
  }

  setTimeout(() => {
    if (!item.isConnected) return;
    item.classList.add('fade-out');
    setTimeout(() => item.remove(), 260);
  }, 3200);
}
