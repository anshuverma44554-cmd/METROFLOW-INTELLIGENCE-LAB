# METROFLOW INTELLIGENCE LAB

> **Explore. Simulate. Optimise.**
>
> An interactive, offline-capable mathematical metro passenger-flow simulation platform powered by **M/M/c Erlang-C Queueing Theory** and a real-time **Three.js / React Three Fiber** 3D station digital twin.

- **Live Deployment:** [https://metroflow-intelligence-lab.vercel.app](https://metroflow-intelligence-lab.vercel.app)
- **Theme / Category:** *Maths in Motion* · Transportation & Applied Mathematics
- **Important Notice:** This project is an **educational and exploratory simulation prototype** driven entirely by user-provided or preset inputs. It is **not** a live Kanpur Metro monitoring system and does **not** use real-world station sensor measurements.

---

## Project Overview & Problem Statement

Urban metro stations experience sharp congestion spikes when passenger arrival demand approaches or exceeds the throughput of ticket counters, fare gates, or service channels. Queue lengths and waiting times do not grow linearly with utilisation — they escalate sharply as traffic intensity `ρ = λ / (c × μ)` approaches `100%`, turning small demand surges into severe bottlenecks.

**METROFLOW INTELLIGENCE LAB** makes that non-linear behaviour tangible. Students, analysts, and transit planners can adjust arrival rates, service capacity, and parallel channel counts, immediately see mathematically validated Erlang-C outputs alongside an interactive 3D underground metro station, and evaluate staffing trade-offs without a backend or internet connection.

---

## Maths in Motion Connection

MetroFlow translates static queueing-theory equations into a synchronized interactive experience:

1. **Formal Equilibrium Engine:** Live steady-state calculations drive every KPI, chart, advisory insight, and comparison table directly from `src/engine/mmcQueue.js` (no hardcoded analytics outputs).
2. **Spatial Motion Coupling:** Changes in calculated queue length (`Lq`), utilisation (`ρ`), and stability status dynamically update GPU-instanced passenger flow density, inflow speed, counter count display, and congestion warning lighting inside the 3D station.
3. **Stability Honesty:** When `ρ ≥ 1`, steady-state queues diverge mathematically — the engine suppresses finite waiting times (`null` internally, `∞` / `N/A` in UI) and flags the system as **`UNSTABLE`**.

---

## Mathematical Model — M/M/c Queueing Theory

Implemented in [`src/engine/mmcQueue.js`](src/engine/mmcQueue.js) with zero external dependencies.

### Inputs
| Symbol | Meaning | Units / Domain |
|---|---|---|
| `λ` | Mean passenger arrival rate | `pax/min` (`> 0`) |
| `μ` | Service rate per channel | `pax/min` (`> 0`) |
| `c` | Parallel identical service channels | positive integer (`1 ≤ c ≤ 500`) |

*(Train capacity `K` is tracked separately as a non-M/M/c platform constraint and is intentionally excluded from the M/M/c steady-state formulas.)*

### Core Equations
- **Total Service Capacity:** `C_total = c × μ`
- **Offered Traffic (Erlangs):** `a = λ / μ`
- **Traffic Intensity (Utilisation):** `ρ = λ / (c × μ)`
- **Stability Condition:** Finite steady state exists **only if `ρ < 1`** (enforced with floating-point tolerance `STABILITY_EPSILON = 1e-12`).
- **Probability of Zero Passengers (`P₀`):**

  $$P_0 = \left[ \sum_{k=0}^{c-1} \frac{a^k}{k!} + \frac{a^c}{c!\,(1 - \rho)} \right]^{-1}$$

- **Probability of Waiting — Erlang C (`P(wait)`):**

  $$P(\text{wait}) = \frac{a^c}{c!\,(1 - \rho)} \cdot P_0$$

- **Average Queue Waiting Time (`Wq`):**

  $$W_q = \frac{P(\text{wait})}{c\mu - \lambda} \quad (\text{minutes})$$

- **Expected Queue Length (`Lq`):** `Lq = λ × Wq` *(Little's Law)*
- **Expected Passengers in System (`L`):** `L = Lq + λ / μ`
- **Average Total Time in System (`W`):** `W = Wq + 1 / μ`

### Numerical Safeguards
- **Log-space Erlang-C evaluation (`logSumExp`)** prevents `c!` / `a^c` floating-point overflow for high channel counts (tested up to `c = 500`).
- **Consistent boundary checks** ensure `getMinimumStableChannels(λ, μ)` aligns strictly with `calculateMMC`'s stability threshold (preventing float division under-shoots such as `0.3 / 0.1 === 2.9999999999999996`).
- **Equal-demand guard** in `compareScenarios` prevents declaring a lower-demand scenario as the "better operational design" when arrival rates (`λ`) differ between Scenario A and Scenario B.

### Model Assumptions
- Poisson arrival process with constant mean rate `λ`.
- Exponentially distributed service times with identical mean rate `μ` across all `c` channels.
- First-come, first-served (FCFS) queue discipline with infinite waiting buffer.
- Steady-state equilibrium (long-run expected averages, not transient rush surges).

---

## Features & Architecture

### Key Features
- **Cinematic Metro Arrival Intro:** Five-scene 3D opening sequence reusing the station and 4-coach train assets with optional procedural Web Audio synthesis (OFF by default), instant `SKIP INTRO` / `Escape`, `prefers-reduced-motion` support, and `REPLAY EXPERIENCE` in About.
- **Dashboard — Metro Operations Centre:** Six live animated KPIs (`ρ`, `P(wait)`, `Lq`, `Wq`, `L`, `W`), wide interactive 3D digital twin, four one-click scenario presets (`Normal Traffic`, `Rush Hour`, `Peak Rush Hour`, `Overloaded Station`), theoretical simulation insight advisory, and 5-step Guided Demo Mode.
- **Simulation — M/M/c Queueing Laboratory:** Synchronized sliders and numeric inputs (`λ`, `μ`), channel stepper (`c`), separate non-M/M/c train capacity field (`K`), Live Channel Optimizer (`c−1`, `c`, `c+1`, `c+2`), Experiment History log (up to 12 restorable snapshots), What-If Scenario Comparison (`A` vs `B`), and expanded Mathematical Insights with substituted live equations.
- **Analytics View:** Exact SVG `Wq` vs. `ρ` sensitivity curve (`15%–92%` utilisation), Erlang-C passenger state probability bars, and system capacity summary.
- **Offline-First Design:** Zero external APIs, CDNs, remote fonts, remote images, remote 3D models, or MP3 files; interactive top-bar connection badge detects `online`/`offline` state live via `navigator.onLine`.

### Source Architecture
```text
METROFLOW-INTELLIGENCE-LAB/
├── public/
│   └── favicon.svg
├── src/
│   ├── engine/
│   │   ├── mmcQueue.js          # Pure M/M/c solver, logSumExp, formula breakdown, comparison
│   │   └── mmcQueue.test.js     # Built-in Node.js unit tests
│   ├── data/
│   │   └── demoData.js          # Default inputs, presets, guided demo steps
│   ├── hooks/
│   │   └── useAnimatedNumber.js
│   ├── styles/
│   │   └── tokens.css           # Design tokens (Obsidian / Petrol / Teal / Cyan / Lavender)
│   ├── components/
│   │   ├── TopNav.jsx           # Navigation, live stability pill, CONNECTED/OFFLINE popover
│   │   ├── ExecutiveKPIStrip.jsx
│   │   ├── OperationsRail.jsx
│   │   ├── ControlPanel.jsx
│   │   ├── StationViewport.jsx
│   │   ├── ChannelMatrix.jsx    # c-1, c, c+1, c+2 live optimizer
│   │   ├── ExperimentLog.jsx    # Bounded run history & restore
│   │   ├── ScenarioComparison.jsx
│   │   ├── MathInsights.jsx
│   │   ├── TimelineBar.jsx
│   │   ├── GuidedDemo.jsx
│   │   ├── AnalyticsView.jsx
│   │   ├── AboutView.jsx
│   │   ├── Footer.jsx
│   │   ├── intro/               # CinematicIntro.jsx & ambientAudio.js (Web Audio synth)
│   │   └── station3d/           # R3F scene, MetroTrain, PassengerFlow, proceduralTextures
│   ├── App.jsx                  # Shared state across Dashboard, Simulation, Analytics, About
│   └── main.jsx
├── START METROFLOW.bat          # Windows one-click production preview launcher (port 4173)
├── STOP METROFLOW.bat           # Stops only the launcher-started preview process
├── vercel.json                  # Vercel SPA rewrite & Vite build config
└── vite.config.js
```

---

## Technology Stack

- **UI & Build:** React `^19.3.1`, Vite `^8.4.3`, Vanilla CSS
- **3D Visualization:** Three.js `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`
- **Icons:** `lucide-react` `^1.94.0`
- **Linting & Tests:** `oxlint` `^1.97.0`, Node.js built-in test runner (`node --test`)
- **Audio & Textures:** Native Web Audio API & offscreen HTML5 Canvas procedural textures

---

## Offline Usage (Windows One-Click Launchers)

MetroFlow ships with Windows batch launchers (PowerShell 5.1 compatible) for reliable offline demonstrations:

1. Ensure dependencies are installed and a production build exists (`dist/` folder):
   ```bash
   npm install
   npm run build
   ```
2. Double-click **`START METROFLOW.bat`** in the project root.
   - Verifies the `dist/` build exists.
   - Starts the Vite production preview server locally on `http://localhost:4173/` (prevents duplicate servers).
   - Opens your default browser automatically.
   - Stores the launcher PID in `.metroflow-preview.pid` (gitignored).
3. Double-click **`STOP METROFLOW.bat`** when finished.
   - Stops **only** the preview server started by the launcher (leaves unrelated Node.js processes running) and removes `.metroflow-preview.pid`.

*(Note: While all runtime assets are bundled locally with zero network calls, the deployed Vercel HTTPS version does not register a Service Worker, so reopening a remote tab from scratch while offline still requires the local `START METROFLOW.bat` launcher.)*

---

## Development, Testing & Build

Requires Node.js `^20.19.0 || >=22.12.0` (Vite 8 requirement).

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run M/M/c mathematical unit tests
node --test src/engine/mmcQueue.test.js

# Run linter (oxlint)
npm run lint

# Build production bundle into dist/
npm run build

# Preview production bundle locally (localhost:4173)
npm run preview
```

---

## Limitations & Future Scope

### Current Limitations
- **Simulation Prototype Only:** Not connected to real transit feeds, fare-gate logs, or Kanpur Metro operations.
- **Steady-State Model:** Evaluates analytical long-run averages rather than transient rush surges; the bottom **Timeline Bar** controls visual preview playback (`Play/Pause/Reset`) rather than a time-stepping stochastic queue.
- **Train Capacity (`K`) Decoupled:** Accepted as a separate parameter for awareness, but not yet coupled to headway or platform-boarding capacity checks.
- **3D Visual Abstractions:** Service counters cap visually at `8` (configured count `c` is always used mathematically), security gates render as a fixed row of `11`, and GPU-instanced passenger flow caps at `140` agents as a monotonic visual proxy of `Lq` and `ρ`.
- **Session-Only State:** Experiment history and saved scenarios reset on page refresh (no `localStorage` persistence).
- **Single JS Chunk:** Three.js / R3F / Drei are bundled together into one production chunk without lazy splitting.

### Future Scope
- Discrete-event simulation (DES) mode with stochastic arrivals and transient queue plots over time.
- Coupled platform-boarding / train-headway capacity metric incorporating `K`.
- Tandem multi-stage queue network (Entrance → Ticketing → Security → Platform → Boarding).
- `localStorage` persistence for experiments, CSV/JSON export, and PWA Service Worker support for offline reloads.
- Calibration against open/anonymized transit ridership datasets.

---

## Deployment

Configured for Vercel via [`vercel.json`](vercel.json) (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, SPA rewrite fallback to `/index.html`). Pushing to `main` triggers automatic Vercel deployment.
