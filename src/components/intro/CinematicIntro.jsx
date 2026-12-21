import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';
import StationArchitecture from './../station3d/StationArchitecture';
import StationEquipment from './../station3d/StationEquipment';
import StationLabels from './../station3d/StationLabels';
import MetroTrain from './../station3d/MetroTrain';
import { STATION_BOUNDS, isWebGLAvailable } from './../station3d/sceneConstants';
import { IntroAmbientAudio } from './ambientAudio';
import './CinematicIntro.css';

const TOTAL_DURATION = 11.2;

const CHAPTERS = [
  { id: 'dark', label: '01 DARK', start: 0, end: 1.8 },
  { id: 'headlights', label: '02 HEADLIGHTS', start: 1.8, end: 3.9 },
  { id: 'arrival', label: '03 ARRIVAL', start: 3.9, end: 7.4 },
  { id: 'brand', label: '04 BRAND', start: 7.4, end: 10.0 },
  { id: 'transition', label: '05 LAB', start: 10.0, end: TOTAL_DURATION },
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function BrandEmblem() {
  return (
    <svg className="intro-brand-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="12"
        fill="rgba(16, 43, 53, 0.88)"
        stroke="rgba(101, 231, 242, 0.5)"
        strokeWidth="1.5"
      />
      <path
        d="M14 44V20L24 34L32 22L40 34L50 20V44"
        stroke="#00C9B7"
        strokeWidth="3.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="14"
        y1="50"
        x2="50"
        y2="50"
        stroke="#A99BFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="34" r="2.6" fill="#F2F5F4" />
      <circle cx="40" cy="34" r="2.6" fill="#F2F5F4" />
    </svg>
  );
}

function CinematicScene({
  serviceChannels,
  audioRef,
  onProgress,
  onComplete,
}) {
  const { camera } = useThree();
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const lastUiTickRef = useRef(0);

  const trainXRef = useRef(-46);
  const ambientRef = useRef(null);
  const keyLightRef = useRef(null);
  const hemiLightRef = useRef(null);
  const poolLightRef = useRef(null);
  const rimLightRef = useRef(null);
  const fogRef = useRef(null);

  const camPos = useRef(new THREE.Vector3());
  const camLook = useRef(new THREE.Vector3());

  const [beamState, setBeamState] = useState({ opacity: 0, intensity: 1.5 });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    if (audioRef.current) {
      audioRef.current.update(t);
    }

    // --- Train Position Choreography (Front cab emerges from West Tunnel and docks at x=0) ---
    let trainX = -46;
    let lightLevel = 0.06;
    let nextBeamOpacity = 0;
    let nextHeadlight = 1.6;

    if (t < 1.8) {
      // Scene 1: Dark opening — distant tunnel calm
      const u = clamp01(t / 1.8);
      trainX = -48;
      lightLevel = 0.04 + u * 0.08;
      nextBeamOpacity = 0;
      nextHeadlight = 1.0 + u * 0.8;

      camPos.current.set(6.5 - u * 0.8, 1.35, -7.8);
      camLook.current.set(-24, 1.15, STATION_BOUNDS.track1Z);
    } else if (t < 3.9) {
      // Scene 2: Headlight reveal emerging from West Tunnel
      const u = clamp01((t - 1.8) / 2.1);
      const eased = easeInOutCubic(u);
      trainX = THREE.MathUtils.lerp(-44, -27, eased);
      lightLevel = 0.12 + u * 0.16;
      nextBeamOpacity = u * 0.22;
      nextHeadlight = 2.4 + u * 2.2;

      camPos.current.set(
        THREE.MathUtils.lerp(5.7, 10.5, eased),
        THREE.MathUtils.lerp(1.35, 1.85, eased),
        THREE.MathUtils.lerp(-7.8, -4.6, eased),
      );
      camLook.current.set(
        THREE.MathUtils.lerp(-24, -14, eased),
        1.2,
        STATION_BOUNDS.track1Z,
      );
    } else if (t < 7.4) {
      // Scene 3: Metro arrival — smooth deceleration stopping naturally at Platform 1 (x = 0)
      const u = clamp01((t - 3.9) / 3.5);
      const eased = easeOutCubic(u);
      trainX = THREE.MathUtils.lerp(-27, 0, eased);
      lightLevel = 0.28 + easeInOutCubic(u) * 0.72;
      nextBeamOpacity = (1 - u * 0.65) * 0.22;
      nextHeadlight = 4.4 - u * 1.4;

      camPos.current.set(
        THREE.MathUtils.lerp(10.5, 19.5, easeInOutCubic(u)),
        THREE.MathUtils.lerp(1.85, 5.4, easeInOutCubic(u)),
        THREE.MathUtils.lerp(-4.6, 4.2, easeInOutCubic(u)),
      );
      camLook.current.set(
        THREE.MathUtils.lerp(-14, 0, easeInOutCubic(u)),
        1.15,
        THREE.MathUtils.lerp(STATION_BOUNDS.track1Z, -6.2, easeInOutCubic(u)),
      );
    } else {
      // Scene 4 & 5: Train docked cleanly at Platform 1; camera lifts into heroic overview
      const u = clamp01((t - 7.4) / 2.6);
      const eased = easeInOutCubic(u);
      trainX = 0;
      lightLevel = 1.0;
      nextBeamOpacity = Math.max(0, (1 - u * 1.4) * 0.08);
      nextHeadlight = 2.8 - u * 0.5;

      camPos.current.set(
        THREE.MathUtils.lerp(19.5, 24, eased),
        THREE.MathUtils.lerp(5.4, 18.5, eased),
        THREE.MathUtils.lerp(4.2, 25, eased),
      );
      camLook.current.set(
        0,
        THREE.MathUtils.lerp(1.15, 0.8, eased),
        THREE.MathUtils.lerp(-6.2, -0.5, eased),
      );
    }

    trainXRef.current = trainX;
    camera.position.copy(camPos.current);
    camera.lookAt(camLook.current);

    // Animate lighting rig smoothly
    if (ambientRef.current) ambientRef.current.intensity = 0.05 + lightLevel * 0.39;
    if (hemiLightRef.current) hemiLightRef.current.intensity = 0.04 + lightLevel * 0.54;
    if (keyLightRef.current) keyLightRef.current.intensity = 0.08 + lightLevel * 1.28;
    if (poolLightRef.current) poolLightRef.current.intensity = 2 + lightLevel * 18;
    if (rimLightRef.current) rimLightRef.current.intensity = 4 + lightLevel * 12;
    if (fogRef.current) {
      fogRef.current.near = THREE.MathUtils.lerp(14, 38, lightLevel);
      fogRef.current.far = THREE.MathUtils.lerp(44, 96, lightLevel);
    }

    // Throttle React state updates cleanly (~15Hz)
    if (t - lastUiTickRef.current >= 0.065 || t >= TOTAL_DURATION) {
      lastUiTickRef.current = t;
      setBeamState({ opacity: nextBeamOpacity, intensity: nextHeadlight });
      onProgress(Math.min(TOTAL_DURATION, t));
    }

    if (t >= TOTAL_DURATION && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  });

  return (
    <>
      <color attach="background" args={['#060a0e']} />
      <fog ref={fogRef} attach="fog" args={['#060a0e', 14, 46]} />

      <ambientLight ref={ambientRef} intensity={0.07} color="#cfe9e8" />
      <hemisphereLight ref={hemiLightRef} args={['#9eeef0', '#0b1d24', 0.08]} />
      <directionalLight
        ref={keyLightRef}
        position={[20, 30, 22]}
        intensity={0.12}
        color="#f2f5f4"
      />
      <directionalLight position={[-22, 12, -16]} intensity={0.44} color="#65e7f2" />

      <pointLight
        ref={poolLightRef}
        position={[0, 5.0, STATION_BOUNDS.concourseZ]}
        intensity={4}
        distance={28}
        decay={2}
        color="#00c9b7"
      />
      <pointLight
        ref={rimLightRef}
        position={[-16, 3.4, STATION_BOUNDS.track1Z + 1.5]}
        intensity={6}
        distance={24}
        decay={2}
        color="#65e7f2"
      />

      {/* Reused Phase 3 underground station architecture & signage */}
      <StationArchitecture showGrid={false} />
      <StationEquipment serviceChannels={serviceChannels} isUnstable={false} />
      <StationLabels visible serviceChannels={serviceChannels} isUnstable={false} />

      {/* Reused Phase 3 modern 4-coach metro train driven by intro timeline */}
      <MetroTrain
        z={STATION_BOUNDS.track1Z}
        direction={1}
        externalXRef={trainXRef}
        initialX={-48}
        showBeamCones
        beamOpacity={beamState.opacity}
        headlightIntensity={beamState.intensity}
      />
    </>
  );
}

