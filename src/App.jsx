import { useEffect, useMemo, useState } from 'react';
import { Camera } from 'lucide-react';
import TopNav from './components/TopNav';
import ControlPanel from './components/ControlPanel';
import StationViewport from './components/StationViewport';
import ExecutiveKPIStrip from './components/ExecutiveKPIStrip';
import OperationsRail from './components/OperationsRail';
import ChannelMatrix from './components/ChannelMatrix';
import ExperimentLog from './components/ExperimentLog';
import GuidedDemo from './components/GuidedDemo';
import ScenarioComparison from './components/ScenarioComparison';
import MathInsights from './components/MathInsights';
import TimelineBar from './components/TimelineBar';
import AnalyticsView from './components/AnalyticsView';
import AboutView from './components/AboutView';
import Footer from './components/Footer';
import CinematicIntro from './components/intro/CinematicIntro';
import { DEFAULT_CONTROLS, GUIDED_DEMO_STEPS } from './data/demoData';
import { SYSTEM_STATUS, calculateMMC } from './engine/mmcQueue';
import './App.css';

const MAX_EXPERIMENT_HISTORY = 12;

function getTimeLabel() {
  const now = new Date();
  return now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [controls, setControls] = useState(DEFAULT_CONTROLS);
  const [simStatus, setSimStatus] = useState('ready'); // ready | running | paused | complete
  const [progress, setProgress] = useState(0);
  const [runCount, setRunCount] = useState(0);
  const [experimentHistory, setExperimentHistory] = useState([]);
  const [scenarioA, setScenarioA] = useState(null);
  const [scenarioB, setScenarioB] = useState(null);
  const [showIntro, setShowIntro] = useState(true);
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const [guidedDemoActive, setGuidedDemoActive] = useState(false);
  const [guidedStep, setGuidedStep] = useState(0);

  const handleIntroComplete = () => {
    setShowIntro(false);
    setActiveTab('dashboard');
  };

  const handleReplayIntro = () => {
    setGuidedDemoActive(false);
    setActiveTab('dashboard');
    setIntroReplayKey((prev) => prev + 1);
    setShowIntro(true);
  };

  // Live M/M/c calculation shared across Dashboard, Simulation, Analytics, and 3D station
  const mmcResult = useMemo(
    () =>
      calculateMMC({
        arrivalRate: controls.arrivalRate,
        serviceRate: controls.serviceRate,
        serviceChannels: controls.serviceChannels,
      }),
    [controls.arrivalRate, controls.serviceRate, controls.serviceChannels],
  );

  useEffect(() => {
    if (simStatus !== 'running') return undefined;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + 1.25;
        if (next >= 100) {
          setSimStatus('complete');
          return 100;
        }
        return next;
      });
    }, 200);

    return () => window.clearInterval(timer);
  }, [simStatus]);

  const recordExperiment = (nextRunNumber, snapshotControls, snapshotResult) => {
    const entry = {
      runNumber: nextRunNumber,
      timestamp: getTimeLabel(),
      controls: { ...snapshotControls },
      result: snapshotResult,
    };
    setExperimentHistory((prev) => [entry, ...prev].slice(0, MAX_EXPERIMENT_HISTORY));
  };

  const handleControlChange = (key, value) => {
    setControls((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetDefaults = () => {
    setControls(DEFAULT_CONTROLS);
  };

  const handleApplyPreset = (preset) => {
    setControls((prev) => ({
      ...prev,
      ...preset.params,
    }));
  };

  const handleRunSimulation = () => {
    const nextRun = runCount + 1;
    setRunCount(nextRun);
    if (mmcResult.isValid) {
      recordExperiment(nextRun, controls, mmcResult);
    }
    setProgress(0);
    setSimStatus('running');
  };

  const handleSnapshotRun = () => {
    if (!mmcResult.isValid) return;
    const nextRun = runCount + 1;
    setRunCount(nextRun);
    recordExperiment(nextRun, controls, mmcResult);
  };

  const handleRestoreExperiment = (entry) => {
    if (!entry?.controls) return;
    setControls(entry.controls);
  };

  const handleClearExperiments = () => {
    setExperimentHistory([]);
  };

  const handleSaveScenarioA = () => {
    if (!mmcResult.isValid) return;
    setScenarioA({
      name: `Scenario A (c=${mmcResult.inputs.serviceChannels})`,
      controls: { ...controls },
      result: mmcResult,
    });
  };

  const handleRunCompareB = () => {
    if (!mmcResult.isValid) return;
    const nextRun = runCount + 1;
    setRunCount(nextRun);
    recordExperiment(nextRun, controls, mmcResult);
    setScenarioB({
      name: `Scenario B (c=${mmcResult.inputs.serviceChannels})`,
      controls: { ...controls },
      result: mmcResult,
    });
  };

  const handleLoadScenario = (scenario) => {
    if (!scenario?.controls) return;
    setControls(scenario.controls);
  };

  const handleClearScenarios = () => {
    setScenarioA(null);
    setScenarioB(null);
  };

  const handleStartGuidedDemo = () => {
    setActiveTab('dashboard');
    setGuidedStep(0);
    setGuidedDemoActive(true);
  };

  const handleTogglePlay = () => {
    if (simStatus === 'running') {
      setSimStatus('paused');
    } else if (simStatus === 'complete') {
      setProgress(0);
      setSimStatus('running');
    } else {
      setSimStatus('running');
    }
  };

  const handleResetTimeline = () => {
    setProgress(0);
    setSimStatus('ready');
  };

  const handleSeek = (nextProgress) => {
    setProgress(nextProgress);
    if (nextProgress >= 100) {
      setSimStatus('complete');
    } else if (simStatus === 'complete') {
      setSimStatus('paused');
    }
  };

  const guidedTarget = guidedDemoActive ? GUIDED_DEMO_STEPS[guidedStep]?.target : null;
  const labStatusTone =
    mmcResult.status === SYSTEM_STATUS.STABLE
      ? 'ready'
      : mmcResult.status === SYSTEM_STATUS.UNSTABLE
        ? 'danger'
        : 'warn';

  return (
    <div className="app-shell">
      {showIntro && (
        <CinematicIntro
          key={introReplayKey}
          serviceChannels={controls.serviceChannels}
          onComplete={handleIntroComplete}
        />
      )}

      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        simStatus={simStatus}
        systemStatus={mmcResult.status}
      />

      <main className="app-main">
        {/* ================= PART A: DASHBOARD — METRO OPERATIONS CENTRE ================= */}
        {activeTab === 'dashboard' && (
          <div className="dashboard-workspace">
            <div className="dashboard-intro">
              <div className="intro-left">
                <span className="hero-eyebrow">EXPLORE · SIMULATE · OPTIMISE</span>
                <h1 className="workspace-heading">
                  METROFLOW Operations Centre
                </h1>
                <p className="workspace-tagline">
                  Architectural 3D digital twin coupled with a live M/M/c Erlang-C queueing model.
                </p>
              </div>
              <div className="intro-right">
                <span className="phase-pill">INTELLIGENCE EDITION</span>
                <span className="model-pill">M/M/c ENGINE ACTIVE</span>
              </div>
            </div>

            <ExecutiveKPIStrip
              mmcResult={mmcResult}
              highlighted={guidedTarget === 'analytics'}
            />

            <div className="ops-center-grid">
              <StationViewport
                serviceChannels={controls.serviceChannels}
                simStatus={simStatus}
                systemStatus={mmcResult.status}
                mmcResult={mmcResult}
                deferCanvas={showIntro}
                highlighted={guidedTarget === 'viewport'}
              />

              <OperationsRail
                controls={controls}
                mmcResult={mmcResult}
                onSelectPreset={handleApplyPreset}
                onStartGuidedDemo={handleStartGuidedDemo}
                onOpenLab={() => setActiveTab('simulation')}
                highlighted={guidedTarget === 'controls'}
              />
            </div>

            <TimelineBar
              progress={progress}
              durationMinutes={controls.durationMinutes}
              simStatus={simStatus}
              onTogglePlay={handleTogglePlay}
              onReset={handleResetTimeline}
              onSeek={handleSeek}
            />
          </div>
        )}

        {/* ================= PART B: SIMULATION — MATHEMATICAL EXPERIMENTATION LAB ================= */}
        {activeTab === 'simulation' && (
          <div className="lab-workspace">
            <div className="lab-header-bar">
              <div className="intro-left">
                <h1 className="workspace-heading">
                  M/M/c QUEUEING LABORATORY
                </h1>
                <p className="workspace-tagline">
                  Precision parameter workbench · Channel optimizer · Formula research bench
                </p>
              </div>

              <div className="lab-header-actions">
                <span className={`ops-status-tag ops-status-tag--${labStatusTone}`}>
                  {mmcResult.status}
                </span>
                <span className="model-pill">
                  {runCount > 0 ? `Runs: ${runCount}` : 'Runs: 0'}
                </span>
                <button
                  type="button"
                  className="snapshot-btn"
                  onClick={handleSnapshotRun}
                  disabled={!mmcResult.isValid}
                  title="Record current parameters and live M/M/c outputs into Experiment History"
                >
                  <Camera size={13} aria-hidden="true" />
                  <span>Snapshot Run</span>
                </button>
              </div>
            </div>

            <div className="lab-workbench-grid">
              <ControlPanel
                controls={controls}
                mmcResult={mmcResult}
                runCount={runCount}
                onControlChange={handleControlChange}
                onRunSimulation={handleRunSimulation}
                onResetDefaults={handleResetDefaults}
                onSaveScenario={handleSaveScenarioA}
                isRunning={simStatus === 'running'}
                highlighted={guidedTarget === 'controls'}
              />

              <div className="lab-right-stack">
                <StationViewport
                  serviceChannels={controls.serviceChannels}
                  simStatus={simStatus}
                  systemStatus={mmcResult.status}
                  mmcResult={mmcResult}
                  deferCanvas={showIntro}
                  highlighted={guidedTarget === 'viewport'}
                  expanded
                />

                <ChannelMatrix
                  controls={controls}
                  onSelectChannels={(nextC) =>
                    handleControlChange('serviceChannels', nextC)
                  }
                />
              </div>
            </div>

            <TimelineBar
              progress={progress}
              durationMinutes={controls.durationMinutes}
              simStatus={simStatus}
              onTogglePlay={handleTogglePlay}
              onReset={handleResetTimeline}
              onSeek={handleSeek}
            />

            <ExperimentLog
              entries={experimentHistory}
              maxEntries={MAX_EXPERIMENT_HISTORY}
              onRestore={handleRestoreExperiment}
              onClear={handleClearExperiments}
            />

            <ScenarioComparison
              scenarioA={scenarioA}
              scenarioB={scenarioB}
              currentValid={mmcResult.isValid}
              onSaveA={handleSaveScenarioA}
              onRunCompareB={handleRunCompareB}
              onLoadScenario={handleLoadScenario}
              onClear={handleClearScenarios}
            />

            <MathInsights mmcResult={mmcResult} defaultExpanded />
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsView mmcResult={mmcResult} />}

        {activeTab === 'about' && <AboutView onReplayIntro={handleReplayIntro} />}
      </main>

      <Footer />

      {guidedDemoActive && !showIntro && (
        <GuidedDemo
          stepIndex={guidedStep}
          mmcResult={mmcResult}
          onPrev={() => setGuidedStep((prev) => Math.max(0, prev - 1))}
          onNext={() =>
            setGuidedStep((prev) => Math.min(GUIDED_DEMO_STEPS.length - 1, prev + 1))
          }
          onExit={() => setGuidedDemoActive(false)}
          onApplyPreset={handleApplyPreset}
          onOpenAnalytics={() => {
            setActiveTab('analytics');
            setGuidedDemoActive(false);
          }}
        />
      )}
    </div>
  );
}
