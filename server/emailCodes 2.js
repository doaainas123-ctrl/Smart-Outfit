/**
 * Email codes — verify a new email address and reset a forgotten password.
 *
 * POST /api/auth/send-code   { email, purpose: 'verify' | 'reset', lang }
 *      -> emails a 6-digit code (valid 15 minutes, 5 tries)
 * POST /api/auth/check-code  { email, code, purpose }  -> { ok: true }
 * POST /api/auth/reset       { email, code, password } -> new password saved (database mode)
 *
 * Codes are kept hashed (SHA-256) in memory — restarting the server clears them.
 * Emails go out through SMTP (e.g. Gmail with an App Password) set in .env:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 * Without SMTP settings the code is printed in the server terminal (development).
 */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const TTL = 15 * 60 * 1000;
const codes = new Map();                 // 'purpose:email' -> { hash, expires, tries }
const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

let transporter = null;
async function mailer() {
  if (transporter || !process.env.SMTP_HOST) return transporter;
  const nodemailer = (await import('nodemailer')).default;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

function emailText(code, purpose, lang) {
  const ar = lang === 'ar';
  const subject = purpose === 'reset'
    ? (ar ? 'رمز إعادة تعيين كلمة المرور — Smart Outfit' : 'Your Smart Outfit password reset code')
    : (ar ? 'رمز تأكيد بريدك — Smart Outfit' : 'Confirm your email for Smart Outfit');
  const line = purpose === 'reset'
    ? (ar ? 'استخدم هذا الرمز لإعادة تعيين كلمة المرور:' : 'Use this code to reset your password:')
    : (ar ? 'استخدم هذا الرمز لتأكيد بريدك الإلكتروني:' : 'Use this code to confirm your email address:');
  const note = ar ? 'الرمز صالح لمدة 15 دقيقة. إذا لم تطلبه، تجاهل هذه الرسالة.' : 'The code is valid for 15 minutes. If you did not ask for it, ignore this email.';
  const html = `<div dir="${ar ? 'rtl' : 'ltr'}" style="font-family:Georgia,serif;max-width:460px;margin:auto;padding:28px;border:1px solid #e3ddd2;border-radius:14px;color:#201f1d">
    <p style="letter-spacing:3px;font-size:12px;color:#7d5411;margin:0 0 12px">SMART OUTFIT</p>
    <p style="font-size:16px;margin:0 0 18px">${line}</p>
    <p style="font-size:36px;letter-spacing:10px;font-weight:bold;margin:0 0 18px;color:#7d5411">${code}</p>
    <p style="font-size:13px;color:#6b6966;margin:0">${note}</p></div>`;
  return { subject, html, text: `${line} ${code}\n${note}` };
}

/** Check a code; on success it is used up. */
function consume(email, purpose, code) {
  const key = purpose + ':' + email;
  const entry = codes.get(key);
  if (!entry || entry.expires < Date.now()) { codes.delete(key); return 'The code has expired — send a new one.'; }
  if (entry.tries >= 5) { codes.delete(key); return 'Too many wrong tries — send a new code.'; }
  if (entry.hash !== sha(String(code).trim())) { entry.tries += 1; return 'That code is not correct.'; }
  codes.delete(key);
  return '';
}

export function registerEmailRoutes(app, pool) {
  app.post('/api/auth/send-code', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'verify';
    if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

    // In database mode, check the account exists (reset) or does not exist yet (verify).
    if (process.env.DATABASE_URL) {
      try {
        const { rowCount } = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
        if (purpose === 'reset' && !rowCount) return res.status(404).json({ error: 'No account with this email — create one below.' });
        if (purpose === 'verify' && rowCount) return res.status(409).json({ error: 'An account with this email already exists — sign in instead.' });
      } catch { /* database not running: carry on, the code still proves the email */ }
    }

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    codes.set(purpose + ':' + email, { hash: sha(code), expires: Date.now() + TTL, tries: 0 });
    try {
      const smtp = await mailer();
      if (!smtp) {
        console.log(`\n[email not configured] ${purpose} code for ${email}: ${code}\n`);
        return res.json({ ok: true, dev: true });
      }
      const { subject, html, text } = emailText(code, purpose, req.body?.lang);
      await smtp.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: email, subject, html, text });
      res.json({ ok: true });
    } catch (error) {
      console.error('email failed', error);
      res.status(502).json({ error: 'Could not send the email — check the address and try again.' });
    }
  });

  app.post('/api/auth/check-code', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const problem = consume(email, req.body?.purpose === 'reset' ? 'reset' : 'verify', req.body?.code || '');
    if (problem) return res.status(400).json({ error: problem });
    res.json({ ok: true });
  });

  app.post('/api/auth/reset', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    const problem = consume(email, 'reset', req.body?.code || '');
    if (problem) return res.status(400).json({ error: problem });
    try {
      const hash = await bcrypt.hash(password, 10);
      const { rowCount } = await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [hash, email]);
      if (!rowCount) return res.status(404).json({ error: 'No account with this email — create one below.' });
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: 'Could not save the new password.' });
    }
  });
}