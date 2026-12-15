/**
 * Rift Expeditions combat simulation, Construct deployment, Stances, and Relic Shard upgrades.
 * Engineered with multi-phase walls (Z10-12, Z24+, Z58+, Z100 Spire).
 */

import { BALANCE, RIFT_STANCES, RIFT_SECTORS, CHALLENGES } from './config.mjs';
import { computeMultipliers, getStance } from './multipliers.mjs';

export function getSector(sectorId) {
  return RIFT_SECTORS.find((s) => s.id === sectorId) || RIFT_SECTORS[0];
}

export function setSector(state, sectorId) {
  if (!RIFT_SECTORS.some((s) => s.id === sectorId)) return false;
  if (state.rift.sector === sectorId) {
    state.rift.pendingSector = null;
    return 'applied';
  }
  const canSwitchNow =
    sectorId === 'nebula' ||
    state.rift.sector === 'nebula' ||
    state.rift.constructs <= 0 ||
    state.rift.respawnTimer > 0 ||
    (state.rift.cell === 1 && state.rift.enemyHp >= state.rift.enemyMaxHp - 1e-6);
  if (canSwitchNow) {
    const leavingNebula = state.rift.sector === 'nebula' && sectorId !== 'nebula';
    state.rift.sector = sectorId;
    state.rift.pendingSector = null;
    if (leavingNebula) state.rift.cell = 1;
    const eStats = getEnemyStats(state);
    state.rift.enemyMaxHp = eStats.maxHp;
    state.rift.enemyHp = eStats.maxHp;
    return 'applied';
  }
  state.rift.pendingSector = sectorId;
  return 'queued';
}

export function setAutoNebulaZone(state, zone) {
  const num = Math.floor(Number(zone) || 0);
  const val = Number.isFinite(num) && num >= 1 ? num : 0;
  state.rift.autoNebulaZone = val;
  if (val > 0 && state.rift.zone >= val && state.rift.sector !== 'nebula') {
    setSector(state, 'nebula');
  }
  return val;
}

export function getConstructCost(state) {
  return BALANCE.constructBaseCostAether * Math.pow(BALANCE.constructCostScale, state.rift.constructs);
}

export function getConstructStats(state, mults = null) {
  const m = mults || computeMultipliers(state);
  const stance = getStance(state.rift.stance);
  const n = state.rift.constructs;
  const countFactor = n * (1 + BALANCE.constructSynergyPerUnit * n);
  const attack = countFactor * BALANCE.constructBaseAtk * m.combatMult * stance.atkMult * m.piercerDmgMult;
  const maxHp = countFactor * BALANCE.constructBaseHp * m.combatMult * stance.defMult * (m.grid.thermalHpMult || 1);
  return { attack, maxHp };
}

export function getEnemyStats(state, zone = state.rift.zone, cell = state.rift.cell) {
  const isBoss = cell === BALANCE.cellsPerZone;
  const spireBreaker = state.eternity?.upgrades?.spire_breaker || 0;
  const horizonBreaker = state.transcendence?.upgrades?.horizon_breaker || 0;
  const sector = getSector(state.rift.sector);

  const earlyArmor = Math.pow(1.38, Math.min(9, Math.max(0, zone - 1)));
  const wall1 = Math.pow(BALANCE.enemyHpWallExtra, Math.max(0, zone - BALANCE.enemyHpWallStart));
  const midExtra = Math.max(1.04, BALANCE.enemyHpMidWallExtra - spireBreaker * 0.013);
  const wall2 = Math.pow(midExtra, Math.max(0, zone - BALANCE.enemyHpMidWallStart));
  const lateExtra = Math.max(1.108, BALANCE.enemyHpLateWallExtra - spireBreaker * 0.012);
  const wall3 = Math.pow(lateExtra, Math.max(0, zone - BALANCE.enemyHpLateWallStart));
  const cosmicExtra = Math.max(1.036, BALANCE.enemyHpCosmicWallExtra - horizonBreaker * 0.0094);
  const wall4 = Math.pow(cosmicExtra, Math.max(0, zone - BALANCE.enemyHpCosmicWallStart));
  const omegaExtra = Math.max(1.005, BALANCE.enemyHpOmegaWallExtra - horizonBreaker * 0.0085);
  const wall5 = Math.pow(omegaExtra, Math.max(0, zone - BALANCE.enemyHpOmegaWallStart));

  const chalHp =
    state.challenges.active === 'iron_rift'
      ? 2.5
      : state.challenges.active === 'shattered_time'
      ? 3.5
      : state.challenges.active === 'cosmic_entropy'
      ? 4.0
      : state.challenges.active === 'omega_gauntlet'
      ? 6.0
      : 1.0;
  const chalAtk =
    state.challenges.active === 'iron_rift'
      ? 1.7
      : state.challenges.active === 'omega_gauntlet'
      ? 2.5
      : 1.0;

  const maxHp =
    BALANCE.enemyHpBase *
    Math.pow(BALANCE.enemyHpZoneGrowth, zone - 1) *
    earlyArmor *
    wall1 *
    wall2 *
    wall3 *
    wall4 *
    wall5 *
    (1 + (cell - 1) * 0.08) *
    (isBoss ? BALANCE.bossHpMult : 1) *
    chalHp *
    sector.hpMult;

  const attack =
    BALANCE.enemyAtkBase *
    Math.pow(BALANCE.enemyAtkZoneGrowth, zone - 1) *
    Math.pow(1.12, Math.max(0, zone - BALANCE.enemyHpMidWallStart)) *
    Math.pow(1.08, Math.max(0, zone - BALANCE.enemyHpCosmicWallStart)) *
    (isBoss ? BALANCE.bossAtkMult : 1) *
    chalAtk *
    sector.atkMult;

  return { maxHp, attack, isBoss };
}

