import { Compass, Sigma, Box, ShieldCheck, Layers, Film, Play } from 'lucide-react';
import './AboutView.css';

const ROADMAP_PHASES = [
  {
    phase: 'PHASE 1',
    title: 'Laboratory UI Foundation',
    status: 'COMPLETE',
    tone: 'ready',
    description:
      'Modular React + Vite workspace establishing navigation, simulation parameter controls, a 2D virtual metro station schematic, analytics panels, and timeline preview controls.',
    icon: Layers,
  },
  {
    phase: 'PHASE 2',
    title: 'Mathematical Queueing Engine',
    status: 'COMPLETE',
    tone: 'ready',
    description:
      'Numerically safeguarded M/M/c multi-server queueing solver evaluating λ, μ, c, ρ, P₀, Erlang C P(wait), Wq, Lq, and L with stability detection, what-if comparison, and unit tests.',
    icon: Sigma,
  },
  {
    phase: 'PHASE 3',
    title: 'Interactive 3D Station Twin',
    status: 'COMPLETE',
    tone: 'ready',
    description:
      'Three.js and React Three Fiber underground station with animated 4-coach metro trains, instanced M/M/c-linked passenger flow, orbit camera presets, backlit signage, and WebGL fallback.',
    icon: Box,
  },
  {
    phase: 'PHASE 4',
    title: 'Cinematic Arrival Introduction',
    status: 'COMPLETE',
    tone: 'ready',
    description:
      'Five-scene opening sequence reusing the live 3D station and train assets with headlight reveal, smooth arrival, electric-blue route-line brand reveal, optional ambient audio, and instant skip.',
    icon: Film,
  },
  {
    phase: 'PHASE 5',
    title: 'Hackathon Demo Experience',
    status: 'COMPLETE',
    tone: 'ready',
    description:
      'Optional 5-step Guided Demo Mode, four live M/M/c scenario presets (Normal to Overloaded), full six-KPI analytics (including W), and verified offline reliability.',
    icon: Compass,
  },
  {
    phase: 'PHASE 6',
    title: 'Distinct Operations & Lab Views',
    status: 'ACTIVE',
    tone: 'ready',
    description:
      'Separated Metro Operations Centre (executive KPI strip, wide 3D twin, live theoretical advisory) from the M/M/c Queueing Laboratory (sliders, Channel Optimizer, Experiment History, expanded formulas).',
    icon: Layers,
  },
];

const NOTATION = [
  { symbol: 'λ', name: 'Arrival Rate', desc: 'Average passengers entering the concourse per minute.' },
  { symbol: 'μ', name: 'Service Rate', desc: 'Passengers processed per minute by a single channel.' },
  { symbol: 'c', name: 'Service Channels', desc: 'Number of active ticket counters or entry gates.' },
  { symbol: 'ρ', name: 'System Utilisation', desc: 'Traffic intensity ratio computed live by the M/M/c engine (λ / (c·μ)).' },
];

export default function AboutView({ onReplayIntro }) {
  return (
    <div className="subview-container about-view">
      <section className="lab-panel about-hero">
        <div className="about-hero__eyebrow">
          <Compass size={14} aria-hidden="true" />
          <span>TRANSPORTATION RESEARCH & SIMULATION LABORATORY</span>
        </div>
        <h1 className="about-hero__title">METROFLOW INTELLIGENCE LAB</h1>
        <p className="about-hero__tagline">Explore. Simulate. Optimise.</p>
        <p className="about-hero__desc">
          An interactive mathematical metro passenger-flow simulation platform
          designed to help students, analysts, and transit planners explore
          hypothetical congestion scenarios and study how arrival rates, service
          capacity, and channel allocation shape station queues and waiting
          times.
        </p>

        <div className="about-meta-row">
          <span className="about-meta-chip">
            <ShieldCheck size={13} aria-hidden="true" />
            100% Client-Side · Offline Ready
          </span>
          <span className="about-meta-chip">React + Vite · Vanilla CSS</span>
          <span className="about-meta-chip">Zero External APIs</span>
          {onReplayIntro && (
            <button
              type="button"
              className="replay-intro-btn"
              onClick={onReplayIntro}
            >
              <Play size={13} fill="currentColor" aria-hidden="true" />
              <span>REPLAY EXPERIENCE</span>
            </button>
          )}
        </div>
      </section>

      <section className="roadmap-grid" aria-label="Development roadmap">
        {ROADMAP_PHASES.map(({ phase, title, status, tone, description, icon: Icon }) => (
          <article className="lab-panel roadmap-card" key={phase}>
            <div className="roadmap-card__top">
              <span className="roadmap-phase">{phase}</span>
              <span className={`roadmap-status roadmap-status--${tone}`}>
                {status}
              </span>
            </div>
            <div className="roadmap-title-row">
              <Icon size={16} className="panel-icon" aria-hidden="true" />
              <h3>{title}</h3>
            </div>
            <p className="roadmap-desc">{description}</p>
          </article>
        ))}
      </section>

      <section className="lab-panel notation-panel">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <Sigma size={15} className="panel-icon" aria-hidden="true" />
            <h2 className="panel-title">QUEUEING NOTATION REFERENCE (ACTIVE M/M/c)</h2>
          </div>
        </div>
        <div className="notation-grid">
          {NOTATION.map((item) => (
            <div className="notation-cell" key={item.symbol}>
              <span className="notation-symbol">{item.symbol}</span>
              <div>
                <h4 className="notation-name">{item.name}</h4>
                <p className="notation-desc">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
