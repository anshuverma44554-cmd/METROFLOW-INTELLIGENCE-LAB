import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  SlidersHorizontal,
  BarChart3,
  Info,
  Wifi,
  WifiOff,
  CheckCircle2,
  X,
} from 'lucide-react';
import { SYSTEM_STATUS } from '../engine/mmcQueue';
import './TopNav.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'simulation', label: 'Simulation', icon: SlidersHorizontal },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'about', label: 'About', icon: Info },
];

function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="8"
        fill="#102B35"
        stroke="rgba(101, 231, 242, 0.48)"
        strokeWidth="1.25"
      />
      <path
        d="M8.5 27.5V12.5L15 21.5L20 14L25 21.5L31.5 12.5V27.5"
        stroke="#00C9B7"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="8.5"
        y1="31.5"
        x2="31.5"
        y2="31.5"
        stroke="#A99BFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="15" cy="21.5" r="1.6" fill="#F2F5F4" />
      <circle cx="25" cy="21.5" r="1.6" fill="#F2F5F4" />
    </svg>
  );
}

export default function TopNav({
  activeTab,
  onTabChange,
  simStatus,
  systemStatus,
}) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [popoverOpen, setPopoverOpen] = useState(false);
  const connRef = useRef(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return undefined;

    const handleClickOutside = (event) => {
      if (connRef.current && !connRef.current.contains(event.target)) {
        setPopoverOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setPopoverOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [popoverOpen]);

  let tone = 'ready';
  let label = 'STABLE';

  if (systemStatus === SYSTEM_STATUS.UNSTABLE) {
    tone = 'danger';
    label = 'UNSTABLE';
  } else if (systemStatus === SYSTEM_STATUS.INVALID) {
    tone = 'paused';
    label = 'INVALID INPUT';
  } else if (simStatus === 'running') {
    tone = 'running';
    label = 'STABLE · RUNNING';
  }

  return (
    <header className="top-nav">
      <div className="top-nav__inner">
        <button
          type="button"
          className="brand-button"
          onClick={() => onTabChange('dashboard')}
          aria-label="Go to METROFLOW INTELLIGENCE LAB dashboard"
        >
          <BrandMark />
          <div className="brand-text">
            <span className="brand-name">METROFLOW</span>
            <span className="brand-subtitle">INTELLIGENCE LAB</span>
          </div>
        </button>

        <nav className="primary-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label: navLabel, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item--active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTabChange(id)}
              >
                <Icon size={15} strokeWidth={1.8} />
                <span>{navLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="status-group">
          <div
            className={`status-pill status-pill--${tone}`}
            role="status"
            aria-live="polite"
            title={`M/M/c engine status: ${systemStatus}`}
          >
            <span className="status-dot" aria-hidden="true" />
            <span>{label}</span>
          </div>

          <div className="connection-wrap" ref={connRef}>
            <button
              type="button"
              className={`offline-pill ${
                isOnline ? 'offline-pill--online' : 'offline-pill--offline'
              }`}
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-expanded={popoverOpen}
              aria-controls="connection-status-popover"
              aria-label={
                isOnline
                  ? 'Connection status: Connected. Click for details.'
                  : 'Connection status: Offline Mode. Click for details.'
              }
            >
              {isOnline ? (
                <Wifi size={13} strokeWidth={2} aria-hidden="true" />
              ) : (
                <WifiOff size={13} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{isOnline ? 'CONNECTED' : 'OFFLINE MODE'}</span>
            </button>

            {popoverOpen && (
              <div
                id="connection-status-popover"
                className={`conn-popover ${
                  isOnline ? 'conn-popover--online' : 'conn-popover--offline'
                }`}
                role="dialog"
                aria-label="Connection status details"
              >
                <div className="conn-popover__header">
                  <div className="conn-popover__title-wrap">
                    {isOnline ? (
                      <Wifi size={14} className="conn-popover__icon" aria-hidden="true" />
                    ) : (
                      <WifiOff size={14} className="conn-popover__icon" aria-hidden="true" />
                    )}
                    <span className="conn-popover__title">
                      {isOnline ? 'CONNECTED' : 'OFFLINE MODE ACTIVE'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="conn-popover__close"
                    onClick={() => setPopoverOpen(false)}
                    aria-label="Close connection status details"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>

                {isOnline ? (
                  <ul className="conn-popover__list">
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Network connectivity detected.</span>
                    </li>
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>MetroFlow runs locally with zero external API or CDN dependencies.</span>
                    </li>
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>3D station, simulation, and M/M/c analytics continue working even if disconnected.</span>
                    </li>
                  </ul>
                ) : (
                  <ul className="conn-popover__list">
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>MetroFlow is running locally.</span>
                    </li>
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>3D station visualization is available.</span>
                    </li>
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Passenger flow simulation is available.</span>
                    </li>
                    <li>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Mathematical analytics and theoretical M/M/c calculations remain fully functional offline.</span>
                    </li>
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
