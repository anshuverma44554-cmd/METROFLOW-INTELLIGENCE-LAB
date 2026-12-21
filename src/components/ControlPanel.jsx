import {
  SlidersHorizontal,
  Play,
  RotateCcw,
  Users,
  Timer,
  Layers,
  TrainFront,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  BookmarkPlus,
  Minus,
  Plus,
} from 'lucide-react';
import { DURATION_OPTIONS } from '../data/demoData';
import { SYSTEM_STATUS, formatNum } from '../engine/mmcQueue';
import './ControlPanel.css';

export default function ControlPanel({
  controls,
  mmcResult,
  runCount,
  onControlChange,
  onRunSimulation,
  onResetDefaults,
  onSaveScenario,
  isRunning,
  highlighted = false,
}) {
  const statusTone =
    mmcResult.status === SYSTEM_STATUS.STABLE
      ? 'stable'
      : mmcResult.status === SYSTEM_STATUS.UNSTABLE
        ? 'unstable'
        : 'invalid';

  const StatusIcon =
    statusTone === 'stable'
      ? CheckCircle2
      : statusTone === 'unstable'
        ? AlertTriangle
        : XCircle;

  const numericLambda = Number(controls.arrivalRate);
  const numericMu = Number(controls.serviceRate);
  const numericC = Number(controls.serviceChannels);

  const sliderLambda = Number.isFinite(numericLambda)
    ? Math.min(120, Math.max(1, numericLambda))
    : 1;
  const sliderMu = Number.isFinite(numericMu)
    ? Math.min(60, Math.max(1, numericMu))
    : 1;

  const adjustChannels = (delta) => {
    const base = Number.isFinite(numericC) && numericC >= 1 ? Math.round(numericC) : 1;
    const next = Math.min(24, Math.max(1, base + delta));
    onControlChange('serviceChannels', next);
  };

  return (
    <aside
      className={`lab-panel control-panel ${highlighted ? 'guided-highlight' : ''}`}
      aria-label="Parameter workbench"
    >
      <div className="panel-header">
        <div className="panel-title-wrap">
          <SlidersHorizontal size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">PARAMETER WORKBENCH</h2>
        </div>
        <button
          type="button"
          className="icon-reset-btn"
          onClick={onResetDefaults}
          title="Restore default parameter values"
          aria-label="Restore default parameter values"
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>Defaults</span>
        </button>
      </div>

      <p className="panel-caption">
        Drag sliders or enter exact values. All M/M/c outputs and 3D queues update live.
      </p>

      <div className="control-fields">
        {/* Arrival Rate λ — synchronized slider + numeric input */}
        <div className="field-group">
          <label className="field-label" htmlFor="input-arrivalRate">
            <span className="field-label__left">
              <Users size={13} className="field-icon" aria-hidden="true" />
              <span>Arrival Rate</span>
              <span className="field-symbol">(λ)</span>
            </span>
            <span className="field-unit">pax/min</span>
          </label>
          <div className="slider-input-row">
            <input
              type="range"
              className="lab-slider"
              min={1}
              max={120}
              step={1}
              value={sliderLambda}
              aria-label="Passenger arrival rate slider"
              onChange={(e) => onControlChange('arrivalRate', Number(e.target.value))}
            />
            <input
              id="input-arrivalRate"
              type="number"
              className="lab-input lab-input--compact"
              min={0.1}
              step="any"
              value={controls.arrivalRate}
              onChange={(e) => onControlChange('arrivalRate', e.target.value)}
            />
          </div>
          <span className="field-hint">Poisson inflow rate (&gt; 0)</span>
        </div>

        {/* Service Rate μ — synchronized slider + numeric input */}
        <div className="field-group">
          <label className="field-label" htmlFor="input-serviceRate">
            <span className="field-label__left">
              <Timer size={13} className="field-icon" aria-hidden="true" />
              <span>Service Rate</span>
              <span className="field-symbol">(μ)</span>
            </span>
            <span className="field-unit">pax/min</span>
          </label>
          <div className="slider-input-row">
            <input
              type="range"
              className="lab-slider"
              min={1}
              max={60}
              step={0.5}
              value={sliderMu}
              aria-label="Service rate slider"
              onChange={(e) => onControlChange('serviceRate', Number(e.target.value))}
            />
            <input
              id="input-serviceRate"
              type="number"
              className="lab-input lab-input--compact"
              min={0.1}
              step="any"
              value={controls.serviceRate}
              onChange={(e) => onControlChange('serviceRate', e.target.value)}
            />
          </div>
          <span className="field-hint">Exponential rate per channel (&gt; 0)</span>
        </div>

        {/* Service Channels c — intuitive stepper + numeric input */}
        <div className="field-group">
          <label className="field-label" htmlFor="input-serviceChannels">
            <span className="field-label__left">
              <Layers size={13} className="field-icon" aria-hidden="true" />
              <span>Service Channels</span>
              <span className="field-symbol">(c)</span>
            </span>
            <span className="field-unit">servers</span>
          </label>
          <div className="channel-stepper">
            <button
              type="button"
              className="stepper-btn"
              onClick={() => adjustChannels(-1)}
              disabled={Number.isFinite(numericC) && numericC <= 1}
              aria-label="Decrease service channels"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <input
              id="input-serviceChannels"
              type="number"
              className="lab-input lab-input--center"
              min={1}
              step={1}
              value={controls.serviceChannels}
              onChange={(e) => onControlChange('serviceChannels', e.target.value)}
            />
            <button
              type="button"
              className="stepper-btn"
              onClick={() => adjustChannels(1)}
              aria-label="Increase service channels"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
          <span className="field-hint">Parallel identical counters / gates (integer ≥ 1)</span>
        </div>

        {/* Simulation Preview Duration */}
        <div className="field-group">
          <label className="field-label" htmlFor="select-duration">
            <span className="field-label__left">
              <Clock size={13} className="field-icon" aria-hidden="true" />
              <span>Timeline Window</span>
            </span>
            <span className="field-unit">preview</span>
          </label>
          <select
            id="select-duration"
            className="lab-select"
            value={controls.durationMinutes}
            onChange={(e) =>
              onControlChange('durationMinutes', Number(e.target.value))
            }
          >
            {DURATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} preview window
              </option>
            ))}
          </select>
        </div>

        {/* Separated Platform Constraint section */}
        <div className="platform-constraint-box">
          <div className="platform-constraint-box__head">
            <TrainFront size={12} aria-hidden="true" />
            <span>PLATFORM CONSTRAINT (NON-M/M/c)</span>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="input-trainCapacity">
              <span className="field-label__left">
                <span>Train Capacity</span>
                <span className="field-symbol">(K)</span>
              </span>
              <span className="field-unit">pax/train</span>
            </label>
            <input
              id="input-trainCapacity"
              type="number"
              className="lab-input lab-input--muted"
              min={50}
              step={50}
              value={controls.trainCapacity}
              onChange={(e) => onControlChange('trainCapacity', e.target.value)}
            />
            <span className="field-hint">
              Tracked separately — excluded from M/M/c steady-state formulas.
            </span>
          </div>
        </div>
      </div>

      <div className={`engine-status-box engine-status-box--${statusTone}`} role="status" aria-live="polite">
        <StatusIcon size={15} className="engine-status-box__icon" aria-hidden="true" />
        <div className="engine-status-box__content">
          <div className="engine-status-box__title">
            <span>{mmcResult.status}</span>
            {mmcResult.isValid && (
              <span className="engine-status-box__rho">
                ρ = {formatNum(mmcResult.metrics.rho, 3)}
              </span>
            )}
          </div>
          <p className="engine-status-box__detail">
            {statusTone === 'stable' &&
              `Capacity ${formatNum(mmcResult.metrics.totalCapacity, 1)} pax/min exceeds inflow.`}
            {statusTone === 'unstable' &&
              `Needs at least ${mmcResult.metrics.minStableChannels} channels at μ = ${formatNum(mmcResult.inputs.serviceRate, 2)}/min.`}
            {statusTone === 'invalid' && mmcResult.errors[0]}
          </p>
        </div>
      </div>

      <div className="control-actions">
        <button
          type="button"
          className="run-button"
          onClick={onRunSimulation}
        >
          <Play size={15} fill="currentColor" aria-hidden="true" />
          <span>{isRunning ? 'RE-RUN SIMULATION' : 'RUN SIMULATION'}</span>
        </button>

        <div className="control-subactions">
          <button
            type="button"
            className="save-scenario-btn"
            onClick={onSaveScenario}
            disabled={!mmcResult.isValid}
            title="Save current parameters as baseline Scenario A for comparison"
          >
            <BookmarkPlus size={13} aria-hidden="true" />
            <span>Save Baseline (A)</span>
          </button>
          <span className="run-counter">
            {runCount > 0 ? `Run #${runCount}` : 'Live sync'}
          </span>
        </div>
      </div>
    </aside>
  );
}
