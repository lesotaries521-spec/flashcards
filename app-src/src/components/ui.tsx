import { useEffect, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X, CircleCheckBig, CircleAlert, Info } from 'lucide-react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

/* ---------- Boutons ---------- */
type Variant = 'primary' | 'soft' | 'ghost' | 'danger' | 'outline';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-lav-600 text-white shadow-[0_8px_20px_-8px_rgba(118,81,219,.7)] hover:bg-lav-700 active:scale-[.98]',
  soft: 'bg-lav-100 text-lav-700 hover:bg-lav-200 dark:bg-night-700 dark:text-lav-200 dark:hover:bg-night-600',
  ghost: 'text-night-700 hover:bg-lav-100 dark:text-lav-100 dark:hover:bg-night-700',
  danger: 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300',
  outline: 'border border-lav-200 text-night-800 hover:bg-lav-50 dark:border-night-600 dark:text-lav-100 dark:hover:bg-night-800',
};
export function Button({ variant = 'primary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-9 px-3 text-sm rounded-xl', md: 'h-11 px-4 rounded-2xl', lg: 'h-13 px-6 text-[17px] rounded-2xl' };
  return (
    <button
      {...p}
      className={cx('inline-flex items-center justify-center gap-2 font-semibold transition disabled:opacity-50 disabled:pointer-events-none select-none', sizes[size], VARIANTS[variant], className)}
    />
  );
}

export function IconButton({ label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button aria-label={label} title={label} {...p}
      className={cx('grid h-10 w-10 place-items-center rounded-xl text-night-700 transition hover:bg-lav-100 active:scale-95 dark:text-lav-100 dark:hover:bg-night-700', className)} />
  );
}

/* ---------- Surfaces ---------- */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-3xl bg-white p-5 shadow-[0_2px_24px_-12px_rgba(63,43,119,.25)] dark:bg-night-900 dark:shadow-none dark:ring-1 dark:ring-night-700', className)}>{children}</div>;
}

export function Chip({ active, onClick, children, color }: { active?: boolean; onClick?: () => void; children: ReactNode; color?: string }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition',
        active ? 'bg-night-900 text-white dark:bg-lav-300 dark:text-night-950' : 'bg-white text-night-700 ring-1 ring-lav-100 hover:ring-lav-300 dark:bg-night-900 dark:text-lav-100 dark:ring-night-700')}>
      {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center animate-rise">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-lav-100 text-lav-600 dark:bg-night-800 dark:text-lav-300">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-night-600/70 dark:text-lav-200/60">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- Champs ---------- */
export const inputCls = 'w-full rounded-2xl border border-lav-100 bg-lav-50/60 px-4 py-3 text-[16px] outline-none transition placeholder:text-night-600/40 focus:border-lav-400 focus:bg-white focus:ring-4 focus:ring-lav-200/60 dark:border-night-700 dark:bg-night-800 dark:placeholder:text-lav-200/30 dark:focus:border-lav-400 dark:focus:ring-lav-500/20';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-night-700 dark:text-lav-100">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-night-600/60 dark:text-lav-200/50">{hint}</span>}
    </label>
  );
}

/* ---------- Fenêtre modale ---------- */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-night-950/50 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title}
        className={cx('flex max-h-[92vh] w-full flex-col rounded-t-[28px] bg-white shadow-2xl animate-rise dark:bg-night-900 sm:rounded-[28px]', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <h2 className="text-lg font-bold">{title}</h2>
          <IconButton label="Fermer" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="flex gap-3 border-t border-lav-100 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)] dark:border-night-700">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Notifications (toasts) ---------- */
type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; msg: string; kind: ToastKind }
let toasts: ToastItem[] = [];
const toastListeners = new Set<() => void>();
export function toast(msg: string, kind: ToastKind = 'success') {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, msg, kind }];
  toastListeners.forEach(l => l());
  setTimeout(() => { toasts = toasts.filter(t => t.id !== id); toastListeners.forEach(l => l()); }, 2800);
}
export function ToastHost() {
  const list = useSyncExternalStore(l => { toastListeners.add(l); return () => toastListeners.delete(l); }, () => toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-8">
      {list.map(t => (
        <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-night-900 px-4 py-3 text-sm font-medium text-white shadow-xl animate-rise dark:bg-lav-100 dark:text-night-950">
          {t.kind === 'success' ? <CircleCheckBig size={18} className="text-emerald-400 dark:text-emerald-600" /> : t.kind === 'error' ? <CircleAlert size={18} className="text-rose-400" /> : <Info size={18} className="text-lav-300 dark:text-lav-600" />}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ---------- Confirmation ---------- */
interface ConfirmReq { title: string; message?: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void }
let confirmReq: ConfirmReq | null = null;
const confirmListeners = new Set<() => void>();
export function confirmAction(opts: Omit<ConfirmReq, 'resolve'>): Promise<boolean> {
  return new Promise(resolve => {
    confirmReq = { ...opts, resolve };
    confirmListeners.forEach(l => l());
  });
}
export function ConfirmHost() {
  const req = useSyncExternalStore(l => { confirmListeners.add(l); return () => confirmListeners.delete(l); }, () => confirmReq);
  const [, force] = useState(0);
  const close = (v: boolean) => { req?.resolve(v); confirmReq = null; confirmListeners.forEach(l => l()); force(x => x + 1); };
  if (!req) return null;
  return (
    <Modal open onClose={() => close(false)} title={req.title}
      footer={<>
        <Button variant="soft" className="flex-1" onClick={() => close(false)}>Annuler</Button>
        <Button variant={req.danger ? 'danger' : 'primary'} className={cx('flex-1', req.danger && '!bg-rose-600 !text-white')} onClick={() => close(true)}>{req.confirmLabel ?? 'Confirmer'}</Button>
      </>}>
      {req.message && <p className="text-night-700/80 dark:text-lav-100/70">{req.message}</p>}
    </Modal>
  );
}

/* ---------- Petite barre de progression ---------- */
export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-lav-100 dark:bg-night-700', className)}>
      <div className="h-full rounded-full bg-gradient-to-r from-lav-400 to-lav-600 transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
