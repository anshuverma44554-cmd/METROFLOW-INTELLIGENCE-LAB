import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  BarChart3,
} from 'lucide-react';
import { GUIDED_DEMO_STEPS, SCENARIO_PRESETS } from '../data/demoData';
import { formatNum } from '../engine/mmcQueue';
import './GuidedDemo.css';

function getStepBody(id, r) {
  switch (id) {
    case 'arrival':
      return `The arrival rate λ (${r.isValid ? formatNum(r.inputs.arrivalRate, 1) : '—'} pax/min) represents how fast passengers enter the station concourse under a Poisson arrival process. Try switching Scenario Presets to see calm vs. peak demand.`;
    case 'capacity':
      return `Each channel processes μ (${r.isValid ? formatNum(r.inputs.serviceRate, 1) : '—'} pax/min), and c (${r.isValid ? r.inputs.serviceChannels : '—'}) parallel channels combine to deliver c × μ (${r.isValid ? formatNum(r.metrics.totalCapacity, 1) : '—'} pax/min) total capacity. Open the Simulation Lab for precision sliders and the Channel Optimizer.`;
    case 'math':
      return r.isStable
        ? `Traffic intensity ρ = λ / (c·μ) is ${formatNum(r.metrics.utilisationPercent, 1)}%. Because ρ < 1, the system is STABLE and converges to a valid steady state using exact log-space Erlang-C equations.`
        : r.isValid
          ? `Traffic intensity ρ is ${formatNum(r.metrics.utilisationPercent, 1)}% (≥ 100%). The system is UNSTABLE, so finite steady-state waiting times are intentionally suppressed to avoid misleading results.`
          : 'Enter positive λ and μ values and an integer c ≥ 1 so the M/M/c engine can evaluate system stability.';
    case 'visual3d':
      return 'The 3D underground station responds immediately to the live M/M/c outputs: queue lines grow with Lq, inflow speed scales with ρ, active desks match c, and overloaded states shift to warning lighting. All figures are GPU-instanced and clearly marked SIMULATED.';
    case 'analytics':
      return r.isStable
        ? `Inspect all six live metrics: ρ (${formatNum(r.metrics.utilisationPercent, 1)}%), P(wait) (${formatNum(r.metrics.pWait * 100, 1)}%), Lq (${formatNum(r.metrics.lq, 2)} pax), Wq (${formatNum(r.metrics.wq, 3)} min), L (${formatNum(r.metrics.l, 2)} pax), and W (${formatNum(r.metrics.w, 3)} min). Open the Analytics tab to inspect the sensitivity curve.`
        : 'All six KPIs stay synchronized with the M/M/c engine. Switch to a stable preset (such as Rush Hour) or add channels to compare finite steady-state curves in the Analytics tab.';
    default:
      return '';
  }
}

export default function GuidedDemo({
  stepIndex,
  mmcResult,
  onPrev,
  onNext,
  onExit,
  onApplyPreset,
  onOpenAnalytics,
}) {
  const step = GUIDED_DEMO_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GUIDED_DEMO_STEPS.length - 1;
  const presetSuggestion = step.presetId
    ? SCENARIO_PRESETS.find((p) => p.id === step.presetId)
    : null;

  return (
    <aside
      className="guided-demo-card"
      role="region"
      aria-label="Guided Demo Mode"
    >
      <div className="guided-demo__header">
        <div className="guided-demo__badge">
          <Sparkles size={12} aria-hidden="true" />
          <span>GUIDED DEMO · {stepIndex + 1} / {GUIDED_DEMO_STEPS.length}</span>
        </div>

        <button
          type="button"
          className="guided-exit-btn"
          onClick={onExit}
        >
          <X size={13} aria-hidden="true" />
          <span>Exit Demo</span>
        </button>
      </div>

      <div className="guided-demo__body">
        <h3 className="guided-demo__title">{step.title}</h3>
        <span className="guided-demo__subtitle">{step.subtitle}</span>
        <p className="guided-demo__text">{getStepBody(step.id, mmcResult)}</p>

        {presetSuggestion && (
          <button
            type="button"
            className="guided-try-btn"
            onClick={() => onApplyPreset(presetSuggestion)}
          >
            Try &ldquo;{presetSuggestion.label}&rdquo; preset (λ={presetSuggestion.params.arrivalRate})
          </button>
        )}

        {isLast && (
          <button
            type="button"
            className="guided-try-btn guided-try-btn--blue"
            onClick={onOpenAnalytics}
          >
            <BarChart3 size={13} aria-hidden="true" />
            <span>Open Live Analytics Tab</span>
          </button>
        )}
      </div>

      <div className="guided-demo__footer">
        <div className="guided-dots" aria-hidden="true">
          {GUIDED_DEMO_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`guided-dot ${idx === stepIndex ? 'guided-dot--active' : ''} ${
                idx < stepIndex ? 'guided-dot--done' : ''
              }`}
            />
          ))}
        </div>

        <div className="guided-nav">
          <button
            type="button"
            className="guided-nav-btn"
            onClick={onPrev}
            disabled={isFirst}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            className="guided-nav-btn guided-nav-btn--primary"
            onClick={isLast ? onExit : onNext}
          >
            <span>{isLast ? 'Finish Demo' : 'Next'}</span>
            {!isLast && <ChevronRight size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
