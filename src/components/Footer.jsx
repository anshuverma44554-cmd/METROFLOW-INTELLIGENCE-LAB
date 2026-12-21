import './Footer.css';

export default function Footer() {
  return (
    <footer className="lab-footer">
      <div className="lab-footer__inner">
        <div className="lab-footer__brand">
          <span className="lab-footer__title">METROFLOW INTELLIGENCE LAB</span>
          <span className="lab-footer__sep" aria-hidden="true">
            |
          </span>
          <span className="lab-footer__tagline">
            A Mathematical Approach to Smarter Passenger Flow.
          </span>
        </div>

        <div className="lab-footer__meta">
          <span>Explore. Simulate. Optimise.</span>
          <span className="lab-footer__dot" aria-hidden="true">
            •
          </span>
          <span>Intelligence Edition · Offline</span>
        </div>
      </div>
    </footer>
  );
}
