/**
 * Sign in / Create account / Forgot password — shown before the app when no session exists.
 *
 * Steps (one card):
 *   signin  ── "Forgot password?" ──> forgot (email) ──> reset (code + new password) ──> signin
 *   signup  ── valid details ──> verify (6-digit code emailed) ──> account created ──> app
 * The emailed code proves the address is real and belongs to the user.
 */
import { useState } from 'react';
import { signIn, signUp, sendCode, checkCode, resetPassword } from '../services/authService.js';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function SignIn({ onSignedIn }) {
  const [mode, setMode] = useState('signin');   // 'signin' | 'signup' | 'verify' | 'forgot' | 'reset'
  // Stores all authentication form values, including password confirmation
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    code: '',
    newPassword: '',
  });

  // Controls password visibility for the different authentication fields
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const { t, msg, lang } = useLang();
  const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event.target.value }));
  const go = (next) => { setError(''); setInfo(''); setMode(next); };

  async function run(task) {
    setBusy(true); setError('');
    try { await task(); } finally { setBusy(false); }
  }

  const submit = (event) => {
    event.preventDefault();
    run(async () => {
      if (mode === 'signin') {
        const r = await signIn(values);
        return r.ok ? onSignedIn(r.user, 'signin') : setError(msg(r.error));
      }
      if (mode === 'signup') {
        // check the details first, then prove the email with a code
        if (!values.name.trim()) return setError(msg('Enter your name.'));
        if ((values.password || '').length < 6) return setError(msg('Password must be at least 6 characters.'));
        // Prevents account creation when the password confirmation does not match
        if (values.password !== values.confirmPassword) {
          return setError(
            lang === 'ar'
              ? 'كلمتا المرور غير متطابقتين.'
              : 'Passwords do not match.'
          );
        }
        const r = await sendCode(values.email, 'verify', lang);
        if (!r.ok) return setError(msg(r.error));
        setValues((v) => ({ ...v, code: '' })); setMode('verify'); setInfo(t('auth.sent', { email: values.email }));
        return;
      }
      if (mode === 'verify') {
        const c = await checkCode(values.email, values.code, 'verify');
        if (!c.ok) return setError(msg(c.error));
        const r = await signUp(values);
        return r.ok ? onSignedIn(r.user, 'signup') : setError(msg(r.error));
      }
      if (mode === 'forgot') {
        const r = await sendCode(values.email, 'reset', lang);
        if (!r.ok) return setError(msg(r.error));
        setValues((v) => ({ ...v, code: '', newPassword: '' })); setMode('reset'); setInfo(t('auth.sent', { email: values.email }));
        return;
      }
      if (mode === 'reset') {
        const r = await resetPassword(values.email, values.code, values.newPassword);
        if (!r.ok) return setError(msg(r.error));
        setValues((v) => ({ ...v, password: '', code: '', newPassword: '' })); setMode('signin'); setInfo(t('auth.resetDone'));
      }
    });
  };

  const resend = () => run(async () => {
    const r = await sendCode(values.email, mode === 'reset' ? 'reset' : 'verify', lang);
    if (r.ok) setInfo(t('auth.sent', { email: values.email })); else setError(msg(r.error));
  });

  const lead = { signin: t('signin.lead'), signup: t('signin.leadNew'), verify: t('auth.verifyLead'), forgot: t('auth.forgotLead'), reset: t('auth.resetLead') }[mode];
  const submitLabel = { signin: t('signin.submit'), signup: t('auth.continue'), verify: t('auth.verifyBtn'), forgot: t('auth.sendCode'), reset: t('auth.saveNew') }[mode];

  // Renders a centered authentication page that matches the main site theme.
  return (
    <main className = "app auth-page">
      {/* Keeps the authentication content at a comfortable readable width */ }
      <div className = "auth-shell">
        <div className="muted kicker" style={{ textAlign: 'center' }}>{t('brand')}</div>
        <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 44px)', textAlign: 'center', margin: '10px 0 6px' }}>
          {mode === 'forgot' || mode === 'reset' ? t('auth.forgotTitle')
            : mode === 'verify' ? t('auth.verifyTitle')
              : t('home.title').split('\n').map((line, i) => <span key={i} style={{ display: 'block' }}>{line}</span>)}
        </h1>
        <p className="muted" style={{ textAlign: 'center', margin: '0 0 24px' }}>{lead}</p>

  {/* Styles the authentication form as a dedicated luxury card */ }
  <form className="card auth-card" onSubmit={submit}>
    {mode === 'signup' && (
      <div className="field">
        <label htmlFor="a-name">{t('name')}</label>
        <input id="a-name" className="input" value={values.name} onChange={set('name')} placeholder={t('signin.namePh')} />
      </div>
    )}

    {(mode === 'signin' || mode === 'signup' || mode === 'forgot') && (
      <div className="field">
        <label htmlFor="a-email">{t('email')}</label>
        <input id="a-email" className="input" type="email" autoComplete="email" value={values.email} onChange={set('email')} placeholder="you@example.com" />
      </div>
    )}

    {/* Shows the password field for sign in and account creation */}
    {(mode === 'signin' || mode === 'signup') && (
      <div className="field">
        <div className="row-between" style={{ alignItems: 'baseline' }}>
          <label htmlFor="a-pass">{t('password')}</label>

          {mode === 'signin' && (
            <button
              type="button"
              className="link-btn"
              onClick={() => go('forgot')}
            >
              {t('auth.forgot')}
            </button>
          )}
        </div>

        {/* Keeps the password visibility button inside the input area */}
        <div className="auth-password-wrap">
          <input
            id="a-pass"
            className="input"
            type={showPassword ? 'text' : 'password'}
            autoComplete={
              mode === 'signin' ? 'current-password' : 'new-password'
            }
            value={values.password}
            onChange={set('password')}
            placeholder={t('signin.passPh')}
            required
          />

          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword
              ? lang === 'ar'
                ? 'إخفاء'
                : 'Hide'
              : lang === 'ar'
                ? 'إظهار'
                : 'Show'}
          </button>
        </div>

        {/* Reminds new users about the minimum password length */}
        {mode === 'signup' && (
          <span className="auth-password-hint">
            {lang === 'ar'
              ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
              : 'Password must be at least 6 characters.'}
          </span>
        )}
      </div>
    )}

    {/* Confirms the password only when creating a new account */}
    {mode === 'signup' && (
      <div className="field">
        <label htmlFor="a-confirm-pass">
          {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}
        </label>

        <div className="auth-password-wrap">
          <input
            id="a-confirm-pass"
            className="input"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={set('confirmPassword')}
            placeholder={
              lang === 'ar'
                ? 'أعد كتابة كلمة المرور'
                : 'Re-enter your password'
            }
            required
          />

          <button
            type="button"
            className="auth-password-toggle"
            onClick={() =>
              setShowConfirmPassword((visible) => !visible)
            }
            aria-label={
              showConfirmPassword
                ? 'Hide password confirmation'
                : 'Show password confirmation'
            }
          >
            {showConfirmPassword
              ? lang === 'ar'
                ? 'إخفاء'
                : 'Hide'
              : lang === 'ar'
                ? 'إظهار'
                : 'Show'}
          </button>
        </div>
      </div>
    )}

    {(mode === 'verify' || mode === 'reset') && (
      <div className="field">
        <label htmlFor="a-code">{t('auth.code')}</label>
        <input id="a-code" className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          value={values.code} onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.replace(/\D/g, '') }))} placeholder="••••••" />
      </div>
    )}

    {/* Allows users to show or hide the new password during password reset */}
    {mode === 'reset' && (
      <div className="field">
        <label htmlFor="a-new">{t('auth.newPass')}</label>

        <div className="auth-password-wrap">
          <input
            id="a-new"
            className="input"
            type={showNewPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={values.newPassword}
            onChange={set('newPassword')}
            placeholder={t('signin.passPh')}
            required
          />

          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowNewPassword((visible) => !visible)}
            aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
          >
            {showNewPassword
              ? lang === 'ar'
                ? 'إخفاء'
                : 'Hide'
              : lang === 'ar'
                ? 'إظهار'
                : 'Show'}
          </button>
        </div>
      </div>
    )}

    {info && !error && <p className="auth-info">{info}</p>}
    {error && <p className="notice-red" style={{ margin: 0 }}>{error}</p>}

    <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? '…' : submitLabel}</button>

    {(mode === 'verify' || mode === 'reset') && (
      <button type="button" className="link-btn" style={{ justifySelf: 'center' }} disabled={busy} onClick={resend}>{t('auth.resend')}</button>
    )}

    <hr className="hr" style={{ margin: 0 }} />
    {mode === 'signin' || mode === 'signup' ? (
      <button type="button" className="btn btn-ghost btn-block" onClick={() => go(mode === 'signin' ? 'signup' : 'signin')}>
        {mode === 'signin' ? t('signin.toNew') : t('signin.toOld')}
      </button>
    ) : (
      <button type="button" className="btn btn-ghost btn-block" onClick={() => go(mode === 'verify' ? 'signup' : 'signin')}>
        {t('auth.back')}
      </button>
    )}
  </form>
      </div>
    </main>
  );
}
