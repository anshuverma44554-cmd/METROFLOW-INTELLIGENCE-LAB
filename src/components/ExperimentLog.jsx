import { History, RotateCcw, Trash2 } from 'lucide-react';
import { SYSTEM_STATUS, formatDuration, formatNum } from '../engine/mmcQueue';
import './ExperimentLog.css';

export default function ExperimentLog({
  entries,
  maxEntries = 12,
  onRestore,
  onClear,
}) {
  return (
    <section
      className="lab-panel exp-log-panel"
      aria-label="Experiment history log"
    >
      <div className="panel-header">
        <div className="panel-title-wrap">
          <History size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">EXPERIMENT HISTORY</h2>
          <span className="exp-count">
            {entries.length} / {maxEntries}
          </span>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            className="icon-reset-btn"
            onClick={onClear}
            title="Clear experiment history"
          >
            <Trash2 size={12} aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="exp-empty">
          Click <strong>RUN SIMULATION</strong> or <strong>Snapshot Run</strong>{' '}
          to record experiments here. Up to {maxEntries} runs are kept for
          instant one-click restoration.
        </div>
      ) : (
        <div className="opt-table-wrap">
          <table className="opt-table">
            <thead>
              <tr>
                <th>Run</th>
                <th>λ</th>
                <th>μ</th>
                <th>c</th>
                <th>ρ</th>
                <th>Lq</th>
                <th>Wq</th>
                <th>Status</th>
                <th aria-label="Restore run" />
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const { result } = entry;
                const tone =
                  result.status === SYSTEM_STATUS.STABLE
                    ? 'stable'
                    : result.status === SYSTEM_STATUS.UNSTABLE
                      ? 'unstable'
                      : 'invalid';

                return (
                  <tr key={entry.runNumber}>
                    <td className="opt-mono exp-run-id">
                      #{entry.runNumber}
                      <span className="exp-time">{entry.timestamp}</span>
                    </td>
                    <td className="opt-mono">{formatNum(result.inputs.arrivalRate, 1)}</td>
                    <td className="opt-mono">{formatNum(result.inputs.serviceRate, 1)}</td>
                    <td className="opt-mono">{result.inputs.serviceChannels}</td>
                    <td className="opt-mono">
                      {result.isValid
                        ? `${formatNum(result.metrics.utilisationPercent, 1)}%`
                        : '—'}
                    </td>
                    <td className="opt-mono">
                      {result.isStable
                        ? `${formatNum(result.metrics.lq, 2)}`
                        : result.isValid
                          ? '∞'
                          : '—'}
                    </td>
                    <td className="opt-mono">
                      {result.isStable
                        ? formatDuration(result.metrics.wq)
                        : result.isValid
                          ? '∞'
                          : '—'}
                    </td>
                    <td>
                      <span className={`cmp-status cmp-status--${tone}`}>
                        {result.status}
                      </span>
                    </td>
                    <td className="opt-action">
                      <button
                        type="button"
                        className="opt-apply-btn"
                        onClick={() => onRestore(entry)}
                        title={`Restore Run #${entry.runNumber} parameters`}
                      >
                        <RotateCcw size={10} aria-hidden="true" />
                        <span>Restore</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
