import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useVelora } from '../context/VeloraContext';
import { PREMIUM_EASE } from '../lib/motion';
import BrandMark from './BrandMark';

const MINIMUM_DISPLAY_MS = 650;
const EXIT_DURATION_MS = 260;

export default function AppLoader() {
  const { overview } = useVelora();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [complete, setComplete] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (overview.loading) return undefined;

    let hideTimer;
    const readyTimer = window.setTimeout(() => {
      setComplete(true);
      hideTimer = window.setTimeout(
        () => setVisible(false),
        reduceMotion ? 0 : EXIT_DURATION_MS
      );
    }, Math.max(0, MINIMUM_DISPLAY_MS - (Date.now() - startedAt.current)));

    return () => {
      window.clearTimeout(readyTimer);
      window.clearTimeout(hideTimer);
    };
  }, [overview.loading, reduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="app-loader"
          role="status"
          aria-label="Loading Velora"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.01 : 0.24 } }}
        >
          <motion.div
            className="app-loader-progress"
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: complete ? 1 : 0.82 }}
            transition={{
              duration: reduceMotion ? 0.01 : complete ? 0.24 : 0.8,
              ease: PREMIUM_EASE,
            }}
          />
          <motion.div
            className="app-loader-brand"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
            animate={{
              opacity: 1,
              scale: !reduceMotion && !complete ? [1, 1.04, 1] : 1,
            }}
            transition={
              !reduceMotion && !complete
                ? { opacity: { duration: 0.35 }, scale: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } }
                : { duration: reduceMotion ? 0.01 : 0.35, ease: PREMIUM_EASE }
            }
          >
            <span className="app-loader-mark" aria-hidden="true"><BrandMark /></span>
            <span className="app-loader-name">Velora</span>
            <span className="app-loader-caption">Blood Network</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
