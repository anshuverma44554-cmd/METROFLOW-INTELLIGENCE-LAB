import { useMemo } from 'react';
import { Layers, ArrowRight } from 'lucide-react';
import {
  SYSTEM_STATUS,
  calculateMMC,
  formatDuration,
  formatNum,
} from '../engine/mmcQueue';
import './ChannelMatrix.css';

export default function ChannelMatrix({ controls, onSelectChannels }) {
  const baseC = Number(controls.serviceChannels);
  const validC = Number.isInteger(baseC) && baseC >= 1;

  const rows = useMemo(() => {
    if (!validC) return [];
    const offsets = [
      { delta: -1, tag: 'c − 1' },
      { delta: 0, tag: 'Current' },
      { delta: 1, tag: 'c + 1' },
      { delta: 2, tag: 'c + 2' },
    ];

    return offsets.map(({ delta, tag }) => {
      const candidateC = baseC + delta;
      if (candidateC < 1) {
        return {
          key: tag,
          tag,
          channels: candidateC,
          isCurrent: false,
          result: {
            status: SYSTEM_STATUS.INVALID,
            isValid: false,
            isStable: false,
            metrics: { rho: null, utilisationPercent: null, pWait: null, wq: null, lq: null },
          },
        };
      }
      return {
        key: tag,
        tag,
        channels: candidateC,
        isCurrent: delta === 0,
        result: calculateMMC({
          arrivalRate: controls.arrivalRate,
          serviceRate: controls.serviceRate,
          serviceChannels: candidateC,
        }),
      };
    });
  }, [controls.arrivalRate, controls.serviceRate, baseC, validC]);

  return (
    <section
      className="lab-panel channel-matrix-panel"
      aria-label="Live channel optimizer"
    >
      <div className="panel-header">
        <div className="panel-title-wrap">
          <Layers size={15} className="panel-icon" aria-hidden="true" />
          <h2 className="panel-title">LIVE CHANNEL OPTIMIZER</h2>
        </div>
        <span className="matrix-meta">c−1 · c · c+1 · c+2</span>
      </div>

      <p className="panel-caption">
        Every row is calculated live via the M/M/c engine. Click any valid row to apply that channel count.
      </p>

      {!validC ? (
        <div className="insights-invalid">
          Enter a valid integer channel count (<code>c ≥ 1</code>) to evaluate neighbouring channel configurations.
        </div>
      ) : (
        <div className="opt-table-wrap">
          <table className="opt-table">
            <thead>
              <tr>
                <th>Config</th>
                <th>Channels</th>
                <th>Status</th>
                <th>Utilisation (ρ)</th>
                <th>P(wait)</th>
                <th>Avg Wait (Wq)</th>
                <th>Queue (Lq)</th>
                <th aria-label="Apply channel count" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, tag, channels, isCurrent, result }) => {
                const tone =
                  result.status === SYSTEM_STATUS.STABLE
                    ? 'stable'
                    : result.status === SYSTEM_STATUS.UNSTABLE
                      ? 'unstable'
                      : 'invalid';
                const canApply = channels >= 1 && !isCurrent;

                return (
                  <tr
                    key={key}
                    className={`${isCurrent ? 'opt-row--current' : ''} ${
                      canApply ? 'opt-row--clickable' : ''
                    }`}
                    onClick={() => canApply && onSelectChannels(channels)}
                  >
                    <td className="opt-tag">
                      <span>{tag}</span>
                      {isCurrent && <span className="current-dot" aria-label="Current configuration" />}
                    </td>
                    <td className="opt-mono">
                      {channels >= 1 ? `${channels} ch` : '—'}
                    </td>
                    <td>
                      <span className={`cmp-status cmp-status--${tone}`}>
                        {result.status}
                      </span>
                    </td>
                    <td className="opt-mono">
                      {result.isValid
                        ? `${formatNum(result.metrics.utilisationPercent, 1)}%`
                        : '—'}
                    </td>
                    <td className="opt-mono">
                      {result.isStable
                        ? `${formatNum(result.metrics.pWait * 100, 1)}%`
                        : result.isValid
                          ? 'N/A'
                          : '—'}
                    </td>
                    <td className="opt-mono">
                      {result.isStable
                        ? formatDuration(result.metrics.wq)
                        : result.isValid
                          ? '∞'
                          : '—'}
                    </td>
                    <td className="opt-mono">
                      {result.isStable
                        ? `${formatNum(result.metrics.lq, 2)} pax`
                        : result.isValid
                          ? '∞'
                          : '—'}
                    </td>
                    <td className="opt-action">
                      {canApply ? (
                        <button
                          type="button"
                          className="opt-apply-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectChannels(channels);
                          }}
                        >
                          <span>Use</span>
                          <ArrowRight size={11} aria-hidden="true" />
                        </button>
                      ) : isCurrent ? (
                        <span className="opt-active-lbl">Active</span>
                      ) : null}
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
