/**
 * Sign in / Create account — shown before the app when no session exists.
 * One card, two modes, in the Classical style: hairline rules, outlined
 * primary button, serif welcome line.
 */
import { useState } from 'react';
import { signIn, signUp } from '../services/authService.js';

export default function SignIn({ onSignedIn }) {
  const [mode, setMode] = useState('signin');           // 'signin' | 'signup'
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = mode === 'signin' ? await signIn(values) : await signUp(values);
    setBusy(false);
    if (result.ok) onSignedIn(result.user, mode);   // mode tells App whether this is a new account
    else setError(result.error);
  }

  return (
    <main className="app" style={{ display: 'grid', placeItems: 'center', minHeight: '80vh' }}>
      <div style={{ width: 'min(420px, 100%)' }}>
        <div className="muted kicker" style={{ textAlign: 'center' }}>Smart Outfit</div>
        <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 44px)', textAlign: 'center', margin: '10px 0 6px' }}>
          Same clothes<br />New possibilities
        </h1>
        <p className="muted" style={{ textAlign: 'center', margin: '0 0 24px' }}>
          {mode === 'signin' ? 'Sign in to your wardrobe.' : 'Create your account.'}
        </p>

        <form className="card" style={{ display: 'grid', gap: 14 }} onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="a-name">Name</label>
              <input id="a-name" className="input" value={values.name} onChange={set('name')} placeholder="Your name" />
            </div>
          )}
          <div className="field">
            <label htmlFor="a-email">Email</label>
            <input id="a-email" className="input" type="email" value={values.email} onChange={set('email')} placeholder="you@example.com" />
          </div>
          <div className="field">
            <label htmlFor="a-pass">Password</label>
            <input id="a-pass" className="input" type="password" value={values.password} onChange={set('password')} placeholder="at least 6 characters" />
          </div>
          {error && <p className="note" style={{ color: 'var(--color-accent-700)', margin: 0 }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
          <hr className="hr" style={{ margin: 0 }} />
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => { setError(''); setMode(mode === 'signin' ? 'signup' : 'signin'); }}
          >
            {mode === 'signin' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}
