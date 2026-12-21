import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function WebGLFallback({ reason, onRetry }) {
  return (
    <div className="webgl-fallback" role="alert">
      <div className="webgl-fallback__card">
        <AlertTriangle size={22} className="webgl-fallback__icon" aria-hidden="true" />
        <h3>3D Viewport Unavailable</h3>
        <p>
          {reason ||
            'WebGL graphics acceleration could not be initialized on this device or browser.'}
        </p>
        <p className="webgl-fallback__hint">
          All M/M/c mathematical calculations, analytics, scenario comparison, and
          timeline controls remain fully functional.
        </p>
        {onRetry && (
          <button type="button" className="tool-toggle tool-toggle--active" onClick={onRetry}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Retry WebGL</span>
          </button>
        )}
      </div>
    </div>
  );
}
