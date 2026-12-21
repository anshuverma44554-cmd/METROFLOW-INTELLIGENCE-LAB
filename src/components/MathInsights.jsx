import { useState } from 'react';
import {
  Sigma,
  ChevronDown,
  ChevronUp,
  Info,
  AlertCircle,
} from 'lucide-react';
import { buildFormulaBreakdown, formatNum } from '../engine/mmcQueue';
import './MathInsights.css';

const LIMITATIONS = [
  'This is a simplified M/M/c multi-server queueing model for educational and exploratory analysis.',
  'It assumes Poisson passenger arrivals and exponentially distributed service times across identical servers.',
  'It models parallel service channels (such as ticket counters or entry gates) operating under first-come, first-served order.',
  'Train capacity (K) is a separate platform-boarding constraint and is intentionally excluded from the M/M/c formula.',
  'All results are theoretical estimates derived from user-provided or simulated inputs — not actual Kanpur Metro measurements.',
];

export default function MathInsights({ mmcResult, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const breakdown = buildFormulaBreakdown(mmcResult);

  return (
    <section
      className="lab-panel insights-panel"
      aria-label="Mathematical insights and model limitations"
    >
      <button
        type="button"
        className="insights-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls="math-insights-body"
      >
        <div className="panel-title-wrap">
          <Sigma size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">MATHEMATICAL INSIGHTS</h2>
          <span className="insights-hint">
            Formulas · Substituted Values · Model Limitations
          </span>
        </div>
        <span className="insights-chevron-wrap">
          <span>{expanded ? 'Collapse' : 'Expand'}</span>
          {expanded ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div id="math-insights-body" className="insights-body">
          <div className="insights-explanation">
            <Info size={15} className="insights-explanation__icon" aria-hidden="true" />
            <div>
              <h3>Plain-Language Interpretation</h3>
              <p>{mmcResult.explanation}</p>
            </div>
          </div>

          {breakdown ? (
            <>
              <div className="insights-inputs-strip">
                <div className="input-pill">
                  <span>λ (Arrival Rate)</span>
                  <strong>{formatNum(mmcResult.inputs.arrivalRate, 2)} pax/min</strong>
                </div>
                <div className="input-pill">
                  <span>μ (Service Rate)</span>
                  <strong>{formatNum(mmcResult.inputs.serviceRate, 2)} pax/min</strong>
                </div>
                <div className="input-pill">
                  <span>c (Channels)</span>
                  <strong>{mmcResult.inputs.serviceChannels}</strong>
                </div>
                <div className="input-pill">
                  <span>c × μ (Total Capacity)</span>
                  <strong>{formatNum(mmcResult.metrics.totalCapacity, 2)} pax/min</strong>
                </div>
              </div>

              <div className="formulas-grid">
                {[...breakdown.common, ...breakdown.steadyState].map((item) => (
                  <article className="formula-card" key={item.id}>
                    <span className="formula-name">{item.name}</span>
                    <code className="formula-eq">{item.formula}</code>
                    <code className="formula-sub">{item.substituted}</code>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="insights-invalid">
              <p>
                Enter valid values (<code>λ &gt; 0</code>, <code>μ &gt; 0</code>,
                integer <code>c ≥ 1</code>) to inspect substituted M/M/c equations.
              </p>
            </div>
          )}

          <div className="limitations-box">
            <div className="limitations-box__header">
              <AlertCircle size={14} aria-hidden="true" />
              <span>MODEL LIMITATIONS &amp; ASSUMPTIONS</span>
            </div>
            <ul>
              {LIMITATIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
