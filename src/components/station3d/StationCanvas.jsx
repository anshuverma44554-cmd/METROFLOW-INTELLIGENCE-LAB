import { Component, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import StationArchitecture from './StationArchitecture';
import StationEquipment from './StationEquipment';
import StationLabels from './StationLabels';
import MetroTrain from './MetroTrain';
import PassengerFlow from './PassengerFlow';
import WebGLFallback from './WebGLFallback';
import {
  CAMERA_PRESETS,
  PALETTE,
  STATION_BOUNDS,
  isWebGLAvailable,
} from './sceneConstants';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMsg: error?.message || 'Unable to render the 3D scene.',
    };
  }

  componentDidCatch() {
    // Error handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <WebGLFallback
          reason={this.state.errorMsg}
          onRetry={() => this.setState({ hasError: false, errorMsg: '' })}
        />
      );
    }
    return this.props.children;
  }
}

function CameraController({ presetKey, resetToken }) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const targetLook = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const isAnimating = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[presetKey] ?? CAMERA_PRESETS.overview;
    targetPos.current.set(...preset.position);
    targetLook.current.set(...preset.target);
    isAnimating.current = true;
  }, [presetKey, resetToken]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(targetPos.current, step);
    controlsRef.current.target.lerp(targetLook.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(targetPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(targetLook.current) < 0.08
    ) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={9}
      maxDistance={52}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={CAMERA_PRESETS.overview.target}
      onStart={() => {
        // User always wins immediately when grabbing the camera
        isAnimating.current = false;
      }}
    />
  );
}

export default function StationCanvas({
  serviceChannels,
  mmcResult,
  isPaused,
  isUnstable,
  showGrid,
  showLabels,
  showPassengers,
  cameraPreset,
  resetToken,
}) {
  const [webglReady, setWebglReady] = useState(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef(null);

  useEffect(() => () => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  if (!webglReady || contextLost) {
    return (
      <WebGLFallback
        reason={
          contextLost
            ? 'The WebGL rendering context was lost.'
            : 'WebGL is disabled or unavailable in this browser.'
        }
        onRetry={() => {
          setContextLost(false);
          setWebglReady(isWebGLAvailable());
        }}
      />
    );
  }

  return (
    <CanvasErrorBoundary>
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        camera={{
          position: CAMERA_PRESETS.overview.position,
          fov: 42,
          near: 0.5,
          far: 160,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          const handleLost = (e) => {
            e.preventDefault();
            setContextLost(true);
          };
          dom.addEventListener('webglcontextlost', handleLost);
          cleanupRef.current = () => {
            dom.removeEventListener('webglcontextlost', handleLost);
          };
        }}
      >
        {/* Obsidian & Deep Petrol subterranean atmosphere */}
        <color attach="background" args={[PALETTE.obsidian]} />
        <fog attach="fog" args={[PALETTE.obsidian, 38, 94]} />

        {/* Architectural lighting rig — pearl key + aurora rim + restrained teal pools */}
        <ambientLight intensity={0.48} color="#d6ebe9" />
        <hemisphereLight args={['#a9f0ef', '#0b1d24', 0.62]} />
        <directionalLight
          position={[20, 30, 22]}
          intensity={1.5}
          color="#f2f5f4"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={24}
          shadow-camera-bottom={-24}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-22, 12, -16]} intensity={0.55} color="#65e7f2" />

        {/* Subtle electric teal concourse wash & soft lavender depth fill */}
        <pointLight
          position={[0, 5.0, STATION_BOUNDS.concourseZ]}
          intensity={24}
          distance={28}
          decay={2}
          color={isUnstable ? '#f07178' : '#00c9b7'}
        />
        <pointLight
          position={[-14, 4.2, STATION_BOUNDS.track1Z + 2]}
          intensity={14}
          distance={24}
          decay={2}
          color="#65e7f2"
        />
        <pointLight
          position={[14, 4.2, STATION_BOUNDS.track2Z - 1]}
          intensity={12}
          distance={22}
          decay={2}
          color="#a99bff"
        />

        {/* Scene geometry */}
        <StationArchitecture showGrid={showGrid} />
        <StationEquipment serviceChannels={serviceChannels} isUnstable={isUnstable} />
        <StationLabels
          visible={showLabels}
          serviceChannels={serviceChannels}
          isUnstable={isUnstable}
        />

        {/* Modern multi-coach metro trains gliding along twin tracks */}
        <MetroTrain
          z={STATION_BOUNDS.track1Z}
          direction={1}
          phaseOffset={5.8}
          isPaused={isPaused}
        />
        <MetroTrain
          z={STATION_BOUNDS.track2Z}
          direction={-1}
          phaseOffset={15.2}
          isPaused={isPaused}
        />

        {/* GPU-instanced M/M/c-linked simulated passenger flow */}
        <PassengerFlow
          visible={showPassengers}
          serviceChannels={serviceChannels}
          mmcResult={mmcResult}
          isPaused={isPaused}
        />

        <CameraController presetKey={cameraPreset} resetToken={resetToken} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
