import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { Vector2 } from 'three';
import SceneControls from './SceneControls';
import { readVeloraPalette } from '../../config/palette';

const DISC_PROFILE = [
  new Vector2(0, -0.05), new Vector2(0.34, -0.11), new Vector2(0.72, -0.17),
  new Vector2(0.94, -0.11), new Vector2(1, 0), new Vector2(0.94, 0.11),
  new Vector2(0.72, 0.17), new Vector2(0.34, 0.11), new Vector2(0, 0.05),
];

function RedCell({ paused, reduceMotion, palette }) {
  const cellRef = useRef(null);
  useFrame(({ clock }, delta) => {
    if (paused || reduceMotion || !cellRef.current) return;
    cellRef.current.rotation.y += delta * 0.08;
    cellRef.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.035;
  });
  return (
    <group ref={cellRef}>
      <mesh rotation={[Math.PI / 2, 0, -0.12]} castShadow>
        <latheGeometry args={[DISC_PROFILE, 64]} />
        <meshPhysicalMaterial color={palette.accent} roughness={0.3} metalness={0.01} clearcoat={0.42} clearcoatRoughness={0.22} />
      </mesh>
      <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, -0.12]}>
        <cylinderGeometry args={[0.47, 0.47, 0.014, 56]} />
        <meshPhysicalMaterial color={palette.accent} roughness={0.4} clearcoat={0.2} />
      </mesh>
    </group>
  );
}

function PlasmaModel({ paused, reduceMotion, palette }) {
  const plasmaRef = useRef(null);
  useFrame(({ clock }, delta) => {
    if (paused || reduceMotion || !plasmaRef.current) return;
    plasmaRef.current.rotation.y += delta * 0.07;
    plasmaRef.current.position.y = Math.sin(clock.elapsedTime * 0.62) * 0.035;
  });
  return (
    <group ref={plasmaRef} rotation={[0, 0, -0.08]}>
      <mesh scale={[0.48, 1.03, 0.36]} castShadow>
        <sphereGeometry args={[1, 56, 40]} />
        <meshPhysicalMaterial color={palette.paper} roughness={0.27} metalness={0.01} clearcoat={0.42} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[-0.12, 0.33, 0.28]} scale={[0.13, 0.22, 0.025]} rotation={[0, 0, -0.3]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color={palette.paper} transparent opacity={0.48} />
      </mesh>
    </group>
  );
}

const PLATELETS = [
  { position: [0, 0.48, 0.02], scale: [0.42, 0.38, 0.2], rotate: [0.1, 0.18, -0.2] },
  { position: [-0.66, -0.16, 0.1], scale: [0.36, 0.32, 0.18], rotate: [-0.14, 0.2, 0.12] },
  { position: [0.61, -0.27, 0.08], scale: [0.38, 0.34, 0.19], rotate: [0.12, -0.16, 0.24] },
  { position: [-0.08, -0.8, 0.02], scale: [0.34, 0.3, 0.17], rotate: [0, 0.18, -0.08] },
  { position: [0.69, -0.69, 0.28], scale: [0.23, 0.21, 0.13], rotate: [0.16, 0.08, -0.12] },
];

function PlateletCluster({ paused, reduceMotion, palette }) {
  const clusterRef = useRef(null);
  useFrame(({ clock }, delta) => {
    if (paused || reduceMotion || !clusterRef.current) return;
    clusterRef.current.rotation.y += delta * 0.045;
    clusterRef.current.position.y = Math.sin(clock.elapsedTime * 0.58) * 0.025;
  });
  return (
    <group ref={clusterRef}>
      {PLATELETS.map((platelet, index) => (
        <mesh key={index} position={platelet.position} scale={platelet.scale} rotation={platelet.rotate} castShadow>
          <sphereGeometry args={[1, 40, 28]} />
          <meshPhysicalMaterial color={palette.accent} roughness={0.32} metalness={0.01} clearcoat={0.3} clearcoatRoughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

function StaticFallback({ component }) {
  return (
    <div className={`component-model-fallback component-model-fallback-${component.toLowerCase().replaceAll(' ', '-')}`} aria-hidden="true">
      {component === 'Platelets' ? <><i /><i /><i /><i /><i /></> : <i />}
    </div>
  );
}

export default function ComponentModelScene({ component, paused = false, reduceMotion = false }) {
  const palette = readVeloraPalette();
  const sceneRef = useRef(null);
  const inView = useInView(sceneRef, { once: false, margin: '80px' });
  const shouldPause = paused || !inView;
  return (
    <div ref={sceneRef} className="component-model-canvas" role="img" aria-label={`Three-dimensional ${component.toLowerCase()} model. Drag to rotate.`}>
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        aria-hidden="true"
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.08, 4.2], fov: 37 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<StaticFallback component={component} />}
      >
        <ambientLight intensity={1.05} />
        <directionalLight position={[2.2, 3.4, 4]} intensity={2.25} />
        <pointLight position={[-2, 1, 2]} intensity={0.52} color={palette.paper} />
        {component === 'Whole Blood' && <RedCell paused={shouldPause} reduceMotion={reduceMotion} palette={palette} />}
        {component === 'Plasma' && <PlasmaModel paused={shouldPause} reduceMotion={reduceMotion} palette={palette} />}
        {component === 'Platelets' && <PlateletCluster paused={shouldPause} reduceMotion={reduceMotion} palette={palette} />}
        <SceneControls autoRotate={!shouldPause && !reduceMotion} autoRotateSpeed={0.28} minPolarAngle={Math.PI / 3.6} maxPolarAngle={Math.PI / 1.85} />
      </Canvas>
    </div>
  );
}
