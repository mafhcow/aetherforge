/**
 * Zero-dependency, allocation-light mantissa-exponent BigNum (`{ m, e }`)
 * for arbitrarily large numbers (up to ~1e(1e15)) without JS float64 1.79e308 overflow.
 *
 * Normalized invariant:
 *   - Zero:    `m === 0 && e === 0` (`BN_ZERO`)
 *   - Finite:  `1 <= Math.abs(m) < 10`, integer `e`
 *   - Inf/NaN: `m === ±Infinity` or `NaN`, `e === 0`
 */

export const BN_ZERO = Object.freeze({ m: 0, e: 0 });
export const BN_ONE = Object.freeze({ m: 1, e: 0 });
export const BN_INF = Object.freeze({ m: Infinity, e: 0 });
const BN_NEG_INF = Object.freeze({ m: -Infinity, e: 0 });
const BN_NAN = Object.freeze({ m: NaN, e: 0 });

// Precomputed 10^(-d) for d = 0..15 to avoid Math.pow in bnAdd / bnSub hot paths
const POW10_NEG = [
  1, 1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7,
  1e-8, 1e-9, 1e-10, 1e-11, 1e-12, 1e-13, 1e-14, 1e-15,
];

function normalize(m, e) {
  if (m === 0) return BN_ZERO;
  if (!Number.isFinite(m) || !Number.isFinite(e)) {
    if (Number.isNaN(m) || Number.isNaN(e)) return BN_NAN;
    if (e === -Infinity) return BN_ZERO;
    return m > 0 ? BN_INF : BN_NEG_INF;
  }

  let absM = m < 0 ? -m : m;
  const isIntE = Math.floor(e) === e;

  // Fast paths for common arithmetic results
  if (isIntE) {
    if (absM >= 1 && absM < 10) return { m, e };
    if (absM >= 10 && absM < 100) return { m: m * 0.1, e: e + 1 };
    if (absM >= 0.1 && absM < 1) return { m: m * 10, e: e - 1 };
  } else {
    const eFloor = Math.floor(e);
    m *= Math.pow(10, e - eFloor);
    e = eFloor;
    absM = m < 0 ? -m : m;
  }

  const shift = Math.floor(Math.log10(absM));
  e += shift;
  if (shift < -300) {
    m = (m * 1e300) / Math.pow(10, shift + 300);
  } else if (shift > 300) {
    m = (m / 1e300) / Math.pow(10, shift - 300);
  } else {
    m /= Math.pow(10, shift);
  }

  // Correct floating-point boundary drift
  absM = m < 0 ? -m : m;
  if (absM >= 10) {
    m *= 0.1;
    e += 1;
  } else if (absM < 1 && m !== 0) {
    m *= 10;
    e -= 1;
  }

  if (!Number.isFinite(m) || !Number.isFinite(e)) {
    return m > 0 ? BN_INF : m < 0 ? BN_NEG_INF : BN_NAN;
  }
  return { m, e };
}

export function isBn(x) {
  return x !== null && typeof x === 'object' && typeof x.m === 'number' && typeof x.e === 'number';
}

export function bn(x) {
  if (isBn(x)) {
    const absM = x.m < 0 ? -x.m : x.m;
    if ((x.m === 0 && x.e === 0) || (absM >= 1 && absM < 10 && Math.floor(x.e) === x.e)) {
      return x;
    }
    return normalize(x.m, x.e);
  }
  if (typeof x === 'number') {
    if (x === 0) return BN_ZERO;
    if (!Number.isFinite(x)) {
      if (Number.isNaN(x)) return BN_NAN;
      return x > 0 ? BN_INF : BN_NEG_INF;
    }
    return normalize(x, 0);
  }
  if (typeof x === 'string') {
    const s = x.trim();
    if (!s || s === '0') return BN_ZERO;
    let eIdx = s.indexOf('e');
    if (eIdx === -1) eIdx = s.indexOf('E');
    if (eIdx !== -1) {
      const m = Number(s.slice(0, eIdx));
      const e = Number(s.slice(eIdx + 1));
      if (Number.isNaN(m) || Number.isNaN(e)) return BN_ZERO;
      return normalize(m, e);
    }
    const n = Number(s);
    if (Number.isNaN(n)) return BN_ZERO;
    return bn(n);
  }
  return BN_ZERO;
}

export function bnFromME(m, e) {
  return normalize(m, e);
}

export function bnPow10(exp) {
  if (!Number.isFinite(exp)) {
    if (Number.isNaN(exp)) return BN_NAN;
    return exp > 0 ? BN_INF : BN_ZERO;
  }
  const e = Math.floor(exp);
  const frac = exp - e;
  if (frac === 0) return { m: 1, e };
  const m = Math.pow(10, frac);
  return m >= 10 ? { m: 1, e: e + 1 } : { m, e };
}

