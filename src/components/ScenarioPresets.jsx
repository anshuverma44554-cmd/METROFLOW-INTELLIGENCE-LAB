import { Zap } from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/demoData';
import './ScenarioPresets.css';

export default function ScenarioPresets({ controls, onSelectPreset }) {
  const isActivePreset = (preset) =>
    Number(controls.arrivalRate) === preset.params.arrivalRate &&
    Number(controls.serviceRate) === preset.params.serviceRate &&
    Number(controls.serviceChannels) === preset.params.serviceChannels;

  return (
    <div className="presets-bar" role="group" aria-label="Traffic scenario presets">
      <div className="presets-label">
        <Zap size={13} className="panel-icon" aria-hidden="true" />
        <span>SCENARIO PRESETS</span>
      </div>

      <div className="presets-grid">
        {SCENARIO_PRESETS.map((preset) => {
          const active = isActivePreset(preset);
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-btn preset-btn--${preset.tone} ${
                active ? 'preset-btn--active' : ''
              }`}
              aria-pressed={active}
              onClick={() => onSelectPreset(preset)}
            >
              <span className="preset-btn__top">
                <span className={`preset-dot preset-dot--${preset.tone}`} aria-hidden="true" />
                <span className="preset-name">{preset.label}</span>
                <span className="preset-params">
                  λ={preset.params.arrivalRate}
                </span>
              </span>
              <span className="preset-desc">{preset.shortDesc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
