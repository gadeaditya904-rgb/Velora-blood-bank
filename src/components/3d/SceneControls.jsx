import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export default function SceneControls({ autoRotate = false, autoRotateSpeed = 0.3, minPolarAngle, maxPolarAngle }) {
  const controlsRef = useRef(null);
  const { camera, gl } = useThree();

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = autoRotateSpeed;
    controls.minPolarAngle = minPolarAngle ?? 0;
    controls.maxPolarAngle = maxPolarAngle ?? Math.PI;
    controlsRef.current = controls;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, autoRotate, autoRotateSpeed, minPolarAngle, maxPolarAngle]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.autoRotate = autoRotate;
    controls.update(delta);
  });

  return null;
}
