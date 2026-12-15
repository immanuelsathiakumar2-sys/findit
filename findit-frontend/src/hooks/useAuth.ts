import { useEffect, useState } from 'react';
import type { AuthForm, AuthUser } from '../types';
import {
  ALERTS_EVT,
  ALERTS_KEY,
  AUTH_EVT,
  AccountError,
  SAVED_EVT,
  SAVED_KEY,
  USER_KEY,
  fetchMe,
  getToken,
  serverSignIn,
  serverSignOut,
  setToken,
  syncAfterSignIn,
  writeList,
} from '../lib/account';

const read = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

const write = (user: AuthUser | null, remember = true): void => {
  try {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    if (user) (remember ? localStorage : sessionStorage).setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(AUTH_EVT));
};

const localUser = (email: string, name?: string): AuthUser => {
  const cleanEmail = email.trim().toLowerCase();
  const fallbackName = cleanEmail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'FindIt Member';
  const displayName = (name?.trim() || fallbackName).replace(/\b\w/g, (c) => c.toUpperCase());
  return { name: displayName, email: cleanEmail, signedInAt: Date.now(), local: true };
};

/** Signs out: ends the server session and clears the account's copies of saved products and alerts from this browser. */
function signOut(): void {
  const token = getToken();
  const wasServer = Boolean(token) || read()?.local === false;
  if (token) void serverSignOut(token);
  setToken(null);
  if (wasServer) {
    writeList(SAVED_KEY, [], SAVED_EVT);
    writeList(ALERTS_KEY, [], ALERTS_EVT);
  }
  write(null);
}

/* Once per page load: check the stored session is still valid, and pull the account's lists. */
let verified = false;
function verifySession(): void {
  if (verified) return;
  verified = true;
  if (!getToken()) return;
  fetchMe()
    .then((user) => {
      const remember = Boolean(localStorage.getItem(USER_KEY));
      write({ ...user, local: false }, remember);
      return syncAfterSignIn();
    })
    .catch((e) => {
      if (e instanceof AccountError && (e.status === 401 || e.code === 'no-database')) signOut();
    });
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(read);

  useEffect(() => {
    verifySession();
    const sync = () => setUser(read());
    window.addEventListener(AUTH_EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUTH_EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  /** Throws AccountError with a message to show when the server says no (wrong password, email taken...). */
  const signIn = async (form: AuthForm): Promise<void> => {
    const res = await serverSignIn(form);
    if (!res) {
      write(localUser(form.email, form.mode === 'signup' ? form.name : undefined), form.remember);
      return;
    }
    setToken(res.token, form.remember);
    write({ ...res.user, local: false }, form.remember);
    await syncAfterSignIn().catch(() => undefined);
  };

  return { user, signIn, signOut };
}
