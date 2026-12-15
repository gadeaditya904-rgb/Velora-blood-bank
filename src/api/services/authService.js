import { apiRequest, clearAuthToken, getAuthToken, setAuthToken } from '../client';
import { AUTH_ENDPOINTS } from '../config';

const AUTH_USER_KEY = 'velora_auth_user';
const MOCK_USERS_KEY = 'velora_demo_accounts_v1';
const PASSWORD_ITERATIONS = 120000;

export function getStoredUser() {
  try {
    const raw = sessionStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function readDemoAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || '[]');
    return Array.isArray(accounts) ? accounts : [];
  } catch {
    return [];
  }
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  return new Uint8Array(hex.match(/.{1,2}/g).map((byte) => Number.parseInt(byte, 16)));
}

async function hashPassword(password, saltHex) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable in this browser. Use localhost or HTTPS.');
  }
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PASSWORD_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function finishDemoSession(user) {
  const token = 'velora-demo-session';
  setAuthToken(token);
  setStoredUser(user);
  return { user, token };
}

/** Auth service for the local demo store and a real backend registration/login API. */
export const authService = {
  isAuthenticated: () => Boolean(getStoredUser() || getAuthToken()),
  getToken: () => getAuthToken(),
  getUser: () => getStoredUser(),

  async register(credentials, { useMock = false } = {}) {
    const name = String(credentials?.name || '').trim();
    const email = String(credentials?.email || '').trim().toLowerCase();
    const password = String(credentials?.password || '');

    if (!name) throw new Error('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
    if (password.length < 8) throw new Error('Use a password with at least 8 characters.');

    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (email === 'admin@velora.org') throw new Error('That email is reserved for the demo administrator.');
      const accounts = readDemoAccounts();
      if (accounts.some((account) => account.email === email)) {
        throw new Error('An account with this email already exists in this browser.');
      }
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const passwordHash = await hashPassword(password, salt);
      const user = { name, email, role: 'Blood Bank Coordinator' };
      try {
        localStorage.setItem(MOCK_USERS_KEY, JSON.stringify([
          ...accounts,
          { ...user, salt, passwordHash },
        ]));
      } catch {
        throw new Error('This browser could not save the demo account. Check local storage settings.');
      }
      return finishDemoSession(user);
    }

    const result = await apiRequest(AUTH_ENDPOINTS.register, {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
      forceLive: true,
    });
    if (result?.token) setAuthToken(result.token);
    const user = result?.user || { name, email, role: 'Staff' };
    setStoredUser(user);
    return { ...result, user };
  },

  async login(credentials, { useMock = false } = {}) {
    const email = String(credentials?.email || '').trim().toLowerCase();
    const password = String(credentials?.password || '');
    if (!email || !password) throw new Error('Email and password are required.');

    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (email === 'admin@velora.org' && password === 'velora123') {
        return finishDemoSession({
          name: 'Dr. Velora Admin',
          email,
          role: 'Blood Bank Coordinator',
        });
      }
      const account = readDemoAccounts().find((entry) => entry.email === email);
      if (!account || (await hashPassword(password, account.salt)) !== account.passwordHash) {
        throw new Error('Email or password is incorrect. Create a demo account or use the demo credentials.');
      }
      const { name, role } = account;
      return finishDemoSession({ name, email, role });
    }

    const result = await apiRequest(AUTH_ENDPOINTS.login, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      forceLive: true,
    });
    if (result?.token) setAuthToken(result.token);
    const user = result?.user || { name: email.split('@')[0], email, role: 'Staff' };
    setStoredUser(user);
    return { ...result, user };
  },

  async loginWithGoogle(credential) {
    if (!credential) throw new Error('Google did not return a sign-in credential. Please try again.');

    // Google credentials are always exchanged with the real backend. They are
    // never accepted as a Velora session and never handled by the seed store.
    const result = await apiRequest(AUTH_ENDPOINTS.google, {
      method: 'POST',
      body: JSON.stringify({ credential }),
      forceLive: true,
    });
    const token = result?.token || result?.access;
    const user = result?.user;

    if (
      typeof token !== 'string' ||
      !token.trim() ||
      token === credential ||
      !user ||
      typeof user !== 'object' ||
      typeof user.email !== 'string' ||
      !user.email.trim()
    ) {
      throw new Error(
        'Google verified your identity, but the Velora server did not return a valid application session. Check the backend response.'
      );
    }

    setAuthToken(token);
    setStoredUser(user);
    return { token, user };
  },

  async logout({ useMock = false } = {}) {
    try {
      if (!useMock && getAuthToken()) {
        await apiRequest(AUTH_ENDPOINTS.logout, {
          method: 'POST',
          forceLive: true,
        }).catch(() => {});
      }
    } finally {
      clearAuthToken();
      setStoredUser(null);
    }
  },

  async getCurrentUser() {
    return apiRequest(AUTH_ENDPOINTS.profile, {
      method: 'GET',
      forceLive: true,
    });
  },
};
