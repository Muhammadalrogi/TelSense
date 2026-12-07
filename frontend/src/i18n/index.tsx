import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { STRINGS, type StringKey } from './strings';
import type { L10n, Lang, Text, Theme } from '../store/types';

const PREFS = 'telsense.prefs';

interface Prefs { lang: Lang; theme: Theme }
interface I18nCtx extends Prefs {
  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  t: (key: StringKey, params?: Record<string, string | number>) => string;
  L: (v: Text | undefined) => string;
  dir: 'rtl' | 'ltr';
  fmt: ReturnType<typeof makeFormatters>;
}
const Ctx = createContext<I18nCtx | null>(null);

function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || '{}');
    return { lang: p.lang === 'en' ? 'en' : 'ar', theme: p.theme === 'dark' ? 'dark' : 'light' };
  } catch {
    return { lang: 'ar', theme: 'light' };
  }
}

/** Numeral decision (DESIGN_SYSTEM §4.3, provisional): Western digits in data-dense UI for both languages. */
export function makeFormatters(lang: Lang) {
  const loc = lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB';
  const nf = new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US');
  const nf1 = new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: 1 });
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { numeric: 'auto', style: 'short' });
  const dShort = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' });
  const dFull = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  const dTime = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const tOnly = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const sec = lang === 'ar' ? 'ث' : 's';
  return {
    num: (n: number) => nf.format(Math.round(n)),
    dec: (n: number) => nf1.format(n),
    pct: (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`,
    gb: (n: number) => `${nf1.format(n)} GB`,
    sar: (n: number) => (lang === 'ar' ? `${nf.format(Math.round(n))} ر.س` : `SAR ${nf.format(Math.round(n))}`),
    sarSigned: (n: number) => { const v = `${n > 0 ? '+' : n < 0 ? '−' : ''}${nf.format(Math.abs(Math.round(n)))}`; return lang === 'ar' ? `${v} ر.س` : `SAR ${v}`; },
    days: (n: number) => (lang === 'ar' ? `${nf.format(n)} ${n === 1 ? 'يوم' : n === 2 ? 'يومان' : n <= 10 ? 'أيام' : 'يوماً'}` : `${nf.format(n)} day${n === 1 ? '' : 's'}`),
    weekday: (t: number) => new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric', month: 'short' }).format(t),
    usd: (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    usd4: (n: number) => `$${n.toFixed(4)}`,
    tokens: (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : nf.format(n)),
    dur: (ms: number) => {
      const s = ms / 1000;
      if (s < 60) return `${s.toFixed(1)}${sec}`;
      const m = Math.floor(s / 60); const r = Math.round(s % 60);
      return lang === 'ar' ? `${nf.format(m)} د ${r ? `${nf.format(r)} ث` : ''}`.trim() : `${m}m${r ? ` ${r}s` : ''}`;
    },
    hours: (h: number) => (lang === 'ar' ? `${nf1.format(h)} س` : `${nf1.format(h)}h`),
    date: (t: number) => dShort.format(t),
    dateFull: (t: number) => dFull.format(t),
    dateTime: (t: number) => dTime.format(t),
    time: (t: number) => tOnly.format(t),
    rel: (t: number, now = Date.now()) => {
      const diff = (t - now) / 1000;
      const a = Math.abs(diff);
      if (a < 45) return lang === 'ar' ? 'الآن' : 'just now';
      if (a < 3600) return rtf.format(Math.round(diff / 60), 'minute');
      if (a < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
      if (a < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
      return dShort.format(t);
    },
  };
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  useEffect(() => {
    localStorage.setItem(PREFS, JSON.stringify(prefs));
    const html = document.documentElement;
    html.lang = prefs.lang;
    html.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr';
    html.dataset.theme = prefs.theme;
    document.title = prefs.lang === 'ar' ? 'TelSense — منصة ذكاء احتياجات العملاء' : 'TelSense — Customer needs intelligence';
  }, [prefs]);

  const setLang = useCallback((lang: Lang) => setPrefs((p) => ({ ...p, lang })), []);
  const setTheme = useCallback((theme: Theme) => setPrefs((p) => ({ ...p, theme })), []);

  const value = useMemo<I18nCtx>(() => {
    const t = (key: StringKey, params?: Record<string, string | number>) => {
      let s: string = STRINGS[key]?.[prefs.lang === 'ar' ? 0 : 1] ?? key;
      if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
      return s;
    };
    const L = (v: Text | undefined) => (v == null ? '' : typeof v === 'string' ? v : (v as L10n)[prefs.lang]);
    return { ...prefs, setLang, setTheme, t, L, dir: prefs.lang === 'ar' ? 'rtl' : 'ltr', fmt: makeFormatters(prefs.lang) };
  }, [prefs, setLang, setTheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
export type { StringKey };
