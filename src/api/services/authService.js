import { apiRequest, clearAuthToken, getAuthToken, setAuthToken } from '../client';
import { AUTH_ENDPOINTS } from '../config';

const AUTH_USER_KEY = 'velora_auth_user';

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

/**
 * Auth service supporting Seed Data demo login and live REST API login.
 * Never embeds secret keys or simulates live backend auth when Seed Mode is off.
 */
export const authService = {
  isAuthenticated: () => Boolean(getStoredUser() || getAuthToken()),

  getToken: () => getAuthToken(),

  getUser: () => getStoredUser(),

  async login(credentials, { useMock = false } = {}) {
    const email = String(credentials?.email || '').trim();
    const password = String(credentials?.password || '');

    if (!email || !password) {
      throw new Error('Email and password are required.');
    }

    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (password.length < 4) {
        throw new Error('Password must be at least 4 characters.');
      }
      const user = {
        name: email.toLowerCase() === 'admin@velora.org' ? 'Dr. Velora Admin' : email.split('@')[0],
        email,
        role: 'Blood Bank Coordinator',
      };
      setAuthToken('velora-demo-session');
      setStoredUser(user);
      return { user, token: 'velora-demo-session' };
    }

    const result = await apiRequest(AUTH_ENDPOINTS.login, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      forceLive: true,
    });

    if (result?.token) {
      setAuthToken(result.token);
    }
    const user = result?.user || {
      name: email.split('@')[0],
      email,
      role: 'Staff',
    };
    setStoredUser(user);
    return { ...result, user };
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
