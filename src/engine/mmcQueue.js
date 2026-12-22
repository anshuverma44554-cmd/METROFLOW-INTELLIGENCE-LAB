/*
 * METROFLOW INTELLIGENCE LAB — Phase 2 Mathematical Engine
 * Pure, dependency-free M/M/c multi-server queueing theory solver.
 *
 * Model Assumptions:
 *   - Poisson arrival process with mean arrival rate λ (pax/min)
 *   - Exponentially distributed service times with rate μ per channel (pax/min)
 *   - c identical parallel service channels (integer >= 1)
 *   - Infinite queue buffer & FCFS discipline
 *   - Train capacity (K) is strictly excluded from M/M/c steady-state equations.
 */

export const STABILITY_EPSILON = 1e-12;
export const MAX_CHANNELS = 500;

export const SYSTEM_STATUS = {
  STABLE: 'STABLE',
  UNSTABLE: 'UNSTABLE',
  INVALID: 'INVALID INPUT',
};

/**
 * Validates raw λ, μ, c inputs without mutating them.
 */
export function validateMMCInputs(rawInputs = {}) {
  const errors = [];

  const parseStrict = (value) => {
    if (value === '' || value === null || value === undefined) return NaN;
    if (typeof value === 'boolean') return NaN;
    return Number(value);
  };

  const lambda = parseStrict(rawInputs.arrivalRate);
  const mu = parseStrict(rawInputs.serviceRate);
  const channels = parseStrict(rawInputs.serviceChannels);

  if (!Number.isFinite(lambda) || lambda <= 0) {
    errors.push('Arrival rate (λ) must be a finite number greater than 0.');
  }

  if (!Number.isFinite(mu) || mu <= 0) {
    errors.push('Service rate (μ) must be a finite number greater than 0.');
  }

  if (!Number.isFinite(channels) || !Number.isInteger(channels) || channels < 1) {
    errors.push('Service channels (c) must be a positive integer (1 or more).');
  } else if (channels > MAX_CHANNELS) {
    errors.push(`Service channels (c) must not exceed ${MAX_CHANNELS} for numerical stability.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    inputs: {
      arrivalRate: lambda,
      serviceRate: mu,
      serviceChannels: channels,
    },
  };
}

/**
 * Computes log-sum-exp safely to avoid float64 overflow/underflow for large a or c.
 */
function logSumExp(logValues) {
  let maxLog = -Infinity;
  for (let i = 0; i < logValues.length; i += 1) {
    if (logValues[i] > maxLog) maxLog = logValues[i];
  }
  let sum = 0;
  for (let i = 0; i < logValues.length; i += 1) {
    sum += Math.exp(logValues[i] - maxLog);
  }
  return maxLog + Math.log(sum);
}

/**
 * Computes factorial cleanly for small c (<= 20) for human-readable formula display.
 */
export function formatFactorial(n) {
  if (!Number.isInteger(n) || n < 0) return 'N/A';
  if (n > 18) return `${n}!`;
  let acc = 1;
  for (let i = 2; i <= n; i += 1) acc *= i;
  return acc.toLocaleString('en-US');
}

/**
 * Calculates minimum integer channels required for stability (ρ < 1).
 */
export function getMinimumStableChannels(lambda, mu) {
  if (!Number.isFinite(lambda) || !Number.isFinite(mu) || lambda <= 0 || mu <= 0) {
    return null;
  }
  const exact = lambda / mu;
  // Align with calculateMMC's stability threshold (ρ < 1 - STABILITY_EPSILON)
  // to avoid float division under-shoot such as 0.3 / 0.1 === 2.9999999999999996.
  let minC = Math.max(1, Math.floor(exact) + 1);
  while (lambda / (minC * mu) >= 1 - STABILITY_EPSILON || minC * mu - lambda <= 0) {
    minC += 1;
  }
  return minC;
}

/**
 * Core M/M/c Queueing Theory calculator.
 *
 * Returns a structured result containing:
 *   - status: 'STABLE' | 'UNSTABLE' | 'INVALID INPUT'
 *   - isValid, isStable
 *   - errors: string[]
 *   - inputs: { arrivalRate, serviceRate, serviceChannels }
 *   - metrics: {
 *       rho, utilisationPercent, trafficOffered (a),
 *       totalCapacity (c*mu), excessArrivalRate,
 *       minStableChannels,
 *       p0, pWait, wq, lq, l, w
 *     }
 *   - explanation: plain-language summary string
 *
 * Guarantees that unstable systems (ρ >= 1) never expose finite steady-state
 * P0, P(wait), Wq, Lq, L, or W values (all set to null).
 */
export function calculateMMC(rawInputs) {
  const validation = validateMMCInputs(rawInputs);

  if (!validation.isValid) {
    return {
      status: SYSTEM_STATUS.INVALID,
      isValid: false,
      isStable: false,
      errors: validation.errors,
      inputs: validation.inputs,
      metrics: {
        rho: null,
        utilisationPercent: null,
        trafficOffered: null,
        totalCapacity: null,
        excessArrivalRate: null,
        minStableChannels: null,
        p0: null,
        pWait: null,
        wq: null,
        lq: null,
        l: null,
        w: null,
      },
      explanation:
        'Provide positive numeric values for λ and μ, and a positive integer for c to compute steady-state queueing metrics.',
    };
  }

  const { arrivalRate: lambda, serviceRate: mu, serviceChannels: c } = validation.inputs;
  const totalCapacity = c * mu;
  const trafficOffered = lambda / mu; // a = λ / μ (Erlangs)
  const rho = lambda / totalCapacity; // ρ = λ / (c × μ)
  const minStableChannels = getMinimumStableChannels(lambda, mu);
  const denominator = totalCapacity - lambda;

  // Stability check with floating-point tolerance near ρ = 1
  if (rho >= 1 - STABILITY_EPSILON || denominator <= 0) {
    const excessArrivalRate = Math.max(0, lambda - totalCapacity);
    const isExactBoundary = Math.abs(rho - 1) <= 1e-9;

    return {
      status: SYSTEM_STATUS.UNSTABLE,
      isValid: true,
      isStable: false,
      errors: [],
      inputs: validation.inputs,
      metrics: {
        rho,
        utilisationPercent: rho * 100,
        trafficOffered,
        totalCapacity,
        excessArrivalRate,
        minStableChannels,
        p0: null,
        pWait: null,
        wq: null,
        lq: null,
        l: null,
        w: null,
      },
      explanation: isExactBoundary
        ? `System is at the critical stability boundary (ρ = 1.000). Arrivals (${formatNum(lambda, 2)}/min) exactly match total service capacity (${formatNum(totalCapacity, 2)}/min), so steady-state queues grow unboundedly. Increase channels to at least ${minStableChannels} or raise μ.`
        : `System is unstable (ρ = ${formatNum(rho, 3)} ≥ 1). Arrivals (${formatNum(lambda, 2)}/min) exceed total service capacity (${formatNum(totalCapacity, 2)}/min) by ${formatNum(excessArrivalRate, 2)} pax/min. Steady-state waiting time and queue length do not converge to a finite value. At least ${minStableChannels} channels are needed at μ = ${formatNum(mu, 2)}/min.`,
    };
  }

  // Log-space Erlang-C evaluation prevents overflow for large a and c
  const logA = Math.log(trafficOffered);
  const logTerms = new Array(c);
  logTerms[0] = 0; // k = 0 -> a^0 / 0! = 1 -> ln(1) = 0

  for (let k = 1; k < c; k += 1) {
    logTerms[k] = logTerms[k - 1] + logA - Math.log(k);
  }

  // Tail term: a^c / (c! * (1 - ρ))
  const logTail = logTerms[c - 1] + logA - Math.log(c) - Math.log(1 - rho);
  const logDenom = logSumExp([...logTerms, logTail]);

  const p0 = clamp(Math.exp(-logDenom), 0, 1);
  const pWait = clamp(Math.exp(logTail - logDenom), 0, 1);
  const wq = pWait / denominator; // Wq = P(wait) / (cμ - λ) [minutes]
  const lq = lambda * wq; // Lq = λ × Wq [passengers]
  const l = lq + trafficOffered; // L = Lq + λ/μ [passengers]
  const w = wq + 1 / mu; // W = Wq + 1/μ [minutes]

  const utilisationPct = rho * 100;
  let loadBand = 'comfortable spare capacity';
  if (rho >= 0.85) {
    loadBand = 'heavy congestion risk — small surges can spike waiting times';
  } else if (rho >= 0.7) {
    loadBand = 'moderately high utilisation';
  } else if (rho >= 0.45) {
    loadBand = 'balanced operating load';
  }

  return {
    status: SYSTEM_STATUS.STABLE,
    isValid: true,
    isStable: true,
    errors: [],
    inputs: validation.inputs,
    metrics: {
      rho,
      utilisationPercent: utilisationPct,
      trafficOffered,
      totalCapacity,
      excessArrivalRate: 0,
      minStableChannels,
      p0,
      pWait,
      wq,
      lq,
      l,
      w,
    },
    explanation: `With ${c} parallel channel${c > 1 ? 's' : ''} serving ${formatNum(mu, 2)} pax/min each (total capacity ${formatNum(totalCapacity, 2)} pax/min), the system operates at ${formatNum(utilisationPct, 1)}% utilisation (${loadBand}). Approximately ${formatNum(pWait * 100, 1)}% of arriving passengers wait in line, with an average queue wait of ${formatDuration(wq)} and an expected queue of ${formatNum(lq, 2)} passengers.`,
  };
}

/**
 * Generates substituted formula strings for the Mathematical Insights panel.
 */
export function buildFormulaBreakdown(result) {
  if (!result || !result.isValid) {
    return null;
  }

  const { arrivalRate: lam, serviceRate: mu, serviceChannels: c } = result.inputs;
  const { rho, trafficOffered: a, totalCapacity, p0, pWait, wq, lq, l } = result.metrics;
  const cFactLabel = c <= 18 ? formatFactorial(c) : `${c}!`;

  const common = [
    {
      id: 'rho',
      name: 'Traffic Intensity (Utilisation)',
      formula: 'ρ = λ / (c × μ)',
      substituted: `ρ = ${formatNum(lam, 2)} / (${c} × ${formatNum(mu, 2)}) = ${formatNum(lam, 2)} / ${formatNum(totalCapacity, 2)} = ${formatNum(rho, 4)} (${formatNum(rho * 100, 2)}%)`,
    },
    {
      id: 'a',
      name: 'Offered Traffic (Erlangs)',
      formula: 'a = λ / μ',
      substituted: `a = ${formatNum(lam, 2)} / ${formatNum(mu, 2)} = ${formatNum(a, 4)}`,
    },
  ];

  if (!result.isStable) {
    return {
      common,
      steadyState: [
        {
          id: 'stability',
          name: 'Steady-State Condition',
          formula: 'ρ < 1 required for finite steady state',
          substituted: `ρ = ${formatNum(rho, 4)} ≥ 1 → UNSTABLE (steady-state P0, P(wait), Wq, Lq, L do not converge)`,
        },
      ],
    };
  }

  const oneMinusRho = 1 - rho;
  const tailExpr =
    c <= 18
      ? `(${formatNum(a, 3)}^${c} / (${cFactLabel} × ${formatNum(oneMinusRho, 4)}))`
      : `(a^${c} / (${c}! × ${formatNum(oneMinusRho, 4)}))`;

  return {
    common,
    steadyState: [
      {
        id: 'p0',
        name: 'Probability of Zero Passengers',
        formula: 'P₀ = 1 / [Σ(k=0 to c−1) (aᵏ / k!) + (aᶜ / (c! × (1 − ρ)))]',
        substituted: `P₀ = ${formatNum(p0, 5)} (${formatNum(p0 * 100, 2)}% empty system)`,
      },
      {
        id: 'pwait',
        name: 'Probability of Waiting (Erlang C)',
        formula: 'P(wait) = [aᶜ / (c! × (1 − ρ))] × P₀',
        substituted: `P(wait) = ${tailExpr} × ${formatNum(p0, 4)} = ${formatNum(pWait, 4)} (${formatNum(pWait * 100, 2)}%)`,
      },
      {
        id: 'wq',
        name: 'Average Queue Waiting Time',
        formula: 'Wq = P(wait) / (c × μ − λ)',
        substituted: `Wq = ${formatNum(pWait, 4)} / (${formatNum(totalCapacity, 2)} − ${formatNum(lam, 2)}) = ${formatNum(wq, 4)} min (${formatNum(wq * 60, 1)} s)`,
      },
      {
        id: 'lq',
        name: 'Expected Queue Length',
        formula: 'Lq = λ × Wq',
        substituted: `Lq = ${formatNum(lam, 2)} × ${formatNum(wq, 4)} = ${formatNum(lq, 3)} pax`,
      },
      {
        id: 'l',
        name: 'Expected Passengers in System',
        formula: 'L = Lq + λ / μ',
        substituted: `L = ${formatNum(lq, 3)} + ${formatNum(a, 3)} = ${formatNum(l, 3)} pax`,
      },
    ],
  };
}

/**
 * Generates an arrival-rate sensitivity curve strictly from the M/M/c engine
 * for ρ spanning 15% to 92% (holding μ and c constant).
 */
export function buildUtilisationCurve(mu, channels, steps = 12) {
  if (!Number.isFinite(mu) || !Number.isFinite(channels) || mu <= 0 || channels < 1 || !Number.isInteger(channels)) {
    return [];
  }

  const maxCap = channels * mu;
  const points = [];
  const startRho = 0.15;
  const endRho = 0.92;

  for (let i = 0; i < steps; i += 1) {
    const targetRho = startRho + ((endRho - startRho) * i) / (steps - 1);
    const lambda = targetRho * maxCap;
    const res = calculateMMC({ arrivalRate: lambda, serviceRate: mu, serviceChannels: channels });
    if (res.isStable) {
      points.push({
        rhoPercent: targetRho * 100,
        lambda,
        wq: res.metrics.wq,
        lq: res.metrics.lq,
        pWait: res.metrics.pWait,
      });
    }
  }

  return points;
}

/**
 * Compares two calculated scenario objects and highlights the better performer.
 */
export function compareScenarios(scenarioA, scenarioB) {
  if (!scenarioA || !scenarioB) return null;
  const resA = scenarioA.result;
  const resB = scenarioB.result;

  if (!resA.isValid || !resB.isValid) {
    return {
      winner: 'none',
      equalDemand: false,
      summary: 'Both scenarios require valid inputs before they can be compared.',
      deltas: null,
    };
  }

  const lamA = resA.inputs.arrivalRate;
  const lamB = resB.inputs.arrivalRate;
  const equalDemand =
    Math.abs(lamB - lamA) <= Math.max(1e-9, Math.max(Math.abs(lamA), Math.abs(lamB)) * 1e-9);

  if (!equalDemand) {
    const bothStable = resA.isStable && resB.isStable;
    const deltas = {
      rho: resB.metrics.utilisationPercent - resA.metrics.utilisationPercent,
      lq: bothStable ? resB.metrics.lq - resA.metrics.lq : null,
      wq: bothStable ? resB.metrics.wq - resA.metrics.wq : null,
      pWait: bothStable ? (resB.metrics.pWait - resA.metrics.pWait) * 100 : null,
    };

    let summary;
    if (bothStable) {
      summary = `Different demand levels: ${scenarioA.name} (λ = ${formatNum(lamA, 2)} pax/min) and ${scenarioB.name} (λ = ${formatNum(lamB, 2)} pax/min) do not have equal arrival rates. This is not an equal-demand comparison — lower Wq here does not automatically mean a better operational design. Match λ across both scenarios to compare staffing or service efficiency fairly.`;
    } else if (!resA.isStable && !resB.isStable) {
      summary = `Different demand levels: both scenarios are UNSTABLE at unequal arrival rates (λ = ${formatNum(lamA, 2)} vs. ${formatNum(lamB, 2)} pax/min). Neither converges to a finite steady state, and this is not an equal-demand comparison.`;
    } else {
      summary = `Different demand levels: ${scenarioA.name} (λ = ${formatNum(lamA, 2)} pax/min, ${resA.status}) and ${scenarioB.name} (λ = ${formatNum(lamB, 2)} pax/min, ${resB.status}) have different arrival rates. This is not an equal-demand comparison — match λ across both scenarios to evaluate operational design changes fairly.`;
    }

    return {
      winner: 'none',
      equalDemand: false,
      summary,
      deltas,
    };
  }

  if (resA.isStable && !resB.isStable) {
    return {
      winner: 'A',
      equalDemand: true,
      summary: `${scenarioA.name} performs better — it remains STABLE (${formatNum(resA.metrics.utilisationPercent, 1)}% load), whereas ${scenarioB.name} is UNSTABLE and accumulates unbounded queues.`,
      deltas: {
        rho: resB.metrics.utilisationPercent - resA.metrics.utilisationPercent,
        lq: null,
        wq: null,
        pWait: null,
      },
    };
  }

  if (!resA.isStable && resB.isStable) {
    return {
      winner: 'B',
      equalDemand: true,
      summary: `${scenarioB.name} performs better — it achieves a STABLE operating point (${formatNum(resB.metrics.utilisationPercent, 1)}% load), resolving the instability in ${scenarioA.name}.`,
      deltas: {
        rho: resB.metrics.utilisationPercent - resA.metrics.utilisationPercent,
        lq: null,
        wq: null,
        pWait: null,
      },
    };
  }

  if (!resA.isStable && !resB.isStable) {
    const diffRho = resB.metrics.utilisationPercent - resA.metrics.utilisationPercent;
    const lessOverloaded = Math.abs(diffRho) < 1e-6 ? 'tie' : diffRho < 0 ? 'B' : 'A';
    return {
      winner: lessOverloaded,
      equalDemand: true,
      summary:
        lessOverloaded === 'tie'
          ? 'Both scenarios are UNSTABLE at the same overload ratio. Add channels or increase μ to restore stability.'
          : `Both scenarios are UNSTABLE. ${lessOverloaded === 'A' ? scenarioA.name : scenarioB.name} has lower overload intensity, but neither converges to a finite steady state.`,
      deltas: { rho: diffRho, lq: null, wq: null, pWait: null },
    };
  }

  const dRho = resB.metrics.utilisationPercent - resA.metrics.utilisationPercent;
  const dLq = resB.metrics.lq - resA.metrics.lq;
  const dWq = resB.metrics.wq - resA.metrics.wq;
  const dPWait = (resB.metrics.pWait - resA.metrics.pWait) * 100;

  let winner = 'tie';
  if (Math.abs(dWq) > 1e-6) {
    winner = dWq < 0 ? 'B' : 'A';
  } else if (Math.abs(dLq) > 1e-6) {
    winner = dLq < 0 ? 'B' : 'A';
  } else if (Math.abs(dRho) > 1e-6) {
    winner = dRho < 0 ? 'B' : 'A';
  }

  let summary = 'Both scenarios produce identical waiting time and queue performance.';
  if (winner === 'B') {
    summary = `${scenarioB.name} performs better — average waiting time drops by ${formatDuration(Math.abs(dWq))} and expected queue length changes by ${formatNum(dLq, 2)} pax compared to ${scenarioA.name}.`;
  } else if (winner === 'A') {
    summary = `${scenarioA.name} performs better — it keeps average waiting time ${formatDuration(Math.abs(dWq))} lower than ${scenarioB.name}.`;
  }

  return {
    winner,
    equalDemand: true,
    summary,
    deltas: {
      rho: dRho,
      lq: dLq,
      wq: dWq,
      pWait: dPWait,
    },
  };
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function formatNum(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '—';
  if (minutes < 0.01) {
    return `${(minutes * 60).toFixed(2)} s`;
  }
  if (minutes < 1) {
    return `${(minutes * 60).toFixed(1)} s (${minutes.toFixed(3)} min)`;
  }
  return `${minutes.toFixed(2)} min`;
}
