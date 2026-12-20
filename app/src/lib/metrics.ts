/** Out-of-sample scoring for probability forecasts. */

export function logLoss(y: number[], p: number[]): number {
  const e = 1e-12;
  return -y.reduce((s, yi, i) => s + yi * Math.log(Math.max(p[i], e)) + (1 - yi) * Math.log(Math.max(1 - p[i], e)), 0) / y.length;
}

export function brier(y: number[], p: number[]): number {
  return y.reduce((s, yi, i) => s + (p[i] - yi) ** 2, 0) / y.length;
}

/** ROC AUC as the Mann–Whitney probability that a random positive outranks a random negative (ties count half). */
export function auc(y: number[], p: number[]): number {
  const pos = p.filter((_, i) => y[i] === 1), neg = p.filter((_, i) => y[i] === 0);
  if (!pos.length || !neg.length) return NaN;
  let s = 0;
  for (const a of pos) for (const b of neg) s += a > b ? 1 : a === b ? 0.5 : 0;
  return s / (pos.length * neg.length);
}

/** Reliability table: predictions grouped into bins, mean predicted vs observed rate. */
export function calibrationBins(y: number[], p: number[], edges = [0, 0.01, 0.03, 0.1, 0.3, 1]) {
  return edges.slice(0, -1).map((lo, b) => {
    const hi = edges[b + 1];
    const idx = p.map((v, i) => i).filter((i) => p[i] >= lo && (b === edges.length - 2 ? p[i] <= hi : p[i] < hi));
    return {
      bin: `${(lo * 100).toFixed(0)}–${(hi * 100).toFixed(0)}%`,
      n: idx.length,
      predicted: idx.length ? idx.reduce((s, i) => s + p[i], 0) / idx.length : NaN,
      observed: idx.length ? idx.reduce((s, i) => s + y[i], 0) / idx.length : NaN,
    };
  });
}
