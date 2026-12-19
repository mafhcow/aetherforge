import { SAVE_VERSION } from './config.mjs';
import { migrateSaveState } from './migrations.mjs';
import { mergeTelemetryWithDefaults } from './telemetry.mjs';
import { bn, bnCmp, bnSerialize } from './bignum.mjs';

const COOKIE_PREFIX = 'af_save_';
const COOKIE_META = 'af_save_meta';
const LOCAL_KEY = 'aetherforge_save_v1';
const TELEMETRY_LOCAL_KEY = 'aetherforge_telemetry_v1';
const CHUNK_SIZE = 2800; // safe margin under 4096-byte per-cookie browser limit
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function fnv1aHash(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function toBase64Url(str) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function serializeU3ForSave(u3) {
  if (!u3 || typeof u3 !== 'object') return u3;
  return {
    ...u3,
    aether: bnSerialize(u3.aether),
    totalAetherRun: bnSerialize(u3.totalAetherRun),
    totalAetherAll: bnSerialize(u3.totalAetherAll),
    tiers: Array.isArray(u3.tiers)
      ? u3.tiers.map((t) => ({ amount: bnSerialize(t?.amount), bought: Number(t?.bought) || 0 }))
      : u3.tiers,
  };
}

function hasU1Progress(state) {
  if (!state || typeof state !== 'object') return false;
  if (!Array.isArray(state.tiers) || state.tiers.length === 0) return false;
  if ((Number(state.totalAetherAll) || 0) > 0) return true;
  if ((Number(state.aether) || 0) > 0) return true;
  if ((Number(state.rift?.maxZoneAll) || 1) > 1) return true;
  if ((Number(state.collapse?.totalShards) || 0) > 0) return true;
  if ((Number(state.convergence?.totalChronons) || 0) > 0) return true;
  if ((Number(state.eternity?.totalEssence) || 0) > 0) return true;
  if ((Number(state.transcendence?.totalCores) || 0) > 0) return true;
  if (Array.isArray(state.tiers) && state.tiers.some((t) => (Number(t?.bought) || 0) > 0)) return true;
  return false;
}

export function encodeSave(state, { activeOnly = false } = {}) {
  let toSerialize = state;
  if (activeOnly && state && state.universe === 4 && state.u4) {
    // Active-only compact cookie encoding for The Axiom Citadel (~6-9 KB, 2-3 cookies)
    toSerialize = {
      version: state.version,
      createdAt: state.createdAt,
      lastTickAt: state.lastTickAt,
      totalPlayTime: state.totalPlayTime,
      universe: 4,
      u4: state.u4,
      settings: state.settings,
      seenTutorials: state.seenTutorials,
      log: Array.isArray(state.log) ? state.log.slice(-20) : [],
      ...(state._saveSeq !== undefined ? { _saveSeq: state._saveSeq } : {}),
      ...(state._saveTabId !== undefined ? { _saveTabId: state._saveTabId } : {}),
    };
  } else if (activeOnly && state && state.universe === 3 && state.u3) {
    // Active-only compact cookie encoding for The Sovereign Expanse (~6-9 KB, 2-3 cookies)
    toSerialize = {
      version: state.version,
      createdAt: state.createdAt,
      lastTickAt: state.lastTickAt,
      totalPlayTime: state.totalPlayTime,
      universe: 3,
      u1Legacy: state.u1Legacy || null,
      u2Legacy: state.u2Legacy || null,
      u3: serializeU3ForSave(state.u3),
      settings: state.settings,
      seenTutorials: state.seenTutorials,
      log: Array.isArray(state.log) ? state.log.slice(-20) : [],
      ...(state._saveSeq !== undefined ? { _saveSeq: state._saveSeq } : {}),
      ...(state._saveTabId !== undefined ? { _saveTabId: state._saveTabId } : {}),
    };
  } else if (activeOnly && state && state.universe === 2 && state.u2) {
    // Active-only compact cookie encoding for The Shattered Continuum (~6-9 KB, 2-3 cookies)
    toSerialize = {
      version: state.version,
      createdAt: state.createdAt,
      lastTickAt: state.lastTickAt,
      totalPlayTime: state.totalPlayTime,
      universe: 2,
      u1Legacy: state.u1Legacy || null,
      u2: state.u2,
      transcendence: { omegaCleared: Boolean(state.transcendence?.omegaCleared) },
      settings: state.settings,
      seenTutorials: state.seenTutorials,
      log: Array.isArray(state.log) ? state.log.slice(-20) : [],
      ...(state._saveSeq !== undefined ? { _saveSeq: state._saveSeq } : {}),
      ...(state._saveTabId !== undefined ? { _saveTabId: state._saveTabId } : {}),
    };
  } else if (activeOnly && state) {
    // Active-only compact cookie encoding for First Continuum (omit inactive u2/u3/u4 & telemetry)
    const { telemetry: _omitTelemetry, u2: _omitU2, u3: _omitU3, u4: _omitU4, ...u1Only } = state;
    toSerialize = {
      ...u1Only,
      log: Array.isArray(state.log) ? state.log.slice(-20) : [],
    };
  } else if (state && typeof state === 'object') {
    // Full save (localStorage & manual AF7: export): preserve ALL initialized Continua with progress,
    // omitting untouched/empty U1 boilerplate when inactive so single-Continuum U2/U3/U4 exports stay compact.
    if (state.universe !== 1 && !hasU1Progress(state)) {
      toSerialize = {
        version: state.version,
        createdAt: state.createdAt,
        lastTickAt: state.lastTickAt,
        totalPlayTime: state.totalPlayTime,
        universe: state.universe,
        u1Legacy: state.u1Legacy || null,
        u2Legacy: state.u2Legacy || null,
        ...(state.u2 ? { u2: state.u2 } : {}),
        ...(state.u3 ? { u3: serializeU3ForSave(state.u3) } : {}),
        ...(state.u4 ? { u4: state.u4 } : {}),
        ...(state.transcendence?.omegaCleared ? { transcendence: { omegaCleared: true } } : {}),
        settings: state.settings,
        seenTutorials: state.seenTutorials,
        log: Array.isArray(state.log) ? state.log.slice(-20) : [],
        ...(state._saveSeq !== undefined ? { _saveSeq: state._saveSeq } : {}),
        ...(state._saveTabId !== undefined ? { _saveTabId: state._saveTabId } : {}),
      };
    } else {
      const { telemetry: _omitTelemetry, ...withoutTelemetry } = state;
      toSerialize = {
        ...withoutTelemetry,
        ...(withoutTelemetry.u3 ? { u3: serializeU3ForSave(withoutTelemetry.u3) } : {}),
        log: Array.isArray(state.log) ? state.log.slice(-20) : [],
      };
    }
  }
  const payload = JSON.stringify(toSerialize);
  const b64 = toBase64Url(payload);
  const checksum = fnv1aHash(b64);
  return `AF${SAVE_VERSION}:${checksum}:${b64}`;
}

export function decodeSave(rawString) {
  if (typeof rawString !== 'string') {
    throw new Error('Save string must be text.');
  }
  const trimmed = rawString.trim();
  const parts = trimmed.split(':');
  if (parts.length !== 3 || !parts[0].startsWith('AF')) {
    throw new Error('Invalid Aetherforge save format.');
  }
  const [, checksum, b64] = parts;
  if (fnv1aHash(b64) !== checksum) {
    throw new Error('Save checksum mismatch — data may be truncated or corrupted.');
  }
  const json = fromBase64Url(b64);
  const parsed = JSON.parse(json);
  return migrateSaveState(parsed);
}

function parseCookies(cookieStr) {
  const map = {};
  if (!cookieStr) return map;
  const pairs = cookieStr.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    map[key] = decodeURIComponent(val);
  }
  return map;
}

