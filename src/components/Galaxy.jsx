import './Galaxy.css';

const streaks = [
  [7, 88, 13, -8], [18, 56, 10, -4], [31, 104, 15, -12], [43, 68, 11, -2],
  [57, 96, 14, -10], [69, 52, 9, -6], [81, 116, 16, -14], [93, 74, 12, -1],
];

/** Lightweight CSS lightfall backdrop; it avoids creating a second WebGL context. */
export default function Galaxy({ opacity = 0.72, className = '', style, disableAnimation = false }) {
  return (
    <div
      className={`galaxy-container ${className}${disableAnimation ? ' is-static' : ''}`.trim()}
      style={{ ...style, '--galaxy-opacity': opacity }}
      aria-hidden="true"
    >
      {streaks.map(([left, height, duration, delay], index) => (
        <span
          className="lightfall-streak"
          key={index}
          style={{
            '--streak-left': `${left}%`,
            '--streak-height': `${height}px`,
            '--streak-duration': `${duration}s`,
            '--streak-delay': `${delay}s`,
          }}
        />
      ))}
    </div>
  );
}
