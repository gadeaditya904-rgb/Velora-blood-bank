import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import SceneControls from './SceneControls';

const TUBE_X = [-0.72, -0.24, 0.24, 0.72];

function TestTube({ x, index }) {
  const liquidHeights = [0.34, 0.43, 0.29, 0.38];
  const liquidHeight = liquidHeights[index];
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.115, 0.115, 1.12, 32, 1, true]} />
        <meshPhysicalMaterial color="#e7edf3" roughness={0.12} metalness={0.04} transmission={0.38} thickness={0.45} transparent opacity={0.62} side={2} />
      </mesh>
      <mesh position={[0, 0.07 + liquidHeight / 2, 0]}>
        <cylinderGeometry args={[0.105, 0.105, liquidHeight, 24]} />
        <meshPhysicalMaterial color="#b42318" roughness={0.24} metalness={0.02} clearcoat={0.45} />
      </mesh>
      <mesh position={[0, 1.16, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.12, 24]} />
        <meshStandardMaterial color={index % 2 ? '#d7dee7' : '#b42318'} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.56, 0.117]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

function RackModel({ reduceMotion }) {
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
        <meshStandardMaterial color="#dce3eb" roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow>
        <boxGeometry args={[2.05, 0.12, 0.68]} />
        <meshStandardMaterial color="#f7f9fb" roughness={0.35} metalness={0.06} />
      </mesh>
      {[-0.88, 0.88].map((x) => (
        <mesh key={x} position={[x, 0.18, 0]} castShadow>
          <boxGeometry args={[0.12, 0.55, 0.62]} />
          <meshStandardMaterial color="#cbd5df" roughness={0.45} />
        </mesh>
      ))}
      {TUBE_X.map((x, index) => <TestTube key={x} x={x} index={index} />)}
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
  return (
    <div className="landing-tube-rack" role="img" aria-label="Interactive 3D rack holding four screened blood samples">
      <Canvas
        aria-hidden="true"
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.22, 4.2], fov: 36 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<StaticRackFallback />}
      >
        <ambientLight intensity={1.05} />
        <directionalLight position={[2.5, 4, 3]} intensity={2.1} castShadow />
        <pointLight position={[-2, 1.4, 1.5]} color="#ffffff" intensity={0.65} />
        <Suspense fallback={null}><RackModel reduceMotion={reduceMotion} /></Suspense>
        <SceneControls autoRotate={!reduceMotion} autoRotateSpeed={0.32} minPolarAngle={Math.PI / 3.1} maxPolarAngle={Math.PI / 1.9} />
      </Canvas>
    </div>
  );
}
