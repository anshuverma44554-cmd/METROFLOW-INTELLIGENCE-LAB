/* Shared dimensions, obsidian/electric-blue palette, and camera presets
 * for the METROFLOW INTELLIGENCE LAB 3D underground metro station.
 */

export const PALETTE = {
  obsidian: '#080b10',
  obsidianFloor: '#0e1d24',
  slateDeck: '#142a33',
  wallDark: '#0b181f',
  silver: '#c2cccf',
  silverDark: '#47575e',
  iceWhite: '#f2f5f4',
  electricBlue: '#00c9b7',
  electricCyan: '#65e7f2',
  trackBed: '#060a0e',
  railSteel: '#9aa8b0',
  readyEmerald: '#00c9b7',
  warnAmber: '#f0b86c',
  dangerCoral: '#f07178',
  royalBlue: '#102b35',
  champagne: '#65e7f2',
  lavender: '#a99bff',
  burntOrange: '#f07178',
};

export const STATION_BOUNDS = {
  halfLengthX: 28,
  floorY: 0,
  trackBedY: -0.95,
  platformY: 0.22,
  ceilingY: 7.4,
  platform1Z: -12.4, // Northbound outer platform
  track1Z: -9.0, // Northbound rail line (moves -X -> +X)
  track2Z: -5.4, // Southbound rail line (moves +X -> -X)
  platform2Z: -2.0, // Southbound central platform
  concourseZ: 2.2, // Central concourse
  securityZ: 5.5, // Security & check-in fare gates
  counterZ: 8.6, // Ticketing & service counters
  queueZ: 11.4, // Waiting / queue zone
  entranceZ: 14.8, // Station entrance apron
};

export const CAMERA_PRESETS = {
  overview: {
    id: 'overview',
    label: 'Overview',
    position: [24, 18.5, 25],
    target: [0, 0.8, -0.5],
  },
  entrance: {
    id: 'entrance',
    label: 'Concourse',
    position: [-2.5, 4.6, 13.8],
    target: [0, 1.4, -2.5],
  },
  platform: {
    id: 'platform',
    label: 'Platform',
    position: [21, 3.8, -1.0],
    target: [-4, 1.2, -7.2],
  },
  topdown: {
    id: 'topdown',
    label: 'Top-Down',
    position: [0, 36, 4.5],
    target: [0, 0, 0.5],
  },
};

export const MAX_PASSENGER_INSTANCES = 140;

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

/**
 * Generates an X position array for service counters matching c (capped at 8 visually).
 */
export function getCounterPositions(serviceChannels) {
  const count = Math.min(8, Math.max(1, Math.round(Number(serviceChannels) || 4)));
  const spacing = count <= 4 ? 3.8 : count <= 6 ? 3.1 : 2.6;
  const startX = -((count - 1) * spacing) / 2;
  return Array.from({ length: count }, (_, idx) => ({
    id: `C-${String(idx + 1).padStart(2, '0')}`,
    x: startX + idx * spacing,
    z: STATION_BOUNDS.counterZ,
  }));
}

/**
 * Computes visual simulated passenger count from live M/M/c result
 * without fabricating or claiming real-world passenger measurements.
 */
export function getSimulatedCrowdTargets(mmcResult) {
  if (!mmcResult || !mmcResult.isValid) {
    return {
      entranceCount: 6,
      queueCount: 0,
      platformCount: 8,
      flowSpeedFactor: 0.35,
      congested: false,
    };
  }

  if (!mmcResult.isStable) {
    return {
      entranceCount: 22,
      queueCount: 72, // Visually congested cap representing unbounded queue
      platformCount: 30,
      flowSpeedFactor: 0.65,
      congested: true,
    };
  }

  const rho = mmcResult.metrics.rho; // 0..1
  const lq = mmcResult.metrics.lq; // 0..∞

  // Log-scaled mapping keeps small queues legible and high queues visually distinct
  const queueNorm = Math.min(1, Math.log1p(lq) / Math.log1p(25));
  const queueCount = Math.max(4, Math.round(6 + queueNorm * 58));
  const entranceCount = Math.max(6, Math.round(8 + rho * 16));
  const platformCount = Math.max(8, Math.round(10 + rho * 20));
  const flowSpeedFactor = 0.55 + rho * 0.75;

  return {
    entranceCount,
    queueCount,
    platformCount,
    flowSpeedFactor,
    congested: rho >= 0.85,
  };
}
