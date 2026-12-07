import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { DEFAULT_POLICY } from '../store/seed';
import { HOST_NAMES } from '../store/reference';
import type { HostOperator, Policy } from '../store/types';
import { Alert, Button, Card, Field, Input, Num, PageHeader, Segmented, Switch, Tabs } from '../components/ui';
import { Prov } from './common';

type Tab = 'general' | 'policy' | 'roles' | 'about';

export function Settings() {
  const { t, lang, setLang, theme, setTheme, L } = useI18n();
  const { state, dispatch, can } = useDemo();
  const isAdmin = state.route.role === 'admin';
  const [tab, setTab] = useState<Tab>('general');
  const tabs: Tab[] = isAdmin ? ['general', 'policy', 'roles', 'about'] : ['general', 'policy', 'about'];
  const editable = can('edit_policy');
  const p = state.policy;
  const num = (k: keyof Policy, step = 1) => (
    <Field label={t(`pol.${k}` as StringKey)} helper={t(`pol.${k}.help` as StringKey)} htmlFor={`pol-${k}`}>
      <Input id={`pol-${k}`} type="number" step={step} value={p[k]} disabled={!editable} onChange={(e) => dispatch({ type: 'POLICY', patch: { [k]: Number(e.target.value) }, now: Date.now() })} dir="ltr" />
    </Field>
  );
  return (
    <div className="stack">
      <PageHeader title={t('nav.settings')} subtitle={t('set.sub')} />
      <Tabs value={tab} onChange={setTab} items={tabs.map((v) => ({ value: v, label: t(`set.tab.${v}` as StringKey) }))} />
      {tab === 'general' && (
        <div className="grid g-12">
          <Card className="span-6" title={t('set.appearance')}>
            <div className="stack">
              <Field label={t('header.language')}><Segmented label={t('header.language')} value={lang} onChange={setLang} items={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} /></Field>
              <Field label={t('set.theme')}><Segmented label={t('set.theme')} value={theme} onChange={setTheme} items={[{ value: 'light', label: t('header.light') }, { value: 'dark', label: t('header.dark') }]} /></Field>
            </div>
          </Card>
          <Card className="span-6" title={t('set.host')} subtitle={t('set.hostSub')}>
            <Segmented label={t('set.host')} value={state.hostOperator} onChange={(v: HostOperator) => dispatch({ type: 'HOST', op: v })} items={(['generic', 'stc', 'mobily', 'zain'] as HostOperator[]).map((h) => ({ value: h, label: L(HOST_NAMES[h]) }))} />
            <p className="small muted" style={{ marginBlockStart: 10 }}>{t('set.hostNote')}</p>
          </Card>
        </div>
      )}
      {tab === 'policy' && (
        <Card title={t('set.policy')} actions={<Prov kind="proposed" />}>
          <Alert tone="neutral" title={t('set.policyWarnTitle')}>{t('set.policyWarn')}</Alert>
          <div className="grid g-12" style={{ marginBlockStart: 16 }}>
            <div className="span-4">{num('upgradeFitRatio', 0.05)}</div>
            <div className="span-4">{num('downgradeFitRatio', 0.05)}</div>
            <div className="span-4">{num('downgradeCycles')}</div>
            <div className="span-4">{num('minHistoryDays')}</div>
            <div className="span-4">{num('depletionDaysBeforeRenewal')}</div>
            <div className="span-4">{num('addonCyclesForUpgrade')}</div>
            <div className="span-4">{num('spikePct', 5)}</div>
            <div className="span-4">{num('rateWindowDays')}</div>
          </div>
          {editable ? <Button iconStart={<RotateCcw size={16} />} onClick={() => dispatch({ type: 'POLICY', patch: DEFAULT_POLICY, now: Date.now() })}>{t('common.resetDefaults')}</Button> : <p className="small muted">{t('seg.readOnly')}</p>}
        </Card>
      )}
      {tab === 'roles' && (
        <Card title={t('set.roles')} subtitle={t('set.rolesSub')} actions={<Prov kind="proposed" />} pad={false}>
          <div className="table-wrap"><table className="table compact">
            <thead><tr><th>{t('set.permission')}</th><th>{t('role.admin')}</th><th>{t('role.employee')}</th></tr></thead>
            <tbody>{Object.entries(state.permissions).map(([k, v]) => (
              <tr key={k}>
                <td>{t(`perm.${k}` as StringKey)}</td>
                <td><Switch checked={v.admin} disabled label={`${t(`perm.${k}` as StringKey)} — ${t('role.admin')}`} onChange={() => {}} /></td>
                <td><Switch checked={v.employee} label={`${t(`perm.${k}` as StringKey)} — ${t('role.employee')}`} onChange={(x) => dispatch({ type: 'PERMISSION', key: k, role: 'employee', value: x })} /></td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="small muted" style={{ padding: '10px 20px 16px' }}>{t('set.limitNote', { limit: '40' })}</p>
        </Card>
      )}
      {tab === 'about' && (
        <Card title={t('set.about')}>
          <div className="stack small" style={{ lineHeight: 1.8 }}>
            <p>{t('set.about1')}</p><p>{t('set.about2')}</p><p>{t('set.about3')}</p>
            <p className="muted">TelSense V2 · <Num>{'frontend prototype'}</Num></p>
          </div>
        </Card>
      )}
    </div>
  );
}
