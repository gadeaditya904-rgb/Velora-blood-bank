import './Galaxy.css';

const particles = [
  [8, 22, 13, 9, 18, -4, 20], [19, 74, 9, 15, 24, 5, -17],
  [29, 39, 17, 10, 21, -6, 12], [38, 88, 8, 14, 18, 4, -19],
  [48, 17, 11, 12, 23, -3, 16], [57, 62, 15, 11, 22, 6, -14],
  [67, 31, 8, 17, 19, -5, 18], [76, 82, 13, 10, 25, 3, -16],
  [86, 45, 10, 13, 20, -4, 17], [94, 13, 16, 16, 24, 5, -12],
  [42, 52, 7, 12, 17, 4, 14], [72, 8, 9, 15, 21, -5, -15],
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
