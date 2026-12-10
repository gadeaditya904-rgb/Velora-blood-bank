import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({ value = 0, className = '', duration = 650 }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [displayValue, setDisplayValue] = useState(0);
  const lastValue = useRef(0);

  useEffect(() => {
    const startValue = lastValue.current;
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || startValue === target) {
      lastValue.current = target;
      setDisplayValue(target);
      return undefined;
    }
    if (typeof window.requestAnimationFrame !== 'function') {
      lastValue.current = target;
      setDisplayValue(target);
      return undefined;
    }

    let frame = 0;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = startValue + (target - startValue) * eased;
      lastValue.current = nextValue;
      setDisplayValue(nextValue);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
      else lastValue.current = target;
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, duration]);

  return (
    <span className={className} aria-label={new Intl.NumberFormat('en-IN').format(target)}>
      {new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(displayValue))}
    </span>
  );
}