/**
 * Extracts a strictly monotonic progress signature for multi-tab save clash detection.
 * Uses the lifetime currency of the highest unlocked prestige tier (which never decreases
 * on spending or resets) plus lifetime maxZoneAll as a monotonic tie-breaker.
 */
export function getSaveProgressSignature(state) {
  const universe = state?.universe === 4 ? 4 : state?.universe === 3 ? 3 : state?.universe === 2 ? 2 : 1;
  const u4 = state?.u4;
  const u4Shards = Number(u4?.realignment?.totalShards) || 0;
  const u4Aether = Number(u4?.totalAetherAll) || 0;
  const u4MaxZoneAll = Number(u4?.rift?.maxZoneAll) || 0;
  const u3 = state?.u3;
  const u3Echoes = Number(u3?.ascension?.totalEchoes) || 0;
  const u3Aether = bn(u3?.totalAetherAll || 0);
  const u3MaxZoneAll = Number(u3?.rift?.maxZoneAll) || 0;
  const u2 = state?.u2;
  const u2Pearls = Number(u2?.reckoning?.totalPearls) || 0;
  const u2Prisms = Number(u2?.fracture?.totalPrisms) || 0;
  const u2Shards = Number(u2?.void?.totalShards) || 0;
  const u2Aether = Number(u2?.totalAetherAll) || 0;
  const u2MaxZoneAll = Number(u2?.rift?.maxZoneAll) || 0;

  const cores = Number(state?.transcendence?.totalCores) || 0;
  const essence = Number(state?.eternity?.totalEssence) || 0;
  const chronons = Number(state?.convergence?.totalChronons) || 0;
  const shards = Number(state?.collapse?.totalShards) || 0;
  const aether = Number(state?.totalAetherAll) || 0;
  const maxZoneAll = Number(state?.rift?.maxZoneAll) || 0;

  let tier = 0;
  let key = 'aether';
  let label = 'Lifetime Aether';
  let value = aether;

  if (universe === 4) {
    if (u4Shards > 0) {
      tier = 12;
      key = 'u4_shards';
      label = 'Axiom Shards';
      value = u4Shards;
    } else {
      tier = 11;
      key = 'u4_aether';
      label = 'Axiom Aether';
      value = u4Aether;
    }
  } else if (universe === 3) {
    if (u3Echoes > 0) {
      tier = 10;
      key = 'u3_echoes';
      label = 'Sovereign Echoes';
      value = u3Echoes;
    } else {
      tier = 9;
      key = 'u3_aether';
      label = 'Sovereign Aether';
      value = u3Aether;
    }
  } else if (universe === 2) {
    if (u2Pearls > 0) {
      tier = 8;
      key = 'u2_pearls';
      label = 'Entropy Pearls';
      value = u2Pearls;
    } else if (u2Prisms > 0) {
      tier = 7;
      key = 'u2_prisms';
      label = 'Astral Prisms';
      value = u2Prisms;
    } else if (u2Shards > 0) {
      tier = 6;
      key = 'u2_shards';
      label = 'Void Shards';
      value = u2Shards;
    } else {
      tier = 5;
      key = 'u2_aether';
      label = 'Astral Aether';
      value = u2Aether;
    }
  } else if (cores > 0) {
    tier = 4;
    key = 'transcendence';
    label = 'Cosmic Cores';
    value = cores;
  } else if (essence > 0) {
    tier = 3;
    key = 'eternity';
    label = 'Eternity Essence';
    value = essence;
  } else if (chronons > 0) {
    tier = 2;
    key = 'convergence';
    label = 'Chronons';
    value = chronons;
  } else if (shards > 0) {
    tier = 1;
    key = 'collapse';
    label = 'Singularity Shards';
    value = shards;
  }

  return {
    universe,
    tier,
    key,
    label,
    value,
    hasU4: u4 && typeof u4 === 'object' ? 1 : 0,
    hasU3: u3 && typeof u3 === 'object' ? 1 : 0,
    hasU2: u2 && typeof u2 === 'object' ? 1 : 0,
    maxZoneAll: universe === 4 ? u4MaxZoneAll : universe === 3 ? u3MaxZoneAll : universe === 2 ? u2MaxZoneAll : maxZoneAll,
    u4MaxZoneAll,
    u3MaxZoneAll,
    u2MaxZoneAll,
    u1MaxZoneAll: maxZoneAll,
    totals: { aether, shards, chronons, essence, cores, u2Aether, u2Shards, u2Prisms, u2Pearls, u3Echoes, u3Aether, u4Shards, u4Aether },
  };
}