export function getRelicDropBreakdown(state, mults = null) {
  const m = mults || computeMultipliers(state);
  const zone = state.rift.zone || 1;
  const isBoss = state.rift.cell === BALANCE.cellsPerZone;
  const base = 1 + zone * 0.7;
  const bossMult = isBoss ? 3.5 : 1;
  const lootMult = m.lootMult || 1;
  const rows = [
    { label: `Zone ${zone} Base`, value: base, detail: `1 + ${zone} × 0.7` },
  ];
  if (isBoss) {
    rows.push({ label: 'Zone Boss Bonus', value: bossMult, detail: '×3.5' });
  }
  rows.push({
    label: 'Loot Multiplier',
    value: lootMult,
    detail: 'Focus · Grid · Sector · Stance · Perks',
  });
  return {
    zone,
    isBoss,
    rows,
    total: base * bossMult * lootMult,
  };
}

export function getRelicUpgradeCost(level) {
  return Math.floor(BALANCE.relicUpgradeBaseCost * Math.pow(BALANCE.relicUpgradeCostScale, level));
}

export function buildConstructs(state, count = 1) {
  if (!state.milestones.riftUnlocked) return 0;
  let built = 0;
  const maxTry = count === 'max' ? 50 : Math.max(1, Number(count) || 1);
  for (let i = 0; i < maxTry; i++) {
    const cost = getConstructCost(state);
    if (state.aether < cost) break;
    state.aether -= cost;
    state.rift.constructs += 1;
    built++;
  }
  if (built > 0) {
    const stats = getConstructStats(state);
    if (state.rift.constructHp <= 0 && state.rift.respawnTimer <= 0) {
      state.rift.constructHp = stats.maxHp;
    } else if (state.rift.constructHp > 0) {
      state.rift.constructHp = Math.min(stats.maxHp, state.rift.constructHp + stats.maxHp * 0.25);
    }
  }
  return built;
}

export function setStance(state, stanceId) {
  if (!RIFT_STANCES.some((s) => s.id === stanceId)) return false;
  state.rift.stance = stanceId;
  const stats = getConstructStats(state);
  state.rift.constructHp = Math.min(state.rift.constructHp, stats.maxHp);
  return true;
}

export function buyRelicUpgrade(state, type) {
  const map = {
    forge: 'relicForgeLvl',
    combat: 'relicCombatLvl',
    focus: 'relicFocusLvl',
  };
  const key = map[type];
  if (!key) return false;
  const cost = getRelicUpgradeCost(state.rift[key]);
  if (state.rift.relicShards < cost) return false;
  state.rift.relicShards -= cost;
  state.rift[key] += 1;
  return true;
}

