import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STATION_BOUNDS } from './sceneConstants';
import { createBrushedMetalTexture } from './proceduralTextures';

function createBeamGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(242, 245, 244, 0.94)');
  grad.addColorStop(0.28, 'rgba(101, 231, 242, 0.42)');
  grad.addColorStop(0.7, 'rgba(0, 201, 183, 0.11)');
  grad.addColorStop(1, 'rgba(0, 201, 183, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function WheelBogie({ x, registerWheel, width = 2.32 }) {
  const wheelZ = width / 2 - 0.36;
  const wheelRadius = 0.24;

  return (
    <group position={[x, wheelRadius, 0]}>
      {[-0.45, 0.45].map((wx) => (
        <group key={wx} position={[wx, 0, 0]}>
          {[-wheelZ, wheelZ].map((wz) => (
            <mesh
              key={wz}
              position={[0, 0, wz]}
              rotation={[Math.PI / 2, 0, 0]}
              ref={registerWheel}
            >
              <cylinderGeometry args={[wheelRadius, wheelRadius, 0.14, 14]} />
              <meshStandardMaterial color="#6e7789" metalness={0.88} roughness={0.26} />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, wheelZ * 2, 8]} />
            <meshStandardMaterial color="#1f2533" metalness={0.72} roughness={0.44} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TrainCoach({
  isFront = false,
  isRear = false,
  headlightIntensity = 2.8,
  showBeamCones = false,
  beamOpacity = 0.16,
  registerWheel,
  bodyTexture,
}) {
  const length = 7.4;
  const height = 2.55;
  const width = 2.32;
  const beamTexture = useMemo(
    () => (isFront && showBeamCones ? createBeamGradientTexture() : null),
    [isFront, showBeamCones],
  );
  useEffect(() => () => beamTexture?.dispose(), [beamTexture]);

  return (
    <group>
      {/* Brushed pearl-silver metallic body shell */}
      <mesh position={[0, height / 2 + 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, height, width]} />
        <meshStandardMaterial
          map={bodyTexture}
          color="#dce4e6"
          metalness={0.72}
          roughness={0.22}
        />
      </mesh>

      {/* Deep Ink lower skirt & bogie apron */}
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[length - 0.1, 0.44, width + 0.02]} />
        <meshStandardMaterial color="#131926" metalness={0.52} roughness={0.42} />
      </mesh>

      <WheelBogie x={-2.2} registerWheel={registerWheel} width={width} />
      <WheelBogie x={2.2} registerWheel={registerWheel} width={width} />

      {/* Continuous Deep Ink smoked glass window band */}
      <mesh position={[0, 1.85, width / 2 + 0.015]}>
        <boxGeometry args={[length - 0.4, 0.92, 0.04]} />
        <meshStandardMaterial color="#0d121d" metalness={0.92} roughness={0.12} />
      </mesh>
      <mesh position={[0, 1.85, -width / 2 - 0.015]}>
        <boxGeometry args={[length - 0.4, 0.92, 0.04]} />
        <meshStandardMaterial color="#0d121d" metalness={0.92} roughness={0.12} />
      </mesh>

      {/* Subtle pearl-aurora interior cabin glow */}
      {[-2.4, 0, 2.4].map((wx) => (
        <group key={wx}>
          <mesh position={[wx, 1.85, width / 2 + 0.036]}>
            <boxGeometry args={[1.45, 0.62, 0.015]} />
            <meshStandardMaterial
              color="#e6fbfa"
              emissive="#65e7f2"
              emissiveIntensity={0.44}
              roughness={0.14}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[wx, 1.85, -width / 2 - 0.036]}>
            <boxGeometry args={[1.45, 0.62, 0.015]} />
            <meshStandardMaterial
              color="#e6fbfa"
              emissive="#65e7f2"
              emissiveIntensity={0.44}
              roughness={0.14}
              metalness={0.35}
            />
          </mesh>
        </group>
      ))}

      {/* Satin titanium twin sliding doors */}
      {[-1.25, 1.25].map((dx) => (
        <group key={dx}>
          <mesh position={[dx, 1.48, width / 2 + 0.025]}>
            <boxGeometry args={[0.92, 1.72, 0.03]} />
            <meshStandardMaterial color="#c4bfb5" metalness={0.72} roughness={0.28} />
          </mesh>
          <mesh position={[dx, 1.48, -width / 2 - 0.025]}>
            <boxGeometry args={[0.92, 1.72, 0.03]} />
            <meshStandardMaterial color="#c4bfb5" metalness={0.72} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Signature electric teal express stripe */}
      <mesh position={[0, 1.12, width / 2 + 0.025]}>
        <boxGeometry args={[length - 0.1, 0.15, 0.03]} />
        <meshStandardMaterial
          color="#00c9b7"
          emissive="#00c9b7"
          emissiveIntensity={1.1}
          metalness={0.5}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 1.12, -width / 2 - 0.025]}>
        <boxGeometry args={[length - 0.1, 0.15, 0.03]} />
        <meshStandardMaterial
          color="#00c9b7"
          emissive="#00c9b7"
          emissiveIntensity={1.1}
          metalness={0.5}
          roughness={0.28}
        />
      </mesh>

      {/* Delicate aurora cyan upper pin-stripe */}
      <mesh position={[0, 1.23, width / 2 + 0.028]}>
        <boxGeometry args={[length - 0.1, 0.035, 0.03]} />
        <meshStandardMaterial color="#65e7f2" emissive="#65e7f2" emissiveIntensity={0.75} />
      </mesh>
      <mesh position={[0, 1.23, -width / 2 - 0.028]}>
        <boxGeometry args={[length - 0.1, 0.035, 0.03]} />
        <meshStandardMaterial color="#65e7f2" emissive="#65e7f2" emissiveIntensity={0.75} />
      </mesh>

      {/* Sculpted charcoal roof & HVAC units */}
      <mesh position={[0, height + 0.48, 0]}>
        <boxGeometry args={[length - 0.25, 0.18, width - 0.26]} />
        <meshStandardMaterial color="#252c3d" metalness={0.58} roughness={0.42} />
      </mesh>
      {[-1.8, 1.8].map((hx) => (
        <mesh key={hx} position={[hx, height + 0.62, 0]}>
          <boxGeometry args={[1.6, 0.16, 1.2]} />
          <meshStandardMaterial color="#1a202e" metalness={0.5} roughness={0.48} />
        </mesh>
      ))}

      {/* Sculpted Deep Petrol driver cab & realistic pearl-white headlights */}
      {isFront && (
        <group position={[length / 2, 0, 0]}>
          <mesh position={[0.42, 1.55, 0]} castShadow>
            <boxGeometry args={[0.92, 2.38, width - 0.08]} />
            <meshStandardMaterial color="#102b35" metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0.9, 1.88, 0]} rotation={[0, 0, -0.14]}>
            <boxGeometry args={[0.08, 1.1, width - 0.34]} />
            <meshStandardMaterial color="#060a0e" metalness={0.96} roughness={0.07} />
          </mesh>
          {[-0.72, 0.72].map((lz) => (
            <group key={lz} position={[0.9, 1.05, lz]}>
              <mesh>
                <boxGeometry args={[0.08, 0.16, 0.44]} />
                <meshStandardMaterial
                  color="#f2f5f4"
                  emissive="#dffaf8"
                  emissiveIntensity={headlightIntensity}
                  toneMapped={false}
                />
              </mesh>
              {showBeamCones && beamOpacity > 0.005 && (
                <mesh position={[5.6, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[1.6, 11.0, 28, 1, true]} />
                  <meshBasicMaterial
                    map={beamTexture}
                    color="#c8fbf8"
                    transparent
                    opacity={beamOpacity}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                  />
                </mesh>
              )}
            </group>
          ))}
          <mesh position={[0.9, 2.52, 0]}>
            <boxGeometry args={[0.06, 0.09, 1.5]} />
            <meshStandardMaterial
              color="#65e7f2"
              emissive="#00c9b7"
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* Rear soft lavender / coral tail markers */}
      {isRear && (
        <group position={[-length / 2, 0, 0]}>
          <mesh position={[-0.36, 1.55, 0]} castShadow>
            <boxGeometry args={[0.78, 2.38, width - 0.08]} />
            <meshStandardMaterial color="#102b35" metalness={0.78} roughness={0.2} />
          </mesh>
          {[-0.72, 0.72].map((lz) => (
            <mesh key={lz} position={[-0.76, 1.05, lz]}>
              <boxGeometry args={[0.06, 0.14, 0.38]} />
              <meshStandardMaterial
                color="#a99bff"
                emissive="#a99bff"
                emissiveIntensity={1.9}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function sampleTrainPosition(cycleTime, direction = 1) {
  const period = 20;
  const t = ((cycleTime % period) + period) % period;
  const maxTravel = 44;

  let x = 0;
  if (t < 6.5) {
    const u = t / 6.5;
    const eased = 1 - Math.pow(1 - u, 3);
    x = -maxTravel + eased * maxTravel;
  } else if (t < 11.5) {
    x = 0;
  } else if (t < 18.0) {
    const u = (t - 11.5) / 6.5;
    const eased = u * u * u;
    x = eased * maxTravel;
  } else {
    x = maxTravel + 8;
  }

  return direction === 1 ? x : -x;
}

export default function MetroTrain({
  z = STATION_BOUNDS.track1Z,
  direction = 1,
  phaseOffset = 0,
  isPaused = false,
  externalXRef = null,
  initialX = null,
  headlightIntensity = 2.8,
  showBeamCones = false,
  beamOpacity = 0.14,
}) {
  const groupRef = useRef(null);
  const wheelSetRef = useRef(new Set());
  const timeRef = useRef(phaseOffset);
  const startX = initialX !== null ? initialX : sampleTrainPosition(phaseOffset, direction);
  const prevXRef = useRef(startX);

  const bodyTexture = useMemo(() => createBrushedMetalTexture('#dce4e6'), []);
  useEffect(() => () => bodyTexture.dispose(), [bodyTexture]);

  const registerWheel = useCallback((el) => {
    if (el) wheelSetRef.current.add(el);
  }, []);

  const coachSpacing = 7.85;
  const offsets = [-1.5 * coachSpacing, -0.5 * coachSpacing, 0.5 * coachSpacing, 1.5 * coachSpacing];

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    let nextX;
    if (externalXRef) {
      nextX = externalXRef.current;
    } else {
      if (!isPaused) {
        timeRef.current += Math.min(delta, 0.05);
      }
      nextX = sampleTrainPosition(timeRef.current, direction);
    }

    const dx = nextX - prevXRef.current;
    prevXRef.current = nextX;
    groupRef.current.position.x = nextX;

    if (Math.abs(dx) > 0.0001 && wheelSetRef.current.size > 0) {
      const dTheta = (dx * direction) / 0.24;
      wheelSetRef.current.forEach((wheel) => {
        wheel.rotation.y -= dTheta;
      });
    }
  });

  return (
    <group
      ref={groupRef}
      position={[startX, STATION_BOUNDS.trackBedY + 0.16, z]}
      rotation={[0, direction === 1 ? 0 : Math.PI, 0]}
      name={`metro-train-${direction === 1 ? 'northbound' : 'southbound'}`}
    >
      {offsets.map((ox, idx) => (
        <group key={ox} position={[ox, 0, 0]}>
          <TrainCoach
            isFront={idx === offsets.length - 1}
            isRear={idx === 0}
            headlightIntensity={headlightIntensity}
            showBeamCones={showBeamCones}
            beamOpacity={beamOpacity}
            registerWheel={registerWheel}
            bodyTexture={bodyTexture}
          />
          {idx < offsets.length - 1 && (
            <mesh position={[coachSpacing / 2, 1.65, 0]}>
              <boxGeometry args={[0.52, 2.25, 2.04]} />
              <meshStandardMaterial color="#151b28" roughness={0.85} metalness={0.2} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