const PROGRESS_METRICS = [
  { key: 'u4_shards', label: 'Axiom Shards', get: (sig) => sig.totals.u4Shards, isInt: false },
  { key: 'u4MaxZoneAll', label: 'Axiom Best Zone', get: (sig) => sig.u4MaxZoneAll, isInt: true },
  { key: 'u4_aether', label: 'Axiom Aether', get: (sig) => sig.totals.u4Aether, isInt: false },
  { key: 'u4_active', label: 'Axiom Citadel', get: (sig) => sig.hasU4, isInt: true },
  { key: 'u3_echoes', label: 'Sovereign Echoes', get: (sig) => sig.totals.u3Echoes, isInt: false },
  { key: 'u3MaxZoneAll', label: 'Sovereign Best Zone', get: (sig) => sig.u3MaxZoneAll, isInt: true },
  { key: 'u3_aether', label: 'Sovereign Aether', get: (sig) => sig.totals.u3Aether, isBn: true },
  { key: 'u3_active', label: 'Sovereign Expanse', get: (sig) => sig.hasU3, isInt: true },
  { key: 'u2_pearls', label: 'Entropy Pearls', get: (sig) => sig.totals.u2Pearls, isInt: false },
  { key: 'u2_prisms', label: 'Astral Prisms', get: (sig) => sig.totals.u2Prisms, isInt: false },
  { key: 'u2_shards', label: 'Void Shards', get: (sig) => sig.totals.u2Shards, isInt: false },
  { key: 'u2MaxZoneAll', label: 'Shattered Best Zone', get: (sig) => sig.u2MaxZoneAll, isInt: true },
  { key: 'u2_aether', label: 'Astral Aether', get: (sig) => sig.totals.u2Aether, isInt: false },
  { key: 'u2_active', label: 'Shattered Continuum', get: (sig) => sig.hasU2, isInt: true },
  { key: 'cores', label: 'Cosmic Cores', get: (sig) => sig.totals.cores, isInt: false },
  { key: 'essence', label: 'Eternity Essence', get: (sig) => sig.totals.essence, isInt: false },
  { key: 'chronons', label: 'Chronons', get: (sig) => sig.totals.chronons, isInt: false },
  { key: 'shards', label: 'Singularity Shards', get: (sig) => sig.totals.shards, isInt: false },
  { key: 'maxZoneAll', label: 'Best Zone', get: (sig) => sig.u1MaxZoneAll, isInt: true },
  { key: 'aether', label: 'Lifetime Aether', get: (sig) => sig.totals.aether, isInt: false },
];

