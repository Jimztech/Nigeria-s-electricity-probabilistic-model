/**
 * Monte Carlo projection of Nigeria to 2076.
 *
 * Each simulated path draws its own future and asks two questions every year:
 *  A (access):      does the fitted hazard model say Nigeria arrives at ≥99% access this year?
 *  B (reliability): has average household supply reached ≥22 h/day?
 *
 * What is ESTIMATED from data: the hazard model's coefficients (with their uncertainty),
 * and the historical anchors used as scenario defaults (gap-closing rates, growth rates).
 * What is ASSUMED: every future distribution below, and the whole reliability block,
 * because no household hours-of-supply series exists to estimate it from.
 */
import { mulberry32, normalSampler } from './rng';
import { sigmoid } from './logistic';
import { cholesky } from './linalg';
import { Fitted } from './model';

export interface Scenario {
  name: string;
  kappaMedian: number;      // access gap-closing rate per year: gap(t+1) = gap(t)·e^(−κ)
  kappaLogSd: number;       // spread of κ across paths (log scale)
  accessNoiseSd: number;    // survey noise on measured access, pp
  gdpGrowthMean: number;    // % per year, GDP per capita
  gdpGrowthSd: number;      // year-to-year volatility, pp
  gdpPersistSd: number;     // path-level (decades-long) deviation, pp
  demandGrowthMean: number; // % per year, electricity demand per capita
  demandGrowthSd: number;
  popGrowthStart: number;   // % per year in 2025
  popGrowthEnd: number;     // % per year in 2076 (linear in between)
  hoursStartMin: number;    // reliability: assumed current average supply, h/day (uniform range)
  hoursStartMax: number;
  lambdaMedian: number;     // reliability: rate at which the daily outage deficit (24 − h) shrinks
  lambdaLogSd: number;
  rho: number;              // correlation between access progress and reliability progress (shared "institutional" factor)
  paramUncertainty: boolean;// draw model coefficients from their estimated sampling distribution
}

export interface StartState {
  year: number; access_hist: Record<string, number>; gdp_pc: number; demand_pc: number; population: number;
}

export interface SimResult {
  n: number;
  pAccess: number; pReliable: number; pBoth: number; pAccessMechanical: number;
  se: { access: number; reliable: number; both: number };
  years: number[];
  cumAccess: number[]; cumReliable: number[]; cumBoth: number[];       // P(achieved by year)
  accessQ: number[][]; demandPcQ: number[][]; demandTwhQ: number[][]; hoursQ: number[][]; // [year][q10,q25,q50,q75,q90]
  access2076Hist: { bin: string; lo: number; count: number }[];
  milestones: { label: string; medianYear: number | null; share: number }[];
}

const QS = [0.1, 0.25, 0.5, 0.75, 0.9];
function quantiles(a: Float64Array, qs = QS): number[] {
  const s = Float64Array.from(a).sort();
  return qs.map((q) => s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]);
}

export function validateScenario(s: Scenario): string | null {
  if (!(s.kappaMedian > 0)) return 'Gap-closing rate must be above 0.';
  if (!(s.lambdaMedian > 0)) return 'Reliability improvement rate must be above 0.';
  if (s.hoursStartMin < 0 || s.hoursStartMax > 24 || s.hoursStartMin > s.hoursStartMax) return 'Starting hours must satisfy 0 ≤ min ≤ max ≤ 24.';
  if (s.rho < -1 || s.rho > 1) return 'Correlation must be between −1 and 1.';
  return null;
}

