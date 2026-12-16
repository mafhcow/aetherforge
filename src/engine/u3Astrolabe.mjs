/**
 * The Sovereign Expanse — Minigame 2: The Stellar Astrolabe (unlocks Zone 65).
 * 3 -> 6 concentric orbital rings (12 angular slots each), discrete gear ratios, 8 Celestial Bodies,
 * super-linear 0° Syzygy / 120° Trine / 180° Opposition alignment pulses, Solar+Lunar 0° Eclipse Interference,
 * exact periodic O(1) Harmonics/hr over the 12-step discrete cycle (100% live-vs-offline parity!),
 * Celestial Crown outer-game upgrades, and AFA3: preset codec.
 */

import {
  U3_BALANCE,
  U3_ASTROLABE_BODIES,
  U3_ASTROLABE_GEARS,
  U3_ASTROLABE_CROWNS,
} from './u3Config.mjs';

export const U3_ASTROLABE_SLOTS = 12; // 30° per slot; 0°=0, 120°=4, 180°=6
export const U3_ASTROLABE_MAX_RINGS = 6;
export const U3_ASTROLABE_CYCLE_STEPS = 12; // LCM of all slot periods for step in {1,2,3,4,5}

export function isU3AstrolabeUnlocked(state) {
  return (state?.u3?.rift?.maxZoneAll || 0) >= U3_BALANCE.astrolabeUnlockZone;
}

export function getU3AstrolabeRingCount(u3) {
  const sb = u3?.superBossesCleared || {};
  let rings = 3;
  if (sb.sb_075) rings = 4;
  if (sb.sb_150) rings = 5;
  if (sb.sb_225) rings = 6;
  return rings;
}

export function getU3AstrolabeSpeedMult(u3) {
  const perkSpeed = (u3?.perks?.astrolabe_speed_1 || 0) * 0.03;
  const wardenSpeed = (u3?.warden?.level || 0) >= 25 ? 0.10 : 0;
  return Math.min(U3_BALANCE.minigameSpeedCap, 1 + perkSpeed + wardenSpeed);
}

export function getU3AstrolabeCrownCost(crownId, currentLevel) {
  const cfg = U3_ASTROLABE_CROWNS.find((c) => c.id === crownId);
  if (!cfg || currentLevel >= cfg.maxLevel) return Infinity;
  return Math.floor(cfg.baseCost * Math.pow(cfg.costScale, currentLevel));
}

export function getU3AstrolabeCrownEffects(u3) {
  const crowns = u3?.astrolabe?.crowns || {};
  const multOf = (id) => {
    const cfg = U3_ASTROLABE_CROWNS.find((c) => c.id === id);
    return cfg ? Math.pow(cfg.perLevelMult, crowns[id] || 0) : 1.0;
  };
  return {
    combatMult: multOf('crown_combat'),
    forgeMult: multOf('crown_forge'),
    echoMult: multOf('crown_echo'),
    wardenXpMult: multOf('crown_warden'),
    harmonicsMult: multOf('crown_harmonics'),
    totalCrownLevels: Object.values(crowns).reduce((a, b) => a + (Number(b) || 0), 0),
  };
}

function circularDelta(a, b) {
  const d = Math.abs(a - b) % U3_ASTROLABE_SLOTS;
  return Math.min(d, U3_ASTROLABE_SLOTS - d);
}

/**
 * Exact periodic O(1) evaluation of Stellar Astrolabe Harmonics/hr over the 12-step discrete LCM cycle.
 * Guarantees 100% deterministic parity between live ticks and offline catch-up!
 */
