import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, CircleAlert, CircleCheck, Info, LoaderCircle, RotateCcw, Search, TriangleAlert, X, ChevronRight, FlaskConical } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { L10n } from '../../store/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Numbers, IDs and money are isolated LTR inside RTL text. */
export function Num({ children, className }: { children: ReactNode; className?: string }) {
  // Values carrying Arabic units or month names ("30.7 س", "6 ديسمبر") must follow RTL order; pure figures/IDs stay LTR.
  const arabic = typeof children === 'string' && /[\u0600-\u06FF]/.test(children);
  return <bdi dir={arabic ? 'rtl' : 'ltr'} className={cx('num', className)}>{children}</bdi>;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-outline';
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; iconStart?: ReactNode; iconEnd?: ReactNode; loading?: boolean };
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = 'secondary', size = 'md', iconStart, iconEnd, loading, className, children, ...rest }, ref) {
  return (
    <button ref={ref} type="button" {...rest} className={cx('btn', `btn-${variant}`, `btn-${size}`, loading && 'is-loading', className)}
      aria-busy={loading || undefined} disabled={rest.disabled || loading}>
      {loading ? <LoaderCircle className="spin" size={16} aria-hidden /> : iconStart}
      {children && <span>{children}</span>}
      {!loading && iconEnd}
    </button>
  );
});

export function IconButton({ label, children, variant = 'ghost', size = 'md', className, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: 'ghost' | 'secondary' | 'primary'; size?: 'sm' | 'md' }) {
  return (
    <button type="button" aria-label={label} data-tip={label} {...rest} className={cx('iconbtn', `iconbtn-${variant}`, `iconbtn-${size}`, className)}>
      {children}
    </button>
  );
}

