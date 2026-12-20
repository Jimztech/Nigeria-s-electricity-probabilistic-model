import { describe, it, expect } from 'vitest';
import { sigmoid, softplus, obsLogLik, train, predict, information } from './logistic';
import { invert, cholesky, vif } from './linalg';
import { auc, brier, logLoss } from './metrics';
import { mulberry32, normalSampler } from './rng';

describe('numerical stability', () => {
  it('sigmoid is finite and correct at extremes', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(800)).toBe(1);
    expect(sigmoid(-800)).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(sigmoid(-800))).toBe(true);
    expect(sigmoid(2) + sigmoid(-2)).toBeCloseTo(1, 12);
  });
  it('softplus matches log(1+e^z) and never overflows', () => {
    expect(softplus(1)).toBeCloseTo(Math.log(1 + Math.E), 12);
    expect(softplus(1000)).toBeCloseTo(1000, 9);
    expect(softplus(-1000)).toBeCloseTo(0, 12);
  });
  it('observation log-likelihood equals y log p + (1−y) log(1−p)', () => {
    for (const z of [-3, -0.2, 0, 1.7]) for (const y of [0, 1]) {
      const p = sigmoid(z);
      expect(obsLogLik(y, z)).toBeCloseTo(y * Math.log(p) + (1 - y) * Math.log(1 - p), 10);
    }
  });
});

describe('gradient ascent', () => {
  const u = mulberry32(1), N = normalSampler(u);
  const trueBeta = [-1, 2, -0.5];
  const X = Array.from({ length: 4000 }, () => [N(), N()]);
  const y = X.map((r) => (u() < sigmoid(trueBeta[0] + trueBeta[1] * r[0] + trueBeta[2] * r[1]) ? 1 : 0));

  it('recovers known coefficients from simulated data', () => {
    const t = train(X, y, { learningRate: 1, maxIterations: 5000, l2: 0, tolerance: 1e-12 });
    expect(t.converged).toBe(true);
    t.beta.forEach((b, i) => expect(Math.abs(b - trueBeta[i])).toBeLessThan(0.15));
  });
  it('log-likelihood never decreases with a sensible step', () => {
    const t = train(X, y, { learningRate: 0.5, maxIterations: 300, l2: 0, tolerance: 0, recordEvery: 1 });
    for (let i = 1; i < t.history.length; i++) expect(t.history[i].logLik).toBeGreaterThanOrEqual(t.history[i - 1].logLik - 1e-9);
  });
  it('L2 shrinks slope coefficients toward zero but not the intercept penalty', () => {
    const a = train(X, y, { learningRate: 1, maxIterations: 5000, l2: 0, tolerance: 1e-12 });
    const b = train(X, y, { learningRate: 1, maxIterations: 5000, l2: 0.1, tolerance: 1e-12 });
    expect(Math.abs(b.beta[1])).toBeLessThan(Math.abs(a.beta[1]));
  });
  it('analytic gradient matches a finite-difference gradient at the optimum (≈0)', () => {
    const t = train(X, y, { learningRate: 1, maxIterations: 8000, l2: 0, tolerance: 1e-14 });
    const ll = (b: number[]) => X.reduce((s, r, i) => s + obsLogLik(y[i], b[0] + b[1] * r[0] + b[2] * r[1]), 0);
    t.beta.forEach((_, j) => {
      const h = 1e-5, up = [...t.beta], dn = [...t.beta];
      up[j] += h; dn[j] -= h;
      expect(Math.abs((ll(up) - ll(dn)) / (2 * h)) / X.length).toBeLessThan(1e-4);
    });
  });
  it('rejects invalid inputs', () => {
    expect(() => train([], [], { learningRate: 1, maxIterations: 10, l2: 0, tolerance: 0 })).toThrow();
    expect(() => train(X, y, { learningRate: 0, maxIterations: 10, l2: 0, tolerance: 0 })).toThrow();
  });
  it('information matrix inverse gives plausible standard errors', () => {
    const t = train(X, y, { learningRate: 1, maxIterations: 5000, l2: 0, tolerance: 1e-12 });
    const se = invert(information(X, t.beta, 0)).map((r, i) => Math.sqrt(r[i]));
    se.forEach((s) => expect(s).toBeGreaterThan(0.01));
    se.forEach((s) => expect(s).toBeLessThan(0.1));
    expect(predict([[0, 0]], t.beta)[0]).toBeCloseTo(sigmoid(t.beta[0]), 12);
  });
});

describe('linear algebra', () => {
  const A = [[4, 2, 0.6], [2, 5, 1], [0.6, 1, 3]];
  it('inverse times matrix is identity', () => {
    const I = invert(A);
    A.forEach((r, i) => r.forEach((_, j) => expect(A[i].reduce((s, v, k) => s + v * I[k][j], 0)).toBeCloseTo(i === j ? 1 : 0, 10)));
  });
  it('cholesky reconstructs the matrix', () => {
    const L = cholesky(A);
    A.forEach((r, i) => r.forEach((v, j) => expect(L[i].reduce((s, x, k) => s + x * L[j][k], 0)).toBeCloseTo(v, 10)));
  });
  it('VIF ≈ 1 for independent columns and large for near-duplicates', () => {
    const u = mulberry32(3), N = normalSampler(u);
    const ind = Array.from({ length: 2000 }, () => [N(), N(), N()]);
    vif(ind).forEach((v) => expect(v).toBeLessThan(1.05));
    const dup = ind.map((r) => [r[0], r[0] + 0.05 * r[1], r[2]]);
    expect(vif(dup)[0]).toBeGreaterThan(100);
  });
});

describe('metrics and randomness', () => {
  it('AUC, Brier and log loss on known cases', () => {
    expect(auc([0, 0, 1, 1], [0.1, 0.2, 0.8, 0.9])).toBe(1);
    expect(auc([0, 1], [0.5, 0.5])).toBe(0.5);
    expect(brier([1, 0], [1, 0])).toBe(0);
    expect(logLoss([1], [0.5])).toBeCloseTo(Math.log(2), 12);
  });
  it('same seed gives the same stream; normals have mean ≈ 0, sd ≈ 1', () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
    const N = normalSampler(mulberry32(9)), xs = Array.from({ length: 50000 }, N);
    const m = xs.reduce((s, v) => s + v, 0) / xs.length, sd = Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length);
    expect(Math.abs(m)).toBeLessThan(0.02);
    expect(Math.abs(sd - 1)).toBeLessThan(0.02);
  });
});
