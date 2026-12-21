import { useState } from 'react';
import {
  Grid3X3,
  Tag,
  Users,
  Compass,
  RotateCcw,
  Camera,
} from 'lucide-react';
import StationCanvas from './station3d/StationCanvas';
import { CAMERA_PRESETS, getSimulatedCrowdTargets } from './station3d/sceneConstants';
import './StationViewport.css';

export default function StationViewport({
  serviceChannels,
  simStatus,
  systemStatus,
  mmcResult,
  deferCanvas = false,
  expanded = false,
  highlighted = false,
}) {
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showPassengers, setShowPassengers] = useState(true);
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [resetToken, setResetToken] = useState(0);

  const isPaused = simStatus === 'paused';
  const isRunning = simStatus === 'running';
  const isUnstable = systemStatus === 'UNSTABLE';
  const isInvalid = systemStatus === 'INVALID INPUT';
  const numericChannels = Math.min(8, Math.max(1, Math.round(Number(serviceChannels) || 4)));

  const crowd = getSimulatedCrowdTargets(mmcResult);
  const densityLabel = isUnstable
    ? 'Congested (Unbounded)'
    : isInvalid
      ? 'Standby'
      : crowd.congested
        ? 'High Density'
        : mmcResult?.metrics?.rho >= 0.65
          ? 'Moderate Density'
          : 'Light Density';

  const handleResetCamera = () => {
    setCameraPreset('overview');
    setResetToken((prev) => prev + 1);
  };

  return (
    <section
      className={`lab-panel station-viewport ${
        expanded ? 'station-viewport--expanded' : ''
      } ${highlighted ? 'guided-highlight' : ''}`}
      aria-label="Interactive 3D virtual metro station"
    >
      <div className="viewport-header">
        <div className="viewport-title-group">
          <div className="panel-title-wrap">
            <Compass size={15} className="panel-icon" aria-hidden="true" />
            <h2 className="panel-title">VIRTUAL METRO STATION</h2>
          </div>
          <span
            className={`simulated-badge ${
              isUnstable
                ? 'simulated-badge--danger'
                : isInvalid
                  ? 'simulated-badge--warn'
                  : ''
            }`}
          >
            <span
              className={`simulated-dot ${isPaused ? 'simulated-dot--paused' : ''} ${
                isUnstable ? 'simulated-dot--danger' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isUnstable ? 'OVERLOADED · SIMULATED' : 'SIMULATED'}</span>
          </span>
        </div>

        <div className="viewport-toolbar">
          <button
            type="button"
            className={`tool-toggle ${showGrid ? 'tool-toggle--active' : ''}`}
            onClick={() => setShowGrid((prev) => !prev)}
            aria-pressed={showGrid}
            title="Toggle floor reference grid"
          >
            <Grid3X3 size={13} aria-hidden="true" />
            <span>Grid</span>
          </button>

          <button
            type="button"
            className={`tool-toggle ${showLabels ? 'tool-toggle--active' : ''}`}
            onClick={() => setShowLabels((prev) => !prev)}
            aria-pressed={showLabels}
            title="Toggle 3D station signage"
          >
            <Tag size={13} aria-hidden="true" />
            <span>Labels</span>
          </button>

          <button
            type="button"
            className={`tool-toggle ${showPassengers ? 'tool-toggle--active' : ''}`}
            onClick={() => setShowPassengers((prev) => !prev)}
            aria-pressed={showPassengers}
            title="Show or hide simulated passengers"
          >
            <Users size={13} aria-hidden="true" />
            <span>Passengers</span>
          </button>

          <button
            type="button"
            className="tool-toggle"
            onClick={handleResetCamera}
            title="Reset camera to default overview angle"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Camera angle preset selector */}
      <div className="camera-strip" role="group" aria-label="Camera angle presets">
        <span className="camera-strip__label">
          <Camera size={12} aria-hidden="true" />
          <span>VIEW</span>
        </span>
        {Object.values(CAMERA_PRESETS).map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`cam-btn ${cameraPreset === preset.id ? 'cam-btn--active' : ''}`}
            onClick={() => setCameraPreset(preset.id)}
          >
            {preset.label}
          </button>
        ))}
        <span className="camera-hint">Drag to orbit · Scroll to zoom</span>
      </div>

      <div
        className={`schematic-frame canvas-3d-frame ${
          isRunning ? 'schematic-frame--running' : ''
        } ${isPaused ? 'schematic-frame--paused' : ''} ${
          isUnstable ? 'schematic-frame--danger' : ''
        }`}
      >
        {deferCanvas ? (
          <div className="webgl-fallback" aria-hidden="true">
            <span className="legend-status">INITIALISING 3D VIEWPORT…</span>
          </div>
        ) : (
          <StationCanvas
            serviceChannels={serviceChannels}
            mmcResult={mmcResult}
            isPaused={isPaused}
            isUnstable={isUnstable}
            showGrid={showGrid}
            showLabels={showLabels}
            showPassengers={showPassengers}
            cameraPreset={cameraPreset}
            resetToken={resetToken}
          />
        )}

        <div className="canvas-overlay-badge" aria-hidden="true">
          <span>3D DIGITAL TWIN · SIMULATED ACTIVITY</span>
        </div>
      </div>

      <div className="schematic-legend">
        <div className="legend-items">
          <span className="legend-item">
            <span className="legend-dot legend-dot--ice" aria-hidden="true" />
            Simulated inflow &amp; concourse flow
          </span>
          <span className="legend-item">
            <span className="legend-dot" aria-hidden="true" />
            Queue density ({densityLabel})
          </span>
          <span className="legend-item">
            <span className="legend-box" aria-hidden="true" />
            Ticketing &amp; security gates
          </span>
        </div>
        <span className="legend-status">
          VISUAL DENSITY REFLECTS M/M/c LOAD · NOT REAL PASSENGER COUNTS
        </span>
      </div>

      <div className="zone-summary-strip" aria-label="Station zone summary">
        <div className="zone-chip">
          <span className="zone-chip__label">ENTRANCE</span>
          <span className="zone-chip__val">South Portal (3 Lanes)</span>
        </div>
        <div className="zone-chip">
          <span className="zone-chip__label">COUNTERS</span>
          <span className="zone-chip__val">
            {Number(serviceChannels) || 4} Configured
            {(Number(serviceChannels) || 4) > 8 ? ` (${numericChannels} shown)` : ''}
          </span>
        </div>
        <div className="zone-chip">
          <span className="zone-chip__label">TRAINS</span>
          <span className="zone-chip__val">2 Lines · 4-Coach</span>
        </div>
        <div className="zone-chip">
          <span className="zone-chip__label">ENGINE</span>
          <span className="zone-chip__val">Three.js · R3F</span>
        </div>
      </div>
    </section>
  );
}
