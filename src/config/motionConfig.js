export const MOTION_CONFIG = Object.freeze({
  speed: 1,
  intensity: 1,
  heroParallax: 9,
  magneticStrength: 5,
  workflowPinDistance: 1400,
  stockTickerSeconds: 36,
  heroParticleCount: 8,
});

export function applyMotionConfig() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--velora-motion-speed', String(MOTION_CONFIG.speed));
  root.style.setProperty('--velora-motion-intensity', String(MOTION_CONFIG.intensity));
  root.style.setProperty('--velora-ticker-duration', `${MOTION_CONFIG.stockTickerSeconds / MOTION_CONFIG.speed}s`);
}
