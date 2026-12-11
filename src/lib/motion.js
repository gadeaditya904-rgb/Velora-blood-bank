import { MOTION_CONFIG } from '../config/motionConfig';

export const PREMIUM_EASE = [0.22, 1, 0.36, 1];

export const routeVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38 / MOTION_CONFIG.speed, ease: PREMIUM_EASE },
  },
  exit: {
    opacity: 0,
    y: 0,
    transition: { duration: 0.18 / MOTION_CONFIG.speed, ease: 'easeIn' },
  },
};

export const reducedRouteVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.01 } },
  exit: { opacity: 0, transition: { duration: 0.01 } },
};

export const staggerContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 / MOTION_CONFIG.speed, delayChildren: 0.04 / MOTION_CONFIG.speed },
  },
};

export const revealItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38 / MOTION_CONFIG.speed, ease: PREMIUM_EASE },
  },
};

export const reducedRevealItemVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.01 } },
};
