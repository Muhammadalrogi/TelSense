import { CreditCard, Database, FlaskConical, Headphones, Layers, MessageSquare, Radar, RefreshCw, Smartphone, Users } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import type { DataSource } from '../store/types';
import { Alert, Button, Card, cx, Num, PageHeader, ProgressBar, Switch, Tag, useToast } from '../components/ui';
import { Prov } from './common';

const ICON: Record<DataSource['id'], typeof Database> = { crm: Users, usage: Smartphone, billing: CreditCard, plans: Layers, feedback: MessageSquare, calls: Headphones, apps: FlaskConical, market: Radar };
const TONE: Record<DataSource['status'], string> = { connected: 'success', syncing: 'brand', degraded: 'warning', paused: 'neutral' };

export function Sources() {
  const { t, fmt } = useI18n();
  const { state, dispatch, can } = useDemo();
  const toast = useToast();
  const manage = can('manage_sources');
  return (
    <div className="stack">
      <PageHeader title={t('nav.sources')} subtitle={t('ds.sub')} actions={manage ? <Button iconStart={<RefreshCw size={16} />} onClick={() => { state.sources.filter((s) => s.enabled).forEach((s) => dispatch({ type: 'SYNC', id: s.id, now: Date.now() })); toast({ tone: 'info', title: t('ds.syncAll') }); }}>{t('ds.syncAll')}</Button> : null} />
      <Alert tone="neutral" title={t('ds.simTitle')}>{t('ds.simBody')}</Alert>
      <div className="src-grid" data-tour="sources">
        {state.sources.map((s) => {
          const Ic = ICON[s.id];
          return (
            <section key={s.id} className={cx('card src-card', !s.enabled && 'off')}>
              <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
                <span className="src-ic"><Ic size={18} aria-hidden /></span>
                <div className="col grow" style={{ alignItems: 'flex-start', gap: 2 }}>
                  <strong>{t(`src.${s.id}` as StringKey)}</strong>
                  <span className="small muted">{t(`src.${s.id}.desc` as StringKey)}</span>
                </div>
                {manage && <Switch checked={s.enabled} onChange={(v) => dispatch({ type: 'SOURCE_TOGGLE', id: s.id, enabled: v })} label={t('ds.enable')} />}
              </div>
              <div className="row gap-2 wrap">
                <span className={cx('pill', `tone-${TONE[s.status]}`)}>{s.status === 'syncing' ? <RefreshCw size={12} className="spin" aria-hidden /> : <i aria-hidden />}{t(`ds.st.${s.status}` as StringKey)}</span>
                {s.validation === 'requires_validation' ? <Tag tone="sim" icon={<FlaskConical size={12} aria-hidden />}>{t('ds.requiresValidation')}</Tag> : <Tag>{t('ds.simulatedFeed')}</Tag>}
              </div>
              <dl className="kv small">
                <dt>{t('ds.records')}</dt><dd><Num>{fmt.num(s.records)}</Num></dd>
                <dt>{t('ds.lastSync')}</dt><dd><Num>{fmt.rel(s.lastSync)}</Num></dd>
                <dt>{t('ds.quality')}</dt><dd><ProgressBar value={s.qualityPct} tone={s.qualityPct >= 90 ? 'success' : s.qualityPct >= 75 ? 'warning' : 'error'} label={t('ds.quality')} /></dd>
              </dl>
              {manage && <Button size="sm" iconStart={<RefreshCw size={14} className={s.status === 'syncing' ? 'spin' : ''} />} disabled={!s.enabled || s.status === 'syncing'} onClick={() => dispatch({ type: 'SYNC', id: s.id, now: Date.now() })}>{s.status === 'syncing' ? t('ds.syncing') : t('ds.sync')}</Button>}
            </section>
          );
        })}
      </div>
      <Card title={t('ds.quality')} subtitle={t('ds.qualitySub')} actions={<Prov kind="simulated" />}>
        <ul className="evlist small">
          <li><FlaskConical size={12} aria-hidden />{t('ds.issue.apps')}</li>
          <li><Radar size={12} aria-hidden />{t('ds.issue.market')}</li>
          <li><Headphones size={12} aria-hidden />{t('ds.issue.calls')}</li>
          <li><Users size={12} aria-hidden />{t('ds.issue.short')}</li>
        </ul>
      </Card>
    </div>
  );
}
