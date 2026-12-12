import { useState } from 'react';
import { Target, Clock, GraduationCap, Flame, ChartColumn } from 'lucide-react';
import { streak, useData } from '../lib/store';
import { isMastered, level } from '../lib/srs';
import { DAY, dayKey, formatDuration, startOfDay } from '../lib/utils';
import { Empty, Panel, Progress, cx } from '../components/ui';
import { PageHeader } from '../components/Layout';

const MODE_LABEL = { due: 'Révision du jour', all: 'Révision libre', again: 'Cartes difficiles', timed: 'Mode chrono' } as const;

export function Stats() {
  const { cards, days, sessions, decks, subjects } = useData();
  const [range, setRange] = useState<14 | 30>(14);

  const dayList = Object.values(days);
  const reviews = dayList.reduce((s, d) => s + d.reviews, 0);
  const correct = dayList.reduce((s, d) => s + d.correct, 0);
  const seconds = dayList.reduce((s, d) => s + d.seconds, 0);
  const learned = cards.filter(c => c.reps > 0 && c.interval >= 3).length;
  const successRate = reviews ? Math.round((correct / reviews) * 100) : 0;

  const kpis = [
    { icon: GraduationCap, label: 'Cartes apprises', value: learned, sub: `sur ${cards.length}` },
    { icon: Target, label: 'Réussite', value: `${successRate} %`, sub: `${reviews} réponses` },
    { icon: Clock, label: "Temps d'apprentissage", value: formatDuration(seconds), sub: `${sessions.length} séance${sessions.length > 1 ? 's' : ''}` },
    { icon: Flame, label: 'Série actuelle', value: `${streak(days)} j`, sub: 'jours consécutifs' },
  ];

  // Évolution
  const evo = Array.from({ length: range }, (_, i) => {
    const t = startOfDay() - (range - 1 - i) * DAY;
    const d = days[dayKey(t)];
    return { t, reviews: d?.reviews ?? 0, rate: d?.reviews ? Math.round((d.correct / d.reviews) * 100) : null };
  });
  const evoMax = Math.max(1, ...evo.map(e => e.reviews));

  // Calendrier (17 semaines)
  const weeks = 17;
  const todayStart = startOfDay();
  const dow = (new Date(todayStart).getDay() + 6) % 7; // lundi = 0
  const calStart = todayStart - (dow + (weeks - 1) * 7) * DAY;
  const calMax = Math.max(1, ...Object.values(days).map(d => d.reviews));
  const heat = (n: number) => !n ? 'bg-lav-100/70 dark:bg-night-800' : n < calMax * 0.25 ? 'bg-lav-200 dark:bg-lav-700/60' : n < calMax * 0.5 ? 'bg-lav-300 dark:bg-lav-600' : n < calMax * 0.75 ? 'bg-lav-500' : 'bg-lav-700 dark:bg-lav-300';

  // Matières
  const bySubject = [...subjects.map(s => ({ id: s.id, name: s.name, color: s.color })), { id: null as string | null, name: 'Sans matière', color: '#a99bd6' }]
    .map(s => {
      const deckIds = decks.filter(d => d.subjectId === s.id).map(d => d.id);
      const cs = cards.filter(c => deckIds.includes(c.deckId));
      return { ...s, total: cs.length, mastered: cs.filter(isMastered).length, started: cs.filter(c => level(c) !== 'new').length };
    })
    .filter(s => s.total > 0)
    .map(s => ({ ...s, pct: Math.round((s.mastered / s.total) * 100), progress: Math.round((s.started / s.total) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.progress - a.progress);

  const levels = (['new', 'learning', 'review', 'mastered'] as const).map(l => ({ l, n: cards.filter(c => level(c) === l).length }));
  const levelInfo = { new: ['Nouvelles', 'bg-sky-400'], learning: ['En cours', 'bg-orange-400'], review: ['Acquises', 'bg-lav-500'], mastered: ['Maîtrisées', 'bg-emerald-500'] } as const;

  return (
    <div>
      <PageHeader title="Statistiques" subtitle="Ton évolution, jour après jour" />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(k => (
          <Panel key={k.label} className="!p-4 animate-rise">
            <k.icon size={20} className="mb-3 text-lav-600 dark:text-lav-300" />
            <div className="text-2xl font-extrabold">{k.value}</div>
            <div className="text-sm font-medium">{k.label}</div>
            <div className="text-xs text-night-600/50 dark:text-lav-200/40">{k.sub}</div>
          </Panel>
        ))}
      </div>

      {reviews === 0 ? (
        <Panel><Empty icon={<ChartColumn />} title="Pas encore de données" text="Fais ta première révision : tes graphiques apparaîtront ici." /></Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="lg:col-span-2 animate-rise">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Évolution des performances</h2>
              <div className="flex rounded-xl bg-lav-50 p-1 text-sm font-semibold dark:bg-night-800">
                {([14, 30] as const).map(r => <button key={r} onClick={() => setRange(r)} className={cx('whitespace-nowrap rounded-lg px-3 py-1', range === r && 'bg-white shadow-sm dark:bg-night-600')}>{r} j</button>)}
              </div>
            </div>
            <div className="relative h-44">
              <div className="absolute inset-0 flex items-end gap-[3px]">
                {evo.map(e => (
                  <div key={e.t} className="relative flex h-full flex-1 items-end" title={`${new Date(e.t).toLocaleDateString('fr-FR')} : ${e.reviews} révisions${e.rate !== null ? `, ${e.rate} % de réussite` : ''}`}>
                    <div className="w-full rounded-t-lg bg-lav-200 dark:bg-night-600" style={{ height: `${(e.reviews / evoMax) * 100}%` }} />
                  </div>
                ))}
              </div>
              <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${range} 100`} preserveAspectRatio="none">
                <polyline fill="none" stroke="#7651db" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round"
                  points={evo.map((e, i) => e.rate === null ? null : `${i + 0.5},${100 - e.rate}`).filter(Boolean).join(' ')} />
              </svg>
              {evo.map((e, i) => e.rate !== null && (
                <span key={e.t} className="absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-lav-600 dark:border-night-900"
                  style={{ left: `${((i + 0.5) / range) * 100}%`, bottom: `${e.rate}%` }} />
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-night-600/60 dark:text-lav-200/50">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-lav-200 dark:bg-night-600" /> Révisions</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-lav-600" /> % de réussite</span>
            </div>
          </Panel>

          <Panel className="animate-rise">
            <h2 className="mb-4 font-bold">Calendrier des révisions</h2>
            <div className="flex gap-[3px] overflow-x-auto pb-1">
              {Array.from({ length: weeks }, (_, w) => (
                <div key={w} className="flex flex-col gap-[3px]">
                  {Array.from({ length: 7 }, (_, d) => {
                    const t = calStart + (w * 7 + d) * DAY;
                    if (t > todayStart) return <div key={d} className="h-3.5 w-3.5" />;
                    const n = days[dayKey(t)]?.reviews ?? 0;
                    return <div key={d} title={`${new Date(t).toLocaleDateString('fr-FR')} : ${n}`} className={cx('h-3.5 w-3.5 rounded-[4px]', heat(n), t === todayStart && 'ring-2 ring-lav-400')} />;
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-night-600/60 dark:text-lav-200/50">
              Moins {[0, 0.2, 0.4, 0.6, 0.9].map(f => <span key={f} className={cx('h-3 w-3 rounded-[3px]', heat(f * calMax))} />)} Plus
            </div>
          </Panel>

          <Panel className="animate-rise">
            <h2 className="mb-4 font-bold">Niveau de tes cartes</h2>
            <div className="flex h-4 overflow-hidden rounded-full">
              {levels.map(x => x.n > 0 && <div key={x.l} className={levelInfo[x.l][1]} style={{ width: `${(x.n / Math.max(1, cards.length)) * 100}%` }} />)}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {levels.map(x => (
                <div key={x.l} className="flex items-center gap-2 text-sm"><span className={cx('h-3 w-3 rounded-full', levelInfo[x.l][1])} />{levelInfo[x.l][0]}<b className="ml-auto">{x.n}</b></div>
              ))}
            </div>
          </Panel>

          <Panel className="animate-rise">
            <h2 className="mb-4 font-bold">Matières les mieux maîtrisées</h2>
            <div className="space-y-4">
              {bySubject.map(s => (
                <div key={s.name}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                    <span className="flex items-center gap-2 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}</span>
                    <span className="text-night-600/60 dark:text-lav-200/50">{s.pct} % maîtrisé · {s.progress} % commencé</span>
                  </div>
                  <Progress value={s.pct} />
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="animate-rise">
            <h2 className="mb-3 font-bold">Historique des séances</h2>
            <ul className="divide-y divide-lav-100 dark:divide-night-700">
              {sessions.slice(0, 8).map(s => {
                const names = s.deckIds.map(id => decks.find(d => d.id === id)?.name).filter(Boolean);
                const pct = s.total ? Math.round((s.known / s.total) * 100) : 0;
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <div className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-sm font-extrabold', pct >= 70 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300')}>{pct}%</div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{names.length === 1 ? names[0] : names.length ? `${names.length} paquets` : MODE_LABEL[s.mode]}</div>
                      <div className="text-xs text-night-600/60 dark:text-lav-200/50">{new Date(s.start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · {s.total} cartes · {formatDuration(s.durationSec)} · {MODE_LABEL[s.mode]}</div>
                    </div>
                  </li>
                );
              })}
              {!sessions.length && <li className="py-4 text-sm text-night-600/60">Aucune séance terminée pour l'instant.</li>}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  );
}
