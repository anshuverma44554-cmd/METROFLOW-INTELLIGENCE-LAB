import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PALETTE, STATION_BOUNDS } from './sceneConstants';
import { createConcreteTexture } from './proceduralTextures';

function SleepersRow({ z, count = 46, span = 54 }) {
  const meshRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const step = span / (count - 1);
    for (let i = 0; i < count; i += 1) {
      const x = -span / 2 + i * step;
      dummy.position.set(x, STATION_BOUNDS.trackBedY + 0.08, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, span, z, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} receiveShadow>
      <boxGeometry args={[0.3, 0.16, 2.2]} />
      <meshStandardMaterial color="#2a303d" roughness={0.88} metalness={0.08} />
    </instancedMesh>
  );
}

function RailPair({ z }) {
  const railY = STATION_BOUNDS.trackBedY + 0.22;
  const gaugeHalf = 0.72;
  return (
    <group>
      <mesh position={[0, railY, z - gaugeHalf]}>
        <boxGeometry args={[58, 0.14, 0.1]} />
        <meshStandardMaterial color={PALETTE.railSteel} metalness={0.88} roughness={0.24} />
      </mesh>
      <mesh position={[0, railY, z + gaugeHalf]}>
        <boxGeometry args={[58, 0.14, 0.1]} />
        <meshStandardMaterial color={PALETTE.railSteel} metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Subtle insulated third rail in muted petrol-teal */}
      <mesh position={[0, railY - 0.02, z + 1.15]}>
        <boxGeometry args={[58, 0.08, 0.08]} />
        <meshStandardMaterial color="#1a4e57" roughness={0.4} metalness={0.55} />
      </mesh>
    </group>
  );
}

function TunnelPortal({ x }) {
  const sign = x > 0 ? 1 : -1;
  return (
    <group position={[x, 0, -7.2]}>
      {/* Monumental deep-petrol tunnel frame */}
      <mesh position={[sign * 0.6, 2.25, 0]}>
        <boxGeometry args={[1.5, 6.9, 10.8]} />
        <meshStandardMaterial color="#0b1a20" roughness={0.8} metalness={0.22} />
      </mesh>
      {/* Deep obsidian tunnel bores */}
      <mesh position={[sign * 0.05, 1.5, -1.8]}>
        <boxGeometry args={[0.9, 4.4, 3.1]} />
        <meshBasicMaterial color="#04070a" />
      </mesh>
      <mesh position={[sign * 0.05, 1.5, 1.8]}>
        <boxGeometry args={[0.9, 4.4, 3.1]} />
        <meshBasicMaterial color="#04070a" />
      </mesh>
      {/* Subtle aurora cyan architectural portal lintels */}
      {[-1.8, 1.8].map((tz) => (
        <mesh key={tz} position={[-sign * 0.14, 3.74, tz]}>
          <boxGeometry args={[0.1, 0.085, 3.15]} />
          <meshStandardMaterial
            color="#65e7f2"
            emissive="#00c9b7"
            emissiveIntensity={1.1}
            roughness={0.28}
          />
        </mesh>
      ))}
    </group>
  );
}

