/*AuthService — sign in / sign up for the prototype.*/
const ACCOUNTS_KEY = 'smartOutfit.accounts.v1';
const SESSION_KEY = 'smartOutfit.session.v1';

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

/** Basic email shape check — real validation belongs on the server. */
export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/*Create an account and open a session. */
export async function signUp({ name, email, password }) {
  if (!name.trim()) return { ok: false, error: 'Enter your name.' };
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
  if ((password || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email.toLowerCase())) {
    return { ok: false, error: 'An account with this email already exists — sign in instead.' };
  }
  const account = { name: name.trim(), email: email.toLowerCase(), passwordHash: await digest(password) };
  writeAccounts([...accounts, account]);
  localStorage.setItem(SESSION_KEY, account.email);
  return { ok: true, user: { name: account.name, email: account.email } };
}

/*Check credentials and open a session. */
export async function signIn({ email, password }) {
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
  const account = readAccounts().find((a) => a.email === email.toLowerCase());
  if (!account) return { ok: false, error: 'No account with this email — create one below.' };
  if (account.passwordHash !== await digest(password || '')) {
    return { ok: false, error: 'Wrong password — try again.' };
  }
  localStorage.setItem(SESSION_KEY, account.email);
  return { ok: true, user: { name: account.name, email: account.email } };
}

/** The signed-in user, or null when there is no session. */
export function currentUser() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const account = readAccounts().find((a) => a.email === email);
  return account ? { name: account.name, email: account.email } : null;
}

/** Close the session. Wardrobe data stays untouched. */
export function signOut() {
  localStorage.removeItem(SESSION_KEY);
}