/**
 * Shared pure square-grid primitives across all Continua (U1–U4+).
 *
 * Single source of truth for:
 *  - Coordinate-preserving grid expansion/remapping (`remapSquareGridCells`, `remapGridAndLoadouts`)
 *  - Bounds-checked in-place cell swapping (`swapSquareGridCells`)
 *  - Loadout snapshot saving (`saveSquareGridLoadout`)
 *  - Blueprint string encoding (`encodeSquareGridBlueprint`)
 */

/**
 * Remaps a flat row-major `oldDim x oldDim` cell array into a `newDim x newDim` array
 * (padded to `maxCells`), preserving every node's `(row, col)` coordinate.
 */
export function remapSquareGridCells(cells, oldDim, newDim, maxCells) {
  const out = Array(maxCells).fill(null);
  if (!Array.isArray(cells) || oldDim <= 0 || newDim <= 0) return out;
  const copyDim = Math.min(oldDim, newDim);
  for (let r = 0; r < copyDim; r++) {
    for (let c = 0; c < copyDim; c++) {
      out[r * newDim + c] = cells[r * oldDim + c] ?? null;
    }
  }
  return out;
}

/**
 * Remaps `grid.cells` and every array entry inside `grid.loadouts` when a grid expands.
 */
export function remapGridAndLoadouts(grid, oldDim, newDim, maxCells) {
  if (!grid || oldDim === newDim || oldDim <= 0 || newDim <= 0) return;
  grid.cells = remapSquareGridCells(grid.cells, oldDim, newDim, maxCells);
  if (grid.loadouts) {
    for (const key of Object.keys(grid.loadouts)) {
      if (Array.isArray(grid.loadouts[key])) {
        grid.loadouts[key] = remapSquareGridCells(grid.loadouts[key], oldDim, newDim, maxCells);
      }
    }
  }
}

/**
 * Swaps two distinct cells inside `[0, activeDim^2)` in place without triggering copy-cap checks.
 * Returns `true` if the swap occurred, `false` if indices are invalid or identical.
 */
export function swapSquareGridCells(cells, idxA, idxB, activeDim) {
  if (!Array.isArray(cells)) return false;
  const maxCells = activeDim * activeDim;
  if (
    !Number.isInteger(idxA) ||
    !Number.isInteger(idxB) ||
    idxA === idxB ||
    idxA < 0 ||
    idxB < 0 ||
    idxA >= maxCells ||
    idxB >= maxCells
  ) {
    return false;
  }
  const tmp = cells[idxA];
  cells[idxA] = cells[idxB];
  cells[idxB] = tmp;
  return true;
}

/**
 * Saves a padded copy of `grid.cells` into `grid.loadouts[name]` and sets `grid.activeLoadout`.
 */
export function saveSquareGridLoadout(grid, name, maxCells) {
  if (!grid?.loadouts || !(name in grid.loadouts)) return false;
  const out = Array(maxCells).fill(null);
  const src = Array.isArray(grid.cells) ? grid.cells : [];
  for (let i = 0; i < Math.min(maxCells, src.length); i++) {
    out[i] = src[i] ?? null;
  }
  grid.loadouts[name] = out;
  grid.activeLoadout = name;
  return true;
}

/**
 * Encodes the active `dim x dim` cells of a square grid into `<prefix>:<dim>:<tokens>`.
 */
export function encodeSquareGridBlueprint(prefix, cells, dim, emptyToken = '', validNodes = null) {
  const n = dim * dim;
  const tokens = new Array(n);
  const src = Array.isArray(cells) ? cells : [];
  for (let i = 0; i < n; i++) {
    const id = src[i];
    const ok = id && (!validNodes || Boolean(validNodes[id]));
    tokens[i] = ok ? id : emptyToken;
  }
  return `${prefix}:${dim}:${tokens.join(',')}`;
}
