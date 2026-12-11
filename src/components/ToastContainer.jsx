import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useVelora } from '../context/VeloraContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useVelora();
  const reduceMotion = useReducedMotion();

  return (
    <div className="toast-stack" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            className={`toast ${toast.type}`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 20, y: -6 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 12 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {toast.type === 'success' && <CheckCircle2 className="toast-success-icon" size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
            {toast.type === 'error' && <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
            {toast.type === 'info' && <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
            <span style={{ flex: 1 }}>{toast.message}</span>
            <span className="toast-progress" aria-hidden="true" />
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--paper)',
                cursor: 'pointer',
                padding: 0,
                opacity: 0.8,
              }}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
