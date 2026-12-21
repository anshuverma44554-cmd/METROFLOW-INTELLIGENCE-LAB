import { BarChart3, AlertTriangle, TrendingUp, Layers, Info } from 'lucide-react';
import {
  SYSTEM_STATUS,
  buildUtilisationCurve,
  formatNum,
  formatDuration,
} from '../engine/mmcQueue';
import './AnalyticsView.css';

function SensitivityCurveChart({ curve, currentRhoPct, currentWq, isStable }) {
  const width = 600;
  const height = 240;
  const padL = 52;
  const padR = 20;
  const padT = 20;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (!curve.length) {
    return (
      <div className="insights-invalid">
        Enter valid μ and integer c ≥ 1 to plot the analytical M/M/c sensitivity curve.
      </div>
    );
  }

  const maxWq = Math.max(...curve.map((p) => p.wq), isStable && currentWq ? currentWq : 0, 0.2);
  const yCeiling = maxWq * 1.15;

  const toX = (rhoPct) => padL + ((rhoPct - 15) / (92 - 15)) * plotW;
  const toY = (wq) => padT + plotH - (wq / yCeiling) * plotH;

  const linePts = curve.map((p) => `${toX(p.rhoPercent).toFixed(1)},${toY(p.wq).toFixed(1)}`).join(' ');
  const areaPts = `${toX(curve[0].rhoPercent).toFixed(1)},${padT + plotH} ${linePts} ${toX(curve[curve.length - 1].rhoPercent).toFixed(1)},${padT + plotH}`;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yCeiling);
  const xTicks = [20, 40, 60, 80, 90];

  const showMarker = isStable && currentRhoPct >= 15 && currentRhoPct <= 92 && Number.isFinite(currentWq);

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Calculated M/M/c average waiting time versus utilisation sensitivity curve"
    >
      {yTicks.map((val, idx) => (
        <g key={idx}>
          <line x1={padL} y1={toY(val)} x2={width - padR} y2={toY(val)} stroke="rgba(135,148,157,0.16)" strokeDasharray="3 4" />
          <text x={padL - 8} y={toY(val) + 4} textAnchor="end" className="axis-label">
            {formatNum(val, 2)}m
          </text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={tick} x={toX(tick)} y={height - 12} textAnchor="middle" className="axis-label">
          {tick}%
        </text>
      ))}
      <polygon points={areaPts} fill="rgba(0, 201, 183, 0.12)" />
      <polyline
        className="chart-curve-line"
        points={linePts}
        fill="none"
        stroke="#00c9b7"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {curve.map((p) => (
        <circle key={p.rhoPercent} cx={toX(p.rhoPercent)} cy={toY(p.wq)} r="2.8" fill="#080b10" stroke="#65e7f2" strokeWidth="1.6" />
      ))}
      {showMarker && (
        <g>
          <line x1={toX(currentRhoPct)} y1={padT} x2={toX(currentRhoPct)} y2={padT + plotH} stroke="#a99bff" strokeDasharray="4 4" strokeWidth="1.3" />
          <circle cx={toX(currentRhoPct)} cy={toY(currentWq)} r="5.5" fill="#a99bff" stroke="#080b10" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}

function ProbabilityBars({ p0, pWait, isStable }) {
  if (!isStable) {
    return (
      <div className="insights-invalid">
        Steady-state probabilities (P₀ and Erlang C waiting probability) are undefined when ρ ≥ 1 or inputs are invalid.
      </div>
    );
  }

  const pZeroPct = p0 * 100;
  const pWaitPct = pWait * 100;
  const pServedNowPct = Math.max(0, 100 - pZeroPct - pWaitPct);

  const items = [
    { label: 'System Empty (P₀)', pct: pZeroPct, color: '#a99bff' },
    { label: 'Served Immediately (1 − P₀ − P(w))', pct: pServedNowPct, color: '#65e7f2' },
    { label: 'Must Wait in Queue (Erlang C)', pct: pWaitPct, color: '#00c9b7' },
  ];

  return (
    <div className="prob-list">
      {items.map((item) => (
        <div className="prob-row" key={item.label}>
          <span className="cmp-label">{item.label}</span>
          <div className="channel-bar-bg">
            <div className="channel-bar-fill" style={{ width: `${Math.min(100, item.pct)}%`, backgroundColor: item.color }} />
          </div>
          <span className="channel-load">{formatNum(item.pct, 1)}%</span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsView({ mmcResult }) {
  const { status, isValid, isStable, inputs, metrics } = mmcResult;
  const curve = isValid ? buildUtilisationCurve(inputs.serviceRate, inputs.serviceChannels, 14) : [];

  const kpis = [
    {
      id: 'rho',
      title: 'Server Utilisation (ρ)',
      val: isValid ? formatNum(metrics.utilisationPercent, 1) : '—',
      unit: '%',
      note: isValid ? `Ratio ρ = ${formatNum(metrics.rho, 4)}` : 'Invalid parameters',
    },
    {
      id: 'pwait',
      title: 'Probability of Waiting',
      val: isStable ? formatNum(metrics.pWait * 100, 1) : isValid ? 'N/A' : '—',
      unit: isStable ? '%' : '',
      note: isStable ? 'Erlang C probability' : 'Requires ρ < 1',
    },
    {
      id: 'lq',
      title: 'Average Queue Length (Lq)',
      val: isStable ? formatNum(metrics.lq, 2) : isValid ? '∞' : '—',
      unit: isStable ? 'pax' : isValid ? 'unbounded' : '',
      note: isStable ? 'Passengers waiting in line' : 'No finite steady state',
    },
    {
      id: 'wq',
      title: 'Average Waiting Time (Wq)',
      val: isStable ? formatNum(metrics.wq, 3) : isValid ? '∞' : '—',
      unit: isStable ? 'min' : isValid ? 'unbounded' : '',
      note: isStable ? `≈ ${formatDuration(metrics.wq)}` : 'No finite steady state',
    },
    {
      id: 'l',
      title: 'Passengers in System (L)',
      val: isStable ? formatNum(metrics.l, 2) : isValid ? '∞' : '—',
      unit: isStable ? 'pax' : isValid ? 'unbounded' : '',
      note: isStable ? 'Lq + in service (λ / μ)' : 'No finite steady state',
    },
    {
      id: 'w',
      title: 'Time in System (W)',
      val: isStable ? formatNum(metrics.w, 3) : isValid ? '∞' : '—',
      unit: isStable ? 'min' : isValid ? 'unbounded' : '',
      note: isStable ? `≈ ${formatDuration(metrics.w)} total` : 'No finite steady state',
    },
  ];

  return (
    <div className="subview-container">
      <section className="analytics-editorial-hero">
        <div className="analytics-editorial-hero__copy">
          <span className="analytics-hero-eyebrow">ANALYTICAL OVERVIEW · M/M/c ENGINE</span>
          <h1>Queueing Performance &amp; Sensitivity</h1>
          <p>{mmcResult.explanation}</p>
        </div>
        <div className={`analytics-status-banner analytics-status-banner--${status === SYSTEM_STATUS.STABLE ? 'stable' : 'danger'}`} role="status">
          {status === SYSTEM_STATUS.STABLE ? (
            <Info size={16} aria-hidden="true" />
          ) : (
            <AlertTriangle size={16} aria-hidden="true" />
          )}
          <div>
            <strong>{status}</strong>
            <span>Theoretical estimates — not live Kanpur Metro data</span>
          </div>
        </div>
      </section>

      <div className="analytics-kpi-grid">
        {kpis.map((card) => (
          <article className="lab-panel analytics-kpi-card" key={card.id}>
            <div className="analytics-kpi-card__top">
              <span className="analytics-kpi-title">{card.title}</span>
              <span className={`analytics-kpi-badge ${status === SYSTEM_STATUS.STABLE ? 'analytics-kpi-badge--live' : 'analytics-kpi-badge--warn'}`}>
                {status === SYSTEM_STATUS.STABLE ? 'LIVE' : status}
              </span>
            </div>
            <div className="analytics-kpi-val-row">
              <span className="metric-value-serif">{card.val}</span>
              <span className="metric-unit-cobalt">{card.unit}</span>
            </div>
            <span className="analytics-kpi-note">{card.note}</span>
          </article>
        ))}
      </div>

      <div className="analytics-charts-grid">
        <section className="lab-panel chart-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <TrendingUp size={15} className="panel-icon" aria-hidden="true" />
              <h2 className="panel-title">WAITING TIME (Wq) VS UTILISATION (ρ)</h2>
            </div>
            <span className="matrix-meta">LIVE M/M/c</span>
          </div>
          <p className="panel-caption">
            Exact sensitivity curve holding μ = {isValid ? formatNum(inputs.serviceRate, 2) : '—'} and c = {isValid ? inputs.serviceChannels : '—'} constant as arrival demand climbs from 15% to 92% capacity.
          </p>
          <SensitivityCurveChart
            curve={curve}
            currentRhoPct={metrics.utilisationPercent}
            currentWq={metrics.wq}
            isStable={isStable}
          />
        </section>

        <section className="lab-panel chart-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <BarChart3 size={15} className="panel-icon" aria-hidden="true" />
              <h2 className="panel-title">PASSENGER STATE PROBABILITIES</h2>
            </div>
            <span className="matrix-meta">ERLANG C</span>
          </div>
          <p className="panel-caption">
            Steady-state arrival distribution under Poisson inflow and exponential service times.
          </p>
          <ProbabilityBars p0={metrics.p0} pWait={metrics.pWait} isStable={isStable} />
        </section>
      </div>

      <section className="lab-panel chart-card">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <Layers size={15} className="panel-icon" aria-hidden="true" />
            <h2 className="panel-title">SYSTEM CAPACITY SUMMARY</h2>
          </div>
          <span className="matrix-meta">INPUTS</span>
        </div>
        <div className="channel-matrix">
          <div className="channel-row">
            <span className="cmp-label">Total Service Capacity (c × μ)</span>
            <span className="channel-load">{isValid ? `${formatNum(metrics.totalCapacity, 2)} pax/min` : '—'}</span>
          </div>
          <div className="channel-row">
            <span className="cmp-label">Offered Traffic (a = λ / μ)</span>
            <span className="channel-load">{isValid ? `${formatNum(metrics.trafficOffered, 3)} Erlangs` : '—'}</span>
          </div>
          <div className="channel-row">
            <span className="cmp-label">Expected Passengers in System (L)</span>
            <span className="channel-load">{isStable ? `${formatNum(metrics.l, 2)} pax` : isValid ? '∞ (Unstable)' : '—'}</span>
          </div>
          <div className="channel-row">
            <span className="cmp-label">Minimum Channels for Stability</span>
            <span className="channel-load">{isValid ? `${metrics.minStableChannels} channels` : '—'}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
