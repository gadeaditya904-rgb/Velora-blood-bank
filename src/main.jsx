import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './App';
import { GOOGLE_CLIENT_ID } from './api/config';
import { applyMotionConfig } from './config/motionConfig';
import './styles/index.css';
import './styles/luxury.css';

applyMotionConfig();

// A cached HTML shell can reference a page chunk from an older deployment.
// Ask Vite for one fresh document when that happens, while preventing a loop
// if the deployment is still publishing or the chunk remains unavailable.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();

    const recoveryKey = 'velora:chunk-reload-at';
    const now = Date.now();

    try {
      const lastReload = Number(window.sessionStorage.getItem(recoveryKey) || 0);
      if (now - lastReload > 30_000) {
        window.sessionStorage.setItem(recoveryKey, String(now));
        window.location.reload();
      }
    } catch {
      // Keep the error boundary available if browser storage is disabled.
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {GOOGLE_CLIENT_ID ? (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <App />
      </GoogleOAuthProvider>
    ) : (
      <App />
    )}
  </StrictMode>
);