export default function CinematicIntro({ serviceChannels = 4, onComplete }) {
  const [elapsed, setElapsed] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [webglOk] = useState(() => isWebGLAvailable());
  const [reducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const audioRef = useRef(null);
  const finishedRef = useRef(false);
  const exitTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerExitRef = useRef(null);

  const triggerExit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    if (audioRef.current) {
      audioRef.current.setEnabled(false, { playCue: false });
    }
    exitTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 520);
  };

  useEffect(() => {
    triggerExitRef.current = triggerExit;
  });

  useEffect(() => {
    mountedRef.current = true;
    audioRef.current = new IntroAmbientAudio();
    return () => {
      mountedRef.current = false;
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.dispose();
        audioRef.current = null;
      }
    };
  }, []);

  // Escape key immediately skips intro
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        triggerExitRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Fallback timer for reduced-motion or non-WebGL mode
  useEffect(() => {
    if (!reducedMotion && webglOk) return undefined;
    const duration = reducedMotion ? 2600 : 4800;
    const start = performance.now();
    const timer = window.setInterval(() => {
      const sec = ((performance.now() - start) / duration) * TOTAL_DURATION;
      const clamped = Math.min(TOTAL_DURATION, sec);
      setElapsed(clamped);
      if (audioRef.current) {
        audioRef.current.update(clamped);
      }
      if (sec >= TOTAL_DURATION) {
        window.clearInterval(timer);
        triggerExitRef.current?.();
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [reducedMotion, webglOk]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (audioRef.current) {
      audioRef.current.setEnabled(next).then((ok) => {
        if (!mountedRef.current) return;
        if (next && !ok) {
          setSoundOn(false);
        }
      });
    } else if (next) {
      setSoundOn(false);
    }
  };

  const showBrandReveal = reducedMotion || !webglOk || elapsed >= 7.35;
  const showSceneFade = elapsed >= 10.0;
  const progressPct = Math.min(100, (elapsed / TOTAL_DURATION) * 100);

  let activeChapter = CHAPTERS[0];
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (elapsed >= CHAPTERS[i].start) activeChapter = CHAPTERS[i];
  }

  return (
    <div
      className={`cinematic-intro ${exiting || showSceneFade ? 'cinematic-intro--exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="METROFLOW Intelligence Lab arrival introduction"
    >
      {/* Background 3D Scene (reusing Phase 3 assets) */}
      {!reducedMotion && webglOk ? (
        <div className="intro-canvas-layer">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [6.5, 1.35, -7.8], fov: 44, near: 0.4, far: 160 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
          >
            <CinematicScene
              serviceChannels={serviceChannels}
              audioRef={audioRef}
              onProgress={setElapsed}
              onComplete={triggerExit}
            />
          </Canvas>
        </div>
      ) : (
        <div className="intro-static-backdrop" aria-hidden="true">
          <div className="intro-grid-overlay" />
        </div>
      )}

      {/* Vignette & subtle cinematic dark gradient framing */}
      <div className="intro-vignette" aria-hidden="true" />

      {/* Top Controls Bar: Sound Toggle (default OFF) + SKIP INTRO */}
      <div className="intro-topbar">
        <div className="intro-whisper">
          <span className="intro-whisper__dot" aria-hidden="true" />
          <span>
            {activeChapter.id === 'dark' && 'LINE M1 · UNDERGROUND CORRIDOR'}
            {activeChapter.id === 'headlights' && 'APPROACHING TRAIN DETECTED'}
            {activeChapter.id === 'arrival' && 'PLATFORM 1 · ARRIVAL SEQUENCE'}
            {activeChapter.id === 'brand' && 'METROFLOW INTELLIGENCE LAB'}
            {activeChapter.id === 'transition' && 'ENTERING LABORATORY WORKSPACE'}
          </span>
        </div>

        <div className="intro-controls">
          <button
            type="button"
            className={`intro-pill-btn ${soundOn ? 'intro-pill-btn--active' : ''}`}
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            title={soundOn ? 'Mute ambient sound' : 'Enable optional ambient sound'}
          >
            {soundOn ? (
              <Volume2 size={14} aria-hidden="true" />
            ) : (
              <VolumeX size={14} aria-hidden="true" />
            )}
            <span>{soundOn ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <button
            type="button"
            className="intro-skip-btn"
            onClick={triggerExit}
          >
            <span>SKIP INTRO</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scene 4: Brand Reveal Overlay */}
      <div className={`intro-brand-stage ${showBrandReveal ? 'intro-brand-stage--visible' : ''}`}>
        <div className="intro-brand-scrim" aria-hidden="true" />
        <div className="intro-brand-content">
          <BrandEmblem />
          <h1 className="intro-brand-title">METROFLOW</h1>
          <p className="intro-brand-subtitle">INTELLIGENCE LAB</p>

          {/* Animated electric-blue route line */}
          <svg
            className="intro-route-line"
            viewBox="0 0 360 22"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="route-base"
              d="M 10 11 L 120 11 L 136 5 L 224 5 L 240 11 L 350 11"
              stroke="rgba(135, 148, 157, 0.3)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              className="route-draw"
              d="M 10 11 L 120 11 L 136 5 L 224 5 L 240 11 L 350 11"
              stroke="#00C9B7"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="10" cy="11" r="3" fill="#F2F5F4" />
            <circle cx="180" cy="5" r="3" fill="#A99BFF" />
            <circle cx="350" cy="11" r="3" fill="#65E7F2" />
          </svg>

          <p className="intro-tagline">EXPLORE. SIMULATE. OPTIMISE.</p>

          {(reducedMotion || !webglOk) && (
            <button
              type="button"
              className="intro-enter-btn"
              onClick={triggerExit}
            >
              <span>Enter Laboratory</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Subtle Bottom Progress & Chapter Bar */}
      <div className="intro-bottom">
        <div className="intro-progress-track">
          <div className="intro-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="intro-chapters" aria-hidden="true">
          {CHAPTERS.map((ch) => (
            <span
              key={ch.id}
              className={`intro-chapter ${
                activeChapter.id === ch.id ? 'intro-chapter--active' : ''
              }`}
            >
              {ch.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