export function bnAdd(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  if (x.m === 0) return y;
  if (y.m === 0) return x;
  if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) {
    if (Number.isNaN(x.m) || Number.isNaN(y.m)) return BN_NAN;
    if (x.m === -y.m) return BN_NAN;
    return !Number.isFinite(x.m) ? x : y;
  }
  const diff = x.e - y.e;
  if (diff > 15) return x;
  if (diff < -15) return y;
  if (diff >= 0) {
    return normalize(x.m + y.m * POW10_NEG[diff], x.e);
  }
  return normalize(y.m + x.m * POW10_NEG[-diff], y.e);
}

export function bnSub(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  if (y.m === 0) return x;
  if (x.m === 0) return { m: -y.m, e: y.e };
  if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) {
    if (Number.isNaN(x.m) || Number.isNaN(y.m)) return BN_NAN;
    if (x.m === y.m) return BN_NAN;
    return !Number.isFinite(x.m) ? x : { m: -y.m, e: 0 };
  }
  const diff = x.e - y.e;
  if (diff > 15) return x;
  if (diff < -15) return { m: -y.m, e: y.e };
  if (diff >= 0) {
    return normalize(x.m - y.m * POW10_NEG[diff], x.e);
  }
  return normalize(x.m * POW10_NEG[-diff] - y.m, y.e);
}

export function bnMul(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  if (x.m === 0 || y.m === 0) {
    if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) return BN_NAN;
    return BN_ZERO;
  }
  if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) {
    if (Number.isNaN(x.m) || Number.isNaN(y.m)) return BN_NAN;
    return (x.m > 0) === (y.m > 0) ? BN_INF : BN_NEG_INF;
  }
  const m = x.m * y.m;
  const e = x.e + y.e;
  const absM = m < 0 ? -m : m;
  if (absM >= 10) return { m: m * 0.1, e: e + 1 };
  if (absM >= 1) return { m, e };
  return normalize(m, e);
}

export function bnDiv(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  if (y.m === 0) {
    if (x.m === 0 || Number.isNaN(x.m)) return BN_NAN;
    return x.m > 0 ? BN_INF : BN_NEG_INF;
  }
  if (x.m === 0) {
    return Number.isNaN(y.m) ? BN_NAN : BN_ZERO;
  }
  if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) {
    if (Number.isNaN(x.m) || Number.isNaN(y.m)) return BN_NAN;
    if (!Number.isFinite(x.m) && !Number.isFinite(y.m)) return BN_NAN;
    if (!Number.isFinite(y.m)) return BN_ZERO;
    return (x.m > 0) === (y.m > 0) ? BN_INF : BN_NEG_INF;
  }
  const m = x.m / y.m;
  const e = x.e - y.e;
  const absM = m < 0 ? -m : m;
  if (absM < 1) return { m: m * 10, e: e - 1 };
  if (absM < 10) return { m, e };
  return normalize(m, e);
}

export function bnPow(base, exp) {
  const x = isBn(base) ? base : bn(base);
  const p = typeof exp === 'number' ? exp : bnToNumber(exp);
  if (p === 0) return BN_ONE;
  if (p === 1) return x;
  if (Number.isNaN(x.m) || Number.isNaN(p)) return BN_NAN;
  if (x.m === 0) return p > 0 ? BN_ZERO : BN_INF;
  if (!Number.isFinite(x.m)) return p > 0 ? BN_INF : BN_ZERO;
  if (!Number.isFinite(p)) {
    const absGt1 = x.e > 0 || (x.e === 0 && Math.abs(x.m) > 1);
    const absEq1 = x.e === 0 && Math.abs(x.m) === 1;
    if (absEq1) return BN_ONE;
    return (p > 0) === absGt1 ? BN_INF : BN_ZERO;
  }
  if (x.m > 0) {
    return bnPow10((x.e + Math.log10(x.m)) * p);
  }
  if (!Number.isInteger(p)) return BN_NAN;
  const res = bnPow10((x.e + Math.log10(-x.m)) * p);
  return Math.abs(p) % 2 === 1 ? { m: -res.m, e: res.e } : res;
}

export function bnCmp(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  if (x.m === y.m && x.e === y.e) return 0;
  if (Number.isNaN(x.m) || Number.isNaN(y.m)) return 0;
  if (!Number.isFinite(x.m) || !Number.isFinite(y.m)) {
    if (x.m === y.m) return 0;
    return x.m > y.m ? 1 : -1;
  }
  if (x.m === 0) return y.m > 0 ? -1 : 1;
  if (y.m === 0) return x.m > 0 ? 1 : -1;
  if (x.m > 0 && y.m < 0) return 1;
  if (x.m < 0 && y.m > 0) return -1;
  const sign = x.m > 0 ? 1 : -1;
  if (x.e !== y.e) return x.e > y.e ? sign : -sign;
  return x.m > y.m ? 1 : x.m < y.m ? -1 : 0;
}

