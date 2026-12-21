import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MAX_PASSENGER_INSTANCES,
  STATION_BOUNDS,
  getCounterPositions,
  getSimulatedCrowdTargets,
} from './sceneConstants';

/**
 * Lightweight GPU-instanced passenger flow visualization.
 * Uses only 2 draw calls (torso capsules + heads) for up to MAX_PASSENGER_INSTANCES agents.
 * Visual crowd density scales monotonically with M/M/c queue length (Lq) and utilisation (ρ).
 */
export default function PassengerFlow({
  visible = true,
  serviceChannels,
  mmcResult,
  isPaused = false,
}) {
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const timeRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const crowd = useMemo(() => getSimulatedCrowdTargets(mmcResult), [mmcResult]);
  const counters = useMemo(() => getCounterPositions(serviceChannels), [serviceChannels]);

  // Precompute deterministic pseudo-random agent slots (zero allocation inside useFrame)
  const agents = useMemo(() => {
    const seeded = (seed) => {
      const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

    const list = [];
    for (let i = 0; i < MAX_PASSENGER_INSTANCES; i += 1) {
      const r1 = seeded(i + 1);
      const r2 = seeded(i + 101);
      const r3 = seeded(i + 201);
      list.push({ id: i, r1, r2, r3 });
    }
    return list;
  }, []);

  useFrame((_, delta) => {
    const bodies = bodyRef.current;
    const heads = headRef.current;
    if (!bodies || !heads) return;

    if (!visible) {
      bodies.count = 0;
      heads.count = 0;
      return;
    }

    if (!isPaused) {
      timeRef.current += Math.min(delta, 0.05) * crowd.flowSpeedFactor;
    }

    const t = timeRef.current;
    const totalActive = Math.min(
      MAX_PASSENGER_INSTANCES,
      crowd.entranceCount + crowd.queueCount + crowd.platformCount,
    );

    bodies.count = totalActive;
    heads.count = totalActive;

    const cCount = counters.length;
    const queueColor = crowd.congested ? '#f07178' : '#00c9b7';
    const flowColor = '#f2f5f4';
    const platformColor = '#a99bff';

    let idx = 0;

    // 1. Entrance -> Ticketing Queue inflow stream
    for (let i = 0; i < crowd.entranceCount && idx < totalActive; i += 1) {
      const a = agents[idx];
      const u = (t * (0.14 + a.r1 * 0.08) + a.r2) % 1;
      const laneX = -8 + a.r3 * 16;
      const targetCounter = counters[i % cCount];
      const x = THREE.MathUtils.lerp(laneX, targetCounter.x, u * 0.85);
      const z = THREE.MathUtils.lerp(STATION_BOUNDS.entranceZ + 0.8, STATION_BOUNDS.queueZ + 0.9, u);
      const bob = Math.abs(Math.sin(t * 7 + a.id)) * 0.05;

      dummy.position.set(x, 0.65 + bob, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bodies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 1.38 + bob, z);
      dummy.updateMatrix();
      heads.setMatrixAt(idx, dummy.matrix);

      colorObj.set(flowColor);
      bodies.setColorAt(idx, colorObj);
      idx += 1;
    }

    // 2. Service Counter Queues (directly influenced by M/M/c Lq and stability)
    for (let i = 0; i < crowd.queueCount && idx < totalActive; i += 1) {
      const a = agents[idx];
      const laneIdx = i % cCount;
      const depthIdx = Math.floor(i / cCount);
      const counter = counters[laneIdx];

      const jitterX = (a.r1 - 0.5) * 0.34;
      const rowZ = counter.z + 1.4 + depthIdx * 0.62;
      const x = counter.x + jitterX;
      const z = Math.min(STATION_BOUNDS.entranceZ - 0.3, rowZ);
      const sway = Math.sin(t * 2.2 + a.id) * 0.04;

      dummy.position.set(x + sway, 0.65, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bodies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x + sway, 1.38, z);
      dummy.updateMatrix();
      heads.setMatrixAt(idx, dummy.matrix);

      colorObj.set(queueColor);
      bodies.setColorAt(idx, colorObj);
      idx += 1;
    }

    // 3. Concourse -> Security -> Platform movement & waiting
    for (let i = 0; i < crowd.platformCount && idx < totalActive; i += 1) {
      const a = agents[idx];
      const onPlatform2 = i % 2 === 0;
      const u = (t * (0.1 + a.r1 * 0.05) + a.r2) % 1;

      let x;
      let z;
      let yBase = 0;

      if (u < 0.58) {
        // Walking north from ticketing through security gates into central concourse
        const v = u / 0.58;
        const gateX = -9.5 + (i % 10) * 2.1;
        x = gateX + (a.r3 - 0.5) * 0.5;
        z = THREE.MathUtils.lerp(STATION_BOUNDS.counterZ - 0.9, STATION_BOUNDS.platform2Z + 0.5, v);
      } else {
        // Waiting gently along Platform 1 or Platform 2
        const v = (u - 0.58) / 0.42;
        x = THREE.MathUtils.lerp(-18, 18, (a.r3 + v * 0.12) % 1);
        z = onPlatform2
          ? STATION_BOUNDS.platform2Z - 0.45 + (a.r1 - 0.5) * 0.9
          : STATION_BOUNDS.platform1Z + 0.45 + (a.r1 - 0.5) * 0.9;
        yBase = STATION_BOUNDS.platformY;
      }

      const bob = Math.abs(Math.sin(t * 6.5 + a.id)) * (u < 0.58 ? 0.05 : 0.015);

      dummy.position.set(x, yBase + 0.65 + bob, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bodies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, yBase + 1.38 + bob, z);
      dummy.updateMatrix();
      heads.setMatrixAt(idx, dummy.matrix);

      colorObj.set(u < 0.58 ? flowColor : platformColor);
      bodies.setColorAt(idx, colorObj);
      idx += 1;
    }

    bodies.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  });

  return (
    <group name="simulated-passenger-flow">
      {/* Torso instances */}
      <instancedMesh
        ref={bodyRef}
        args={[null, null, MAX_PASSENGER_INSTANCES]}
        frustumCulled={false}
      >
        <capsuleGeometry args={[0.2, 0.68, 4, 8]} />
        <meshStandardMaterial
          roughness={0.44}
          metalness={0.22}
        />
      </instancedMesh>

      {/* Head instances */}
      <instancedMesh
        ref={headRef}
        args={[null, null, MAX_PASSENGER_INSTANCES]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#f2ede2"
          roughness={0.4}
          metalness={0.14}
        />
      </instancedMesh>
    </group>
  );
}
