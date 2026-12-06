import { useRef, useState } from 'react';
import { FileUp, RefreshCw, Settings2, Upload, CircleCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useDemo } from '../../store/demo';
import type { DataSource } from '../../store/types';
import { Alert, Button, Card, Modal, Num, PageHeader, ProgressBar, StatusDot, Tag, useToast } from '../../components/ui';
import { SourceIcon, mapping } from '../../components/ui/status';

const STATUS_TONE: Record<DataSource['status'], string> = { connected: 'success', syncing: 'brand', error: 'error', not_connected: 'neutral' };

export function Sources() {
  const { state, dispatch } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const [importOpen, setImportOpen] = useState(false);
  const [step, setStep] = useState<'pick' | 'map' | 'importing' | 'done'>('pick');
  const [pct, setPct] = useState(0);
  const timer = useRef<number>();

  const sync = (s: DataSource) => {
    dispatch({ type: 'SOURCE', id: s.id, patch: { status: 'syncing' } });
    setTimeout(() => {
      dispatch({ type: 'SOURCE', id: s.id, patch: { status: 'connected', lastSync: Date.now() } });
      toast({ tone: 'success', title: t('sources.synced', { name: L(mapping('ticket-source', s.id).label) }) });
    }, s.status === 'error' ? 2600 : 1800);
  };
  const runImport = () => {
    setStep('importing'); setPct(0);
    let p = 0;
    timer.current = window.setInterval(() => {
      p += 9 + Math.random() * 12; setPct(Math.min(100, p));
      if (p >= 100) { window.clearInterval(timer.current); setStep('done'); dispatch({ type: 'SOURCE', id: 'manual_import', patch: { status: 'connected', lastSync: Date.now() } }); }
    }, 220);
  };

  return (
    <>
      <PageHeader title={t('sources.title')} subtitle={t('sources.subtitle')}
        actions={<Button variant="primary" iconStart={<Upload size={16} />} onClick={() => { setStep('pick'); setImportOpen(true); }}>{t('sources.import')}</Button>} />
      <div className="grid g-12">
        {state.sources.map((s) => {
          const m = mapping('ticket-source', s.id);
          return (
            <Card key={s.id} className="span-4">
              <div className="col gap-4">
                <div className="row gap-3">
                  <span className="insight-ic" style={{ inlineSize: 36, blockSize: 36 }}><SourceIcon source={s.id} /></span>
                  <div className="col grow"><strong style={{ fontSize: 15 }}>{L(m.label)}</strong><span className="small muted">{t(`sources.desc.${s.id}` as 'sources.desc.calls')}</span></div>
                  {s.provisional && <Tag title={t('sources.provisionalHint')}>{t('common.provisional')}</Tag>}
                </div>
                <div className="row gap-4 small">
                  <StatusDot tone={STATUS_TONE[s.status]}>{t(`sources.status.${s.status}` as 'sources.status.connected')}</StatusDot>
                  <span className="muted">{t('sources.lastSync')} <Num>{fmt.rel(s.lastSync)}</Num></span>
                </div>
                {s.status === 'error' && <Alert tone="error" title={t('sources.errorTitle')}>{t('sources.errorBody')}</Alert>}
                <dl className="kv">
                  <dt>{t('sources.volume')}</dt><dd><Num className="strong">{fmt.num(state.tickets.filter((x) => x.source === s.id).length)}</Num> {t('common.tickets')}</dd>
                  <dt>{t('sources.mode')}</dt><dd>{t(`sources.mode.${s.id}` as 'sources.mode.calls')}</dd>
                </dl>
                <div className="row gap-2">
                  <Button size="sm" iconStart={<RefreshCw size={14} className={s.status === 'syncing' ? 'spin' : ''} />} loading={false} disabled={s.status === 'syncing'} onClick={() => sync(s)}>
                    {s.status === 'syncing' ? t('sources.syncing') : s.status === 'error' ? t('sources.reconnect') : t('sources.syncNow')}
                  </Button>
                  <Button size="sm" variant="ghost" iconStart={<Settings2 size={14} />} onClick={() => toast({ tone: 'info', title: t('sources.configSoon'), body: t('sources.configSoonBody') })}>{t('sources.configure')}</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={importOpen} onClose={() => { window.clearInterval(timer.current); setImportOpen(false); }} title={t('sources.importTitle')} size="md"
        footer={step === 'pick' ? <><Button onClick={() => setImportOpen(false)}>{t('common.cancel')}</Button><Button variant="primary" onClick={() => setStep('map')}>{t('sources.useSample')}</Button></>
          : step === 'map' ? <><Button onClick={() => setStep('pick')}>{t('common.back')}</Button><Button variant="primary" onClick={runImport}>{t('sources.startImport')}</Button></>
          : step === 'done' ? <Button variant="primary" onClick={() => setImportOpen(false)}>{t('common.done')}</Button> : undefined}>
        {step === 'pick' && (
          <div className="col gap-3">
            <div className="empty" style={{ border: '1.5px dashed var(--ts-border-strong)', borderRadius: 8, padding: 32 }}>
              <FileUp size={28} aria-hidden style={{ color: 'var(--ts-text-secondary)' }} />
              <strong>{t('sources.drop')}</strong>
              <p>{t('sources.dropBody')}</p>
            </div>
            <p className="small muted">{t('sources.sampleNote')}</p>
          </div>
        )}
        {step === 'map' && (
          <div className="col gap-3">
            <p className="small muted">{t('sources.mapBody')}</p>
            <table className="table compact">
              <thead><tr><th>{t('sources.fileCol')}</th><th>{t('sources.field')}</th></tr></thead>
              <tbody>
                {[['created_at', 'col.created'], ['channel', 'col.source'], ['city', 'col.region'], ['message', 'ticket.original']].map(([a, b]) => (
                  <tr key={a}><td><Num className="mono">{a}</Num></td><td>{t(b as 'col.created')}</td></tr>
                ))}
              </tbody>
            </table>
            <Alert tone="info">{t('sources.mapNote')}</Alert>
          </div>
        )}
        {(step === 'importing' || step === 'done') && (
          <div className="col gap-3">
            <ProgressBar value={pct} label={t('sources.importing')} />
            {step === 'done' ? <Alert tone="success" title={t('sources.importDone')}>{t('sources.importDoneBody')}</Alert> : <p className="small muted row gap-2"><RefreshCw size={14} className="spin" />{t('sources.importing')}</p>}
            {step === 'done' && <p className="small muted row gap-2"><CircleCheck size={14} />{t('sources.importNote')}</p>}
          </div>
        )}
      </Modal>
    </>
  );
}