export function bnGte(a, b) { return bnCmp(a, b) >= 0; }
export function bnGt(a, b) { return bnCmp(a, b) > 0; }
export function bnLt(a, b) { return bnCmp(a, b) < 0; }
export function bnLte(a, b) { return bnCmp(a, b) <= 0; }

export function bnMax(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  return bnCmp(x, y) >= 0 ? x : y;
}

export function bnMin(a, b) {
  const x = isBn(a) ? a : bn(a);
  const y = isBn(b) ? b : bn(b);
  return bnCmp(x, y) <= 0 ? x : y;
}

export function bnLog10(a) {
  const x = isBn(a) ? a : bn(a);
  if (Number.isNaN(x.m)) return NaN;
  if (x.m < 0) return NaN;
  if (x.m === 0) return -Infinity;
  if (!Number.isFinite(x.m)) return Infinity;
  return x.e + Math.log10(x.m);
}

export function bnToNumber(a) {
  const x = isBn(a) ? a : bn(a);
  if (x.m === 0) return 0;
  if (!Number.isFinite(x.m)) return x.m;
  if (x.e > 308) return x.m > 0 ? Infinity : -Infinity;
  if (x.e < -324) return 0;
  return x.m * Math.pow(10, x.e);
}

export function bnIsFinite(a) {
  if (typeof a === 'number') return Number.isFinite(a);
  if (isBn(a)) return Number.isFinite(a.m) && Number.isFinite(a.e);
  if (typeof a === 'string') {
    const x = bn(a);
    return Number.isFinite(x.m) && Number.isFinite(x.e);
  }
  return false;
}

/**
 * Compact save serializer:
 *  - Returns a finite JS Number when `-300 < e < 300` (0 overhead, 100% v7-compatible!).
 *  - Returns compact scientific string `"1.234567e450"` when `e >= 300` or `e <= -300`.
 */
export function bnSerialize(a) {
  const x = isBn(a) ? a : bn(a);
  if (x.m === 0 || !Number.isFinite(x.m) || !Number.isFinite(x.e)) return 0;
  if (x.e < 300 && x.e > -300) {
    return x.m * Math.pow(10, x.e);
  }
  return `${Number(x.m.toPrecision(7))}e${x.e}`;
}

export function bnDeserialize(raw) {
  const x = bn(raw);
  return bnIsFinite(x) ? x : BN_ZERO;
}

/**
 * O(1) geometric-series solver for bulk purchases:
 *   cost(b) = baseCost * costScale^b
 * Returns `{ count, totalCost }` where `totalCost` is a normalized `BigNum`.
 */
export function bnCalcMaxAffordable(currency, bought, maxBought, baseCost, costScale, cap = Infinity) {
  const cur = isBn(currency) ? currency : bn(currency);
  const rem = Math.min(cap, Math.max(0, maxBought - bought));
  if (rem <= 0 || cur.m <= 0 || !bnIsFinite(cur)) {
    return { count: 0, totalCost: BN_ZERO };
  }

  const base = isBn(baseCost) ? baseCost : bn(baseCost);
  if (base.m <= 0 || !bnIsFinite(base)) {
    return { count: 0, totalCost: BN_ZERO };
  }

  const r = Number(costScale) || 1;
  const c0 = r === 1 ? base : bnMul(base, bnPow(r, bought));
  if (bnLt(cur, c0)) {
    return { count: 0, totalCost: BN_ZERO };
  }

  if (r <= 1) {
    const rawCount = Math.floor(bnToNumber(bnDiv(cur, c0)));
    const count = Math.max(1, Math.min(rem, Number.isFinite(rawCount) ? rawCount : rem));
    return { count, totalCost: bnMul(c0, count) };
  }

  const rMinus1 = r - 1;
  const ratio = bnDiv(cur, c0);
  const rhs = bnAdd(BN_ONE, bnMul(ratio, rMinus1));
  const logR = Math.log10(r);
  const kEst = Math.floor(bnLog10(rhs) / logR);
  let k = Math.max(1, Math.min(rem, Number.isFinite(kEst) ? kEst : rem));

  const seriesCost = (n) => {
    if (n <= 0) return BN_ZERO;
    if (n === 1) return c0;
    return bnDiv(bnMul(c0, bnSub(bnPow(r, n), BN_ONE)), rMinus1);
  };

  // Correct ±1 floating-point boundary rounding
  let cost = seriesCost(k);
  while (k > 1 && bnGt(cost, cur)) {
    k -= 1;
    cost = seriesCost(k);
  }
  while (k < rem) {
    const nextCost = seriesCost(k + 1);
    if (bnLte(nextCost, cur)) {
      k += 1;
      cost = nextCost;
    } else {
      break;
    }
  }

  return { count: k, totalCost: cost };
}
