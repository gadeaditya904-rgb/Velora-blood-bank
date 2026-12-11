import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { ExtrudeGeometry, Shape } from 'three';
import SceneErrorBoundary, { useStaticScene } from './SceneErrorBoundary';

const CELLS = [
  [-.27, -.48, .16, .12], [.2, -.61, .16, .1], [.02, -.87, .16, .11],
];

function makeBagGeometry() {
  const shape = new Shape();
  shape.moveTo(-.46, 1.02);
  shape.lineTo(.46, 1.02);
  shape.quadraticCurveTo(.59, 1.02, .6, .87);
  shape.lineTo(.55, -.68);
  shape.quadraticCurveTo(.54, -.87, .35, -.98);
  shape.lineTo(.08, -1.12);
  shape.quadraticCurveTo(0, -1.16, -.08, -1.12);
  shape.lineTo(-.35, -.98);
  shape.quadraticCurveTo(-.54, -.87, -.55, -.68);
  shape.lineTo(-.6, .87);
  shape.quadraticCurveTo(-.59, 1.02, -.46, 1.02);
  return new ExtrudeGeometry(shape, { depth: .16, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .035, bevelThickness: .035, curveSegments: 8 });
}

function makeFluidGeometry() {
  const shape = new Shape();
  shape.moveTo(-.5, -.17);
  shape.lineTo(.5, -.17);
  shape.lineTo(.48, -.68);
  shape.quadraticCurveTo(.47, -.8, .3, -.89);
  shape.lineTo(.04, -1.02);
  shape.quadraticCurveTo(0, -1.04, -.04, -1.02);
  shape.lineTo(-.3, -.89);
  shape.quadraticCurveTo(-.47, -.8, -.48, -.68);
  return new ExtrudeGeometry(shape, { depth: .025, bevelEnabled: false, curveSegments: 8 });
}

function BloodBag({ reduceMotion, paused }) {
  const bag = useRef(null);
  const bodyGeometry = useMemo(makeBagGeometry, []);
  const bloodGeometry = useMemo(makeFluidGeometry, []);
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
      <mesh position={[0, 0, -.08]}>
        <primitive object={bodyGeometry} attach="geometry" />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.28} metalness={.01} clearcoat={.55} clearcoatRoughness={.2} />
      </mesh>
      <mesh position={[0, 0, .105]}>
        <primitive object={bloodGeometry} attach="geometry" />
        <meshPhysicalMaterial color="#D7263D" roughness={.3} metalness={.01} clearcoat={.5} clearcoatRoughness={.22} />
      </mesh>
      <mesh position={[-.25, 1.1, 0]}>
        <cylinderGeometry args={[.055, .055, .18, 20]} />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.3} clearcoat={.6} />
      </mesh>
      <mesh position={[.25, 1.1, 0]}>
        <cylinderGeometry args={[.055, .055, .18, 20]} />
        <meshPhysicalMaterial color="#F1F5F9" roughness={.3} clearcoat={.6} />
      </mesh>
      <mesh position={[0, .52, .177]}>
        <planeGeometry args={[.68, .3]} />
        <meshBasicMaterial color="#F1F5F9" transparent opacity={.82} />
      </mesh>
      <mesh position={[0, -1.12, .02]}>
        <cylinderGeometry args={[.045, .045, .16, 16]} />
        <meshPhysicalMaterial color="#D7263D" roughness={.24} clearcoat={.7} />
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
  const fallback = (
    <div className="blood-bag-scene-fallback" aria-hidden="true">
      <svg className="blood-bag-fallback-art" viewBox="0 0 220 300" role="presentation">
        <defs>
          <linearGradient id="bag-film" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".96" /><stop offset="1" stopColor="#F1F5F9" stopOpacity=".76" /></linearGradient>
          <linearGradient id="bag-blood" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ED4055" /><stop offset="1" stopColor="#A91D32" /></linearGradient>
          <linearGradient id="bag-glint" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <path d="M76 28h68q13 0 16 14l8 24-5 156q-1 17-16 26l-28 17q-9 5-18 0l-28-17q-15-9-16-26L52 66l8-24q3-14 16-14Z" fill="url(#bag-film)" stroke="#F1F5F9" strokeWidth="2" />
        <path d="M59 136h102l-3 85q-1 13-13 20l-27 17q-8 5-16 0l-27-17q-12-7-13-20l-3-85Z" fill="url(#bag-blood)" />
        <path d="M61 137h98" stroke="#F1F5F9" strokeOpacity=".7" strokeWidth="2" />
        <path d="M67 46q-6 17-5 35l4 92" fill="none" stroke="url(#bag-glint)" strokeWidth="7" strokeLinecap="round" />
        <rect x="75" y="81" width="70" height="34" rx="7" fill="#F1F5F9" stroke="#0B0F17" strokeOpacity=".14" />
        <text x="110" y="96" textAnchor="middle" fill="#0B0F17" fontSize="7" fontFamily="sans-serif" fontWeight="700" letterSpacing="1.2">VELORA • DONOR UNIT</text>
        <path d="M87 103h46M91 108h38" stroke="#0B0F17" strokeOpacity=".28" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M69 151h7m-7 17h7m-7 17h7m58-34h7m-7 17h7m-7 17h7" stroke="#F1F5F9" strokeOpacity=".55" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="82" y="23" width="22" height="17" rx="5" fill="#F1F5F9" stroke="#D7263D" strokeWidth="2" />
        <rect x="116" y="23" width="22" height="17" rx="5" fill="#F1F5F9" stroke="#D7263D" strokeWidth="2" />
        <path d="M101 257v16q0 7 7 7t7-7v-16" fill="none" stroke="#D7263D" strokeWidth="5" strokeLinecap="round" />
        <circle cx="91" cy="172" r="4" fill="#F1F5F9" fillOpacity=".5" />
        <circle cx="129" cy="198" r="3" fill="#F1F5F9" fillOpacity=".42" />
      </svg>
    </div>
  );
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