export function Card({ title, subtitle, actions, children, footer, className, pad = true, id, tour }:
  { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode; footer?: ReactNode; className?: string; pad?: boolean; id?: string; tour?: string }) {
  return (
    <section className={cx('card', className)} id={id} data-tour={tour}>
      {(title || actions) && (
        <header className="card-h">
          <div className="card-h-text">
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      <div className={cx('card-b', !pad && 'nopad')}>{children}</div>
      {footer && <footer className="card-f">{footer}</footer>}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions, crumbs }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; crumbs?: { label: string; onClick?: () => void }[] }) {
  return (
    <div className="page-h">
      <div>
        {crumbs && (
          <nav className="crumbs" aria-label="breadcrumb">
            {crumbs.map((c, i) => (
              <span key={i} className="crumb">
                {c.onClick ? <button className="link" onClick={c.onClick}>{c.label}</button> : <span aria-current="page">{c.label}</span>}
                {i < crumbs.length - 1 && <ChevronRight size={14} className="flip-rtl" aria-hidden />}
              </span>
            ))}
          </nav>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Tag({ children, icon, tone, className, title }: { children: ReactNode; icon?: ReactNode; tone?: 'brand' | 'neutral' | 'sim'; className?: string; title?: string }) {
  return <span className={cx('tag', tone && `tag-${tone}`, className)} title={title}>{icon}{children}</span>;
}

/** Labels any simulated number so it is never mistaken for a verified result. */
export function SimTag({ short }: { short?: boolean }) {
  const { t } = useI18n();
  return <Tag tone="sim" icon={<FlaskConical size={12} aria-hidden />} title={t('sim.tooltip')}>{short ? t('sim.short') : t('sim.label')}</Tag>;
}

export function CountBadge({ n, tone = 'brand', decorative }: { n: number; tone?: 'brand' | 'danger' | 'muted'; decorative?: boolean }) {
  if (!n) return null;
  // decorative: the count is already part of the parent control's accessible name
  return <span className={cx('count', `count-${tone}`)} aria-hidden={decorative || undefined}><Num>{n > 99 ? '99+' : n}</Num></span>;
}

export function StatusDot({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={cx('sdot', `tone-${tone}`)}><i aria-hidden />{children}</span>;
}

export function Tabs<T extends string>({ value, onChange, items, className }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <div role="tablist" className={cx('tabs', className)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const i = items.findIndex((x) => x.value === value);
        const rtl = document.documentElement.dir === 'rtl';
        const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
        onChange(items[(i + step + items.length) % items.length].value);
      }}>
      {items.map((it) => (
        <button key={it.value} role="tab" aria-selected={value === it.value} tabIndex={value === it.value ? 0 : -1}
          className={cx('tab', value === it.value && 'on')} onClick={() => onChange(it.value)}>
          {it.label}
          {it.count !== undefined && <span className="tab-count"><Num>{it.count}</Num></span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; icon?: ReactNode }[]; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {items.map((it) => (
        <button key={it.value} role="radio" aria-checked={value === it.value} className={cx('seg-item', value === it.value && 'on')} onClick={() => onChange(it.value)}>
          {it.icon}{it.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, required, helper, error, children, htmlFor, counter }: { label?: string; required?: boolean; helper?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; counter?: string }) {
  return (
    <div className={cx('field', error && 'has-error')}>
      {label && <label htmlFor={htmlFor} className="field-label">{label}{required && <span className="req" aria-hidden> *</span>}</label>}
      {children}
      <div className="field-foot">
        {error ? <span className="field-error"><CircleAlert size={14} aria-hidden />{error}</span> : helper ? <span className="field-help">{helper}</span> : <span />}
        {counter && <Num className="field-help">{counter}</Num>}
      </div>
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement> & { sizeSm?: boolean; invalid?: boolean }) {
  const { sizeSm, invalid, className, ...rest } = props;
  return <input {...rest} aria-invalid={invalid || undefined} className={cx('input', sizeSm && 'input-sm', className)} />;
}
export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  const { invalid, className, ...rest } = props;
  return <textarea {...rest} aria-invalid={invalid || undefined} className={cx('input textarea', className)} />;
}
export function Select({ sizeSm, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { sizeSm?: boolean }) {
  return (
    <span className={cx('select', sizeSm && 'select-sm', className)}>
      <select {...rest}>{children}</select>
      <ChevronDown size={16} aria-hidden />
    </span>
  );
}
export function SearchField({ value, onChange, placeholder, sizeSm, label, className }: { value: string; onChange: (v: string) => void; placeholder: string; sizeSm?: boolean; label: string; className?: string }) {
  return (
    <span className={cx('search', sizeSm && 'search-sm', className)}>
      <Search size={16} aria-hidden />
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && <button className="search-clear" aria-label="clear" onClick={() => onChange('')}><X size={14} /></button>}
    </span>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={cx('switch', checked && 'on')} onClick={() => onChange(!checked)}>
      <i aria-hidden />
    </button>
  );
}

export function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx('check', disabled && 'is-disabled')}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="check-box" aria-hidden />
      <span>{label}</span>
    </label>
  );
}

export function ProgressBar({ value, tone, showValue = true, label }: { value: number; tone?: string; showValue?: boolean; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <span className="pbar-wrap">
      <span className={cx('pbar', tone && `tone-${tone}`)} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <i style={{ inlineSize: `${v}%` }} />
      </span>
      {showValue && <Num className="pbar-val">{v}%</Num>}
    </span>
  );
}
export function SegmentedProgress({ done, doing, total }: { done: number; doing: number; total: number }) {
  return (
    <span className="segprog" aria-label={`${done}/${total}`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'done' : i < done + doing ? 'doing' : ''} />)}
    </span>
  );
}

export function Avatar({ name, size = 'md' }: { name: L10n | string; size?: 'sm' | 'md' | 'lg' }) {
  const { L } = useI18n();
  const n = L(name);
  const initials = n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.replace(/^ال/, '')[0]).join('');
  return <span className={cx('avatar', `avatar-${size}`)} title={n} aria-hidden>{initials}</span>;
}

export function EmptyState({ title, body, action, variant = 'no-data', icon }: { title: string; body?: string; action?: ReactNode; variant?: 'no-data' | 'no-results' | 'error'; icon?: ReactNode }) {
  return (
    <div className={cx('empty', variant === 'error' && 'is-error')} role={variant === 'error' ? 'alert' : undefined}>
      <span className="empty-art" aria-hidden>
        <i className="c1" /><i className="c2" /><i className="focal" />
        {icon && <span className="empty-ic">{icon}</span>}
      </span>
      <strong>{title}</strong>
      {body && <p>{body}</p>}
      {action}
    </div>
  );
}
export function ErrorState({ title, body, onRetry, code }: { title: string; body: string; onRetry?: () => void; code?: string }) {
  const { t } = useI18n();
  return (
    <EmptyState variant="error" title={title} body={body}
      action={<div className="row gap-2 center">{onRetry && <Button variant="primary" size="sm" iconStart={<RotateCcw size={16} />} onClick={onRetry}>{t('common.retry')}</Button>}{code && <Num className="mono muted small">{code}</Num>}</div>} />
  );
}
export function Skeleton({ h = 14, w = '100%', r }: { h?: number; w?: number | string; r?: number }) {
  return <span className="skel" style={{ blockSize: h, inlineSize: w, borderRadius: r }} aria-hidden />;
}

export function Alert({ tone = 'info', title, children, action, onClose }: { tone?: 'info' | 'success' | 'warning' | 'error' | 'brand' | 'neutral'; title?: ReactNode; children?: ReactNode; action?: ReactNode; onClose?: () => void }) {
  const Ic = tone === 'success' ? CircleCheck : tone === 'error' ? CircleAlert : tone === 'warning' ? TriangleAlert : Info;
  return (
    <div className={cx('alert', `tone-${tone}`)} role={tone === 'error' ? 'alert' : 'status'}>
      <Ic size={18} aria-hidden className="alert-ic" />
      <div className="alert-b">
        {title && <strong>{title}</strong>}
        {children && <div className="alert-t">{children}</div>}
        {action && <div className="alert-a">{action}</div>}
      </div>
      {onClose && <button className="alert-x" aria-label="close" onClick={onClose}><X size={16} /></button>}
    </div>
  );
}

/* ---------- Overlays ---------- */
function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, select, button:not(.ov-close)') ?? ref.current;
      el?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onClose]);
  return ref;
}

export function Modal({ open, onClose, title, children, footer, size = 'md', tour }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg'; tour?: string }) {
  const ref = useOverlay(open, onClose);
  const id = useId();
  const { t } = useI18n();
  if (!open) return null;
  return createPortal(
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={cx('modal', `modal-${size}`)} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} data-tour={tour}>
        <header className="ov-h"><h2 id={id}>{title}</h2><IconButton label={t('common.close')} className="ov-close" onClick={onClose}><X size={18} /></IconButton></header>
        <div className="ov-b">{children}</div>
        {footer && <footer className="ov-f">{footer}</footer>}
      </div>
    </div>, document.body);
}

export function Drawer({ open, onClose, title, kicker, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: ReactNode; kicker?: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'md' | 'lg' }) {
  const ref = useOverlay(open, onClose);
  const id = useId();
  const { t } = useI18n();
  if (!open) return null;
  return createPortal(
    <div className="scrim scrim-drawer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={cx('drawer', `drawer-${size}`)} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
        <header className="ov-h">
          <div>{kicker && <div className="ov-kicker">{kicker}</div>}<h2 id={id}>{title}</h2></div>
          <IconButton label={t('common.close')} className="ov-close" onClick={onClose}><X size={18} /></IconButton>
        </header>
        <div className="ov-b" tabIndex={0} role="region" aria-labelledby={id}>{children}</div>
        {footer && <footer className="ov-f">{footer}</footer>}
      </div>
    </div>, document.body);
}

/* ---------- Toasts ---------- */
type Toast = { id: number; tone: 'success' | 'info' | 'warning' | 'error'; title: string; body?: string; action?: { label: string; onClick: () => void } };
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const { t: tr } = useI18n();
  // toasts pause while hovered or focused, and stay longer when they offer an action such as Undo (WCAG 2.2.1)
  const held = useRef(new Set<number>());
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { ...t, id }]);
    if (t.tone === 'error') return;
    const expire = () => { if (held.current.has(id)) { setTimeout(expire, 1000); return; } setItems((x) => x.filter((i) => i.id !== id)); };
    setTimeout(expire, t.action ? 10000 : 5000);
  }, []);
  const hold = (id: number, on: boolean) => { if (on) held.current.add(id); else held.current.delete(id); };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => {
          const Ic = t.tone === 'success' ? CircleCheck : t.tone === 'error' ? CircleAlert : t.tone === 'warning' ? TriangleAlert : Info;
          return (
            <div key={t.id} className={cx('toast', `tone-${t.tone}`)} onMouseEnter={() => hold(t.id, true)} onMouseLeave={() => hold(t.id, false)} onFocus={() => hold(t.id, true)} onBlur={() => hold(t.id, false)}>
              <Ic size={18} className="toast-ic" aria-hidden />
              <div className="toast-b"><strong>{t.title}</strong>{t.body && <p>{t.body}</p>}
                {t.action && <button className="link" onClick={() => { t.action!.onClick(); setItems((x) => x.filter((i) => i.id !== t.id)); }}>{t.action.label}</button>}
              </div>
              <button className="toast-x" aria-label={tr('common.close')} onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))}><X size={14} /></button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- Simple dropdown ---------- */
export function Dropdown({ trigger, children, align = 'end', width = 220, open, setOpen }: { trigger: ReactNode; children: ReactNode; align?: 'start' | 'end'; width?: number; open: boolean; setOpen: (v: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', on); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [open, setOpen]);
  return (
    <div className="dd" ref={ref}>
      {trigger}
      {open && <div className={cx('dd-menu', `dd-${align}`)} style={{ inlineSize: width }} role="menu">{children}</div>}
    </div>
  );
}
