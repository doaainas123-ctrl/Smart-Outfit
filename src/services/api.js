/**
 * api — the only place the client talks HTTP.
 *
 * The database is switched on with VITE_USE_DB=true in smart-outfit/.env.
 * When it is off (or the file runs outside Vite, like the prototype),
 * USE_API is false and the app keeps working on localStorage alone.
 */
const env = import.meta.env || {};

export const USE_API = env.VITE_USE_DB === 'true';
export const API_BASE = env.VITE_API_URL || '';   // '' = same origin (Vite proxies /api)

const TOKEN_KEY = 'smartOutfit.token.v1';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/**
 * JSON request with the login token attached.
 * Throws an Error whose message is ready to show to the user.
 */
export async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('Cannot reach the server — is it running?');
  }
  const data = await response.json().catch(() => null);
  // No JSON + 500/502/504 = the Vite proxy could not reach the server on port 4000.
  if (!data && [500, 502, 504].includes(response.status)) {
    throw new Error('Cannot reach the server — is it running?');
  }
  if (!response.ok) {
    const error = new Error((data && data.error) || 'Request failed (' + response.status + ').');
    error.status = response.status;
    throw error;
  }
  return data || {};
}