import type { ReactNode } from 'react';
import { House, LibraryBig, Play, ChartColumn, UserRound } from 'lucide-react';
import { cx } from './ui';

const NAV = [
  { to: '/', label: 'Accueil', icon: House, match: (p: string) => p === '' },
  { to: '/library', label: 'Bibliothèque', icon: LibraryBig, match: (p: string) => p === 'library' || p === 'deck' },
  { to: '/study?mode=due', label: 'Réviser', icon: Play, match: (p: string) => p === 'study' },
  { to: '/stats', label: 'Stats', icon: ChartColumn, match: (p: string) => p === 'stats' },
  { to: '/profile', label: 'Profil', icon: UserRound, match: (p: string) => p === 'profile' },
];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-9 w-9">
        <div className="absolute inset-0 rotate-[-10deg] rounded-xl bg-lav-300" />
        <div className="absolute inset-0 grid place-items-center rounded-xl bg-gradient-to-br from-lav-500 to-lav-700 text-white shadow-md">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>
        </div>
      </div>
      <span className="text-xl font-extrabold tracking-tight">Flashly</span>
    </div>
  );
}

export function Layout({ section, children }: { section: string; children: ReactNode }) {
  return (
    <div className="min-h-full lg:flex">
      {/* Barre latérale (ordinateur) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-8 border-r border-lav-100 bg-white/70 px-5 py-7 backdrop-blur lg:flex dark:border-night-800 dark:bg-night-900/60">
        <a href="#/"><Logo /></a>
        <nav className="flex flex-col gap-1">
          {NAV.map(n => {
            const active = n.match(section);
            return (
              <a key={n.to} href={`#${n.to}`}
                className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition',
                  active ? 'bg-lav-100 text-lav-700 dark:bg-night-700 dark:text-lav-100' : 'text-night-700/70 hover:bg-lav-50 dark:text-lav-200/60 dark:hover:bg-night-800')}>
                <n.icon size={20} /> {n.label}
              </a>
            );
          })}
        </nav>
        <p className="mt-auto text-xs text-night-600/50 dark:text-lav-200/40">Tes données restent sur cet appareil. Pense à exporter une sauvegarde depuis le profil.</p>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+100px)] sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
        {children}
      </main>

      {/* Barre de navigation (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-lav-100 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-night-800 dark:bg-night-950/90">
        <div className="mx-auto flex max-w-lg justify-around px-2 pt-2 pb-1.5">
          {NAV.map(n => {
            const active = n.match(section);
            const center = n.label === 'Réviser';
            return (
              <a key={n.to} href={`#${n.to}`} className="flex w-16 flex-col items-center gap-1 text-[11px] font-semibold">
                <span className={cx('grid place-items-center rounded-2xl transition',
                  center ? 'h-11 w-11 -mt-4 bg-gradient-to-br from-lav-500 to-lav-700 text-white shadow-lg shadow-lav-500/40' : 'h-8 w-12',
                  !center && active && 'bg-lav-100 text-lav-700 dark:bg-night-700 dark:text-lav-100',
                  !center && !active && 'text-night-700/50 dark:text-lav-200/50')}>
                  <n.icon size={center ? 22 : 20} fill={center ? 'currentColor' : 'none'} />
                </span>
                <span className={active ? 'text-lav-700 dark:text-lav-100' : 'text-night-700/50 dark:text-lav-200/50'}>{n.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, backTo }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; backTo?: ReactNode }) {
  return (
    <div className="mb-6 animate-rise">
      {backTo}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-night-600/70 dark:text-lav-200/60">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
