import './Galaxy.css';

const streaks = [
  [4, 88, 13, -8, 1, -7], [9, 56, 10, -4, 1, -3], [14, 104, 15, -12, 2, 5],
  [20, 68, 11, -2, 1, -5], [26, 96, 14, -10, 1, 3], [32, 52, 9, -6, 2, 7],
  [38, 116, 16, -14, 1, -4], [44, 74, 12, -1, 1, 5], [50, 90, 13, -9, 2, -2],
  [56, 60, 10, -3, 1, 6], [62, 108, 15, -13, 1, -6], [68, 78, 11, -5, 2, 3],
  [74, 98, 14, -11, 1, -3], [80, 64, 9, -2, 1, 5], [86, 114, 16, -15, 2, -5],
  [92, 72, 12, -4, 1, 4], [97, 94, 13, -10, 1, -2],
];

/** Lightweight CSS lightfall backdrop; it avoids creating a second WebGL context. */
export default function Galaxy({ opacity = 0.72, className = '', style, disableAnimation = false }) {
  return (
    <div
      className={`galaxy-container ${className}${disableAnimation ? ' is-static' : ''}`.trim()}
      style={{ ...style, '--galaxy-opacity': opacity }}
      aria-hidden="true"
    >
      {streaks.map(([left, height, duration, delay, width, angle], index) => (
        <span
          className="lightfall-streak"
          key={index}
          style={{
            '--streak-left': `${left}%`,
            '--streak-height': `${height}px`,
            '--streak-duration': `${duration}s`,
            '--streak-delay': `${delay}s`,
            '--streak-width': `${width}px`,
            '--streak-angle': `${angle}deg`,
          }}
        />
      ))}
    </div>
  );
}
