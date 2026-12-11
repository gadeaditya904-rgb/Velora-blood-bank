import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CELLS = [
  [-1.18, .46, -.15, .75], [.98, .82, -.12, .58], [1.12, -.48, .1, .68], [-1.04, -.72, .08, .52],
];

function BloodBag({ reduceMotion, paused }) {
  const bag = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  useFrame(({ clock }, delta) => {
    const object = bag.current;
    if (!object || reduceMotion || paused) return;
    object.rotation.y += (pointer.current.x * .12 + Math.sin(clock.elapsedTime * .22) * .025 - object.rotation.y) * Math.min(1, delta * 2.2);
    object.rotation.x += (-pointer.current.y * .08 + Math.sin(clock.elapsedTime * .28) * .018 - object.rotation.x) * Math.min(1, delta * 2.2);
    object.position.y = Math.sin(clock.elapsedTime * .55) * .035;
  });
  return (
    <group
      ref={bag}
      onPointerMove={(event) => { pointer.current.x = event.pointer.x; pointer.current.y = event.pointer.y; }}
      onPointerLeave={() => { pointer.current.x = 0; pointer.current.y = 0; }}
    >
      <mesh position={[0, 0, 0]} castShadow>
        <primitive object={new RoundedBoxGeometry(1.42, 1.98, .34, 8, .18)} attach="geometry" />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.2} metalness={.02} clearcoat={1} clearcoatRoughness={.12} transmission={.08} thickness={.3} transparent opacity={.88} />
      </mesh>
      <mesh position={[0, -.42, .19]} castShadow>
        <primitive object={new RoundedBoxGeometry(1.12, .98, .12, 8, .12)} attach="geometry" />
        <meshPhysicalMaterial color="#D7263D" roughness={.24} metalness={.02} clearcoat={.85} clearcoatRoughness={.16} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[.15, .15, .24, 32]} />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.22} clearcoat={.8} />
      </mesh>
      <mesh position={[-.42, -1.06, .04]}>
        <cylinderGeometry args={[.075, .075, .24, 24]} />
        <meshPhysicalMaterial color="#D7263D" roughness={.24} clearcoat={.8} />
      </mesh>
      <mesh position={[.42, -1.06, .04]}>
        <cylinderGeometry args={[.075, .075, .24, 24]} />
        <meshPhysicalMaterial color="#D7263D" roughness={.24} clearcoat={.8} />
      </mesh>
      <mesh position={[0, .54, .18]}>
        <planeGeometry args={[.74, .32]} />
        <meshBasicMaterial color="#F1F5F9" transparent opacity={.82} />
      </mesh>
      {CELLS.map(([x, y, z, scale], index) => (
        <mesh key={index} position={[x, y, z]} scale={scale}>
          <sphereGeometry args={[.12, 24, 16]} />
          <meshPhysicalMaterial color="#D7263D" roughness={.27} clearcoat={.8} />
        </mesh>
      ))}
    </group>
  );
}

export default function BloodBagScene({ reduceMotion = false }) {
  const sceneRef = useRef(null);
  const inView = useInView(sceneRef, { once: false, margin: '100px' });
  return (
    <div ref={sceneRef} className="blood-bag-canvas-wrap">
    <Canvas
      frameloop={inView ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.4], fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      aria-hidden="true"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[2.5, 3, 4]} intensity={2.3} color="#F1F5F9" />
      <pointLight position={[-2, 1, 1.8]} intensity={1.4} color="#D7263D" />
      <pointLight position={[2, -1.5, -1]} intensity={.8} color="#F1F5F9" />
      <BloodBag reduceMotion={reduceMotion} paused={!inView} />
    </Canvas>
    </div>
  );
}