/**
 * Compares two save states by cascading strictly-monotonic progress:
 *   tier -> cores -> essence -> chronons -> shards -> maxZoneAll -> aether
 * Returns { cmp: -1 | 0 | 1, current, stored, diff } where diff identifies the deciding metric.
 */
export function compareSaveProgressDetail(candidate, stored) {
  const c = getSaveProgressSignature(candidate);
  const s = getSaveProgressSignature(stored);

  for (const m of PROGRESS_METRICS) {
    const cv = m.get(c);
    const sv = m.get(s);
    if (m.isBn) {
      const cBn = bn(cv);
      const sBn = bn(sv);
      if (!(cBn.e === sBn.e && Math.abs(cBn.m - sBn.m) <= 1e-9)) {
        const cmp = bnCmp(cBn, sBn);
        if (cmp !== 0) {
          return {
            cmp,
            current: c,
            stored: s,
            diff: { key: m.key, label: m.label, currentValue: cBn, storedValue: sBn },
          };
        }
      }
    } else if (m.isInt) {
      if (cv !== sv) {
        return {
          cmp: cv < sv ? -1 : 1,
          current: c,
          stored: s,
          diff: { key: m.key, label: m.label, currentValue: cv, storedValue: sv },
        };
      }
    } else {
      const eps = Math.max(1e-9, Math.abs(sv) * 1e-9);
      if (cv + eps < sv) {
        return {
          cmp: -1,
          current: c,
          stored: s,
          diff: { key: m.key, label: m.label, currentValue: cv, storedValue: sv },
        };
      }
      if (cv > sv + eps) {
        return {
          cmp: 1,
          current: c,
          stored: s,
          diff: { key: m.key, label: m.label, currentValue: cv, storedValue: sv },
        };
      }
    }
  }

  return { cmp: 0, current: c, stored: s, diff: null };
}

/**
 * Compares two save states by monotonic progress.
 * Returns -1 if candidate < stored, 1 if candidate > stored, 0 if equivalent.
 */
export function compareSaveProgress(candidate, stored) {
  return compareSaveProgressDetail(candidate, stored).cmp;
}

/**
 * Returns true if saving `candidate` over `stored` would regress monotonic progress.
 */
export function isSaveRegression(candidate, stored) {
  if (!stored) return false;
  return compareSaveProgress(candidate, stored) < 0;
}

const DOC_SESSIONS = new WeakMap();
let tabCounter = 0;

/**
 * Creates an isolated per-tab optimistic concurrency session for save clash detection.
 */