export function stepRiftCombat(
  state,
  dt,
  mults,
  { onZoneCleared, onChallengeCompleted, onSpireCleared, onOmegaCleared }
) {
  if (!state.milestones.riftUnlocked || state.rift.constructs <= 0) return;

  const cStats = getConstructStats(state, mults);
  if (state.rift.constructHp <= 0 && state.rift.respawnTimer <= 0) {
    state.rift.constructHp = cStats.maxHp;
  }
  if (state.rift.constructHp > cStats.maxHp) {
    state.rift.constructHp = cStats.maxHp;
  }

  if (state.rift.respawnTimer > 0) {
    if (dt < state.rift.respawnTimer) {
      state.rift.respawnTimer -= dt;
      return;
    }
    dt -= state.rift.respawnTimer;
    state.rift.respawnTimer = 0;
    if (state.rift.pendingSector) {
      state.rift.sector = state.rift.pendingSector;
      state.rift.pendingSector = null;
    }
    state.rift.constructHp = cStats.maxHp;
    const resetEnemy = getEnemyStats(state);
    state.rift.enemyMaxHp = resetEnemy.maxHp;
    state.rift.enemyHp = resetEnemy.maxHp;
    if (dt <= 0) return;
  }

  state.rift.attackAccumulator += dt * mults.attackSpeed;

  // Fast-forward full 1-shot Relic Nebula loops in O(1) so long offline blocks at high attackSpeed
  // match online Relic farming 1:1 without hitting any loop cap.
  if (
    state.rift.sector === 'nebula' &&
    !state.rift.pendingSector &&
    state.rift.cell === 1 &&
    state.rift.attackAccumulator >= BALANCE.cellsPerZone &&
    cStats.attack > 0
  ) {
    const bossStats = getEnemyStats(state, state.rift.zone, BALANCE.cellsPerZone);
    if (cStats.attack >= bossStats.maxHp) {
      const regularStats = getEnemyStats(state, state.rift.zone, BALANCE.cellsPerZone - 1);
      const overkill = cStats.attack / Math.max(1, regularStats.maxHp);
      let cellAdvance = 1;
      if (overkill >= 5) {
        const piercerSkip = mults.piercerLvl;
        const spireSurgeSkip =
          (state.eternity?.count || 0) >= 8 || (state.transcendence?.count || 0) >= 2 ? 4 : 0;
        const omegaSurgeSkip = (state.transcendence?.count || 0) >= 8 ? 4 : 0;
        cellAdvance = 1 + Math.min(9, piercerSkip + spireSurgeSkip + omegaSurgeSkip);
      }
      const nonBossKills = Math.ceil((BALANCE.cellsPerZone - 1) / cellAdvance);
      const swingsPerLoop = nonBossKills + 1; // +1 for Boss on cell 15
      const fullLoops = Math.floor(state.rift.attackAccumulator / swingsPerLoop);
      if (fullLoops >= 1) {
        const baseDrop = (1 + state.rift.zone * 0.7) * mults.lootMult;
        const shardsPerLoop = baseDrop * (nonBossKills + 3.5);
        state.rift.attackAccumulator -= fullLoops * swingsPerLoop;
        state.rift.kills += fullLoops * swingsPerLoop;
        state.rift.relicShards += fullLoops * shardsPerLoop;
        state.rift.constructHp = cStats.maxHp;
        const clearedZone = state.rift.zone;
        if (clearedZone > state.rift.maxZoneRun) state.rift.maxZoneRun = clearedZone;
        if (clearedZone > state.rift.maxZoneAll) state.rift.maxZoneAll = clearedZone;
      }
    }
  }

  const maxSwings = Math.min(20000, Math.max(25, Math.ceil(state.rift.attackAccumulator) + 5));
  let swings = 0;
  let eStats = getEnemyStats(state);
  if (state.rift.enemyMaxHp !== eStats.maxHp) {
    const ratio = state.rift.enemyMaxHp > 0 ? state.rift.enemyHp / state.rift.enemyMaxHp : 1;
    state.rift.enemyMaxHp = eStats.maxHp;
    state.rift.enemyHp = Math.min(eStats.maxHp, eStats.maxHp * ratio);
  }

  while (state.rift.attackAccumulator >= 1.0 && swings < maxSwings) {
    // Fast-forward multi-swing exchanges against the same enemy in O(1)
    if (cStats.attack > 0 && state.rift.enemyHp > cStats.attack) {
      const avail = Math.min(Math.floor(state.rift.attackAccumulator), maxSwings - swings);
      const hitsToKill = Math.ceil(state.rift.enemyHp / cStats.attack);
      const hitsToDie = eStats.attack > 0 ? Math.ceil(state.rift.constructHp / eStats.attack) : Infinity;
      const batch = Math.min(avail, hitsToKill - 1, hitsToDie - 1);
      if (batch >= 1) {
        state.rift.attackAccumulator -= batch;
        swings += batch;
        state.rift.enemyHp -= cStats.attack * batch;
        state.rift.constructHp -= eStats.attack * batch;
        if (state.rift.attackAccumulator < 1.0 || swings >= maxSwings) break;
      }
    }

    state.rift.attackAccumulator -= 1.0;
    swings++;

    state.rift.enemyHp -= cStats.attack;

    if (state.rift.enemyHp <= 0) {
      state.rift.kills++;
      const shardDrop =
        (1 + state.rift.zone * 0.7) *
        (eStats.isBoss ? 3.5 : 1) *
        mults.lootMult;
      state.rift.relicShards += shardDrop;

      const overkill = cStats.attack / Math.max(1, eStats.maxHp);
      let cellAdvance = 1;
      if (overkill >= 5 && !eStats.isBoss) {
        const piercerSkip = mults.piercerLvl;
        const spireSurgeSkip =
          (state.eternity?.count || 0) >= 8 || (state.transcendence?.count || 0) >= 2 ? 4 : 0;
        const omegaSurgeSkip = (state.transcendence?.count || 0) >= 8 ? 4 : 0;
        cellAdvance = 1 + Math.min(9, piercerSkip + spireSurgeSkip + omegaSurgeSkip);
      }

      if (eStats.isBoss || state.rift.cell + cellAdvance > BALANCE.cellsPerZone) {
        const sector = getSector(state.rift.sector);
        const clearedZone = state.rift.zone;
        const stayForNebula = state.rift.pendingSector === 'nebula';
        let advance = stayForNebula ? 0 : sector.zoneSkip;
        if (advance > 1) {
          // Anomaly Breach cannot skip over every-5th-Zone Big Bosses (Z5, Z10, Z15, ...)
          for (let z = clearedZone + 1; z < clearedZone + advance; z++) {
            if (z % 5 === 0) {
              advance = z - clearedZone;
              break;
            }
          }
        }
        const highestCleared = advance > 1 ? clearedZone + advance - 1 : clearedZone;

        if (highestCleared > state.rift.maxZoneRun) state.rift.maxZoneRun = highestCleared;
        if (highestCleared > state.rift.maxZoneAll) state.rift.maxZoneAll = highestCleared;

        if (highestCleared >= BALANCE.spireVictoryZone && !state.eternity.spireCleared) {
          state.eternity.spireCleared = true;
          if (onSpireCleared) onSpireCleared(highestCleared);
        }

        if (highestCleared >= BALANCE.omegaVictoryZone && !state.transcendence.omegaCleared) {
          state.transcendence.omegaCleared = true;
          if (onOmegaCleared) onOmegaCleared(highestCleared);
        }

        if (state.challenges.active) {
          const ch = CHALLENGES.find((c) => c.id === state.challenges.active);
          if (ch && highestCleared >= ch.goalZone && !state.challenges.completed[ch.id]) {
            state.challenges.completed[ch.id] = true;
            state.challenges.active = null;
            if (onChallengeCompleted) onChallengeCompleted(ch);
          }
        }

        if (stayForNebula) {
          // Queued Relic Nebula stays on clearedZone to immediately begin farming it
          state.rift.sector = 'nebula';
          state.rift.pendingSector = null;
          state.rift.cell = 1;
        } else {
          // Core Corridor advances +1, Anomaly Breach leaps +2, Relic Nebula loops current Zone for safe idle farming
          state.rift.zone += advance;
          state.rift.cell = 1;
          if (state.rift.pendingSector) {
            state.rift.sector = state.rift.pendingSector;
            state.rift.pendingSector = null;
          }
          if (
            state.rift.autoNebulaZone > 0 &&
            state.rift.zone >= state.rift.autoNebulaZone &&
            state.rift.sector !== 'nebula'
          ) {
            state.rift.sector = 'nebula';
            state.rift.pendingSector = null;
          }
        }
        state.rift.constructHp = Math.min(cStats.maxHp, state.rift.constructHp + cStats.maxHp * 0.4);
        if (onZoneCleared) onZoneCleared(highestCleared);
      } else {
        state.rift.cell += cellAdvance;
      }

      eStats = getEnemyStats(state);
      state.rift.enemyMaxHp = eStats.maxHp;
      state.rift.enemyHp = eStats.maxHp;
      continue;
    }

    state.rift.constructHp -= eStats.attack;
    if (state.rift.constructHp <= 0) {
      state.rift.constructHp = 0;
      state.rift.respawnTimer = Math.max(1.0, 2.5 / Math.sqrt(mults.attackSpeed));
      state.rift.attackAccumulator = 0;
      break;
    }
  }
}