export function evaluateU3Astrolabe(stateOrU3) {
  const u3 = stateOrU3?.u3 ? stateOrU3.u3 : stateOrU3;
  const ringCount = getU3AstrolabeRingCount(u3);
  const rawRings = u3?.astrolabe?.rings || [];

  const activeRings = [];
  const usedBodies = new Set();
  let lensCount = 0;
  for (let i = 0; i < ringCount; i++) {
    const r = rawRings[i] || {};
    const bodyId = r.body && U3_ASTROLABE_BODIES[r.body] ? r.body : null;
    // Enforce unique Celestial Bodies (max 1 copy per body across rings)
    if (!bodyId || usedBodies.has(bodyId)) continue;
    usedBodies.add(bodyId);
    const gear = U3_ASTROLABE_GEARS.find((g) => g.id === r.gear) || U3_ASTROLABE_GEARS[0];
    const startSlot = ((Math.floor(Number(r.startSlot) || 0) % U3_ASTROLABE_SLOTS) + U3_ASTROLABE_SLOTS) % U3_ASTROLABE_SLOTS;
    activeRings.push({
      ringIndex: i,
      bodyId,
      def: U3_ASTROLABE_BODIES[bodyId],
      step: gear.step,
      startSlot,
    });
    if (bodyId === 'aether_lens') lensCount++;
  }

  if (activeRings.length === 0) {
    return {
      ringCount,
      activeCount: 0,
      rawHarmonicsPerHr: 0,
      harmonicsPerHr: 0,
      syzygyCount: 0,
      trineCount: 0,
      oppositionCount: 0,
      eclipseCount: 0,
      speedMult: getU3AstrolabeSpeedMult(u3),
    };
  }

  const syzygyAmpMult = 1 + (u3?.perks?.syzygy_amp || 0) * 0.20;
  let totalCycleScore = 0;
  let syzygyCount = 0;
  let trineCount = 0;
  let oppositionCount = 0;
  let eclipseCount = 0;

  for (let t = 0; t < U3_ASTROLABE_CYCLE_STEPS; t++) {
    const pos = activeRings.map((r) => (r.startSlot + t * r.step) % U3_ASTROLABE_SLOTS);
    let stepScore = 0;
    let stepSyzygies = 0;
    let stepEclipse = false;

    // Base emission per active body
    for (const r of activeRings) stepScore += r.def.baseHarmonics;

    // Pairwise dynamic transit scoring (0° Syzygy, 120° Trine, 180° Opposition):
    // Co-moving rings locked on the exact same gear (step === step) NEVER pass each other -> 0 transit pulse!
    for (let i = 0; i < activeRings.length; i++) {
      for (let j = i + 1; j < activeRings.length; j++) {
        if (activeRings[i].step === activeRings[j].step) continue;
        const d = circularDelta(pos[i], pos[j]);
        const a = activeRings[i].def;
        const b = activeRings[j].def;
        const mirrorM = (a.mirrorMult || 1) * (b.mirrorMult || 1);

        if (d === 0) {
          // 0° Syzygy — check Solar+Lunar Eclipse Interference!
          const isEclipse =
            (a.eclipseGroup === 'solar' && b.eclipseGroup === 'lunar') ||
            (a.eclipseGroup === 'lunar' && b.eclipseGroup === 'solar');
          if (isEclipse) {
            stepEclipse = true;
            eclipseCount++;
          } else {
            stepSyzygies++;
            syzygyCount++;
            const w = (a.syzygyWeight || 1) * (b.syzygyWeight || 1);
            stepScore += 28 * w * mirrorM * syzygyAmpMult;
          }
        } else if (d === 4) {
          // 120° Trine
          trineCount++;
          const w = (a.trineWeight || 1) * (b.trineWeight || 1);
          stepScore += 18 * w * mirrorM * syzygyAmpMult;
        } else if (d === 6) {
          // 180° Opposition
          oppositionCount++;
          const w = (a.oppWeight || 1) * (b.oppWeight || 1);
          stepScore += 15 * w * mirrorM;
        }
      }
    }

    // Super-linear multi-body Syzygy cascade bonus (3+ bodies aligned at 0°)
    if (stepSyzygies >= 2) {
      stepScore *= Math.pow(1.35, stepSyzygies - 1);
    }
    // Eclipse Interference penalty when Solar Core & Lunar Prism collide at 0°
    if (stepEclipse) {
      stepScore *= 0.35;
    }

    totalCycleScore += stepScore;
  }

  const lensMult = 1 + lensCount * (U3_ASTROLABE_BODIES.aether_lens?.ringBonus || 0.22) * activeRings.length;
  const rawHarmonicsPerHr = (totalCycleScore / U3_ASTROLABE_CYCLE_STEPS) * lensMult;

  const crownFx = getU3AstrolabeCrownEffects(u3);
  const perkMult = Math.pow(1.70, u3?.perks?.astrolabe_harmony || 0);
  const trialMult = u3?.trials?.completed?.t_eclipse_run ? 2.5 : 1.0;
  const speedMult = getU3AstrolabeSpeedMult(u3);

  const harmonicsPerHr = rawHarmonicsPerHr * crownFx.harmonicsMult * perkMult * trialMult * speedMult;

  return {
    ringCount,
    activeCount: activeRings.length,
    rawHarmonicsPerHr,
    harmonicsPerHr,
    syzygyCount,
    trineCount,
    oppositionCount,
    eclipseCount,
    speedMult,
  };
}

export function stepU3Astrolabe(state, dtSeconds) {
  const u3 = state?.u3;
  if (!u3 || !isU3AstrolabeUnlocked(state) || dtSeconds <= 0) return 0;
  const ev = evaluateU3Astrolabe(u3);
  const gain = (ev.harmonicsPerHr / 3600) * dtSeconds;
  if (gain > 0 && Number.isFinite(gain)) {
    u3.astrolabe.harmonics += gain;
    u3.astrolabe.totalHarmonics += gain;
  }
  return gain;
}

