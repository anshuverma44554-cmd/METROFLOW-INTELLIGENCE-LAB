import { PALETTE, STATION_BOUNDS, getCounterPositions } from './sceneConstants';

function ServiceCounterPod({ x, z, isUnstable }) {
  const accent = isUnstable ? '#f07178' : '#00c9b7';
  const beacon = isUnstable ? '#f07178' : '#65e7f2';

  return (
    <group position={[x, 0, z]}>
      {/* Deep petrol plinth */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 1.1, 1.06]} />
        <meshStandardMaterial color="#102b35" metalness={0.42} roughness={0.42} />
      </mesh>
      {/* Pearl-silver countertop */}
      <mesh position={[0, 1.13, 0]}>
        <boxGeometry args={[2.26, 0.08, 1.2]} />
        <meshStandardMaterial color="#dce3e2" metalness={0.35} roughness={0.28} />
      </mesh>
      {/* Clear architectural acoustic glass shield */}
      <mesh position={[0, 1.68, -0.05]}>
        <boxGeometry args={[2.0, 1.02, 0.05]} />
        <meshStandardMaterial
          color="#e9e4da"
          transparent
          opacity={0.18}
          roughness={0.12}
          metalness={0.25}
        />
      </mesh>
      {/* Subtle champagne brass / burnt-orange front inlay */}
      <mesh position={[0, 0.92, 0.54]}>
        <boxGeometry args={[1.95, 0.07, 0.04]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.85}
        />
      </mesh>
      {/* Indicator bead */}
      <mesh position={[0.92, 1.68, 0.42]}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshStandardMaterial
          color={beacon}
          emissive={beacon}
          emissiveIntensity={1.1}
        />
      </mesh>
    </group>
  );
}

function SecurityGateRow({ z, isUnstable }) {
  const gateXs = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10];
  const ledColor = isUnstable ? '#f07178' : '#00c9b7';

  return (
    <group name="security-gates">
      {gateXs.map((gx) => (
        <group key={gx} position={[gx, 0, z]}>
          {/* Satin brushed-aluminum turnstile */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[0.32, 1.04, 1.55]} />
            <meshStandardMaterial color="#b4b0a7" metalness={0.76} roughness={0.3} />
          </mesh>
          {/* Deep ink reader cap */}
          <mesh position={[0, 1.06, 0]}>
            <boxGeometry args={[0.36, 0.05, 1.6]} />
            <meshStandardMaterial color="#101522" roughness={0.38} metalness={0.42} />
          </mesh>
          {/* Restrained wayfinding light */}
          <mesh position={[0, 1.09, 0.62]}>
            <boxGeometry args={[0.2, 0.03, 0.14]} />
            <meshStandardMaterial
              color={ledColor}
              emissive={ledColor}
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      ))}
      {/* Glass side wing barriers */}
      {[-11.8, 11.8].map((bx) => (
        <mesh key={bx} position={[bx, 0.72, z]}>
          <boxGeometry args={[2.8, 1.44, 0.08]} />
          <meshStandardMaterial color="#e8e3d9" transparent opacity={0.14} roughness={0.12} />
        </mesh>
      ))}
    </group>
  );
}

function EntrancePortal({ z }) {
  const laneXs = [-6, 0, 6];
  return (
    <group name="station-entrance" position={[0, 0, z]}>
      {/* Warm stone entrance threshold */}
      <mesh position={[0, -0.05, 0.6]} receiveShadow>
        <boxGeometry args={[24, 0.18, 2.2]} />
        <meshStandardMaterial color="#272c38" roughness={0.62} metalness={0.18} />
      </mesh>
      {/* Architectural royal-slate portal arch */}
      {[-10, 10].map((px) => (
        <mesh key={px} position={[px, 1.9, 0.2]} castShadow>
          <boxGeometry args={[0.54, 3.8, 0.68]} />
          <meshStandardMaterial color="#1d253b" metalness={0.42} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 3.88, 0.2]} castShadow>
        <boxGeometry args={[21.0, 0.38, 0.96]} />
        <meshStandardMaterial color="#172036" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Portal soffit light in electric teal */}
      <mesh position={[0, 3.66, 0.66]}>
        <boxGeometry args={[19.8, 0.07, 0.06]} />
        <meshStandardMaterial
          color="#00c9b7"
          emissive="#00c9b7"
          emissiveIntensity={1.1}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle aurora inflow floor chevrons */}
      {laneXs.map((lx) => (
        <mesh key={lx} position={[lx, 0.035, -0.7]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.52, 0.95, 3]} />
          <meshStandardMaterial
            color="#65e7f2"
            emissive="#00c9b7"
            emissiveIntensity={0.55}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}
    </group>
  );
}

