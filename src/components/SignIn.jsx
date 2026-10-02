/**
 * Sign in / Create account — shown before the app when no session exists.
 * One card, two modes, in the Classical style: hairline rules, outlined
 * primary button, serif welcome line.
 */
import { useState } from 'react';
import { signIn, signUp } from '../services/authService.js';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function SignIn({ onSignedIn }) {
  const [mode, setMode] = useState('signin');           // 'signin' | 'signup'
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { t, msg } = useLang();
  const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = mode === 'signin' ? await signIn(values) : await signUp(values);
    setBusy(false);
    if (result.ok) onSignedIn(result.user, mode);   // mode tells App whether this is a new account
    else setError(msg(result.error));
  }

  return (
    <main className="app" style={{ display: 'grid', placeItems: 'center', minHeight: '80vh' }}>
      <div style={{ width: 'min(420px, 100%)' }}>
        <div className="muted kicker" style={{ textAlign: 'center' }}>{t('brand')}</div>
        <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 44px)', textAlign: 'center', margin: '10px 0 6px' }}>
          {t('home.title').split('\n').map((line, i) => <span key={i} style={{ display: 'block' }}>{line}</span>)}
        </h1>
        <p className="muted" style={{ textAlign: 'center', margin: '0 0 24px' }}>
          {mode === 'signin' ? t('signin.lead') : t('signin.leadNew')}
        </p>

        <form className="card" style={{ display: 'grid', gap: 14 }} onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="a-name">{t('name')}</label>
              <input id="a-name" className="input" value={values.name} onChange={set('name')} placeholder={t('signin.namePh')} />
            </div>
          )}
          <div className="field">
            <label htmlFor="a-email">{t('email')}</label>
            <input id="a-email" className="input" type="email" value={values.email} onChange={set('email')} placeholder="you@example.com" />
          </div>
          <div className="field">
            <label htmlFor="a-pass">{t('password')}</label>
            <input id="a-pass" className="input" type="password" value={values.password} onChange={set('password')} placeholder={t('signin.passPh')} />
          </div>
          {error && <p className="note" style={{ color: 'var(--color-accent-700)', margin: 0 }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '…' : mode === 'signin' ? t('signin.submit') : t('signin.create')}
          </button>
          <hr className="hr" style={{ margin: 0 }} />
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => { setError(''); setMode(mode === 'signin' ? 'signup' : 'signin'); }}
          >
            {mode === 'signin' ? t('signin.toNew') : t('signin.toOld')}
          </button>
        </form>
      </div>
    </main>
  );
}