export function createSaveSession() {
  tabCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return {
    tabId: `tab_${Date.now().toString(36)}_${tabCounter}_${rand}`,
    lastKnownSeq: 0,
    hasSaved: false,
  };
}

const fallbackSession = createSaveSession();

function resolveSession(doc, options) {
  if (options && options.session) return options.session;
  if (doc && typeof doc === 'object') {
    let sess = DOC_SESSIONS.get(doc);
    if (!sess) {
      sess = createSaveSession();
      DOC_SESSIONS.set(doc, sess);
    }
    return sess;
  }
  return fallbackSession;
}

function resolveDocAndOptions(docOrOptions, maybeOptions) {
  const isDocArg =
    docOrOptions === null ||
    (typeof docOrOptions === 'object' && 'cookie' in docOrOptions);
  if (isDocArg) {
    return {
      doc: docOrOptions,
      options: maybeOptions && typeof maybeOptions === 'object' ? maybeOptions : {},
    };
  }
  const doc = typeof document !== 'undefined' ? document : null;
  const options =
    docOrOptions && typeof docOrOptions === 'object'
      ? docOrOptions
      : maybeOptions && typeof maybeOptions === 'object'
        ? maybeOptions
        : {};
  return { doc, options };
}

function readStoredSave(doc) {
  let cookieSave = null;
  if (doc && typeof doc.cookie === 'string') {
    const map = parseCookies(doc.cookie);
    const count = Number(map[COOKIE_META]);
    if (Number.isInteger(count) && count > 0) {
      let combined = '';
      let valid = true;
      for (let i = 0; i < count; i++) {
        if (typeof map[`${COOKIE_PREFIX}${i}`] !== 'string') {
          valid = false;
          break;
        }
        combined += map[`${COOKIE_PREFIX}${i}`];
      }
      if (valid && combined.length > 0) {
        try {
          cookieSave = decodeSave(combined);
        } catch {
          // ignore corrupted cookie save
        }
      }
    }
  }

  let localSave = null;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        localSave = decodeSave(raw);
      }
    }
  } catch {
    // ignore storage errors or corrupted localStorage save
  }

  if (!cookieSave && !localSave) {
    return { state: null, storage: 'none' };
  }
  if (!localSave) {
    return { state: cookieSave, storage: 'cookie' };
  }
  if (!cookieSave) {
    return { state: localSave, storage: 'localStorage' };
  }

  const cmp = compareSaveProgressDetail(localSave, cookieSave).cmp;
  if (cmp > 0) return { state: localSave, storage: 'localStorage' };
  if (cmp < 0) return { state: cookieSave, storage: 'cookie' };

  const localSeq = Number(localSave._saveSeq) || 0;
  const cookieSeq = Number(cookieSave._saveSeq) || 0;
  if (localSeq > cookieSeq) return { state: localSave, storage: 'localStorage' };
  if (localSeq < cookieSeq) return { state: cookieSave, storage: 'cookie' };

  const localTick = Number(localSave.lastTickAt) || 0;
  const cookieTick = Number(cookieSave.lastTickAt) || 0;
  if (localTick > cookieTick) return { state: localSave, storage: 'localStorage' };

  // Prefer full localStorage save when it carries more initialized Continua than active-only cookie
  const localContinua = (localSave.u2 ? 1 : 0) + (localSave.u3 ? 1 : 0) + (localSave.u4 ? 1 : 0);
  const cookieContinua = (cookieSave.u2 ? 1 : 0) + (cookieSave.u3 ? 1 : 0) + (cookieSave.u4 ? 1 : 0);
  if (localContinua > cookieContinua) return { state: localSave, storage: 'localStorage' };

  return { state: cookieSave, storage: 'cookie' };
}

