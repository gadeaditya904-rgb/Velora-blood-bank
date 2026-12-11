import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Quaternion, Vector3 } from 'three';
import SceneControls from './SceneControls';

const PAIRS = Array.from({ length: 19 }, (_, index) => {
  const y = index * 0.105 - 0.94;
  const angle = index * 0.52;
  const first = new Vector3(Math.cos(angle) * 0.34, y, Math.sin(angle) * 0.34);
  const second = new Vector3(-first.x, y, -first.z);
  const direction = second.clone().sub(first);
  return {
    first: first.toArray(),
    second: second.toArray(),
    middle: first.clone().add(second).multiplyScalar(0.5).toArray(),
    length: direction.length(),
    quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize()).toArray(),
  };
});
const PARTICLES = [
  [-.88, .8, -.35], [.92, .42, -.3], [-.83, -.3, .25], [.78, -.82, .2],
  [-.58, .58, .5], [.62, -.12, -.48], [.48, .85, .35], [-.94, -.76, -.2],
  [.96, -.5, .48], [-.37, -.88, -.42], [.22, .96, -.38], [-.18, .12, .62],
];

function FloatingParticle({ position, index, reduceMotion }) {
  const particleRef = useRef(null);
  useFrame(({ clock }) => {
    if (reduceMotion || !particleRef.current) return;
    particleRef.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.42 + index) * 0.045;
  });
  return (
    <mesh ref={particleRef} position={position}>
      <sphereGeometry args={[0.018, 8, 8]} />
      <meshBasicMaterial color="#dbe4ee" transparent opacity={0.42} />
    </mesh>
  );
}

function HelixStructure({ reduceMotion }) {
  const helixRef = useRef(null);
  useFrame(({ clock }) => {
    if (reduceMotion || !helixRef.current) return;
    helixRef.current.position.y = Math.sin(clock.elapsedTime * 0.65) * 0.035;
  });
  return (
    <group ref={helixRef}>
      {PAIRS.map((pair, index) => (
        <group key={index}>
          <mesh position={pair.first}>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshPhysicalMaterial color="#b42318" roughness={0.3} clearcoat={0.28} />
          </mesh>
          <mesh position={pair.second}>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshPhysicalMaterial color="#e2e8f0" roughness={0.34} metalness={0.05} />
          </mesh>
          <mesh position={pair.middle} quaternion={pair.quaternion} scale={[1, pair.length, 1]}>
            <cylinderGeometry args={[0.012, 0.012, 1, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StaticDnaFallback() {
  return <div className="login-dna-fallback" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>;
}

export default function LoginDnaScene({ reduceMotion = false }) {
  return (
    <div className="login-dna-scene" role="img" aria-label="Three-dimensional DNA double helix illustration">
      <Canvas
        aria-hidden="true"
        dpr={[1, 1.35]}
        camera={{ position: [0, 0, 4.2], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<StaticDnaFallback />}
      >
        <ambientLight intensity={1.25} />
        <directionalLight position={[2, 3, 4]} intensity={2.1} />
        <pointLight position={[-1.8, 0, 1.5]} color="#fca5a5" intensity={0.75} />
        <HelixStructure reduceMotion={reduceMotion} />
        {PARTICLES.map((position, index) => <FloatingParticle key={index} position={position} index={index} reduceMotion={reduceMotion} />)}
        <SceneControls autoRotate={!reduceMotion} autoRotateSpeed={0.24} />
      </Canvas>
    </div>
  );
}