function PlatformBench({ x, z }) {
  return (
    <group position={[x, STATION_BOUNDS.platformY, z]}>
      {/* Warm champagne-oak / brushed bronze bench seat */}
      <mesh position={[0, 0.38, 0]} castShadow>
        <boxGeometry args={[2.8, 0.11, 0.68]} />
        <meshStandardMaterial color="#b7a07a" metalness={0.22} roughness={0.58} />
      </mesh>
      {[-1.1, 1.1].map((lx) => (
        <mesh key={lx} position={[lx, 0.19, 0]}>
          <boxGeometry args={[0.14, 0.38, 0.56]} />
          <meshStandardMaterial color="#1b2232" metalness={0.55} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function DirectionArrow({ position, direction = 'east', color = '#e9d8b4' }) {
  const rotZ = direction === 'east' ? -Math.PI / 2 : Math.PI / 2;
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotZ]}>
      <coneGeometry args={[0.4, 1.08, 3]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.55}
      />
    </mesh>
  );
}

export default function StationEquipment({ serviceChannels, isUnstable }) {
  const counters = getCounterPositions(serviceChannels);
  const queueTrim = isUnstable ? '#f07178' : '#00c9b7';
  const queueMat = isUnstable ? '#2b151a' : '#0f2b35';

  return (
    <group name="station-equipment">
      <EntrancePortal z={STATION_BOUNDS.entranceZ} />

      {/* Tailored queue holding zone mats */}
      {[-6.4, 6.4].map((qx) => (
        <group key={qx} position={[qx, 0.015, STATION_BOUNDS.queueZ]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[10.5, 3.2]} />
            <meshStandardMaterial
              color={queueMat}
              roughness={0.82}
              metalness={0.12}
              transparent
              opacity={0.72}
            />
          </mesh>
          <mesh position={[0, 0.015, -1.6]}>
            <boxGeometry args={[10.5, 0.028, 0.07]} />
            <meshStandardMaterial
              color={queueTrim}
              emissive={queueTrim}
              emissiveIntensity={0.6}
            />
          </mesh>
          <mesh position={[0, 0.015, 1.6]}>
            <boxGeometry args={[10.5, 0.028, 0.07]} />
            <meshStandardMaterial
              color={queueTrim}
              emissive={queueTrim}
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      ))}

      {/* Ticketing & Service Counter Pods */}
      {counters.map((counter) => (
        <ServiceCounterPod
          key={counter.id}
          x={counter.x}
          z={counter.z}
          isUnstable={isUnstable}
        />
      ))}

      {/* Security / Check-In Fare Gates */}
      <SecurityGateRow z={STATION_BOUNDS.securityZ} isUnstable={isUnstable} />

      {/* Architectural brass concourse floor inlays */}
      {[-4, 4].map((gx) => (
        <mesh key={gx} position={[gx, 0.025, 2.5]}>
          <boxGeometry args={[0.09, 0.02, 5.2]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            metalness={0.7}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* Platform Benches */}
      {[-14, -4, 6, 16].map((bx) => (
        <PlatformBench key={`p1-${bx}`} x={bx} z={STATION_BOUNDS.platform1Z - 0.85} />
      ))}
      {[-14, 0, 14].map((bx) => (
        <PlatformBench key={`p2-${bx}`} x={bx} z={STATION_BOUNDS.platform2Z + 0.85} />
      ))}

      {/* Platform Track Direction Indicators */}
      {[-10, 0, 10].map((ax) => (
        <DirectionArrow
          key={`d1-${ax}`}
          position={[ax, STATION_BOUNDS.platformY + 0.04, STATION_BOUNDS.platform1Z + 1.1]}
          direction="east"
          color="#65e7f2"
        />
      ))}
      {[-10, 0, 10].map((ax) => (
        <DirectionArrow
          key={`d2-${ax}`}
          position={[ax, STATION_BOUNDS.platformY + 0.04, STATION_BOUNDS.platform2Z - 1.0]}
          direction="west"
          color="#a99bff"
        />
      ))}
    </group>
  );
}
