import { Briefcase, Headset, Languages, Moon, Play, Sun } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { Num } from '../components/ui';

/**
 * Public entry (#/ or #/welcome): what a judge sees after scanning the QR code.
 * One primary action — the guided tour — and two quiet ways into the workspaces. No role is needed to start.
 */
export function Welcome({ onTour, onEnter }: { onTour: () => void; onEnter: (role: 'admin' | 'employee') => void }) {
  const { t, lang, setLang, theme, setTheme } = useI18n();
  return (
    <div className="pub">
      <header className="pub-top">
        <span className="row" dir="ltr" aria-label="TelSense">
          <img src="/brand/logo-primary-light-h78.png" alt="TelSense" className="logo logo-light" width={296} height={78} />
          <img src="/brand/logo-reversed-dark-h78.png" alt="TelSense" className="logo logo-dark" width={264} height={78} />
        </span>
        <span className="row gap-1">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            <Languages size={16} aria-hidden /><span className="sr-only">{t('header.language')}: </span><span lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>
          <button type="button" className="iconbtn iconbtn-sm" aria-label={theme === 'light' ? t('header.dark') : t('header.light')} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </span>
      </header>

      <main className="pub-main">
        <section className="pub-hero" aria-labelledby="pub-title">
          <span className="pub-kicker">{t('pub.kicker')}</span>
          <h1 id="pub-title" className="pub-title">{t('pub.statement')}</h1>
          <p className="pub-desc">{t('pub.desc')}</p>
          <button type="button" className="pub-cta" onClick={onTour} autoFocus data-tour="pub-cta">
            <span className="pub-cta-ic" aria-hidden><Play size={18} /></span>
            <span className="pub-cta-t"><strong>{t('pub.cta')}</strong><small>{t('pub.ctaSub')}</small></span>
          </button>
          <ol className="pub-stages" aria-label={t('nav.pipelines')}>
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n} className={n === 4 ? 'ops' : undefined}><Num>{`0${n}`}</Num><span>{t(`stage.s${n}` as StringKey)}</span></li>
            ))}
          </ol>
        </section>

        <section className="pub-enter" aria-label={t('pub.enter')}>
          <span className="pub-enter-l">{t('pub.enter')}</span>
          <div className="pub-enter-b">
            <button type="button" className="pub-role" onClick={() => onEnter('admin')}><Briefcase size={16} aria-hidden />{t('pub.admin')}</button>
            <button type="button" className="pub-role" onClick={() => onEnter('employee')}><Headset size={16} aria-hidden />{t('pub.employee')}</button>
          </div>
        </section>
      </main>

      <footer className="pub-foot small">{t('demo.note')}</footer>
    </div>
  );
}
