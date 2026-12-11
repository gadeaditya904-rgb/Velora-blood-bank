import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import SceneControls from './SceneControls';
import { readVeloraPalette } from '../../config/palette';

const TUBE_X = [-0.72, -0.24, 0.24, 0.72];

function TestTube({ x, index, palette }) {
  const liquidHeights = [0.34, 0.43, 0.29, 0.38];
  const liquidHeight = liquidHeights[index];
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.115, 0.115, 1.12, 32, 1, true]} />
        <meshPhysicalMaterial color={palette.paper} roughness={0.12} metalness={0.04} transmission={0.38} thickness={0.45} transparent opacity={0.62} side={2} />
      </mesh>
      <mesh position={[0, 0.07 + liquidHeight / 2, 0]}>
        <cylinderGeometry args={[0.105, 0.105, liquidHeight, 24]} />
        <meshPhysicalMaterial color={palette.accent} roughness={0.24} metalness={0.02} clearcoat={0.45} />
      </mesh>
      <mesh position={[0, 1.16, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.12, 24]} />
        <meshStandardMaterial color={index % 2 ? palette.paper : palette.accent} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.56, 0.117]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshBasicMaterial color={palette.paper} transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

function RackModel({ reduceMotion, palette }) {
  const rackRef = useRef(null);
  useFrame(({ clock }, delta) => {
    if (reduceMotion || !rackRef.current) return;
    rackRef.current.rotation.y += delta * 0.045;
    rackRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.42) * 0.025;
    rackRef.current.position.y = -0.24 + Math.sin(clock.elapsedTime * 0.72) * 0.025;
  });

  return (
    <group ref={rackRef} position={[0, -0.24, 0]}>
      <mesh position={[0, -0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.18, 0.16, 0.72]} />
        <meshStandardMaterial color={palette.paper} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow>
        <boxGeometry args={[2.05, 0.12, 0.68]} />
        <meshStandardMaterial color={palette.paper} roughness={0.35} metalness={0.06} />
      </mesh>
      {[-0.88, 0.88].map((x) => (
        <mesh key={x} position={[x, 0.18, 0]} castShadow>
          <boxGeometry args={[0.12, 0.55, 0.62]} />
          <meshStandardMaterial color={palette.paper} roughness={0.45} />
        </mesh>
      ))}
      {TUBE_X.map((x, index) => <TestTube key={x} x={x} index={index} palette={palette} />)}
    </group>
  );
}

function StaticRackFallback() {
  return (
    <div className="tube-rack-fallback" aria-hidden="true">
      <div className="tube-rack-fallback-tubes">
        {[0, 1, 2, 3].map((tube) => <span key={tube} className={`tube-rack-fallback-tube tube-${tube + 1}`} />)}
      </div>
      <span className="tube-rack-fallback-top" />
      <span className="tube-rack-fallback-base" />
    </div>
  );
}

export default function LandingTubeRackScene({ reduceMotion = false }) {
  const palette = readVeloraPalette();
  const sceneRef = useRef(null);
  const inView = useInView(sceneRef, { once: false, margin: '80px' });
  return (
    <div ref={sceneRef} className="landing-tube-rack" role="img" aria-label="Interactive 3D rack holding four screened blood samples">
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        aria-hidden="true"
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.22, 4.2], fov: 36 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<StaticRackFallback />}
      >
        <ambientLight intensity={1.05} />
        <directionalLight position={[2.5, 4, 3]} intensity={2.1} castShadow />
        <pointLight position={[-2, 1.4, 1.5]} color={palette.paper} intensity={0.65} />
        <Suspense fallback={null}><RackModel reduceMotion={reduceMotion || !inView} palette={palette} /></Suspense>
        <SceneControls autoRotate={!reduceMotion && inView} autoRotateSpeed={0.32} minPolarAngle={Math.PI / 3.1} maxPolarAngle={Math.PI / 1.9} />
      </Canvas>
    </div>
  );
}
