const SUFFIXES = [
  '', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No',
  'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg',
];

export function formatNumber(value, notation = 'standard', decimals = 2) {
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs === 0) return '0';
  if (abs < 1000) {
    if (abs >= 100 || Number.isInteger(abs)) return sign + (Number.isInteger(abs) ? String(abs) : abs.toFixed(1));
    return sign + abs.toFixed(abs < 10 ? decimals : 1);
  }

  const exp = Math.floor(Math.log10(abs));
  const abbrDecimals = Math.max(2, decimals);

  if (notation === 'scientific' || (notation === 'standard' && exp >= SUFFIXES.length * 3)) {
    const mantissa = abs / Math.pow(10, exp);
    return `${sign}${mantissa.toFixed(abbrDecimals)}e${exp}`;
  }

  if (notation === 'engineering') {
    const engExp = Math.floor(exp / 3) * 3;
    const mantissa = abs / Math.pow(10, engExp);
    return `${sign}${mantissa.toFixed(abbrDecimals)}e${engExp}`;
  }

  const tier = Math.floor(exp / 3);
  const scaled = abs / Math.pow(10, tier * 3);
  return `${sign}${scaled.toFixed(abbrDecimals)}${SUFFIXES[tier]}`;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0s';
  const total = Math.floor(seconds);
  if (total < 60) return `${total}s`;
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
}

export function formatPercent(ratio) {
  return `${(ratio * 100).toFixed(1)}%`;
}