/** featureIdx: which of the five features the fitted model uses (default all five, in FEATURES order). */
export function simulate(model: Fitted, start: StartState, sc: Scenario, nSims: number, seed: number, endYear = 2076, featureIdx = [0, 1, 2, 3, 4]): SimResult {
  const err = validateScenario(sc);
  if (err) throw new Error(err);
  if (!(nSims >= 100)) throw new Error('Run at least 100 simulations.');
  const u = mulberry32(seed), N = normalSampler(u);
  const years: number[] = [];
  for (let y = start.year + 1; y <= endYear; y++) years.push(y);
  const T = years.length, k = model.train.beta.length;
  const L = sc.paramUncertainty ? cholesky(model.cov) : null;

  const accessAt = Array.from({ length: T }, () => new Float64Array(nSims));
  const demandAt = Array.from({ length: T }, () => new Float64Array(nSims));
  const twhAt = Array.from({ length: T }, () => new Float64Array(nSims));
  const hoursAt = Array.from({ length: T }, () => new Float64Array(nSims));
  const yA = new Int32Array(nSims).fill(0), yB = new Int32Array(nSims).fill(0);
  const ms = [80, 90, 95].map((m) => ({ m, years: [] as number[] }));
  let mech = 0;

  const hist0 = Object.keys(start.access_hist).map(Number).sort((a, b) => a - b).map((y) => start.access_hist[String(y)]);
  for (let s = 0; s < nSims; s++) {
    // Coefficients for this path
    let beta = model.train.beta;
    if (L) { const e = Array.from({ length: k }, () => N()); beta = beta.map((b, i) => b + L[i].reduce((acc, v, j) => acc + v * e[j], 0)); }
    // Path-level draws: a shared factor z1 links access progress, growth and reliability progress
    const z1 = N(), z2 = N();
    const kappa = sc.kappaMedian * Math.exp(sc.kappaLogSd * z1);
    const lambda = sc.lambdaMedian * Math.exp(sc.lambdaLogSd * (sc.rho * z1 + Math.sqrt(1 - sc.rho ** 2) * z2));
    const gdpPath = sc.gdpGrowthMean + sc.gdpPersistSd * z1;
    let trueAcc = hist0[hist0.length - 1], gdp = start.gdp_pc, dem = start.demand_pc, pop = start.population;
    let deficit = 24 - (sc.hoursStartMin + u() * (sc.hoursStartMax - sc.hoursStartMin));
    const obs = [...hist0];
    const hit = ms.map(() => false);
    for (let t = 0; t < T; t++) {
      // Features at the START of year t (known before the outcome) → chance of arriving this year
      const a = Math.min(99.5, Math.max(0.5, obs[obs.length - 1]));
      const x = [Math.log(a / (100 - a)), (obs[obs.length - 1] - obs[obs.length - 6]) / 5, Math.log(gdp), Math.log1p(dem),
        (sc.popGrowthStart + (sc.popGrowthEnd - sc.popGrowthStart) * (t / Math.max(1, T - 1)))];
      if (!yA[s] && obs[obs.length - 1] < 99) {
        const z = beta[0] + featureIdx.reduce((acc, f, j) => acc + beta[j + 1] * (x[f] - model.std.mean[j]) / model.std.sd[j], 0);
        if (u() < sigmoid(z)) yA[s] = years[t];
      }
      // Evolve the state through year t
      trueAcc = 100 - (100 - trueAcc) * Math.exp(-kappa);
      const measured = Math.min(100, Math.max(0, trueAcc + sc.accessNoiseSd * N()));
      obs.push(measured);
      // Arrival also happens when measured access is ≥99% two years running: the same definition used for training labels.
      // (Without this, a path whose measured access passed 99% before a model draw fired could never count as arriving.)
      if (!yA[s] && measured >= 99 && obs[obs.length - 2] >= 99) yA[s] = years[t];
      const g = (gdpPath + sc.gdpGrowthSd * N()) / 100;
      gdp *= 1 + g;
      dem *= Math.exp((sc.demandGrowthMean + sc.demandGrowthSd * N()) / 100);
      pop *= 1 + x[4] / 100;
      deficit *= Math.exp(-lambda);
      const hours = 24 - deficit;
      if (!yB[s] && hours >= 22) yB[s] = years[t];
      accessAt[t][s] = trueAcc; demandAt[t][s] = dem; twhAt[t][s] = (dem * pop) / 1e9; hoursAt[t][s] = hours;
      ms.forEach((m, i) => { if (!hit[i] && trueAcc >= m.m) { hit[i] = true; m.years.push(years[t]); } });
    }
    if (trueAcc >= 99) mech++;
  }

  const cum = (arr: Int32Array, other?: Int32Array) => years.map((y) => {
    let c = 0;
    for (let s = 0; s < nSims; s++) if (arr[s] && arr[s] <= y && (!other || (other[s] && other[s] <= y))) c++;
    return c / nSims;
  });
  const cumA = cum(yA), cumB = cum(yB), cumAB = cum(yA, yB);
  const p = (v: number) => Math.sqrt((v * (1 - v)) / nSims);
  const last = accessAt[T - 1];
  const bins = Array.from({ length: 10 }, (_, i) => ({ lo: 50 + i * 5, count: 0, bin: `${50 + i * 5}–${55 + i * 5}` }));
  let below = 0;
  last.forEach((v) => { if (v < 50) below++; else bins[Math.min(9, Math.floor((v - 50) / 5))].count++; });
  const hist = [{ lo: 0, count: below, bin: '<50' }, ...bins];
  return {
    n: nSims,
    pAccess: cumA[T - 1], pReliable: cumB[T - 1], pBoth: cumAB[T - 1], pAccessMechanical: mech / nSims,
    se: { access: p(cumA[T - 1]), reliable: p(cumB[T - 1]), both: p(cumAB[T - 1]) },
    years, cumAccess: cumA, cumReliable: cumB, cumBoth: cumAB,
    accessQ: accessAt.map((a) => quantiles(a)), demandPcQ: demandAt.map((a) => quantiles(a)),
    demandTwhQ: twhAt.map((a) => quantiles(a)), hoursQ: hoursAt.map((a) => quantiles(a)),
    access2076Hist: hist,
    milestones: ms.map((m) => {
      const s = m.years.sort((a, b) => a - b);
      return { label: `${m.m}% access`, share: s.length / nSims, medianYear: s.length >= nSims / 2 ? s[Math.floor(nSims / 2)] : null };
    }),
  };
}
