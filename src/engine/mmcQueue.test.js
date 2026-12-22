import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMMC,
  compareScenarios,
  getMinimumStableChannels,
  validateMMCInputs,
  SYSTEM_STATUS,
  buildUtilisationCurve,
} from './mmcQueue.js';

const approx = (actual, expected, tol = 1e-6, label = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, received ${actual} (diff ${Math.abs(actual - expected)})`,
  );
};

test('M/M/1 exact closed-form identity (λ=6, μ=10, c=1)', () => {
  const res = calculateMMC({ arrivalRate: 6, serviceRate: 10, serviceChannels: 1 });
  assert.equal(res.status, SYSTEM_STATUS.STABLE);
  assert.equal(res.isStable, true);
  assert.equal(res.isValid, true);

  // Exact M/M/1 formulas:
  // ρ = 0.6, P0 = 0.4, P(wait) = 0.6, Lq = ρ²/(1-ρ) = 0.9, Wq = Lq/λ = 0.15 min, L = 1.5
  approx(res.metrics.rho, 0.6, 1e-12, 'rho');
  approx(res.metrics.trafficOffered, 0.6, 1e-12, 'a');
  approx(res.metrics.p0, 0.4, 1e-12, 'P0');
  approx(res.metrics.pWait, 0.6, 1e-12, 'P(wait)');
  approx(res.metrics.wq, 0.15, 1e-12, 'Wq');
  approx(res.metrics.lq, 0.9, 1e-12, 'Lq');
  approx(res.metrics.l, 1.5, 1e-12, 'L');
  approx(res.metrics.w, 0.25, 1e-12, 'W');
});

test('Classic textbook M/M/2 case (λ=3, μ=2, c=2)', () => {
  // a = 1.5, ρ = 0.75
  // P0 = 1 / [1 + 1.5 + (1.5^2 / (2 * 0.25))] = 1 / [2.5 + 4.5] = 1/7
  // P(wait) = 4.5 / 7 = 9/14
  // Wq = (9/14) / (4 - 3) = 9/14 min
  // Lq = 3 * 9/14 = 27/14
  // L = 27/14 + 1.5 = 48/14 = 24/7
  const res = calculateMMC({ arrivalRate: 3, serviceRate: 2, serviceChannels: 2 });
  assert.equal(res.status, SYSTEM_STATUS.STABLE);
  approx(res.metrics.rho, 0.75, 1e-12, 'rho');
  approx(res.metrics.p0, 1 / 7, 1e-12, 'P0');
  approx(res.metrics.pWait, 9 / 14, 1e-12, 'P(wait)');
  approx(res.metrics.wq, 9 / 14, 1e-12, 'Wq');
  approx(res.metrics.lq, 27 / 14, 1e-12, 'Lq');
  approx(res.metrics.l, 24 / 7, 1e-12, 'L');
});

test('Default MetroFlow scenario (λ=42, μ=14, c=4) satisfies Little’s Law', () => {
  // a = 3, c = 4, ρ = 0.75
  // Σ(k=0..3) 3^k/k! = 1 + 3 + 4.5 + 4.5 = 13
  // tail = 3^4 / (24 * 0.25) = 81 / 6 = 13.5
  // P0 = 1 / 26.5 = 2/53
  // P(wait) = 13.5 / 26.5 = 27/53
  // Wq = (27/53) / 14
  // Lq = 42 * Wq = 3 * 27/53 = 81/53
  // L = 81/53 + 3 = 240/53
  const res = calculateMMC({ arrivalRate: 42, serviceRate: 14, serviceChannels: 4 });
  assert.equal(res.status, SYSTEM_STATUS.STABLE);
  approx(res.metrics.rho, 0.75, 1e-12, 'rho');
  approx(res.metrics.p0, 2 / 53, 1e-12, 'P0');
  approx(res.metrics.pWait, 27 / 53, 1e-12, 'P(wait)');
  approx(res.metrics.wq, 27 / (53 * 14), 1e-12, 'Wq');
  approx(res.metrics.lq, 81 / 53, 1e-12, 'Lq');
  approx(res.metrics.l, 240 / 53, 1e-12, 'L');
  // Verify Little's Law
  approx(res.metrics.lq, 42 * res.metrics.wq, 1e-12, 'Little Lq');
  approx(res.metrics.l, 42 * res.metrics.w, 1e-12, 'Little L');
});

test('Boundary condition: ρ = 1 is UNSTABLE with no finite steady-state metrics', () => {
  const res = calculateMMC({ arrivalRate: 56, serviceRate: 14, serviceChannels: 4 });
  assert.equal(res.status, SYSTEM_STATUS.UNSTABLE);
  assert.equal(res.isValid, true);
  assert.equal(res.isStable, false);
  approx(res.metrics.rho, 1, 1e-12, 'rho');
  assert.equal(res.metrics.p0, null);
  assert.equal(res.metrics.pWait, null);
  assert.equal(res.metrics.wq, null);
  assert.equal(res.metrics.lq, null);
  assert.equal(res.metrics.l, null);
  assert.equal(res.metrics.minStableChannels, 5);
});

test('Floating-point boundary ρ = 0.3 / (3 × 0.1) is detected as UNSTABLE', () => {
  const res = calculateMMC({ arrivalRate: 0.3, serviceRate: 0.1, serviceChannels: 3 });
  assert.equal(res.status, SYSTEM_STATUS.UNSTABLE);
  assert.equal(res.metrics.wq, null);
  assert.equal(res.metrics.lq, null);
});

test('Unstable system ρ > 1 returns UNSTABLE and nulls steady-state outputs', () => {
  const res = calculateMMC({ arrivalRate: 75, serviceRate: 14, serviceChannels: 4 });
  assert.equal(res.status, SYSTEM_STATUS.UNSTABLE);
  approx(res.metrics.rho, 75 / 56, 1e-12, 'rho');
  approx(res.metrics.excessArrivalRate, 19, 1e-12, 'excess');
  assert.equal(res.metrics.minStableChannels, 6);
  assert.equal(res.metrics.p0, null);
  assert.equal(res.metrics.pWait, null);
  assert.equal(res.metrics.wq, null);
  assert.equal(res.metrics.lq, null);
  assert.equal(res.metrics.l, null);
});

test('High-channel numerical stability (c = 200) avoids factorial overflow', () => {
  const res = calculateMMC({ arrivalRate: 1800, serviceRate: 10, serviceChannels: 200 });
  assert.equal(res.status, SYSTEM_STATUS.STABLE);
  approx(res.metrics.rho, 0.9, 1e-12, 'rho');
  assert.ok(Number.isFinite(res.metrics.p0) && res.metrics.p0 > 0);
  assert.ok(Number.isFinite(res.metrics.pWait) && res.metrics.pWait > 0 && res.metrics.pWait < 1);
  assert.ok(Number.isFinite(res.metrics.wq) && res.metrics.wq > 0);
  approx(res.metrics.lq, 1800 * res.metrics.wq, 1e-9, 'Little Lq large c');
});

test('Very high utilisation stable case (ρ = 0.9999) remains finite and valid', () => {
  const res = calculateMMC({ arrivalRate: 99.99, serviceRate: 100, serviceChannels: 1 });
  assert.equal(res.status, SYSTEM_STATUS.STABLE);
  approx(res.metrics.p0, 0.0001, 1e-9, 'P0');
  approx(res.metrics.lq, (0.9999 * 0.9999) / 0.0001, 1e-4, 'Lq');
});

test('Invalid inputs return INVALID INPUT with diagnostic messages', () => {
  const cases = [
    { arrivalRate: 0, serviceRate: 10, serviceChannels: 2 },
    { arrivalRate: -5, serviceRate: 10, serviceChannels: 2 },
    { arrivalRate: 20, serviceRate: 0, serviceChannels: 2 },
    { arrivalRate: 20, serviceRate: 10, serviceChannels: 0 },
    { arrivalRate: 20, serviceRate: 10, serviceChannels: 2.5 },
    { arrivalRate: '', serviceRate: 10, serviceChannels: 2 },
    { arrivalRate: NaN, serviceRate: 10, serviceChannels: 2 },
    { arrivalRate: 10, serviceRate: 10, serviceChannels: 600 },
  ];

  for (const input of cases) {
    const v = validateMMCInputs(input);
    assert.equal(v.isValid, false);
    assert.ok(v.errors.length >= 1);

    const res = calculateMMC(input);
    assert.equal(res.status, SYSTEM_STATUS.INVALID);
    assert.equal(res.isValid, false);
    assert.equal(res.isStable, false);
    assert.equal(res.metrics.rho, null);
    assert.equal(res.metrics.wq, null);
  }
});

test('compareScenarios identifies better equal-demand option and prefers stable over unstable', () => {
  const base = {
    name: 'Baseline',
    result: calculateMMC({ arrivalRate: 42, serviceRate: 14, serviceChannels: 4 }),
  };
  const extraChannel = {
    name: '5 Channels',
    result: calculateMMC({ arrivalRate: 42, serviceRate: 14, serviceChannels: 5 }),
  };
  const overloaded = {
    name: 'Overloaded (λ=60, c=4)',
    result: calculateMMC({ arrivalRate: 60, serviceRate: 14, serviceChannels: 4 }),
  };
  const recovered = {
    name: 'Recovered (λ=60, c=5)',
    result: calculateMMC({ arrivalRate: 60, serviceRate: 14, serviceChannels: 5 }),
  };

  const cmp1 = compareScenarios(base, extraChannel);
  assert.equal(cmp1.winner, 'B');
  assert.equal(cmp1.equalDemand, true);
  assert.ok(cmp1.deltas.wq < 0);
  assert.ok(cmp1.deltas.lq < 0);

  const cmp2 = compareScenarios(overloaded, recovered);
  assert.equal(cmp2.winner, 'B');
  assert.equal(cmp2.equalDemand, true);
  assert.equal(cmp2.deltas.wq, null);

  const cmpTie = compareScenarios(base, { name: 'Copy', result: base.result });
  assert.equal(cmpTie.winner, 'tie');
  assert.equal(cmpTie.equalDemand, true);
});

test('compareScenarios refuses to crown a winner when arrival rates differ', () => {
  const normal = {
    name: 'Normal (λ=24)',
    result: calculateMMC({ arrivalRate: 24, serviceRate: 14, serviceChannels: 4 }),
  };
  const rush = {
    name: 'Rush (λ=42)',
    result: calculateMMC({ arrivalRate: 42, serviceRate: 14, serviceChannels: 4 }),
  };
  const overloaded = {
    name: 'Overloaded (λ=68)',
    result: calculateMMC({ arrivalRate: 68, serviceRate: 14, serviceChannels: 4 }),
  };

  const cmpDiffStable = compareScenarios(normal, rush);
  assert.equal(cmpDiffStable.winner, 'none');
  assert.equal(cmpDiffStable.equalDemand, false);
  assert.ok(Number.isFinite(cmpDiffStable.deltas.wq) && cmpDiffStable.deltas.wq > 0);
  assert.match(cmpDiffStable.summary, /equal-demand/i);

  const cmpDiffMixed = compareScenarios(overloaded, rush);
  assert.equal(cmpDiffMixed.winner, 'none');
  assert.equal(cmpDiffMixed.equalDemand, false);
  assert.equal(cmpDiffMixed.deltas.wq, null);
  assert.match(cmpDiffMixed.summary, /different arrival rates/i);
});

test('getMinimumStableChannels handles floating-point division boundaries cleanly', () => {
  const boundaryPairs = [
    [0.3, 0.1, 4],
    [0.6, 0.2, 4],
    [0.7, 0.1, 8],
    [1.2, 0.2, 7],
    [1.4, 0.2, 8],
  ];

  for (const [lambda, mu, expectedMinC] of boundaryPairs) {
    const minC = getMinimumStableChannels(lambda, mu);
    assert.equal(minC, expectedMinC, `minC(${lambda}, ${mu})`);

    const atMinC = calculateMMC({ arrivalRate: lambda, serviceRate: mu, serviceChannels: minC });
    assert.equal(atMinC.status, SYSTEM_STATUS.STABLE, `(${lambda}, ${mu}, c=${minC}) must be STABLE`);
    assert.equal(atMinC.isStable, true);

    const belowMinC = calculateMMC({
      arrivalRate: lambda,
      serviceRate: mu,
      serviceChannels: minC - 1,
    });
    assert.equal(
      belowMinC.status,
      SYSTEM_STATUS.UNSTABLE,
      `(${lambda}, ${mu}, c=${minC - 1}) must be UNSTABLE`,
    );
  }
});

test('buildUtilisationCurve produces monotonic stable waiting-time curve', () => {
  const curve = buildUtilisationCurve(14, 4, 8);
  assert.equal(curve.length, 8);
  for (let i = 1; i < curve.length; i += 1) {
    assert.ok(curve[i].wq > curve[i - 1].wq, 'Wq must strictly increase with ρ');
  }
});
