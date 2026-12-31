/**
 * Shared pure combat & offline sub-stepping primitives across all Continua (U1–U4+).
 *
 * Single source of truth for:
 *  - Coarse offline sub-stepping (`runSubstepped`)
 *  - Respawn timer consumption that preserves leftover `dt` (`consumeRespawnTimer`)
 *  - Attack-accumulator swing budgeting with high offline ceiling (`consumeAttackSwings`)
 *
 * Keeping these shared prevents per-Continuum drift (such as low swing caps or
 * early-return respawn bugs on multi-hour offline catch-up).
 */

export const OFFLINE_MAX_SWINGS_PER_SUBSTEP = 50000;

/**
 * Splits large `dtSeconds` intervals into bounded sub-steps and invokes `stepFn(dt)`.
 * Intervals `<= smallStepSec` run in a single step without splitting.
 */
export function runSubstepped(dtSeconds, stepFn, options = {}) {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  const smallStepSec = options.smallStepSec ?? 5.0;
  if (dtSeconds <= smallStepSec) {
    stepFn(dtSeconds);
    return;
  }

  const maxSteps =
    typeof options.getMaxSteps === 'function'
      ? options.getMaxSteps(dtSeconds)
      : dtSeconds <= 1800
        ? 10
        : dtSeconds <= 3600
          ? 20
          : 60;

  const stepSize = Math.max(smallStepSec, dtSeconds / Math.max(1, maxSteps));
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(stepSize, remaining);
    stepFn(dt);
    remaining -= dt;
  }
}

/**
 * Advances `rift.respawnTimer` by `dt` without discarding the remainder of an offline sub-step.
 * Returns the remaining `dt` available for combat (`0` if still respawning or no time left).
 * Invokes `onRespawn()` once when the respawn timer finishes.
 */
export function consumeRespawnTimer(rift, dt, onRespawn) {
  if (!rift || !(rift.respawnTimer > 0)) return dt;
  if (dt < rift.respawnTimer) {
    rift.respawnTimer -= dt;
    return 0;
  }
  const remainingDt = dt - rift.respawnTimer;
  rift.respawnTimer = 0;
  if (typeof onRespawn === 'function') {
    onRespawn();
  }
  return remainingDt > 0 ? remainingDt : 0;
}

/**
 * Accumulates `dt * attackSpeed` into `rift.attackAccumulator` and returns the integer
 * number of swings to execute in this sub-step (capped at `maxSwings`, default 50,000,
 * so even 7-day offline catch-up never throttles normal attack speeds).
 */
export function consumeAttackSwings(rift, dt, attackSpeed, maxSwings = OFFLINE_MAX_SWINGS_PER_SUBSTEP) {
  if (!rift || dt <= 0 || !Number.isFinite(attackSpeed) || attackSpeed <= 0) return 0;
  rift.attackAccumulator = (rift.attackAccumulator || 0) + dt * attackSpeed;
  const swings = Math.min(maxSwings, Math.floor(rift.attackAccumulator));
  rift.attackAccumulator -= swings;
  return swings;
}

/**
 * Enforces `0 <= rift.constructHp <= maxHp` after any stance, discipline, loadout, or sector change.
 */
export function clampConstructHp(rift, maxHp) {
  if (!rift || !Number.isFinite(maxHp) || maxHp < 0) return;
  if (!Number.isFinite(rift.constructHp) || rift.constructHp < 0) {
    rift.constructHp = 0;
  } else if (rift.constructHp > maxHp) {
    rift.constructHp = maxHp;
  }
}

/**
 * Validates and applies a Rift Stance change, immediately clamping Construct HP to the new maxHp.
 */
export function applyStanceChange(rift, stanceId, validStances, getMaxHp) {
  if (!rift || !Array.isArray(validStances) || !validStances.some((s) => s.id === stanceId)) {
    return false;
  }
  rift.stance = stanceId;
  if (typeof getMaxHp === 'function') {
    clampConstructHp(rift, getMaxHp());
  }
  return true;
}

/**
 * Unified Rift Sector swap across all Continua:
 *  - Relic Nebula applies immediately (and exiting Nebula resets to Cell 1 with fresh full enemy HP)
 *  - Mid-fight Core/Breach swaps queue into `rift.pendingSector` until zone clear or respawn
 */
export function applySectorChange(rift, sectorId, { validSectorIds, getEnemyStats, onApplyImmediate } = {}) {
  if (!rift || !Array.isArray(validSectorIds) || !validSectorIds.includes(sectorId)) {
    return false;
  }
  if (rift.sector === sectorId) {
    rift.pendingSector = null;
    return 'applied';
  }
  const canSwitchNow =
    sectorId === 'nebula' ||
    rift.sector === 'nebula' ||
    rift.constructs <= 0 ||
    rift.respawnTimer > 0 ||
    (rift.cell === 1 && rift.enemyHp >= rift.enemyMaxHp - 1e-6);

  if (canSwitchNow) {
    const leavingNebula = rift.sector === 'nebula' && sectorId !== 'nebula';
    rift.sector = sectorId;
    rift.pendingSector = null;
    if (leavingNebula) {
      rift.cell = 1;
    }
    if (typeof onApplyImmediate === 'function') {
      onApplyImmediate({ leavingNebula });
    }
    if (typeof getEnemyStats === 'function') {
      const eStats = getEnemyStats();
      if (eStats && Number.isFinite(eStats.maxHp)) {
        rift.enemyMaxHp = eStats.maxHp;
        rift.enemyHp = eStats.maxHp;
      }
    }
    return 'applied';
  }

  rift.pendingSector = sectorId;
  return 'queued';
}

/**
 * Sets `rift.autoNebulaZone` and immediately switches into Relic Nebula if already at or past that Zone.
 */
export function applyAutoNebulaZone(rift, zone, setSectorFn) {
  if (!rift) return 0;
  const num = Math.floor(Number(zone) || 0);
  const val = Number.isFinite(num) && num >= 1 ? num : 0;
  rift.autoNebulaZone = val;
  if (val > 0 && rift.zone >= val && rift.sector !== 'nebula' && typeof setSectorFn === 'function') {
    setSectorFn('nebula');
  }
  return val;
}

/**
 * Computes bounded offline elapsed seconds from `state.lastTickAt` to `now`,
 * updates `state.lastTickAt = now`, guards backwards clock skew, and enforces `maxDays` cap.
 */
export function computeOfflineWindow(state, now = Date.now(), { minSec = 1, maxDays = 7 } = {}) {
  const last = Number.isFinite(state?.lastTickAt) ? state.lastTickAt : now;
  const rawElapsed = Math.max(0, (now - last) / 1000);
  if (state) state.lastTickAt = now;
  if (rawElapsed < minSec) {
    return { elapsedSec: 0, belowThreshold: true };
  }
  return {
    elapsedSec: Math.min(rawElapsed, 86400 * maxDays),
    belowThreshold: false,
  };
}

