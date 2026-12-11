import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { Vector2 } from 'three';
import { readVeloraPalette } from '../../config/palette';

const DISC_PROFILE = [
  new Vector2(0, -0.045), new Vector2(0.38, -0.105), new Vector2(0.78, -0.16),
  new Vector2(0.96, -0.095), new Vector2(1, 0), new Vector2(0.96, 0.095),
  new Vector2(0.78, 0.16), new Vector2(0.38, 0.105), new Vector2(0, 0.045),
];

const CELLS = [
  { position: [-1.05, 0.34, 0], scale: 0.55, rotate: [1.12, 0.3, 0.2] },
  { position: [-0.35, -0.32, 0.25], scale: 0.76, rotate: [1.22, 0.5, -0.15] },
  { position: [0.42, 0.4, -0.12], scale: 0.62, rotate: [1.02, 0.2, 0.4] },
  { position: [1.05, -0.22, 0.1], scale: 0.5, rotate: [1.18, 0.7, 0.3] },
  { position: [0.12, 0.82, -0.38], scale: 0.42, rotate: [1.28, 0.4, 0.1] },
];

function BloodCell({ position, scale, rotate, reduceMotion, paused, palette }) {
  const cellRef = useRef(null);
  useFrame(({ clock }, delta) => {
    const cell = cellRef.current;
    if (reduceMotion || paused || !cell) return;
    cell.rotation.y += delta * 0.12;
    cell.rotation.z = rotate[2] + Math.sin(clock.elapsedTime * 0.8 + position[0] * 3) * 0.06;
    cell.position.y = position[1] + Math.sin(clock.elapsedTime * 0.72 + position[0]) * 0.045;
  });

  return (
    <group ref={cellRef} position={position} scale={scale}>
      <mesh rotation={rotate} castShadow>
        <latheGeometry args={[DISC_PROFILE, 36]} />
        <meshPhysicalMaterial color={palette.accent} roughness={0.32} metalness={0.02} clearcoat={0.34} clearcoatRoughness={0.28} />
      </mesh>
    </group>
  );
}

function StaticCellsFallback() {
  return <div className="dashboard-cells-fallback" aria-hidden="true"><i /><i /><i /><i /><i /></div>;
}

export default function DashboardBloodCellsScene({ reduceMotion = false }) {
  const palette = readVeloraPalette();
  const sceneRef = useRef(null);
  const inView = useInView(sceneRef, { once: false, margin: '80px' });
  return (
    <div ref={sceneRef} className="dashboard-blood-cells-scene" role="img" aria-label="Floating three-dimensional red blood cells">
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        aria-hidden="true"
        dpr={[1, 1.4]}
        camera={{ position: [0, 0, 4.2], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<StaticCellsFallback />}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[2.5, 3, 4]} intensity={2.2} />
        <pointLight position={[-2, 0.5, 2]} intensity={0.7} color={palette.accent} />
        {CELLS.map((cell, index) => <BloodCell key={index} {...cell} reduceMotion={reduceMotion} paused={!inView} palette={palette} />)}
      </Canvas>
    </div>
  );
}
