import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Zap,
  Lightbulb,
  Sparkles,
  FlaskConical,
  ArrowRight,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/demoData';
import {
  SYSTEM_STATUS,
  calculateMMC,
  formatDuration,
  formatNum,
} from '../engine/mmcQueue';
import './OperationsRail.css';

function computeAdvisory(mmcResult) {
  if (!mmcResult.isValid) {
    return {
      tone: 'warn',
      headline: 'Awaiting valid parameters',
      body: 'Open the Simulation Lab to enter positive λ, μ values and an integer channel count c ≥ 1.',
    };
  }

  const { arrivalRate, serviceRate, serviceChannels } = mmcResult.inputs;

  if (!mmcResult.isStable) {
    const minC = mmcResult.metrics.minStableChannels;
    const recovered = calculateMMC({
      arrivalRate,
      serviceRate,
      serviceChannels: minC,
    });
    const extra = minC - serviceChannels;
    return {
      tone: 'danger',
      headline: `System overloaded by +${formatNum(mmcResult.metrics.excessArrivalRate, 1)} pax/min`,
      body: recovered.isStable
        ? `Adding ${extra} channel${extra > 1 ? 's' : ''} (c = ${minC}) restores theoretical stability at ${formatNum(recovered.metrics.utilisationPercent, 1)}% utilisation (Wq ≈ ${formatDuration(recovered.metrics.wq)}).`
        : `At least ${minC} channels are required at μ = ${formatNum(serviceRate, 1)} pax/min to restore stability.`,
    };
  }

  const next = calculateMMC({
    arrivalRate,
    serviceRate,
    serviceChannels: serviceChannels + 1,
  });

  if (mmcResult.metrics.rho >= 0.8) {
    const waitDrop = next.isStable ? mmcResult.metrics.wq - next.metrics.wq : 0;
    return {
      tone: 'warn',
      headline: 'High utilisation band (≥ 80%)',
      body: next.isStable
        ? `Adding 1 channel (c = ${serviceChannels + 1}) reduces theoretical utilisation to ${formatNum(next.metrics.utilisationPercent, 1)}% and lowers Wq by ${formatDuration(waitDrop)}.`
        : 'Small arrival surges can rapidly lengthen steady-state queues.',
    };
  }

  if (mmcResult.metrics.rho < 0.45 && serviceChannels > 1) {
    const prev = calculateMMC({
      arrivalRate,
      serviceRate,
      serviceChannels: serviceChannels - 1,
    });
    if (prev.isStable) {
      return {
        tone: 'ready',
        headline: 'Spare service capacity available',
        body: `Even with ${serviceChannels - 1} channel${serviceChannels - 1 > 1 ? 's' : ''}, utilisation stays stable at ${formatNum(prev.metrics.utilisationPercent, 1)}% (Wq ≈ ${formatDuration(prev.metrics.wq)}).`,
      };
    }
  }

  return {
    tone: 'ready',
    headline: 'Balanced operating regime',
    body: `Total capacity (${formatNum(mmcResult.metrics.totalCapacity, 1)} pax/min) comfortably serves inflow (${formatNum(arrivalRate, 1)} pax/min) with ρ = ${formatNum(mmcResult.metrics.utilisationPercent, 1)}%.`,
  };
}

export default function OperationsRail({
  controls,
  mmcResult,
  onSelectPreset,
  onStartGuidedDemo,
  onOpenLab,
  highlighted = false,
}) {
  const advisory = useMemo(() => computeAdvisory(mmcResult), [mmcResult]);

  const statusTone =
    mmcResult.status === SYSTEM_STATUS.STABLE
      ? 'ready'
      : mmcResult.status === SYSTEM_STATUS.UNSTABLE
        ? 'danger'
        : 'warn';

  const StatusIcon =
    statusTone === 'ready'
      ? CheckCircle2
      : statusTone === 'danger'
        ? AlertTriangle
        : XCircle;

  const isActivePreset = (preset) =>
    Number(controls.arrivalRate) === preset.params.arrivalRate &&
    Number(controls.serviceRate) === preset.params.serviceRate &&
    Number(controls.serviceChannels) === preset.params.serviceChannels;

  return (
    <aside
      className={`lab-panel ops-rail ${highlighted ? 'guided-highlight' : ''}`}
      aria-label="Operations control rail"
    >
      <div className="panel-header">
        <div className="panel-title-wrap">
          <Activity size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">OPERATIONS RAIL</h2>
        </div>
        <span className={`ops-status-tag ops-status-tag--${statusTone}`}>
          <StatusIcon size={11} aria-hidden="true" />
          <span>{mmcResult.status}</span>
        </span>
      </div>

      {/* Active parameters compact summary */}
      <div className="ops-params-strip">
        <div className="ops-param">
          <span>λ</span>
          <strong>{mmcResult.isValid ? formatNum(mmcResult.inputs.arrivalRate, 1) : '—'}</strong>
        </div>
        <div className="ops-param">
          <span>μ</span>
          <strong>{mmcResult.isValid ? formatNum(mmcResult.inputs.serviceRate, 1) : '—'}</strong>
        </div>
        <div className="ops-param">
          <span>c</span>
          <strong>{mmcResult.isValid ? mmcResult.inputs.serviceChannels : '—'}</strong>
        </div>
        <div className="ops-param">
          <span>K</span>
          <strong>{controls.trainCapacity || '—'}</strong>
        </div>
      </div>

      {/* 4 compact vertical Scenario Presets */}
      <div className="ops-section">
        <div className="ops-section__label">
          <Zap size={12} aria-hidden="true" />
          <span>SCENARIO PRESETS</span>
        </div>
        <div className="ops-preset-list" role="group" aria-label="Traffic scenario presets">
          {SCENARIO_PRESETS.map((preset) => {
            const active = isActivePreset(preset);
            return (
              <button
                key={preset.id}
                type="button"
                className={`ops-preset-btn ops-preset-btn--${preset.tone} ${
                  active ? 'ops-preset-btn--active' : ''
                }`}
                aria-pressed={active}
                onClick={() => onSelectPreset(preset)}
              >
                <span className={`preset-dot preset-dot--${preset.tone}`} aria-hidden="true" />
                <span className="ops-preset-copy">
                  <span className="ops-preset-name">{preset.label}</span>
                  <span className="ops-preset-sub">{preset.shortDesc}</span>
                </span>
                <span className="ops-preset-lambda">λ={preset.params.arrivalRate}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live M/M/c Operational Advisory */}
      <div className={`ops-advisory ops-advisory--${advisory.tone}`} role="status">
        <div className="ops-advisory__top">
          <Lightbulb size={13} aria-hidden="true" />
          <span>THEORETICAL SIMULATION INSIGHT</span>
        </div>
        <p className="ops-advisory__head">{advisory.headline}</p>
        <p className="ops-advisory__body">{advisory.body}</p>
        <span className="ops-advisory__disclaimer">
          Calculated from M/M/c model — not live operational guidance.
        </span>
      </div>

      {/* Primary Dashboard Actions */}
      <div className="ops-actions">
        <button
          type="button"
          className="ops-btn ops-btn--primary"
          onClick={onStartGuidedDemo}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>START GUIDED DEMO</span>
        </button>

        <button
          type="button"
          className="ops-btn ops-btn--lab"
          onClick={onOpenLab}
        >
          <FlaskConical size={14} aria-hidden="true" />
          <span>OPEN SIMULATION LAB</span>
          <ArrowRight size={14} className="ops-btn__arrow" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
