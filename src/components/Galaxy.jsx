import './Galaxy.css';

const particles = [
  [8, 22, 13, 5, -0.4, -4, 20], [19, 74, 9, 5, -1.1, 5, -17],
  [29, 39, 17, 5, -2.3, -6, 12], [38, 88, 8, 5, -3.2, 4, -19],
  [48, 17, 11, 5, -1.8, -3, 16], [57, 62, 15, 5, -4.1, 6, -14],
  [67, 31, 8, 5, -2.7, -5, 18], [76, 82, 13, 5, -0.9, 3, -16],
  [86, 45, 10, 5, -3.7, -4, 17], [94, 13, 16, 5, -1.4, 5, -12],
  [42, 52, 7, 5, -4.5, 4, 14], [72, 8, 9, 5, -2.9, -5, -15],
];

/** Lightweight CSS crimson-flow backdrop; no extra WebGL context. */
export default function Galaxy({ opacity = 0.72, className = '', style, disableAnimation = false }) {
  return (
    <div
      className={`galaxy-container ${className}${disableAnimation ? ' is-static' : ''}`.trim()}
      style={{ ...style, '--galaxy-opacity': opacity }}
      aria-hidden="true"
    >
      {particles.map(([left, top, size, duration, delay, driftX, driftY], index) => (
        <span
          className="crimson-flow-particle"
          key={index}
          style={{
            '--particle-left': `${left}%`,
            '--particle-top': `${top}%`,
            '--particle-size': `${size}px`,
            '--particle-duration': `${duration}s`,
            '--particle-delay': `${delay}s`,
            '--particle-drift-x': `${driftX}px`,
            '--particle-drift-y': `${driftY}px`,
          }}
        />
      ))}
    </div>
  );
}
