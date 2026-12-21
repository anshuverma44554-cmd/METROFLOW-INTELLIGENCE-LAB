import { Play, Pause, RotateCcw, Activity } from 'lucide-react';
import './TimelineBar.css';

const STATUS_LABELS = {
  ready: 'READY · AWAITING PREVIEW',
  running: 'RUNNING · VISUAL PREVIEW',
  paused: 'PAUSED · VISUAL PREVIEW',
  complete: 'COMPLETE · PREVIEW ENDED',
};

function formatTime(minutesValue) {
  const totalSeconds = Math.max(0, Math.round(minutesValue * 60));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TimelineBar({
  progress,
  durationMinutes,
  simStatus,
  onTogglePlay,
  onReset,
  onSeek,
}) {
  const isPlaying = simStatus === 'running';
  const elapsedMinutes = (progress / 100) * durationMinutes;
  const tickCount = 6;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const pct = (i / tickCount) * 100;
    const mins = (i / tickCount) * durationMinutes;
    return { pct, label: `${Math.round(mins)}m` };
  });

  const handleTrackClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const clamped = Math.min(100, Math.max(0, ratio * 100));
    onSeek(clamped);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      onSeek(Math.min(100, progress + 5));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onSeek(Math.max(0, progress - 5));
    }
  };

  return (
    <section
      className="lab-panel timeline-panel"
      aria-label="Simulation timeline controls"
    >
      <div className="timeline-controls">
        <button
          type="button"
          className={`timeline-btn timeline-btn--primary ${
            isPlaying ? 'timeline-btn--active' : ''
          }`}
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause simulation preview' : 'Play simulation preview'}
        >
          {isPlaying ? (
            <Pause size={15} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={15} fill="currentColor" aria-hidden="true" />
          )}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          className="timeline-btn"
          onClick={onReset}
          aria-label="Reset simulation timeline"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="timeline-track-area">
        <div className="timeline-meta">
          <span className="timeline-clock">
            {formatTime(elapsedMinutes)}
            <span className="timeline-clock__total">
              {' '}
              / {formatTime(durationMinutes)}
            </span>
          </span>
          <span className="timeline-pct">{Math.round(progress)}%</span>
        </div>

        <div
          className="timeline-scrubber"
          role="slider"
          tabIndex={0}
          aria-label="Simulation timeline progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          onClick={handleTrackClick}
          onKeyDown={handleKeyDown}
        >
          <div className="timeline-rail">
            <div
              className="timeline-fill"
              style={{ width: `${progress}%` }}
            />
            <div
              className="timeline-thumb"
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>

        <div className="timeline-ticks" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick.pct} className="timeline-tick">
              {tick.label}
            </span>
          ))}
        </div>
      </div>

      <div className={`timeline-status timeline-status--${simStatus}`}>
        <Activity size={14} aria-hidden="true" />
        <div className="timeline-status__text">
          <span className="timeline-status__label">STATUS</span>
          <span className="timeline-status__value">
            {STATUS_LABELS[simStatus] ?? STATUS_LABELS.ready}
          </span>
        </div>
      </div>
    </section>
  );
}
