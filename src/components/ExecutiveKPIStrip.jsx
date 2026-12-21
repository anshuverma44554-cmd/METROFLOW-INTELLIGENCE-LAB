import { Gauge, Percent, Users, Clock, Layers, Timer } from 'lucide-react';
import { SYSTEM_STATUS, formatNum } from '../engine/mmcQueue';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import './ExecutiveKPIStrip.css';

function AnimatedMetricValue({ value, decimals = 2, fallback = '—' }) {
  const animated = useAnimatedNumber(value, 360);
  if (animated === null) return fallback;
  return formatNum(animated, decimals);
}

export default function ExecutiveKPIStrip({ mmcResult, highlighted = false }) {
  const { status, isValid, isStable, metrics } = mmcResult;
  const unstable = isValid && !isStable;

  const tone =
    status === SYSTEM_STATUS.UNSTABLE
      ? 'danger'
      : status === SYSTEM_STATUS.INVALID
        ? 'warn'
        : metrics.rho >= 0.85
          ? 'warn'
          : 'ready';

  const wqUseSec = isStable && metrics.wq !== null && metrics.wq < 0.01;
  const wUseSec = isStable && metrics.w !== null && metrics.w < 0.01;

  const kpis = [
    {
      id: 'rho',
      symbol: 'ρ',
      label: 'Utilisation',
      numeric: isValid ? metrics.utilisationPercent : null,
      decimals: 1,
      fallback: '—',
      unit: '%',
      sub: isValid ? `Ratio ${formatNum(metrics.rho, 3)}` : 'Invalid input',
      icon: Gauge,
      accent: unstable ? 'danger' : metrics.rho >= 0.85 ? 'warn' : 'teal',
    },
    {
      id: 'pwait',
      symbol: 'P(wait)',
      label: 'Wait Prob.',
      numeric: isStable ? metrics.pWait * 100 : null,
      decimals: 1,
      fallback: unstable ? 'N/A' : '—',
      unit: unstable ? 'unstable' : '%',
      sub: isStable ? `Empty P₀ ${formatNum(metrics.p0 * 100, 1)}%` : unstable ? 'Requires ρ < 1' : '—',
      icon: Percent,
      accent: unstable ? 'danger' : 'lavender',
    },
    {
      id: 'lq',
      symbol: 'Lq',
      label: 'Avg Queue',
      numeric: isStable ? metrics.lq : null,
      decimals: 2,
      fallback: unstable ? '∞' : '—',
      unit: unstable ? 'unbounded' : 'pax',
      sub: isStable ? 'Waiting in line' : unstable ? 'Unbounded' : '—',
      icon: Users,
      accent: unstable ? 'danger' : 'aurora',
    },
    {
      id: 'wq',
      symbol: 'Wq',
      label: 'Avg Wait',
      numeric: isStable ? (wqUseSec ? metrics.wq * 60 : metrics.wq) : null,
      decimals: wqUseSec ? 2 : 3,
      fallback: unstable ? '∞' : '—',
      unit: unstable ? 'unbounded' : isStable ? (wqUseSec ? 'sec' : 'min') : 'min',
      sub: isStable ? `≈ ${formatNum(metrics.wq * 60, 1)} s` : unstable ? 'No finite limit' : '—',
      icon: Clock,
      accent: unstable ? 'danger' : 'teal',
    },
    {
      id: 'l',
      symbol: 'L',
      label: 'In System',
      numeric: isStable ? metrics.l : null,
      decimals: 2,
      fallback: unstable ? '∞' : '—',
      unit: unstable ? 'unbounded' : 'pax',
      sub: isStable ? `Lq + ${formatNum(metrics.trafficOffered, 2)}` : unstable ? 'Unbounded' : '—',
      icon: Layers,
      accent: unstable ? 'danger' : 'aurora',
    },
    {
      id: 'w',
      symbol: 'W',
      label: 'Total Time',
      numeric: isStable ? (wUseSec ? metrics.w * 60 : metrics.w) : null,
      decimals: wUseSec ? 2 : 3,
      fallback: unstable ? '∞' : '—',
      unit: unstable ? 'unbounded' : isStable ? (wUseSec ? 'sec' : 'min') : 'min',
      sub: isStable ? `≈ ${formatNum(metrics.w * 60, 1)} s` : unstable ? 'No finite limit' : '—',
      icon: Timer,
      accent: unstable ? 'danger' : 'lavender',
    },
  ];

  return (
    <section
      className={`exec-kpi-strip exec-kpi-strip--${tone} ${highlighted ? 'guided-highlight' : ''}`}
      aria-label="Executive live M/M/c KPI strip"
    >
      {kpis.map(({ id, symbol, label, numeric, decimals, fallback, unit, sub, icon: Icon, accent }, idx) => (
        <article
          key={id}
          className={`exec-kpi exec-kpi--${accent}`}
          style={{ animationDelay: `${idx * 45}ms` }}
        >
          <div className="exec-kpi__head">
            <span className="exec-kpi__label">
              <Icon size={12} aria-hidden="true" />
              <span>{label}</span>
            </span>
            <span className="exec-kpi__sym">{symbol}</span>
          </div>
          <div className="exec-kpi__val-row">
            <span className="exec-kpi__val">
              <AnimatedMetricValue
                value={numeric}
                decimals={decimals}
                fallback={fallback}
              />
            </span>
            <span className="exec-kpi__unit">{unit}</span>
          </div>
          <span className="exec-kpi__sub">{sub}</span>
        </article>
      ))}
    </section>
  );
}
