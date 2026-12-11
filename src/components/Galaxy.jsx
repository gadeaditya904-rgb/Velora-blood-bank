import './Galaxy.css';

/**
 * Lightweight, CSS-only star field for the landing page.
 * The previous shader created a second continuously rendered WebGL context
 * alongside the Three.js hero scene, which caused lag and context exhaustion.
 */
export default function Galaxy({ opacity = 0.72, className = '', style }) {
  return (
    <div
      className={`galaxy-container ${className}`.trim()}
      style={{ ...style, '--galaxy-opacity': opacity }}
      aria-hidden="true"
    />
  );
}
