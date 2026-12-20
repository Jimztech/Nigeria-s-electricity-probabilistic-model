/** Small dense linear algebra: enough for a 6×6 covariance matrix and VIF regressions. */

export function invert(A: number[][]): number[][] {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) throw new Error('Matrix is singular');
    [M[c], M[piv]] = [M[piv], M[c]];
    const d = M[c][c];
    for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = M[r][c];
      for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j];
    }
  }
  return M.map((r) => r.slice(n));
}

/** Lower-triangular L with L·Lᵀ = A (A symmetric positive definite). */
export function cholesky(A: number[][]): number[][] {
  const n = A.length, L = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j];
    for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    if (i === j) {
      if (s <= 0) throw new Error('Matrix is not positive definite');
      L[i][i] = Math.sqrt(s);
    } else L[i][j] = s / L[j][j];
  }
  return L;
}

export function correlationMatrix(X: number[][]): number[][] {
  const k = X[0].length, n = X.length;
  const m = Array(k).fill(0);
  X.forEach((r) => r.forEach((v, j) => (m[j] += v / n)));
  const C = Array.from({ length: k }, () => Array(k).fill(0));
  for (const r of X) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) C[a][b] += (r[a] - m[a]) * (r[b] - m[b]);
  return C.map((row, a) => row.map((v, b) => v / Math.sqrt(C[a][a] * C[b][b])));
}

/** Variance inflation factor of each column: 1 / (1 − R²) from regressing it on all the others (OLS via normal equations). */
export function vif(X: number[][]): number[] {
  const k = X[0].length;
  return Array.from({ length: k }, (_, j) => {
    const y = X.map((r) => r[j]);
    const Z = X.map((r) => [1, ...r.filter((_, c) => c !== j)]);
    const ZtZ = Z[0].map((_, a) => Z[0].map((_, b) => Z.reduce((s, r) => s + r[a] * r[b], 0)));
    const Zty = Z[0].map((_, a) => Z.reduce((s, r, i) => s + r[a] * y[i], 0));
    const coef = invert(ZtZ).map((row) => row.reduce((s, v, b) => s + v * Zty[b], 0));
    const yh = Z.map((r) => r.reduce((s, v, b) => s + v * coef[b], 0));
    const ym = y.reduce((s, v) => s + v, 0) / y.length;
    const ssr = y.reduce((s, v, i) => s + (v - yh[i]) ** 2, 0), sst = y.reduce((s, v) => s + (v - ym) ** 2, 0);
    return 1 / (ssr / sst);
  });
}
