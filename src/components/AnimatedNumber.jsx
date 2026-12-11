import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({
  value = 0,
  className = '',
  duration = 650,
  startOnView = false,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const numberRef = useRef(null);
  const [hasEnteredView, setHasEnteredView] = useState(!startOnView);
  const [displayValue, setDisplayValue] = useState(0);
  const lastValue = useRef(0);

  useEffect(() => {
    if (!startOnView) {
      setHasEnteredView(true);
      return undefined;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return undefined;
    }

    const element = numberRef.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setHasEnteredView(true);
      observer.disconnect();
    }, { threshold: 0.25 });

    observer.observe(element);
    return () => observer.disconnect();
  }, [startOnView]);

  useEffect(() => {
    if (!hasEnteredView) return undefined;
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
  }, [target, duration, hasEnteredView]);

  return (
    <span ref={numberRef} className={className} aria-label={new Intl.NumberFormat('en-IN').format(target)}>
      {new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(displayValue))}
    </span>
  );
}
