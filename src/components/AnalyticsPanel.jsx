import {
  Activity,
  Users,
  Clock,
  Gauge,
  Percent,
  Layers,
  Timer,
  AlertTriangle,
} from 'lucide-react';
import { SYSTEM_STATUS, formatNum } from '../engine/mmcQueue';
import './AnalyticsPanel.css';

function MeterBar({ percent, tone = 'cyan', segments = 18 }) {
  const clamped = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  const filled = Math.round((clamped / 100) * segments);

  return (
    <div className="metric-meter" aria-hidden="true">
      {Array.from({ length: segments }, (_, idx) => {
        const active = idx < filled;
        let cls = 'meter-seg';
        if (active) {
          if (tone === 'danger') cls += ' meter-seg--danger';
          else if (idx >= Math.floor(segments * 0.85)) cls += ' meter-seg--high';
          else cls += tone === 'blue' ? ' meter-seg--blue' : ' meter-seg--active';
        }
        return <span key={idx} className={cls} />;
      })}
    </div>
  );
}

function RatioBar({ ratio, max = 1, tone = 'cyan' }) {
  const pct =
    Number.isFinite(ratio) && max > 0 ? Math.min(100, Math.max(0, (ratio / max) * 100)) : 0;
  return (
    <div className="mini-ratio-track" aria-hidden="true">
      <div
        className={`mini-ratio-fill mini-ratio-fill--${tone}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function AnalyticsPanel({ mmcResult, highlighted = false }) {
  const { status, isValid, isStable, metrics, inputs } = mmcResult;

  const badgeTone =
    status === SYSTEM_STATUS.STABLE
      ? 'live'
      : status === SYSTEM_STATUS.UNSTABLE
        ? 'danger'
        : 'warn';

  const badgeText =
    status === SYSTEM_STATUS.STABLE
      ? 'LIVE M/M/c'
      : status === SYSTEM_STATUS.UNSTABLE
        ? 'UNSTABLE'
        : 'INVALID';

  const showUnstableNA = isValid && !isStable;

  const formatTimeVal = (val) => {
    if (showUnstableNA) return { value: '∞', unit: 'unbounded' };
    if (!isStable || val === null) return { value: '—', unit: 'min' };
    if (val < 0.01) return { value: formatNum(val * 60, 2), unit: 'sec' };
    return { value: formatNum(val, 3), unit: 'min' };
  };

  const wqDisplay = formatTimeVal(metrics.wq);
  const wDisplay = formatTimeVal(metrics.w);

  const primaryCards = [
    {
      id: 'rho',
      title: 'Server Utilisation',
      symbol: 'ρ',
      icon: Gauge,
      value: isValid ? formatNum(metrics.utilisationPercent, 1) : '—',
      unit: '%',
      note: isValid
        ? `ρ = ${formatNum(metrics.rho, 4)} · Capacity ${formatNum(metrics.totalCapacity, 1)}/min`
        : 'ρ = λ / (c × μ)',
      accent: showUnstableNA ? 'danger' : 'cyan',
      visual: isValid ? (
        <MeterBar
          percent={metrics.utilisationPercent}
          tone={showUnstableNA ? 'danger' : 'cyan'}
        />
      ) : null,
    },
    {
      id: 'pwait',
      title: 'Probability of Waiting',
      symbol: 'P(w)',
      icon: Percent,
      value: showUnstableNA ? 'N/A' : isStable ? formatNum(metrics.pWait * 100, 1) : '—',
      unit: showUnstableNA ? 'unstable' : '%',
      note: showUnstableNA
        ? 'Erlang C requires ρ < 1'
        : isStable
          ? `Erlang C · Empty prob P₀ = ${formatNum(metrics.p0 * 100, 1)}%`
          : 'Erlang C probability of queueing',
      accent: showUnstableNA ? 'danger' : 'blue',
      visual: isStable ? (
        <MeterBar percent={metrics.pWait * 100} tone="blue" />
      ) : null,
    },
    {
      id: 'lq',
      title: 'Average Queue Length',
      symbol: 'Lq',
      icon: Users,
      value: showUnstableNA ? '∞' : isStable ? formatNum(metrics.lq, 2) : '—',
      unit: showUnstableNA ? 'unbounded' : 'pax',
      note: showUnstableNA
        ? 'Queue grows without bound (ρ ≥ 1)'
        : isStable
          ? 'Expected passengers waiting in line'
          : 'Awaiting valid λ, μ, c inputs',
      accent: showUnstableNA ? 'danger' : 'cyan',
      visual: isStable ? (
        <RatioBar ratio={metrics.lq} max={Math.max(10, metrics.lq * 1.4)} tone="cyan" />
      ) : null,
    },
    {
      id: 'wq',
      title: 'Average Waiting Time',
      symbol: 'Wq',
      icon: Clock,
      value: wqDisplay.value,
      unit: wqDisplay.unit,
      note: showUnstableNA
        ? 'No finite steady-state waiting time'
        : isStable
          ? `≈ ${formatNum(metrics.wq * 60, 1)} s avg wait in queue`
          : 'Awaiting valid λ, μ, c inputs',
      accent: showUnstableNA ? 'danger' : 'blue',
      visual: isStable ? (
        <RatioBar ratio={metrics.wq} max={Math.max(0.5, metrics.wq * 1.5)} tone="blue" />
      ) : null,
    },
  ];

  return (
    <aside
      className={`lab-panel analytics-panel ${highlighted ? 'guided-highlight' : ''}`}
      aria-label="System analytics"
    >
      <div className="panel-header">
        <div className="panel-title-wrap">
          <Activity size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">SYSTEM ANALYTICS</h2>
        </div>
        <span className={`demo-badge demo-badge--${badgeTone}`}>
          {badgeText}
        </span>
      </div>

      {showUnstableNA && (
        <div className="unstable-alert" role="alert">
          <AlertTriangle size={14} className="unstable-alert__icon" aria-hidden="true" />
          <p>
            <strong>UNSTABLE SYSTEM (ρ ≥ 1):</strong> Finite steady-state queue
            and wait metrics are suppressed. Raise <code>c</code> to ≥{' '}
            {metrics.minStableChannels} or increase <code>μ</code>.
          </p>
        </div>
      )}

      <div className="metric-cards">
        {primaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              className={`metric-card metric-card--${card.accent}`}
            >
              <div className="metric-card__top">
                <div className="metric-card__label">
                  <Icon size={12} aria-hidden="true" />
                  <span>{card.title}</span>
                </div>
                <span className="sample-tag">{card.symbol}</span>
              </div>

              <div className="metric-card__value-row">
                <span className="metric-value">{card.value}</span>
                <span className="metric-unit">{card.unit}</span>
              </div>

              {card.visual && <div className="metric-card__chart-sm">{card.visual}</div>}

              <span className="metric-note">{card.note}</span>
            </article>
          );
        })}

        {/* Compact paired row for L and W so all 6 M/M/c KPIs are visible */}
        <div className="metric-pair-row">
          <article className={`metric-card metric-card--compact metric-card--${showUnstableNA ? 'danger' : 'cyan'}`}>
            <div className="metric-card__top">
              <div className="metric-card__label">
                <Layers size={11} aria-hidden="true" />
                <span>In System</span>
              </div>
              <span className="sample-tag">L</span>
            </div>
            <div className="metric-card__value-row">
              <span className="metric-value metric-value--sm">
                {showUnstableNA ? '∞' : isStable ? formatNum(metrics.l, 2) : '—'}
              </span>
              <span className="metric-unit">{showUnstableNA ? '' : 'pax'}</span>
            </div>
            <span className="metric-note">
              {showUnstableNA ? 'Unbounded' : isStable ? 'Lq + λ/μ' : '—'}
            </span>
          </article>

          <article className={`metric-card metric-card--compact metric-card--${showUnstableNA ? 'danger' : 'blue'}`}>
            <div className="metric-card__top">
              <div className="metric-card__label">
                <Timer size={11} aria-hidden="true" />
                <span>Total Time</span>
              </div>
              <span className="sample-tag">W</span>
            </div>
            <div className="metric-card__value-row">
              <span className="metric-value metric-value--sm">{wDisplay.value}</span>
              <span className="metric-unit">{showUnstableNA ? '' : wDisplay.unit}</span>
            </div>
            <span className="metric-note">
              {showUnstableNA ? 'Unbounded' : isStable ? 'Wq + 1/μ' : '—'}
            </span>
          </article>
        </div>
      </div>

      <div className="spec-summary">
        <div className="spec-grid">
          <div className="spec-cell">
            <span className="spec-key">λ</span>
            <span className="spec-val">
              {isValid ? formatNum(inputs.arrivalRate, 1) : '—'}
            </span>
          </div>
          <div className="spec-cell">
            <span className="spec-key">μ</span>
            <span className="spec-val">
              {isValid ? formatNum(inputs.serviceRate, 1) : '—'}
            </span>
          </div>
          <div className="spec-cell">
            <span className="spec-key">c</span>
            <span className="spec-val">
              {isValid ? inputs.serviceChannels : '—'}
            </span>
          </div>
          <div className="spec-cell">
            <span className="spec-key">c·μ</span>
            <span className="spec-val">
              {isValid ? formatNum(metrics.totalCapacity, 1) : '—'}
            </span>
          </div>
        </div>
        <p className="spec-footnote">
          Simulated M/M/c outputs · Not live Kanpur Metro data
        </p>
      </div>
    </aside>
  );
}
