import { Languages, Moon, ShieldCheck, Sun, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import type { Role } from '../store/types';
import { Button, Card, cx, Modal, PageHeader, Switch, useToast } from '../components/ui';
import { InfoNote } from '../components/Widgets';

export function Settings({ limited }: { limited?: boolean }) {
  const { state, dispatch, reset } = useDemo();
  const { t, lang, setLang, theme, setTheme } = useI18n();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const roles: Role[] = ['admin', 'employee', 'customer'];

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={limited ? t('settings.subtitleEmp') : t('settings.subtitle')} />
      <div className="grid g-12">
        <Card className={limited ? 'span-8' : 'span-5'} title={t('settings.preferences')}>
          <div className="col gap-5">
            <div className="col gap-2">
              <span className="field-label row gap-2"><Languages size={16} aria-hidden />{t('settings.language')}</span>
              <div className="row gap-2">
                {(['ar', 'en'] as const).map((l) => (
                  <button key={l} className={cx('radio-card', lang === l && 'on')} onClick={() => setLang(l)} aria-pressed={lang === l} lang={l}>
                    <span className="col"><strong>{l === 'ar' ? 'العربية' : 'English'}</strong><span className="small muted">{l === 'ar' ? 'RTL · IBM Plex Sans Arabic' : 'LTR · IBM Plex Sans'}</span></span>
                  </button>
                ))}
              </div>
            </div>
            <div className="col gap-2">
              <span className="field-label">{t('settings.theme')}</span>
              <div className="row gap-2">
                {(['light', 'dark'] as const).map((th) => (
                  <button key={th} className={cx('radio-card', theme === th && 'on')} onClick={() => setTheme(th)} aria-pressed={theme === th}>
                    {th === 'light' ? <Sun size={16} /> : <Moon size={16} />}<strong>{t(th === 'light' ? 'header.light' : 'header.dark')}</strong>
                  </button>
                ))}
              </div>
            </div>
            <InfoNote>{t('settings.saved')}</InfoNote>
          </div>
        </Card>

        {!limited && (
          <Card className="span-7" title={<><ShieldCheck size={16} aria-hidden />{t('settings.roles')}</>} subtitle={t('settings.rolesSub')} pad={false}>
            <div className="table-wrap">
              <table className="table compact">
                <thead><tr><th>{t('settings.permission')}</th>{roles.map((r) => <th key={r} style={{ textAlign: 'center' }}>{t(`role.${r}` as StringKey)}</th>)}</tr></thead>
                <tbody>
                  {Object.entries(state.permissions).map(([key, v]) => (
                    <tr key={key}>
                      <td>{t(`perm.${key}` as StringKey)}</td>
                      {roles.map((r) => (
                        <td key={r} style={{ textAlign: 'center' }}>
                          <span className="row center"><Switch checked={v[r]} label={`${t(`perm.${key}` as StringKey)} — ${t(`role.${r}` as StringKey)}`} disabled={r === 'admin' && key === 'approve_plans'}
                            onChange={(val) => { dispatch({ type: 'PERMISSION', key, role: r, value: val }); toast({ tone: 'success', title: t('settings.permSaved') }); }} /></span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '8px 20px 16px' }}><InfoNote>{t('settings.permNote')}</InfoNote></div>
          </Card>
        )}

        <Card className={limited ? 'span-4' : 'span-5'} title={t('settings.demo')}>
          <div className="col gap-3">
            <p className="small muted">{t('settings.demoBody')}</p>
            <Button variant="danger-outline" iconStart={<RotateCcw size={16} />} onClick={() => setConfirm(true)}>{t('demo.reset')}</Button>
          </div>
        </Card>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={t('demo.resetTitle')} size="sm"
        footer={<><Button onClick={() => setConfirm(false)}>{t('common.cancel')}</Button><Button variant="primary" onClick={() => { reset(); setConfirm(false); toast({ tone: 'success', title: t('demo.resetDone') }); }}>{t('demo.reset')}</Button></>}>
        <p className="muted">{t('demo.resetBody')}</p>
      </Modal>
    </>
  );
}