export function saveToCookies(state, docOrOptions, maybeOptions) {
  const { doc, options } = resolveDocAndOptions(docOrOptions, maybeOptions);
  const session = resolveSession(doc, options);

  const existing = readStoredSave(doc);
  const storedSeq = Number(existing.state?._saveSeq) || 0;
  const storedTabId = existing.state?._saveTabId || null;

  if (!options.force && existing.state) {
    const detail = compareSaveProgressDetail(state, existing.state);

    const isConcurrentTab =
      storedSeq > session.lastKnownSeq ||
      (session.hasSaved &&
        storedSeq === session.lastKnownSeq &&
        storedTabId &&
        storedTabId !== session.tabId);

    if (isConcurrentTab) {
      return {
        ok: false,
        clash: true,
        reason: 'concurrent_tab',
        current: detail.current,
        stored: detail.stored,
        diff: detail.diff,
        storedSeq,
        localSeq: session.lastKnownSeq,
        storage: existing.storage,
        bytes: 0,
      };
    }

    if (detail.cmp < 0) {
      return {
        ok: false,
        clash: true,
        reason: 'progress_regression',
        current: detail.current,
        stored: detail.stored,
        diff: detail.diff,
        storedSeq,
        localSeq: session.lastKnownSeq,
        storage: existing.storage,
        bytes: 0,
      };
    }
  }

  const nextSeq = Math.max(session.lastKnownSeq, storedSeq) + 1;
  state._saveSeq = nextSeq;
  state._saveTabId = session.tabId;

  const fullEncoded = encodeSave(state);
  const cookieEncoded = encodeSave(state, { activeOnly: true });
  let cookieOk = false;

  if (doc && typeof doc.cookie === 'string') {
    const chunks = [];
    for (let i = 0; i < cookieEncoded.length; i += CHUNK_SIZE) {
      chunks.push(cookieEncoded.slice(i, i + CHUNK_SIZE));
    }

    const attrs = `; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax`;
    for (let i = 0; i < chunks.length; i++) {
      doc.cookie = `${COOKIE_PREFIX}${i}=${encodeURIComponent(chunks[i])}${attrs}`;
    }
    doc.cookie = `${COOKIE_META}=${chunks.length}${attrs}`;

    // Clear stale trailing chunks if save shrank
    for (let i = chunks.length; i < chunks.length + 4; i++) {
      doc.cookie = `${COOKIE_PREFIX}${i}=; Max-Age=0; Path=/; SameSite=Lax`;
    }

    // Verify cookie write succeeded (file:// origins may ignore cookies)
    const verify = parseCookies(doc.cookie);
    cookieOk = Number(verify[COOKIE_META]) === chunks.length;
  }

  // Persist full multi-Continuum save + full-resolution graph telemetry in localStorage
  // (cookies remain compact active-Continuum-only for zero cookie bloat!)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCAL_KEY, fullEncoded);
      if (state.telemetry) {
        localStorage.setItem(TELEMETRY_LOCAL_KEY, JSON.stringify(state.telemetry));
      }
    }
  } catch {
    // ignore storage quota / privacy errors
  }

  session.lastKnownSeq = nextSeq;
  session.hasSaved = true;

  return {
    ok: cookieOk || typeof localStorage !== 'undefined',
    clash: false,
    saveSeq: nextSeq,
    storage: cookieOk ? 'cookie' : 'localStorage',
    bytes: cookieEncoded.length,
    fullBytes: fullEncoded.length,
  };
}

export const saveGame = saveToCookies;

export function loadFromCookies(docOrOptions, maybeOptions) {
  const { doc, options } = resolveDocAndOptions(docOrOptions, maybeOptions);
  const session = resolveSession(doc, options);

  const loaded = readStoredSave(doc);
  if (loaded.state) {
    try {
      if (typeof localStorage !== 'undefined') {
        const rawTel = localStorage.getItem(TELEMETRY_LOCAL_KEY);
        if (rawTel) {
          loaded.state.telemetry = mergeTelemetryWithDefaults(JSON.parse(rawTel));
        }
      }
    } catch {
      // ignore corrupted/unavailable localStorage telemetry
    }
  }
  session.lastKnownSeq = Number(loaded.state?._saveSeq) || 0;
  session.hasSaved = false;
  return loaded;
}

export function clearSavedData(docOrOptions, maybeOptions) {
  const { doc, options } = resolveDocAndOptions(docOrOptions, maybeOptions);
  const session = resolveSession(doc, options);

  if (doc && typeof doc.cookie === 'string') {
    const map = parseCookies(doc.cookie);
    for (const key of Object.keys(map)) {
      if (key === COOKIE_META || key.startsWith(COOKIE_PREFIX)) {
        doc.cookie = `${key}=; Max-Age=0; Path=/; SameSite=Lax`;
      }
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOCAL_KEY);
      localStorage.removeItem(TELEMETRY_LOCAL_KEY);
    }
  } catch {
    // ignore
  }

  session.lastKnownSeq = 0;
  session.hasSaved = false;
}

export const clearCookies = clearSavedData;
