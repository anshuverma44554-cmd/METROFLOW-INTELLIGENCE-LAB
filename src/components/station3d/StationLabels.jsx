import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { STATION_BOUNDS } from './sceneConstants';

function createSignTexture(title, subtitle = '', accent = '#e9d8b4', width = 512, height = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Obsidian enamel plate
  ctx.fillStyle = '#080b10';
  ctx.fillRect(0, 0, width, height);

  // Subtle aurora hairline border
  ctx.strokeStyle = 'rgba(101, 231, 242, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, 8);

  // Refined Pearl White heading
  ctx.fillStyle = '#f2f5f4';
  ctx.font = subtitle ? '600 38px Georgia, "Times New Roman", serif' : '600 42px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, width / 2, subtitle ? height * 0.44 : height * 0.56);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
    ctx.fillText(subtitle, width / 2, height * 0.78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function SignBoard({ position, rotation = [0, 0, 0], size = [7.2, 1.8], title, subtitle, accent = '#e9d8b4' }) {
  const texture = useMemo(
    () => createSignTexture(title, subtitle, accent),
    [title, subtitle, accent],
  );

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
      </mesh>
      {/* Brushed bronze-dark backing frame */}
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[size[0] + 0.14, size[1] + 0.14, 0.08]} />
        <meshStandardMaterial color="#1f2536" metalness={0.68} roughness={0.38} />
      </mesh>
    </group>
  );
}

export default function StationLabels({ visible, serviceChannels, isUnstable }) {
  if (!visible) return null;

  const accent = isUnstable ? '#f07178' : '#00c9b7';

  return (
    <group name="station-labels">
      <SignBoard
        position={[0, 5.15, -14.55]}
        size={[12.8, 2.25]}
        title="METROFLOW STATION"
        subtitle="INTELLIGENCE LAB · DIGITAL TWIN"
        accent="#00c9b7"
      />

      <SignBoard
        position={[-10.5, 2.85, STATION_BOUNDS.platform1Z]}
        size={[5.8, 1.38]}
        title="PLATFORM 1"
        subtitle="NORTHBOUND  →"
        accent="#65e7f2"
      />

      <SignBoard
        position={[13, 3.6, STATION_BOUNDS.platform2Z - 0.8]}
        size={[6.4, 1.55]}
        title="PLATFORM 2"
        subtitle="←  SOUTHBOUND"
        accent="#a99bff"
      />

      <SignBoard
        position={[0, 3.1, STATION_BOUNDS.concourseZ - 0.8]}
        size={[5.8, 1.35]}
        title="CONCOURSE"
        subtitle="CENTRAL ATRIUM"
        accent="#65e7f2"
      />

      <SignBoard
        position={[-9.5, 2.9, STATION_BOUNDS.securityZ]}
        size={[5.8, 1.35]}
        title="SECURITY GATES"
        subtitle="CHECK-IN ZONE"
        accent="#a99bff"
      />

      <SignBoard
        position={[9.5, 2.9, STATION_BOUNDS.counterZ]}
        size={[6.2, 1.4]}
        title="TICKETING & DESKS"
        subtitle={`${serviceChannels || 4} CHANNELS · ${isUnstable ? 'CONGESTED' : 'ACTIVE'}`}
        accent={accent}
      />

      <SignBoard
        position={[0, 4.75, STATION_BOUNDS.entranceZ + 0.15]}
        size={[6.8, 1.4]}
        title="STATION ENTRANCE"
        subtitle="SOUTH PORTAL · INFLOW"
        accent="#00c9b7"
      />
    </group>
  );
}
