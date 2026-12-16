/**
 * Shared persistent-DOM builders for the Resonance / Astral / Sovereign Circuit
 * across all 3 Continua (U1, U2, U3).
 *
 * Enforces a single unified DOM anatomy (`.resonance-grid-wrap.dim-${dim}`,
 * `.resonance-grid.dim-${dim}`, `.grid-cell` with `.grid-cell-power`,
 * `.grid-cell-symbol`, `.grid-cell-name`, `.cell-rel-tag`, and persistent
 * `#grid-summary .stat-box` cards) with zero 50ms tick `.innerHTML` thrashing.
 */

const SUMMARY_CACHE = new WeakMap();

/**
 * Computes the desktop max-width for a Resonance Grid of dimension `dim`.
 */
export function getResonanceGridMaxWidth(dim) {
  if (dim >= 7) return '580px';
  if (dim === 6) return '540px';
  if (dim === 5) return '500px';
  if (dim === 4) return '440px';
  return '380px';
}

/**
 * Builds `dim * dim` persistent `.grid-cell` buttons inside `gridEl`,
 * synchronizing both `gridEl` and its enclosing `.resonance-grid-wrap`
 * to `dim-${dim}` (plus `dim-6` compact rules when `dim >= 6`).
 *
 * Returns an array of cell ref objects `{ btn, power, sym, symbol, name, relTag }`.
 */
export function buildResonanceGridBoard(gridEl, dim) {
  const wrapEl = gridEl.closest('.resonance-grid-wrap');
  const maxW = getResonanceGridMaxWidth(dim);

  gridEl.className = `resonance-grid dim-${dim}`;
  if (dim >= 6) gridEl.classList.add('dim-6');
  gridEl.style.gridTemplateColumns = `repeat(${dim}, 1fr)`;
  gridEl.style.maxWidth = '100%';
  gridEl.innerHTML = '';

  if (wrapEl) {
    wrapEl.className = `resonance-grid-wrap dim-${dim}`;
    wrapEl.style.maxWidth = maxW;
  }

  const cells = [];
  for (let i = 0; i < dim * dim; i++) {
    const btn = document.createElement('button');
    btn.className = 'grid-cell';
    btn.dataset.cell = String(i);
    btn.innerHTML =
      '<span class="grid-cell-heat"></span>' +
      '<span class="grid-cell-power"></span>' +
      '<span class="grid-cell-symbol"></span>' +
      '<span class="grid-cell-name"></span>' +
      '<span class="cell-rel-tag hidden"></span>';
    gridEl.appendChild(btn);
    const symEl = btn.querySelector('.grid-cell-symbol');
    cells.push({
      btn,
      heat: btn.querySelector('.grid-cell-heat'),
      power: btn.querySelector('.grid-cell-power'),
      sym: symEl,
      symbol: symEl,
      name: btn.querySelector('.grid-cell-name'),
      relTag: btn.querySelector('.cell-rel-tag'),
    });
  }
  return cells;
}

/**
 * Patches a `.grid-cell-heat` badge in-place with signed effective heat
 * (`+N`, `-N`, or `0`) and thermal polarity classes (`.warm` / `.cool`).
 * Clears text & classes when `heatVal` is `null` or `undefined` (empty cell).
 */
export function renderCellHeat(heatEl, heatVal) {
  if (!heatEl) return;
  if (heatVal === null || heatVal === undefined || Number.isNaN(heatVal)) {
    if (heatEl.textContent !== '') heatEl.textContent = '';
    heatEl.classList.remove('cool', 'warm');
    return;
  }
  const txt = heatVal > 0 ? `+${heatVal}` : String(heatVal);
  if (heatEl.textContent !== txt) heatEl.textContent = txt;
  heatEl.classList.toggle('warm', heatVal > 0);
  heatEl.classList.toggle('cool', heatVal < 0);
}

/**
 * Persistent-DOM renderer for `#grid-summary` using unified `.stat-box` cards.
 * Only rebuilds DOM when the item layout signature changes (e.g. Continuum switch);
 * patches `.val.textContent`, `.val.style.color`, and `.hidden` in-place on ticks.
 *
 * @param {HTMLElement} summaryEl
 * @param {Array<{ key?: string, label: string, value: string, color?: string, hidden?: boolean }>} items
 */
export function renderGridSummaryBoxes(summaryEl, items) {
  if (!summaryEl) return;
  const sig = items.map((it) => it.key || it.label).join('|');
  let cached = SUMMARY_CACHE.get(summaryEl);

  if (!cached || cached.sig !== sig || summaryEl.children.length !== items.length) {
    summaryEl.innerHTML = '';
    const boxes = [];
    for (const it of items) {
      const box = document.createElement('div');
      box.className = 'stat-box';
      const labelEl = document.createElement('div');
      labelEl.className = 'label';
      labelEl.textContent = it.label;
      const valEl = document.createElement('div');
      valEl.className = 'val';
      box.appendChild(labelEl);
      box.appendChild(valEl);
      summaryEl.appendChild(box);
      boxes.push({ box, labelEl, valEl });
    }
    cached = { sig, boxes };
    SUMMARY_CACHE.set(summaryEl, cached);
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const ref = cached.boxes[i];
    ref.box.classList.toggle('hidden', Boolean(it.hidden));
    if (ref.labelEl.textContent !== it.label) ref.labelEl.textContent = it.label;
    if (ref.valEl.textContent !== it.value) ref.valEl.textContent = it.value;
    ref.valEl.style.color = it.color || '';
  }
}
