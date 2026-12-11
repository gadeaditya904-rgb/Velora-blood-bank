import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import SceneErrorBoundary, { useStaticScene } from './SceneErrorBoundary';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CELLS = [
  [-1.18, .46, -.15, .75], [.98, .82, -.12, .58], [1.12, -.48, .1, .68], [-1.04, -.72, .08, .52],
];

function BloodBag({ reduceMotion, paused }) {
  const bag = useRef(null);
  const bodyGeometry = useMemo(() => new RoundedBoxGeometry(1.42, 1.98, .34, 4, .14), []);
  const bloodGeometry = useMemo(() => new RoundedBoxGeometry(1.12, .98, .12, 4, .1), []);
  useEffect(() => () => {
    bodyGeometry.dispose();
    bloodGeometry.dispose();
  }, [bodyGeometry, bloodGeometry]);
  useFrame(({ clock }, delta) => {
    const object = bag.current;
    if (!object || reduceMotion || paused) return;
    object.rotation.y += (Math.sin(clock.elapsedTime * .22) * .025 - object.rotation.y) * Math.min(1, delta * 2.2);
    object.rotation.x += (Math.sin(clock.elapsedTime * .28) * .018 - object.rotation.x) * Math.min(1, delta * 2.2);
    object.position.y = Math.sin(clock.elapsedTime * .55) * .035;
  });
  return (
    <group
      ref={bag}
    >
      <mesh position={[0, 0, 0]}>
        <primitive object={bodyGeometry} attach="geometry" />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.28} metalness={.01} clearcoat={.55} clearcoatRoughness={.2} />
      </mesh>
      <mesh position={[0, -.42, .19]}>
        <primitive object={bloodGeometry} attach="geometry" />
        <meshPhysicalMaterial color="#D7263D" roughness={.3} metalness={.01} clearcoat={.5} clearcoatRoughness={.22} />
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
          <sphereGeometry args={[.12, 12, 8]} />
          <meshStandardMaterial color="#D7263D" roughness={.38} />
        </mesh>
      ))}
    </group>
  );
}

export default function BloodBagScene({ reduceMotion = false }) {
  const sceneRef = useRef(null);
  const inView = useInView(sceneRef, { once: false, margin: '100px' });
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [webGLAvailable, setWebGLAvailable] = useState(false);
  useEffect(() => {
    const updateVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);
  const staticScene = useStaticScene(reduceMotion);
  useEffect(() => {
    if (staticScene) {
      setWebGLAvailable(false);
      return undefined;
    }

    let active = true;
    let frameId;
    try {
      if (!window.WebGLRenderingContext && !window.WebGL2RenderingContext) {
        setWebGLAvailable(false);
        return undefined;
      }
      const probe = document.createElement('canvas');
      const attributes = { alpha: true, antialias: false, powerPreference: 'low-power' };
      const context = probe.getContext('webgl2', attributes) || probe.getContext('webgl', attributes);
      if (!context) {
        setWebGLAvailable(false);
        return undefined;
      }
      context.getExtension('WEBGL_lose_context')?.loseContext();
      // Let the browser release the probe context before Three.js requests its own.
      frameId = window.requestAnimationFrame(() => {
        if (active) setWebGLAvailable(true);
      });
    } catch {
      setWebGLAvailable(false);
    }

    return () => {
      active = false;
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [staticScene]);
  const fallback = <div className="blood-bag-scene-fallback" aria-hidden="true"><span /></div>;
  return (
    <div ref={sceneRef} className="blood-bag-canvas-wrap">
    {(staticScene || !webGLAvailable || !inView || !pageVisible) ? fallback : <SceneErrorBoundary fallback={fallback}><Canvas
      fallback={fallback}
      frameloop="always"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.4], fov: 38 }}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          setWebGLAvailable(false);
        }, { once: true });
      }}
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[2.5, 3, 4]} intensity={2} color="#F1F5F9" />
      <pointLight position={[-2, 1, 1.8]} intensity={1.1} color="#D7263D" />
      <BloodBag reduceMotion={reduceMotion} paused={!inView} />
    </Canvas></SceneErrorBoundary>}
    </div>
  );
}
