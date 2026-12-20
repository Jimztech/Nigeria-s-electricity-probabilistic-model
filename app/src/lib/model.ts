/**
 * The access model: a discrete-time hazard logistic regression.
 * Each row is a country-year in which the country has NOT yet reached 99% access.
 * y = 1 if it first reaches ≥99% the next year and stays ≥99% the year after.
 * So p is "the chance of arriving next year, given where the country is now".
 */
import { train, fitStandardiser, standardise, predict, information, TrainOptions, TrainResult, Standardiser } from './logistic';
import { invert, correlationMatrix, vif } from './linalg';
import { logLoss, brier, auc, calibrationBins } from './metrics';
import { mulberry32 } from './rng';

export const FEATURES = ['x_logit_access', 'x_momentum', 'x_log_gdp_pc', 'x_log_demand_pc', 'x_pop_growth'] as const;
export const FEATURE_LABELS: Record<string, string> = {
  x_logit_access: 'Access level (logit of %)',
  x_momentum: 'Access momentum (pp/yr, last 5 yrs)',
  x_log_gdp_pc: 'GDP per capita (log)',
  x_log_demand_pc: 'Electricity demand per capita (log)',
  x_pop_growth: 'Population growth (%/yr, last 5 yrs)',
};

export interface Row { iso3: string; year: number; access: number; y: number; x: number[] }

export function rowsFrom(data: { columns: string[]; rows: (string | number)[][] }): Row[] {
  const c = (n: string) => data.columns.indexOf(n);
  return data.rows.map((r) => ({
    iso3: r[c('iso3')] as string, year: r[c('year')] as number, access: r[c('access')] as number, y: r[c('y')] as number,
    x: FEATURES.map((f) => r[c(f)] as number),
  }));
}

export interface Fitted { std: Standardiser; train: TrainResult; cov: number[][] }

export function fit(rows: Row[], opt: TrainOptions, withCov = true): Fitted {
  const std = fitStandardiser(rows.map((r) => r.x));
  const X = standardise(rows.map((r) => r.x), std);
  const t = train(X, rows.map((r) => r.y), opt);
  const cov = withCov ? invert(information(X, t.beta, opt.l2)) : [];
  return { std, train: t, cov };
}

export function predictRows(f: Fitted, rows: Row[]): number[] {
  return predict(standardise(rows.map((r) => r.x), f.std), f.train.beta);
}

/** Country-grouped K-fold: every row of a country lands in the same fold, so the model is always scored on countries it has never seen. */
export function groupedFolds(rows: Row[], k: number, seed: number): number[] {
  const countries = [...new Set(rows.map((r) => r.iso3))].sort();
  const u = mulberry32(seed);
  for (let i = countries.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [countries[i], countries[j]] = [countries[j], countries[i]]; }
  const fold = new Map(countries.map((c, i) => [c, i % k]));
  return rows.map((r) => fold.get(r.iso3)!);
}

export interface Scores { logLoss: number; brier: number; auc: number; baseLogLoss: number; baseBrier: number; n: number; events: number }

function score(y: number[], p: number[], baseRate: number): Scores {
  const b = y.map(() => baseRate);
  return { logLoss: logLoss(y, p), brier: brier(y, p), auc: auc(y, p), baseLogLoss: logLoss(y, b), baseBrier: brier(y, b), n: y.length, events: y.reduce((s, v) => s + v, 0) };
}

export function crossValidate(rows: Row[], opt: TrainOptions, k = 5, seed = 7) {
  const folds = groupedFolds(rows, k, seed);
  const oof = Array(rows.length).fill(NaN);
  for (let f = 0; f < k; f++) {
    const tr = rows.filter((_, i) => folds[i] !== f), te = rows.map((r, i) => [r, i] as const).filter(([, i]) => folds[i] === f);
    const m = fit(tr, opt, false);
    const p = predictRows(m, te.map(([r]) => r));
    te.forEach(([, i], j) => (oof[i] = p[j]));
  }
  const y = rows.map((r) => r.y);
  // Baseline = event rate of the training rows (approximated by the overall rate; folds are near-identical in size)
  const base = y.reduce((s, v) => s + v, 0) / y.length;
  return { scores: score(y, oof, base), oof, calibration: calibrationBins(y, oof) };
}

/** Time-aware check: fit on years ≤ cutoff, score on later years only. */
export function temporalHoldout(rows: Row[], opt: TrainOptions, cutoff = 2014) {
  const tr = rows.filter((r) => r.year <= cutoff), te = rows.filter((r) => r.year > cutoff);
  const m = fit(tr, opt, false);
  const base = tr.reduce((s, r) => s + r.y, 0) / tr.length;
  return { cutoff, scores: score(te.map((r) => r.y), predictRows(m, te), base), trainRows: tr.length, testRows: te.length };
}

export function diagnostics(rows: Row[]) {
  const X = rows.map((r) => r.x);
  return { correlation: correlationMatrix(X), vif: vif(X) };
}
