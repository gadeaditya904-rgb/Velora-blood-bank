import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useVelora } from '../context/VeloraContext';
import { MOTION_CONFIG } from '../config/motionConfig';
import { PREMIUM_EASE } from '../lib/motion';
import BrandMark from './BrandMark';
import Galaxy from './Galaxy';

const MINIMUM_DISPLAY_MS = 180;
const EXIT_DURATION_MS = 140;
const MAXIMUM_DISPLAY_MS = 650;

export default function AppLoader() {
  const { overview } = useVelora();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [complete, setComplete] = useState(false);
  const startedAt = useRef(Date.now());
  const finishedIntro = useRef(false);

  useEffect(() => {
    let hideTimer;
    let readyTimer;
    const finishIntro = () => {
      if (finishedIntro.current) return;
      finishedIntro.current = true;
      setComplete(true);
      hideTimer = window.setTimeout(
        () => setVisible(false),
        reduceMotion ? 0 : EXIT_DURATION_MS
      );
    };

    if (!overview.loading) {
      readyTimer = window.setTimeout(
        finishIntro,
        Math.max(0, MINIMUM_DISPLAY_MS - (Date.now() - startedAt.current))
      );
    }
    const maximumTimer = window.setTimeout(
      finishIntro,
      Math.max(0, MAXIMUM_DISPLAY_MS - (Date.now() - startedAt.current))
    );

    return () => {
      window.clearTimeout(readyTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(maximumTimer);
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
          <Galaxy className="app-loader-lightfall" opacity={0.95} disableAnimation={reduceMotion} />
          <motion.div
            className="app-loader-brand"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
            animate={{
              opacity: 1,
              scale: !reduceMotion && !complete ? [1, 1.04, 1] : 1,
            }}
            transition={
              !reduceMotion && !complete
                ? { opacity: { duration: 0.35 / MOTION_CONFIG.speed }, scale: { duration: 2.4 / MOTION_CONFIG.speed, repeat: Infinity, ease: 'easeInOut' } }
                : { duration: reduceMotion ? 0.01 : 0.35, ease: PREMIUM_EASE }
            }
          >
            <span className="app-loader-mark" aria-hidden="true"><BrandMark /><i className="app-loader-drop-fill" /></span>
            <span className="app-loader-name">Velora</span>
            <span className="app-loader-caption">Blood Network</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