export function setU3AstrolabeRing(state, ringIndex, { body, gear, startSlot } = {}) {
  const u3 = state?.u3;
  if (!u3 || !isU3AstrolabeUnlocked(state)) return false;
  const ringCount = getU3AstrolabeRingCount(u3);
  if (!Number.isInteger(ringIndex) || ringIndex < 0 || ringIndex >= ringCount) return false;
  const cur = u3.astrolabe.rings[ringIndex] || { body: null, gear: 'g1', startSlot: 0 };
  if (body !== undefined) {
    const nextBody = body && U3_ASTROLABE_BODIES[body] ? body : null;
    if (nextBody) {
      // Unique Celestial Bodies: if placed on another ring, clear the duplicate from that ring
      for (let i = 0; i < ringCount; i++) {
        if (i !== ringIndex && u3.astrolabe.rings[i]?.body === nextBody) {
          u3.astrolabe.rings[i] = { ...u3.astrolabe.rings[i], body: null };
        }
      }
    }
    cur.body = nextBody;
  }
  if (gear !== undefined && U3_ASTROLABE_GEARS.some((g) => g.id === gear)) {
    cur.gear = gear;
  }
  if (startSlot !== undefined && Number.isFinite(Number(startSlot))) {
    cur.startSlot = ((Math.floor(Number(startSlot)) % U3_ASTROLABE_SLOTS) + U3_ASTROLABE_SLOTS) % U3_ASTROLABE_SLOTS;
  }
  u3.astrolabe.rings[ringIndex] = cur;
  return true;
}

export function buyU3AstrolabeCrown(state, crownId) {
  const u3 = state?.u3;
  if (!u3 || !isU3AstrolabeUnlocked(state)) return false;
  const cfg = U3_ASTROLABE_CROWNS.find((c) => c.id === crownId);
  if (!cfg) return false;
  const lv = u3.astrolabe.crowns[crownId] || 0;
  if (lv >= cfg.maxLevel) return false;
  const cost = getU3AstrolabeCrownCost(crownId, lv);
  if (u3.astrolabe.harmonics < cost) return false;
  u3.astrolabe.harmonics -= cost;
  u3.astrolabe.crowns[crownId] = lv + 1;
  return true;
}

export function encodeU3AstrolabePreset(state) {
  const u3 = state?.u3;
  if (!u3?.astrolabe) return 'AFA3:3:';
  const ringCount = getU3AstrolabeRingCount(u3);
  const parts = [];
  for (let i = 0; i < ringCount; i++) {
    const r = u3.astrolabe.rings[i] || {};
    parts.push(`${r.body || ''}/${r.gear || 'g1'}/${r.startSlot || 0}`);
  }
  return `AFA3:${ringCount}:${parts.join(',')}`;
}

export function importU3AstrolabePreset(state, code) {
  const u3 = state?.u3;
  if (!u3?.astrolabe || !isU3AstrolabeUnlocked(state) || typeof code !== 'string') {
    return { ok: false, error: 'Invalid or locked Stellar Astrolabe preset.' };
  }
  const trimmed = code.trim();
  if (!trimmed.startsWith('AFA3:')) return { ok: false, error: 'Preset must start with AFA3:.' };
  const parts = trimmed.split(':');
  if (parts.length !== 3) return { ok: false, error: 'Malformed AFA3 preset format.' };
  const ringCount = getU3AstrolabeRingCount(u3);
  const tokens = parts[2] === '' ? [] : parts[2].split(',');
  let applied = 0;
  let skipped = 0;

  const usedBodies = new Set();
  for (let i = 0; i < tokens.length; i++) {
    if (i >= ringCount) {
      skipped++;
      continue;
    }
    const [bodyRaw, gearRaw, slotRaw] = tokens[i].split('/');
    let body = bodyRaw && U3_ASTROLABE_BODIES[bodyRaw] ? bodyRaw : null;
    if (body && usedBodies.has(body)) {
      body = null;
      skipped++;
    } else if (body) {
      usedBodies.add(body);
    }
    const gear = U3_ASTROLABE_GEARS.some((g) => g.id === gearRaw) ? gearRaw : 'g1';
    const startSlot = ((Math.floor(Number(slotRaw) || 0) % U3_ASTROLABE_SLOTS) + U3_ASTROLABE_SLOTS) % U3_ASTROLABE_SLOTS;
    u3.astrolabe.rings[i] = { body, gear, startSlot };
    applied++;
  }
  // Ensure untouched outer rings cannot retain duplicate Celestial Bodies after importing a smaller preset
  for (let i = tokens.length; i < ringCount; i++) {
    if (u3.astrolabe.rings[i]?.body && usedBodies.has(u3.astrolabe.rings[i].body)) {
      u3.astrolabe.rings[i] = { ...u3.astrolabe.rings[i], body: null };
    }
  }
  return { ok: true, applied, skipped };
}
