import { useState } from 'react';
import { Flame, Clock, Layers, Trophy, Play, Plus, Sparkles, ChevronRight } from 'lucide-react';
import { actions, streak, useData } from '../lib/store';
import { isDue, isMastered } from '../lib/srs';
import { DAY, dayKey, formatDuration, plural, startOfDay } from '../lib/utils';
import { Button, Panel, inputCls, Empty } from '../components/ui';
import { DeckTile } from '../components/DeckTile';
import { Logo } from '../components/Layout';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 18) return 'Bonjour';
  return 'Bonsoir';
}

export function Dashboard() {
  const data = useData();
  const [name, setName] = useState('');
  const { cards, decks, subjects, days, profile } = data;

  const due = cards.filter(c => isDue(c));
  const mastered = cards.filter(isMastered).length;
  const totalSeconds = Object.values(days).reduce((s, d) => s + d.seconds, 0);
  const today = days[dayKey()]?.reviews ?? 0;
  const st = streak(days);

  // 7 derniers jours
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = startOfDay() - (6 - i) * DAY;
    const d = days[dayKey(t)];
    return { label: new Date(t).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''), reviews: d?.reviews ?? 0, today: i === 6 };
  });
  const weekMax = Math.max(profile.dailyGoal, ...week.map(w => w.reviews), 1);
  const weekTotal = week.reduce((s, w) => s + w.reviews, 0);

  const recent = [...decks].filter(d => d.lastOpenedAt).sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0)).slice(0, 3);
  const shown = recent.length ? recent : decks.slice(0, 3);

  const stats = [
    { icon: Layers, label: 'Cartes créées', value: cards.length, tint: 'bg-lav-100 text-lav-700 dark:bg-lav-500/20 dark:text-lav-200' },
    { icon: Trophy, label: 'Maîtrisées', value: mastered, tint: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
    { icon: Flame, label: 'Jours de suite', value: st, tint: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300' },
    { icon: Clock, label: 'Temps de révision', value: formatDuration(totalSeconds), tint: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  ];

  return (
    <div>
      <div className="mb-5 lg:hidden"><Logo /></div>

      {!profile.name ? (
        <Panel className="mb-6 animate-rise">
          <div className="flex items-center gap-2 text-lav-600 dark:text-lav-300"><Sparkles size={18} /><span className="text-sm font-bold">Bienvenue sur Flashly</span></div>
          <h1 className="mt-2 text-2xl font-extrabold">Comment veux-tu qu'on t'appelle ?</h1>
          <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); if (name.trim()) actions.setProfile({ name: name.trim() }); }}>
            <input className={inputCls} placeholder="Ton prénom" value={name} onChange={e => setName(e.target.value)} maxLength={40} />
            <Button type="submit">OK</Button>
          </form>
        </Panel>
      ) : (
        <div className="mb-6 animate-rise">
          <p className="font-medium text-night-600/70 dark:text-lav-200/60">{greeting()},</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{profile.name} 👋</h1>
        </div>
      )}

      {/* Bloc principal : cartes à réviser */}
      <div className="relative mb-6 overflow-hidden rounded-[28px] bg-gradient-to-br from-night-800 via-night-900 to-night-950 p-6 text-white shadow-xl animate-rise">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-lav-500/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-lav-300/20 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-semibold text-lav-200">Aujourd'hui</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-5xl font-extrabold">{due.length}</span>
            <span className="mb-1.5 text-lav-100/80">{due.length > 1 ? 'cartes à réviser' : 'carte à réviser'}</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-lav-300 transition-all" style={{ width: `${Math.min(100, (today / profile.dailyGoal) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-lav-100/70">{today} / {profile.dailyGoal} révisions — objectif du jour</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {due.length > 0
              ? <a href="#/study?mode=due"><Button size="lg" className="!bg-white !text-night-900 hover:!bg-lav-100"><Play size={18} fill="currentColor" /> Commencer à réviser</Button></a>
              : cards.length > 0
                ? <a href="#/study?mode=all"><Button size="lg" className="!bg-white !text-night-900 hover:!bg-lav-100"><Play size={18} fill="currentColor" /> Réviser quand même</Button></a>
                : <a href="#/library?new=1"><Button size="lg" className="!bg-white !text-night-900"><Plus size={18} /> Créer mon premier paquet</Button></a>}
          </div>
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(s => (
          <Panel key={s.label} className="!p-4 animate-rise">
            <div className={`mb-3 grid h-10 w-10 place-items-center rounded-2xl ${s.tint}`}><s.icon size={20} /></div>
            <div className="text-2xl font-extrabold">{s.value}</div>
            <div className="text-sm text-night-600/70 dark:text-lav-200/60">{s.label}</div>
          </Panel>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Progression hebdomadaire */}
        <Panel className="lg:col-span-2 animate-rise">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold">Cette semaine</h2>
            <span className="text-sm text-night-600/60 dark:text-lav-200/50">{plural(weekTotal, 'révision')}</span>
          </div>
          <div className="relative mt-5 flex h-36 items-end gap-2">
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-lav-300 dark:border-night-600" style={{ bottom: `${(profile.dailyGoal / weekMax) * 100}%` }} />
            {week.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative w-full flex-1">
                  <div title={`${w.reviews} révisions`}
                    className={`absolute inset-x-0 bottom-0 rounded-xl transition-all duration-700 ${w.today ? 'bg-gradient-to-t from-lav-600 to-lav-400' : 'bg-lav-200 dark:bg-night-600'}`}
                    style={{ height: `${Math.max(w.reviews ? 6 : 3, (w.reviews / weekMax) * 100)}%` }} />
                </div>
                <span className={`text-xs ${w.today ? 'font-bold text-lav-700 dark:text-lav-200' : 'text-night-600/60 dark:text-lav-200/50'}`}>{w.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-night-600/50 dark:text-lav-200/40">Ligne pointillée : ton objectif quotidien ({profile.dailyGoal}).</p>
        </Panel>

        {/* Derniers paquets */}
        <div className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">{recent.length ? 'Consultés récemment' : 'Tes paquets'}</h2>
            <a href="#/library" className="flex items-center text-sm font-semibold text-lav-600 dark:text-lav-300">Tout voir <ChevronRight size={16} /></a>
          </div>
          {shown.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {shown.map(d => <DeckTile key={d.id} deck={d} cards={cards.filter(c => c.deckId === d.id)} subject={subjects.find(s => s.id === d.subjectId)} />)}
            </div>
          ) : (
            <Panel><Empty icon={<Layers />} title="Aucun paquet" text="Crée un paquet pour commencer." action={<a href="#/library?new=1"><Button><Plus size={18} /> Nouveau paquet</Button></a>} /></Panel>
          )}
        </div>
      </div>
    </div>
  );
}
