/**
 * LanguageContext — English / Arabic switch for the whole app.
 *
 *  - The choice is kept in localStorage ('smartOutfit.lang').
 *  - Arabic sets <html dir="rtl" lang="ar">, so the layout mirrors and the
 *    Amiri font is applied (see app.css).
 *  - useLang() gives every component: t(key, vars), L (label tables),
 *    note() / msg() to translate texts produced by the services, and
 *    formatDate() which always uses the Gregorian calendar.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LABELS, STRINGS, MESSAGES_AR, SAMPLE_POSTS_AR } from './strings.js';

const KEY = 'smartOutfit.lang';
const LangContext = createContext(null);

/** English colour label -> palette key (the services write English labels). */
const COLOUR_BY_LABEL = Object.fromEntries(Object.entries(LABELS.en.color).map(([key, label]) => [label, key]));

function build(lang, setLang) {
  const dict = STRINGS[lang];
  const L = LABELS[lang];
  const ar = lang === 'ar';

  /** Look up a text and fill its {placeholders}. Falls back to English, then to the key. */
  function t(key, vars = {}) {
    const value = dict[key] ?? STRINGS.en[key] ?? key;
    if (typeof value === 'function') return value(vars);
    return value.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? ''));
  }

  const label = (table, value) => (L[table] && L[table][value]) || value;
  const colourName = (english) => label('color', COLOUR_BY_LABEL[english] || english);

  /** Translate one scoring reason produced by colourMatching / outfitGenerator. */
  function note(text) {
    if (!ar) return text;
    let m;
    const C = colourName;
    if ((m = text.match(/^(\w+) on (\w+) — tonal match$/))) return `${C(m[1])} مع ${C(m[2])} — تدرّج من نفس اللون`;
    if ((m = text.match(/^(\w+) with (\w+) — neutral anchor$/))) return `${C(m[1])} مع ${C(m[2])} — لون محايد يوازن الإطلالة`;
    if ((m = text.match(/^(\w+) and (\w+) — analogous hues$/))) return `${C(m[1])} و${C(m[2])} — ألوان متجاورة`;
    if ((m = text.match(/^(\w+) and (\w+) — complementary contrast$/))) return `${C(m[1])} و${C(m[2])} — تباين متكامل`;
    if ((m = text.match(/^(\w+) and (\w+) — hues compete$/))) return `${C(m[1])} و${C(m[2])} — ألوان متنافسة`;
    if ((m = text.match(/^(\w+) and (\w+) — workable$/))) return `${C(m[1])} و${C(m[2])} — تنسيق مقبول`;
    if (text.startsWith('Neutral undertone')) return 'بشرة محايدة — لا قيود على الألوان';
    const tone = (word) => L.toneDef[word[0].toUpperCase() + word.slice(1)] || word;
    if ((m = text.match(/^Suits a (\w+) undertone$/))) return `يناسب البشرة ${tone(m[1])}`;
    if ((m = text.match(/^(\d+) colours? pull against a (\w+) undertone$/))) {
      const n = Number(m[1]);
      return `${n === 1 ? 'لون واحد لا ينسجم' : n === 2 ? 'لونان لا ينسجمان' : `${n} ألوان لا تنسجم`} مع البشرة ${tone(m[2])}`;
    }
    const cap = (word) => word[0].toUpperCase() + word.slice(1);
    if ((m = text.match(/^Matches a (\w+) mood$/))) return `يناسب المزاج ${L.moodDef[cap(m[1])] || m[1]}`;
    if ((m = text.match(/^Leans (\w+)$/))) return `يميل إلى المزاج ${L.moodDef[cap(m[1])] || m[1]}`;
    if (text === 'Mixes freely across styles') return 'يمزج بين الأنماط بحرية';
    if (text === 'Warm layer for winter') return 'طبقة دافئة للشتاء';
    if (text === 'Accessory chosen to match the colours') return 'إكسسوار مختار ليناسب الألوان';
    if ((m = text.match(/^Reads as (\w+)$/))) return `بطابع ${L.style[cap(m[1])] || m[1]}`;
    if ((m = text.match(/^Close to (\w+)$/))) return `قريب من الطابع ال${L.style[cap(m[1])] || m[1]}`;
    return text;
  }

  /** Translate an error / message sentence produced by a service. */
  function msg(text) {
    if (!ar || !text) return text;
    const hit = MESSAGES_AR.find(([start]) => text.startsWith(start));
    return hit ? hit[1] : text;
  }

  /** The name given to a generated look. */
  function lookName({ style, mood, occasion }) {
    if (!ar) {
      const s = style === 'All' ? 'look' : style.toLowerCase();
      return `${mood} ${s} for ${occasion.toLowerCase()}`;
    }
    const s = style === 'All' ? '' : ` ${L.styleFem[style] || style}`;
    return `إطلالة${s} ${L.moodFem[mood] || mood} ${L.occFor[occasion] || occasion}`;
  }

  /** Display fields of a community post (demo posts have Arabic versions). */
  function post(p) {
    const extra = ar ? SAMPLE_POSTS_AR[p.outfitName] : null;
    return extra && !p.mine ? { ...p, ...extra } : p;
  }

  /** Date as weekday + d/m, always Gregorian (ar-SA alone would use the Hijri calendar). */
  function formatDate(iso, options = { weekday: 'short', day: 'numeric', month: 'numeric' }) {
    const locale = ar ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
    return new Date(iso + 'T12:00:00').toLocaleDateString(locale, options);
  }

  return {
    lang, ar, dir: ar ? 'rtl' : 'ltr', L, t, label, note, msg, lookName, post, formatDate,
    toggle: () => setLang(ar ? 'en' : 'ar')
  };
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en'; } catch { return 'en'; }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = lang === 'ar' ? 'سمارت أوتفت — تنسيق الخزانة' : 'Smart Outfit — Wardrobe Coordination';
    try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
  }, [lang]);

  const value = useMemo(() => build(lang, setLang), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/**
 * Round flag button. In English it shows the Saudi flag (switch to Arabic);
 * in Arabic it shows the UK flag (switch back to English).
 */
export function LanguageToggle({ style }) {
  const { ar, t, toggle } = useLang();
  const flag = ar ? 'gb' : 'sa';
  return (
    <button type="button" className="lang-toggle" onClick={toggle} title={t('lang.switch')} aria-label={t('lang.switch')} style={style}>
      <img src={`https://flagcdn.com/w80/${flag}.png`} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      <span className="lang-fallback">{t('lang.short')}</span>
    </button>
  );
}
