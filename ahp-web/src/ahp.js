export function normalize(weights) {
  const s = weights.reduce((a, b) => a + b, 0);
  return s === 0 ? weights.map(() => 0) : weights.map(w => w / s);
}

export function computeWeightsGeomean(A) {
  const n = A.length;
  const wRaw = new Array(n).fill(0).map((_, i) => {
    let prod = 1;
    for (let j = 0; j < n; j++) prod *= A[i][j];
    return Math.pow(prod, 1 / n);
  });
  return normalize(wRaw);
}

export function computeWeightsEigen(A, maxIter = 1000, tol = 1e-9) {
  const n = A.length;
  let v = new Array(n).fill(1 / n);
  for (let it = 0; it < maxIter; it++) {
    const Av = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) sum += A[i][j] * v[j];
      Av[i] = sum;
    }
    const vNext = normalize(Av);
    const diff = vNext.reduce((acc, val, i) => acc + Math.abs(val - v[i]), 0);
    v = vNext;
    if (diff < tol) break;
  }
  return v;
}

export function consistencyRatio(A, w) {
  const n = A.length;
  const Aw = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += A[i][j] * w[j];
    Aw[i] = sum;
  }
  let lambdaMax = 0;
  for (let i = 0; i < n; i++) lambdaMax += Aw[i] / w[i];
  lambdaMax /= n;
  const ci = (lambdaMax - n) / (n - 1);
  const RI = { 1: 0, 2: 0, 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45, 10: 1.49 };
  const ri = RI[n] ?? 1.49;
  const cr = ri === 0 ? 0 : ci / ri;
  return { lambdaMax, ci, ri, cr };
}

export function combineGlobal(weightsCriteria, localPriorities) {
  // localPriorities: array of arrays [critIndex][altIndex]
  const nAlt = localPriorities[0]?.length ?? 0;
  const result = new Array(nAlt).fill(0);
  for (let c = 0; c < weightsCriteria.length; c++) {
    const w = weightsCriteria[c] ?? 0;
    const loc = localPriorities[c] ?? new Array(nAlt).fill(0);
    for (let a = 0; a < nAlt; a++) result[a] += w * loc[a];
  }
  return normalize(result);
}

export function makeReciprocal(A) {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    A[i][i] = 1;
    for (let j = 0; j < n; j++) {
      if (i !== j) A[j][i] = 1 / A[i][j];
    }
  }
  return A;
}

export function blankMatrix(n) {
  const A = new Array(n).fill(0).map(() => new Array(n).fill(1));
  return makeReciprocal(A);
}