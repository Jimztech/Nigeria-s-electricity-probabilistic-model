/**
 * Logistic regression from first principles, trained by gradient ascent on the
 * (L2-penalised) log-likelihood.
 *
 *   p_i = sigmoid(z_i),  z_i = β0 + Σ_j βj x_ij
 *   L(β) = Σ [ y_i log p_i + (1 - y_i) log(1 - p_i) ]  -  (n·λ/2) Σ_{j≥1} βj²
 *   ∇L(β) = Xᵀ(y - p) - n·λ·β (intercept not penalised)
 *   β ← β + α ∇L(β) / n            (dividing by n keeps α independent of sample size)
 *
 * Numerical stability: sigmoid and log(1 + e^z) are computed in forms that
 * never exponentiate a large positive number.
 */

export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

/** log(1 + e^z) without overflow. */
export function softplus(z: number): number {
  return z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z));
}

/** Log-likelihood of one observation written as y·z − log(1+e^z): equal to y log p + (1−y) log(1−p), but never takes log(0). */
export function obsLogLik(y: number, z: number): number {
  return y * z - softplus(z);
}

export interface Standardiser { mean: number[]; sd: number[] }

/** Feature means and SDs from the TRAINING rows only (so test folds never leak into scaling). */
export function fitStandardiser(X: number[][]): Standardiser {
  const k = X[0].length, n = X.length;
  const mean = Array(k).fill(0), sd = Array(k).fill(0);
  for (const r of X) r.forEach((v, j) => (mean[j] += v / n));
  for (const r of X) r.forEach((v, j) => (sd[j] += (v - mean[j]) ** 2 / (n - 1)));
  return { mean, sd: sd.map((s) => Math.sqrt(s) || 1) };
}

export function standardise(X: number[][], s: Standardiser): number[][] {
  return X.map((r) => r.map((v, j) => (v - s.mean[j]) / s.sd[j]));
}

export interface TrainOptions {
  learningRate: number;   // α
  maxIterations: number;
  l2: number;             // λ (per-observation penalty strength)
  tolerance: number;      // stop when |ΔL|/n falls below this
  recordEvery?: number;   // how often to store β for the training animation
}

export interface TrainResult {
  beta: number[];                 // [β0, β1..βk] on the standardised scale
  iterations: number;
  converged: boolean;
  history: { iter: number; logLik: number; beta: number[] }[];
  finalLogLik: number;            // unpenalised, summed over rows
}

/** Penalised mean log-likelihood and its gradient. Z is the design matrix WITH a leading 1s column. */
function objective(Z: number[][], y: number[], beta: number[], l2: number) {
  const n = Z.length, k = beta.length;
  const grad = Array(k).fill(0);
  let ll = 0;
  for (let i = 0; i < n; i++) {
    let z = 0;
    for (let j = 0; j < k; j++) z += Z[i][j] * beta[j];
    ll += obsLogLik(y[i], z);
    const r = y[i] - sigmoid(z);            // residual (y − p)
    for (let j = 0; j < k; j++) grad[j] += r * Z[i][j];
  }
  let pen = 0;
  for (let j = 1; j < k; j++) { pen += beta[j] ** 2; grad[j] -= n * l2 * beta[j]; }
  return { ll, penalised: ll - (n * l2 / 2) * pen, grad: grad.map((g) => g / n) };
}

export function addIntercept(X: number[][]): number[][] {
  return X.map((r) => [1, ...r]);
}

export function train(X: number[][], y: number[], opt: TrainOptions): TrainResult {
  if (X.length === 0) throw new Error('No training rows');
  if (X.length !== y.length) throw new Error('X and y have different lengths');
  if (!(opt.learningRate > 0) || !(opt.maxIterations > 0)) throw new Error('Learning rate and iterations must be positive');
  const Z = addIntercept(X), n = Z.length;
  let beta = Array(Z[0].length).fill(0);
  const history: TrainResult['history'] = [];
  const every = opt.recordEvery ?? 10;
  let prev = -Infinity, converged = false, it = 0, cur = objective(Z, y, beta, opt.l2);
  for (it = 1; it <= opt.maxIterations; it++) {
    beta = beta.map((b, j) => b + opt.learningRate * cur.grad[j]);
    cur = objective(Z, y, beta, opt.l2);
    if (!Number.isFinite(cur.penalised)) throw new Error('Training diverged: reduce the learning rate');
    if (it % every === 0 || it === 1) history.push({ iter: it, logLik: cur.ll, beta: [...beta] });
    if (Math.abs(cur.penalised - prev) / n < opt.tolerance) { converged = true; break; }
    prev = cur.penalised;
  }
  history.push({ iter: Math.min(it, opt.maxIterations), logLik: cur.ll, beta: [...beta] });
  return { beta, iterations: Math.min(it, opt.maxIterations), converged, history, finalLogLik: cur.ll };
}

export function predict(X: number[][], beta: number[]): number[] {
  return X.map((r) => sigmoid(beta[0] + r.reduce((s, v, j) => s + v * beta[j + 1], 0)));
}

/** Observed information (negative Hessian of the penalised log-likelihood): XᵀWX + nλD. Its inverse approximates Cov(β̂). */
export function information(X: number[][], beta: number[], l2: number): number[][] {
  const Z = addIntercept(X), k = beta.length, n = Z.length;
  const H = Array.from({ length: k }, () => Array(k).fill(0));
  for (const r of Z) {
    const p = sigmoid(r.reduce((s, v, j) => s + v * beta[j], 0)), w = p * (1 - p);
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) H[a][b] += w * r[a] * r[b];
  }
  for (let j = 1; j < k; j++) H[j][j] += n * l2;
  return H;
}