function ArchitecturalRib({ x }) {
  return (
    <group position={[x, 0, -3.5]}>
      {/* North structural concrete/petrol pier */}
      <mesh position={[0, 3.5, -11.3]}>
        <boxGeometry args={[0.52, 7.0, 0.62]} />
        <meshStandardMaterial color="#102b35" metalness={0.42} roughness={0.48} />
      </mesh>
      {/* Overhead steel architectural beam */}
      <mesh position={[0, 7.08, -2.5]}>
        <boxGeometry args={[0.42, 0.36, 18.2]} />
        <meshStandardMaterial color="#0f232b" metalness={0.58} roughness={0.4} />
      </mesh>
      {/* Restrained pearl-aurora ceiling linear light */}
      <mesh position={[0, 6.86, -2.5]}>
        <boxGeometry args={[0.13, 0.045, 16.4]} />
        <meshStandardMaterial
          color="#f2f5f4"
          emissive="#65e7f2"
          emissiveIntensity={0.85}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function StationArchitecture({ showGrid }) {
  const ribPositions = [-22, -13.2, -4.4, 4.4, 13.2, 22];

  const concourseTex = useMemo(() => createConcreteTexture('#13242c', '#091217', 10, 4), []);
  const platformTex = useMemo(() => createConcreteTexture('#1b323b', '#0d1b21', 12, 2), []);
  const backWallTex = useMemo(() => createConcreteTexture('#0c1e26', '#061015', 14, 3), []);

  useEffect(
    () => () => {
      concourseTex.dispose();
      platformTex.dispose();
      backWallTex.dispose();
    },
    [concourseTex, platformTex, backWallTex],
  );

  return (
    <group name="station-architecture">
      {/* Main architectural foundation plinth */}
      <mesh position={[0, -1.2, 0.5]} receiveShadow>
        <boxGeometry args={[64, 0.5, 36]} />
        <meshStandardMaterial color="#06090d" roughness={0.95} metalness={0.08} />
      </mesh>

      {/* Recessed railway track ballast bed */}
      <mesh position={[0, STATION_BOUNDS.trackBedY, -7.2]} receiveShadow>
        <boxGeometry args={[58, 0.12, 7.4]} />
        <meshStandardMaterial color={PALETTE.trackBed} roughness={0.98} metalness={0.05} />
      </mesh>

      {/* Center concrete divider curb */}
      <mesh position={[0, STATION_BOUNDS.trackBedY + 0.25, -7.2]}>
        <boxGeometry args={[56, 0.42, 0.38]} />
        <meshStandardMaterial color="#252c3d" roughness={0.75} metalness={0.2} />
      </mesh>

      {/* Track sleepers & brushed steel rails */}
      <SleepersRow z={STATION_BOUNDS.track1Z} />
      <SleepersRow z={STATION_BOUNDS.track2Z} />
      <RailPair z={STATION_BOUNDS.track1Z} />
      <RailPair z={STATION_BOUNDS.track2Z} />

      {/* East & West monumental tunnel portals */}
      <TunnelPortal x={-27.8} />
      <TunnelPortal x={27.8} />

      {/* PLATFORM 1 (Northbound outer platform — cast architectural concrete) */}
      <mesh position={[0, -0.36, STATION_BOUNDS.platform1Z]} receiveShadow>
        <boxGeometry args={[56, 1.16, 3.8]} />
        <meshStandardMaterial map={platformTex} roughness={0.62} metalness={0.14} />
      </mesh>
      {/* Electric teal architectural safety edge strips */}
      <mesh position={[0, STATION_BOUNDS.platformY + 0.02, STATION_BOUNDS.platform1Z + 1.82]}>
        <boxGeometry args={[55, 0.04, 0.16]} />
        <meshStandardMaterial
          color="#65e7f2"
          emissive="#00c9b7"
          emissiveIntensity={1.05}
          roughness={0.3}
        />
      </mesh>

      {/* PLATFORM 2 (Southbound central platform) */}
      <mesh position={[0, -0.36, STATION_BOUNDS.platform2Z]} receiveShadow>
        <boxGeometry args={[56, 1.16, 3.6]} />
        <meshStandardMaterial map={platformTex} roughness={0.56} metalness={0.18} />
      </mesh>
      <mesh position={[0, STATION_BOUNDS.platformY + 0.02, STATION_BOUNDS.platform2Z - 1.72]}>
        <boxGeometry args={[55, 0.04, 0.16]} />
        <meshStandardMaterial
          color="#65e7f2"
          emissive="#00c9b7"
          emissiveIntensity={1.05}
          roughness={0.3}
        />
      </mesh>

      {/* Central Concourse + Security + Ticketing + Entrance terrazzo slab */}
      <mesh position={[0, -0.1, 7.7]} receiveShadow>
        <boxGeometry args={[56, 0.2, 16.4]} />
        <meshStandardMaterial map={concourseTex} roughness={0.44} metalness={0.28} />
      </mesh>

      {/* Satin titanium threshold between concourse and Platform 2 */}
      <mesh position={[0, 0.11, -0.25]}>
        <boxGeometry args={[56, 0.24, 0.28]} />
        <meshStandardMaterial color="#67818c" metalness={0.72} roughness={0.32} />
      </mesh>

      {/* Restrained architectural grid overlay (toggleable) */}
      {showGrid && (
        <gridHelper
          args={[58, 29, '#00c9b7', '#1a3540']}
          position={[0, 0.025, 4.5]}
        />
      )}

      {/* Back deep-petrol architectural wall */}
      <mesh position={[0, 3.2, -14.8]} receiveShadow>
        <boxGeometry args={[58, 7.8, 0.48]} />
        <meshStandardMaterial map={backWallTex} roughness={0.72} metalness={0.2} />
      </mesh>
      {/* Subtle teal and pearl horizontal cove lighting */}
      <mesh position={[0, 2.32, -14.52]}>
        <boxGeometry args={[54, 0.085, 0.05]} />
        <meshStandardMaterial
          color="#00c9b7"
          emissive="#00c9b7"
          emissiveIntensity={0.92}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 6.22, -14.52]}>
        <boxGeometry args={[54, 0.065, 0.05]} />
        <meshStandardMaterial
          color="#a99bff"
          emissive="#a99bff"
          emissiveIntensity={0.48}
          toneMapped={false}
        />
      </mesh>

      {/* Overhead cutaway steel ribs */}
      {ribPositions.map((rx) => (
        <ArchitecturalRib key={rx} x={rx} />
      ))}

      {/* Sculpted architectural concourse columns (petrol + electric teal vertical inlay) */}
      {[-18, -9, 9, 18].map((px) => (
        <group key={px} position={[px, 0, STATION_BOUNDS.concourseZ]}>
          <mesh position={[0, 3.45, 0]} castShadow>
            <boxGeometry args={[0.56, 6.9, 0.56]} />
            <meshStandardMaterial color="#132c36" metalness={0.48} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.78, 0.28, 0.78]} />
            <meshStandardMaterial color="#67818c" metalness={0.7} roughness={0.32} />
          </mesh>
          <mesh position={[0, 2.4, 0.29]}>
            <boxGeometry args={[0.09, 2.4, 0.03]} />
            <meshStandardMaterial
              color="#65e7f2"
              emissive="#00c9b7"
              emissiveIntensity={0.85}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
