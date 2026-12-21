import {
  GitCompare,
  BookmarkPlus,
  Play,
  Trash2,
  Trophy,
  ArrowUpRight,
} from 'lucide-react';
import { compareScenarios, formatNum, formatDuration, SYSTEM_STATUS } from '../engine/mmcQueue';
import './ScenarioComparison.css';

function renderMetric(scenario, formatter) {
  if (!scenario) return '—';
  return formatter(scenario.result);
}

function StatusTag({ status }) {
  const tone =
    status === SYSTEM_STATUS.STABLE
      ? 'stable'
      : status === SYSTEM_STATUS.UNSTABLE
        ? 'unstable'
        : 'invalid';
  return <span className={`cmp-status cmp-status--${tone}`}>{status}</span>;
}

function formatDelta(val, unit, decimals = 2, lowerIsBetter = true) {
  if (val === null || val === undefined || !Number.isFinite(val)) return { text: '—', tone: 'neutral' };
  if (Math.abs(val) < 1e-6) return { text: `0 ${unit}`, tone: 'neutral' };
  const sign = val > 0 ? '+' : '';
  const improved = lowerIsBetter ? val < 0 : val > 0;
  return {
    text: `${sign}${val.toFixed(decimals)} ${unit}`,
    tone: improved ? 'better' : 'worse',
  };
}

