import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useVelora } from '../context/VeloraContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useVelora();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          {toast.type === 'success' && <CheckCircle2 className="toast-success-icon" size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
          {toast.type === 'error' && <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
          {toast.type === 'info' && <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              padding: 0,
              opacity: 0.8,
            }}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
