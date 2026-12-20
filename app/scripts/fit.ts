/**
 * Runs the whole analysis once and writes src/data/results.json, which the app displays.
 * Steps: choose λ by country-grouped CV → refit on all rows → temporal holdout → diagnostics
 * → Nigeria's current one-year hazard → 10,000 simulations per scenario.
 */
import { writeFileSync } from 'node:fs';
import training from '../src/data/training.json';
import calib from '../src/data/calibration.json';
import { rowsFrom, fit, crossValidate, temporalHoldout, diagnostics, FEATURES, predictRows } from '../src/lib/model';
import { simulate } from '../src/lib/simulate';
import { SCENARIOS } from '../src/lib/scenarios';

const rows = rowsFrom(training as any);
const base = { learningRate: 0.5, maxIterations: 20000, tolerance: 1e-10, recordEvery: 25 };
const grid = [0, 0.001, 0.003, 0.01, 0.03, 0.1];
const cv = grid.map((l2) => ({ l2, ...crossValidate(rows, { ...base, l2 }) }));
const best = cv.reduce((a, b) => (b.scores.logLoss < a.scores.logLoss ? b : a));
console.log('CV:', cv.map((c) => `${c.l2}: ${c.scores.logLoss.toFixed(4)} auc ${c.scores.auc.toFixed(3)}`).join(' | '));
const opt = { ...base, l2: best.l2 };
const final = fit(rows, opt);
const se = final.cov.map((r, i) => Math.sqrt(r[i]));
const temporal = temporalHoldout(rows, opt, 2014);
const diag = diagnostics(rows);
// Benchmark: the same model using ONLY the access level. Shows what the other four features add.
const accessOnly = crossValidate(rows.map((r) => ({ ...r, x: [r.x[0]] })), opt).scores;
const accessOnlyTemporal = temporalHoldout(rows.map((r) => ({ ...r, x: [r.x[0]] })), opt, 2014).scores;
console.log('access-only CV', JSON.stringify(accessOnly), 'temporal', JSON.stringify(accessOnlyTemporal));

// Nigeria's most recent training row and the hazard the model gives it today
const ngaRows = rows.filter((r) => r.iso3 === 'NGA');
const ngaHazard = ngaRows.map((r, i) => ({ year: r.year, access: r.access, p: predictRows(final, [r])[0] }));

const seed = 20761;
const sims = SCENARIOS.map((s, i) => ({ scenario: s, result: simulate(final, calib.nigeria_start as any, s, 10000, seed + i) }));
sims.forEach((s) => console.log(s.scenario.name, 'P(A)', s.result.pAccess.toFixed(4), 'P(B)', s.result.pReliable.toFixed(4), 'P(both)', s.result.pBoth.toFixed(4), 'mech', s.result.pAccessMechanical.toFixed(4)));
// Sensitivity: the access-only model (the better out-of-sample predictor) run through the same scenarios
const aoRows = rows.map((r) => ({ ...r, x: [r.x[0]] }));
const aoFit = fit(aoRows, opt);
const accessOnlySims = SCENARIOS.map((s, i) => { const r = simulate(aoFit, calib.nigeria_start as any, s, 10000, seed + i, 2076, [0]); return { name: s.name, pAccess: r.pAccess, pBoth: r.pBoth }; });
console.log('access-only sims', JSON.stringify(accessOnlySims));
// Sensitivity: same baseline, coefficients held at their point estimates
const fixedBeta = simulate(final, calib.nigeria_start as any, { ...SCENARIOS[1], paramUncertainty: false }, 10000, seed + 1);

writeFileSync(new URL('../src/data/results.json', import.meta.url), JSON.stringify({
  generated: new Date().toISOString(), features: FEATURES, options: opt,
  cv: cv.map(({ l2, scores }) => ({ l2, ...scores })), chosenL2: best.l2, calibration: best.calibration,
  beta: final.train.beta, se, cov: final.cov, std: final.std,
  iterations: final.train.iterations, converged: final.train.converged, finalLogLik: final.train.finalLogLik,
  history: final.train.history, temporal, accessOnly, accessOnlyTemporal, diagnostics: diag, ngaHazard,
  sims, accessOnlySims, accessOnlyModel: { beta: aoFit.train.beta, std: aoFit.std, cov: aoFit.cov }, sensitivityFixedBeta: { pAccess: fixedBeta.pAccess, pReliable: fixedBeta.pReliable, pBoth: fixedBeta.pBoth }, seed,
}));
console.log('chosen l2', best.l2, 'iters', final.train.iterations, 'converged', final.train.converged);
console.log('beta', final.train.beta.map((b) => b.toFixed(3)).join(', '), '\nse', se.map((b) => b.toFixed(3)).join(', '));
console.log('temporal', JSON.stringify(temporal.scores));
console.log('VIF', diag.vif.map((v) => v.toFixed(2)).join(', '));
console.log('NGA hazard last', ngaHazard.at(-1));
