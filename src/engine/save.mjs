import { SAVE_VERSION } from './config.mjs';
import { migrateSaveState } from './migrations.mjs';

const COOKIE_PREFIX = 'af_save_';
const COOKIE_META = 'af_save_meta';
const LOCAL_KEY = 'aetherforge_save_v1';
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

export function encodeSave(state) {
  const payload = JSON.stringify(state);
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

export function saveToCookies(state, doc = typeof document !== 'undefined' ? document : null) {
  const encoded = encodeSave(state);
  let cookieOk = false;

  if (doc && typeof doc.cookie === 'string') {
    const chunks = [];
    for (let i = 0; i < encoded.length; i += CHUNK_SIZE) {
      chunks.push(encoded.slice(i, i + CHUNK_SIZE));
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

  // Mirror to localStorage as fallback (e.g., file:// or strict cookie settings)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCAL_KEY, encoded);
    }
  } catch {
    // ignore storage quota / privacy errors
  }

  return {
    ok: cookieOk || typeof localStorage !== 'undefined',
    storage: cookieOk ? 'cookie' : 'localStorage',
    bytes: encoded.length,
  };
}

export function loadFromCookies(doc = typeof document !== 'undefined' ? document : null) {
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
          return { state: decodeSave(combined), storage: 'cookie' };
        } catch {
          // fall through to localStorage fallback
        }
      }
    }
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        return { state: decodeSave(raw), storage: 'localStorage' };
      }
    }
  } catch {
    // ignore
  }

  return { state: null, storage: 'none' };
}

export function clearSavedData(doc = typeof document !== 'undefined' ? document : null) {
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
    }
  } catch {
    // ignore
  }
}