export default function ScenarioComparison({
  scenarioA,
  scenarioB,
  currentValid,
  onSaveA,
  onRunCompareB,
  onLoadScenario,
  onClear,
}) {
  const comparison = compareScenarios(scenarioA, scenarioB);

  const rows = [
    {
      label: 'Status',
      valA: scenarioA ? <StatusTag status={scenarioA.result.status} /> : '—',
      valB: scenarioB ? <StatusTag status={scenarioB.result.status} /> : '—',
      delta: null,
    },
    {
      label: 'Arrival Rate (λ)',
      valA: renderMetric(scenarioA, (r) => `${formatNum(r.inputs.arrivalRate, 2)} pax/min`),
      valB: renderMetric(scenarioB, (r) => `${formatNum(r.inputs.arrivalRate, 2)} pax/min`),
      delta:
        scenarioA && scenarioB && scenarioA.result.isValid && scenarioB.result.isValid
          ? formatDelta(
              scenarioB.result.inputs.arrivalRate - scenarioA.result.inputs.arrivalRate,
              'pax/min',
              2,
              true,
            )
          : null,
    },
    {
      label: 'Service Rate (μ)',
      valA: renderMetric(scenarioA, (r) => `${formatNum(r.inputs.serviceRate, 2)} pax/min`),
      valB: renderMetric(scenarioB, (r) => `${formatNum(r.inputs.serviceRate, 2)} pax/min`),
      delta:
        scenarioA && scenarioB && scenarioA.result.isValid && scenarioB.result.isValid
          ? formatDelta(
              scenarioB.result.inputs.serviceRate - scenarioA.result.inputs.serviceRate,
              'pax/min',
              2,
              false,
            )
          : null,
    },
    {
      label: 'Service Channels (c)',
      valA: renderMetric(scenarioA, (r) => `${r.inputs.serviceChannels}`),
      valB: renderMetric(scenarioB, (r) => `${r.inputs.serviceChannels}`),
      delta:
        scenarioA && scenarioB && scenarioA.result.isValid && scenarioB.result.isValid
          ? formatDelta(
              scenarioB.result.inputs.serviceChannels - scenarioA.result.inputs.serviceChannels,
              'ch',
              0,
              false,
            )
          : null,
    },
    {
      label: 'System Utilisation (ρ)',
      valA: renderMetric(scenarioA, (r) =>
        r.isValid ? `${formatNum(r.metrics.utilisationPercent, 1)}%` : '—',
      ),
      valB: renderMetric(scenarioB, (r) =>
        r.isValid ? `${formatNum(r.metrics.utilisationPercent, 1)}%` : '—',
      ),
      delta: comparison?.deltas
        ? formatDelta(comparison.deltas.rho, '%', 1, true)
        : null,
    },
    {
      label: 'Expected Queue Length (Lq)',
      valA: renderMetric(scenarioA, (r) =>
        r.isStable ? `${formatNum(r.metrics.lq, 2)} pax` : r.isValid ? '∞ (Unstable)' : '—',
      ),
      valB: renderMetric(scenarioB, (r) =>
        r.isStable ? `${formatNum(r.metrics.lq, 2)} pax` : r.isValid ? '∞ (Unstable)' : '—',
      ),
      delta: comparison?.deltas
        ? formatDelta(comparison.deltas.lq, 'pax', 2, true)
        : null,
    },
    {
      label: 'Average Waiting Time (Wq)',
      valA: renderMetric(scenarioA, (r) =>
        r.isStable ? formatDuration(r.metrics.wq) : r.isValid ? '∞ (Unstable)' : '—',
      ),
      valB: renderMetric(scenarioB, (r) =>
        r.isStable ? formatDuration(r.metrics.wq) : r.isValid ? '∞ (Unstable)' : '—',
      ),
      delta: comparison?.deltas
        ? formatDelta(comparison.deltas.wq, 'min', 3, true)
        : null,
    },
  ];

  return (
    <section
      className="lab-panel scenario-panel"
      aria-label="What-if scenario comparison"
    >
      <div className="scenario-header">
        <div className="panel-title-wrap">
          <GitCompare size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">WHAT-IF SCENARIO COMPARISON</h2>
        </div>

        <div className="scenario-actions">
          <button
            type="button"
            className="scn-btn scn-btn--a"
            onClick={onSaveA}
            disabled={!currentValid}
          >
            <BookmarkPlus size={13} aria-hidden="true" />
            <span>{scenarioA ? 'Update Baseline (A)' : 'Save Current as A'}</span>
          </button>

          <button
            type="button"
            className="scn-btn scn-btn--b"
            onClick={onRunCompareB}
            disabled={!currentValid}
          >
            <Play size={12} fill="currentColor" aria-hidden="true" />
            <span>{scenarioB ? 'Update Scenario B' : 'Run & Compare as B'}</span>
          </button>

          {(scenarioA || scenarioB) && (
            <button
              type="button"
              className="scn-btn scn-btn--ghost"
              onClick={onClear}
              aria-label="Clear saved scenarios"
              title="Clear saved scenarios"
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {!scenarioA && !scenarioB ? (
        <div className="scenario-empty">
          <p>
            Save your current parameters as <strong>Scenario A (Baseline)</strong>,
            adjust <code>λ</code>, <code>μ</code>, or <code>c</code> in the left
            control panel, then click <strong>Run &amp; Compare as B</strong> to
            evaluate queue length and waiting-time trade-offs side by side.
          </p>
        </div>
      ) : (
        <>
          {comparison && (
            <div
              className={`comparison-verdict comparison-verdict--${comparison.winner}`}
              role="status"
            >
              <Trophy size={15} className="verdict-icon" aria-hidden="true" />
              <p>{comparison.summary}</p>
            </div>
          )}

          <div className="cmp-table-wrap">
            <table className="cmp-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th className={comparison?.winner === 'A' ? 'col-winner' : ''}>
                    <div className="th-inner">
                      <span>
                        {scenarioA ? scenarioA.name : 'Scenario A'}
                        {comparison?.winner === 'A' && (
                          <span className="winner-pill">BETTER</span>
                        )}
                      </span>
                      {scenarioA && (
                        <button
                          type="button"
                          className="load-link"
                          onClick={() => onLoadScenario(scenarioA)}
                          title="Load Scenario A values into controls"
                        >
                          Load <ArrowUpRight size={11} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </th>
                  <th className={comparison?.winner === 'B' ? 'col-winner' : ''}>
                    <div className="th-inner">
                      <span>
                        {scenarioB ? scenarioB.name : 'Scenario B'}
                        {comparison?.winner === 'B' && (
                          <span className="winner-pill">BETTER</span>
                        )}
                      </span>
                      {scenarioB && (
                        <button
                          type="button"
                          className="load-link"
                          onClick={() => onLoadScenario(scenarioB)}
                          title="Load Scenario B values into controls"
                        >
                          Load <ArrowUpRight size={11} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </th>
                  <th>Δ (B − A)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="cmp-label">{row.label}</td>
                    <td className={`cmp-val ${comparison?.winner === 'A' ? 'col-winner' : ''}`}>
                      {row.valA}
                    </td>
                    <td className={`cmp-val ${comparison?.winner === 'B' ? 'col-winner' : ''}`}>
                      {row.valB}
                    </td>
                    <td className={`cmp-delta cmp-delta--${row.delta?.tone ?? 'neutral'}`}>
                      {row.delta ? row.delta.text : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
