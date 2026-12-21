/*
 * Scenario configuration and preset definitions for METROFLOW INTELLIGENCE LAB.
 *
 * All analytics values are computed dynamically by src/engine/mmcQueue.js.
 * No analytics outputs are hardcoded in this file.
 */

export const DEFAULT_CONTROLS = {
  arrivalRate: 42,
  serviceRate: 14,
  serviceChannels: 4,
  trainCapacity: 600,
  durationMinutes: 60,
};

export const DURATION_OPTIONS = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '60 min' },
  { value: 120, label: '120 min' },
  { value: 240, label: '240 min' },
];

export const SCENARIO_PRESETS = [
  {
    id: 'normal',
    label: 'NORMAL TRAFFIC',
    shortDesc: 'Comfortable flow · light queues',
    tone: 'ready',
    params: {
      arrivalRate: 24,
      serviceRate: 14,
      serviceChannels: 4,
      trainCapacity: 600,
    },
  },
  {
    id: 'rush',
    label: 'RUSH HOUR',
    shortDesc: 'Moderate channel pressure',
    tone: 'blue',
    params: {
      arrivalRate: 42,
      serviceRate: 14,
      serviceChannels: 4,
      trainCapacity: 600,
    },
  },
  {
    id: 'peak',
    label: 'PEAK RUSH HOUR',
    shortDesc: 'High demand · heavy queues',
    tone: 'warn',
    params: {
      arrivalRate: 51,
      serviceRate: 14,
      serviceChannels: 4,
      trainCapacity: 600,
    },
  },
  {
    id: 'overloaded',
    label: 'OVERLOADED STATION',
    shortDesc: 'Demand exceeds capacity (ρ ≥ 1)',
    tone: 'danger',
    params: {
      arrivalRate: 68,
      serviceRate: 14,
      serviceChannels: 4,
      trainCapacity: 600,
    },
  },
];

export const GUIDED_DEMO_STEPS = [
  {
    id: 'arrival',
    target: 'controls',
    title: 'Step 1 · Passenger Arrival (λ)',
    subtitle: 'Incoming demand rate',
    presetId: null,
  },
  {
    id: 'capacity',
    target: 'controls',
    title: 'Step 2 · Service Capacity (μ & c)',
    subtitle: 'Counters, gates & throughput',
    presetId: null,
  },
  {
    id: 'math',
    target: 'controls',
    title: 'Step 3 · Mathematical Simulation',
    subtitle: 'M/M/c Erlang-C stability engine',
    presetId: 'overloaded',
  },
  {
    id: 'visual3d',
    target: 'viewport',
    title: 'Step 4 · 3D Visualization',
    subtitle: 'Interactive digital twin',
    presetId: 'peak',
  },
  {
    id: 'analytics',
    target: 'analytics',
    title: 'Step 5 · Live Analytics',
    subtitle: 'All six queueing KPIs & charts',
    presetId: null,
  },
];
