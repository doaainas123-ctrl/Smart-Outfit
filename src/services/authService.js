/**
 * AuthService — sign in / sign up.
 *
 * Two modes, chosen by VITE_USE_DB (see api.js):
 *  - database on:  accounts live in PostgreSQL; the server hashes passwords
 *                  with bcrypt and returns a login token (JWT).
 *  - database off: accounts live in localStorage with SHA-256 hashed
 *                  passwords — a client-side demo only.
 * Either way the signed-in email is kept under SESSION_KEY, which
 * storageService uses to keep one store per account.
 */
import { USE_API, request, getToken, setToken } from './api.js';

/*
 * Email codes always go through the server (it is the only part that can send
 * email), in both modes. See server/emailCodes.js.
 */

/** True when an account already exists for this email. */
export function accountExists(email) {
  return readAccounts().some((a) => a.email === email.toLowerCase());
}

/**
 * Email a 6-digit code. purpose: 'verify' (new account) or 'reset' (forgot password).
 * @returns {Promise<{ok: true} | {ok: false, error: string}>}
 */
export async function sendCode(email, purpose, lang = 'en') {
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (!USE_API) {
    if (purpose === 'reset' && !accountExists(email)) return { ok: false, error: 'No account with this email — create one below.' };
    if (purpose === 'verify' && accountExists(email)) return { ok: false, error: 'An account with this email already exists — sign in instead.' };
  }
  try {
    await request('/api/auth/send-code', { method: 'POST', body: { email, purpose, lang } });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/** Check the code the user typed. */
export async function checkCode(email, code, purpose) {
  if (!/^\d{6}$/.test(String(code).trim())) return { ok: false, error: 'Enter the 6-digit code from the email.' };
  try {
    await request('/api/auth/check-code', { method: 'POST', body: { email, code, purpose } });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/** Forgot password: check the code and save the new password. */
export async function resetPassword(email, code, password) {
  if ((password || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
  if (USE_API) {
    try {
      await request('/api/auth/reset', { method: 'POST', body: { email, code, password } });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }
  const checked = await checkCode(email, code, 'reset');
  if (!checked.ok) return checked;
  const accounts = readAccounts();
  const account = accounts.find((x) => x.email === email.toLowerCase());
  if (!account) return { ok: false, error: 'No account with this email — create one below.' };
  account.passwordHash = await digest(password);
  writeAccounts(accounts);
  return { ok: true };
}

const ACCOUNTS_KEY = 'smartOutfit.accounts.v1';
const SESSION_KEY = 'smartOutfit.session.v1';
const USER_KEY = 'smartOutfit.user.v1';

/** SHA-256 hex digest of a string (local mode only). */
async function digest(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []; } catch { return []; }
}

function writeAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

/** Remember who is signed in (and their token in database mode). */
function openSession(user, token) {
  if (token) setToken(token);
  localStorage.setItem(SESSION_KEY, user.email);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Basic email shape check — the server validates again. */
export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Create an account and open a session.
 * @returns {Promise<{ok: true, user: {name, email}} | {ok: false, error: string}>}
 */
export async function signUp({ name, email, password }) {
  if (!name.trim()) return { ok: false, error: 'Enter your name.' };
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
  if ((password || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

  if (USE_API) {
    try {
      const { token, user } = await request('/api/auth/signup', { method: 'POST', body: { name, email, password } });
      openSession(user, token);
      return { ok: true, user };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email.toLowerCase())) {
    return { ok: false, error: 'An account with this email already exists — sign in instead.' };
  }
  const account = { name: name.trim(), email: email.toLowerCase(), passwordHash: await digest(password) };
  writeAccounts([...accounts, account]);
  const user = { name: account.name, email: account.email };
  openSession(user);
  return { ok: true, user };
}

/**
 * Check credentials and open a session.
 * @returns {Promise<{ok: true, user: {name, email}} | {ok: false, error: string}>}
 */
export async function signIn({ email, password }) {
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' };

  if (USE_API) {
    try {
      const { token, user } = await request('/api/auth/signin', { method: 'POST', body: { email, password } });
      openSession(user, token);
      return { ok: true, user };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  const account = readAccounts().find((a) => a.email === email.toLowerCase());
  if (!account) return { ok: false, error: 'No account with this email — create one below.' };
  if (account.passwordHash !== await digest(password || '')) {
    return { ok: false, error: 'Wrong password — try again.' };
  }
  const user = { name: account.name, email: account.email };
  openSession(user);
  return { ok: true, user };
}

/** The signed-in user, or null when there is no session. */
export function currentUser() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  if (USE_API) {
    if (!getToken()) return null;
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  }
  const account = readAccounts().find((a) => a.email === email);
  return account ? { name: account.name, email: account.email } : null;
}

/** Close the session. The account's data stays saved. */
export function signOut() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(USER_KEY);
  setToken(null);
}