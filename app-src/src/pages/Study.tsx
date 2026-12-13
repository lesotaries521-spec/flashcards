import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Timer, Trophy, RotateCcw, Play, PartyPopper, Hand, BookOpen } from 'lucide-react';
import { actions, getData } from '../lib/store';
import { isDue, previewLabel } from '../lib/srs';
import { formatClock, formatDuration, shuffle } from '../lib/utils';
import { go, type Route } from '../lib/router';
import type { Card, Rating, StudyMode } from '../lib/types';
import { Button, Empty, Panel, Progress, confirmAction, cx } from '../components/ui';

function buildQueue(mode: StudyMode, deckId: string | null, ids: string[] | null): string[] {
  const all = getData().cards.filter(c => !deckId || c.deckId === deckId);
  if (ids) return shuffle(all.filter(c => ids.includes(c.id)).map(c => c.id));
  if (mode === 'due') return [...all].filter(c => isDue(c)).sort((a, b) => a.due - b.due).map(c => c.id);
  if (mode === 'again') return shuffle(all.filter(c => c.lapses > 0 && c.interval < 21).map(c => c.id));
  return shuffle(all.map(c => c.id));
}

const RATINGS: { r: Rating; label: string; cls: string; key: string }[] = [
  { r: 'again', label: 'À revoir', cls: 'bg-rose-500 text-white shadow-rose-500/30', key: '1' },
  { r: 'hard', label: 'Difficile', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200', key: '2' },
  { r: 'good', label: 'Moyen', cls: 'bg-lav-100 text-lav-700 dark:bg-lav-500/25 dark:text-lav-100', key: '3' },
  { r: 'easy', label: 'Facile', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200', key: '4' },
];

export function Study({ route }: { route: Route }) {
  const deckId = route.query.get('deck');
  const mode = (route.query.get('mode') as StudyMode) || 'due';
  const minutes = Number(route.query.get('minutes')) || 5;
  const ids = route.query.get('ids')?.split(',').filter(Boolean) ?? null;
  const routeKey = route.query.toString();

  const deck = deckId ? getData().decks.find(d => d.id === deckId) : null;
  const [queue, setQueue] = useState<string[]>(() => buildQueue(mode, deckId, ids));
  const [total] = useState(() => queue.length);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [firstTry, setFirstTry] = useState(0);
  const [finished, setFinished] = useState(false);
  const [now, setNow] = useState(Date.now());
  const start = useRef(Date.now());
  const shownAt = useRef(Date.now());
  const logged = useRef(false);

  // Repartir de zéro si les paramètres changent (ex. « revoir les ratées »)
  useEffect(() => {
    const q = buildQueue(mode, deckId, ids);
    setQueue(q); setFlipped(false); setDone(new Set()); setMissed(new Set()); setFirstTry(0); setFinished(false);
    start.current = Date.now(); shownAt.current = Date.now(); logged.current = false;
  }, [routeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [finished]);

  const elapsed = (now - start.current) / 1000;
  const remaining = mode === 'timed' ? minutes * 60 - elapsed : Infinity;

  const finish = useCallback(() => {
    if (logged.current) return;
    logged.current = true;
    setFinished(true);
    const reviewed = done.size + [...missed].filter(id => !done.has(id)).length;
    if (reviewed > 0) {
      actions.logSession({
        start: start.current, durationSec: Math.round((Date.now() - start.current) / 1000),
        deckIds: deckId ? [deckId] : [...new Set(getData().cards.filter(c => done.has(c.id) || missed.has(c.id)).map(c => c.deckId))],
        mode, total: reviewed, known: firstTry, again: missed.size,
      });
    }
  }, [done, missed, firstTry, deckId, mode]);

  useEffect(() => { if (!finished && total > 0 && queue.length === 0) finish(); }, [queue, finished, total, finish]);
  useEffect(() => { if (mode === 'timed' && !finished && remaining <= 0) finish(); }, [remaining, mode, finished, finish]);

  const card: Card | undefined = getData().cards.find(c => c.id === queue[0]);

  const rate = useCallback((r: Rating) => {
    if (!card || !flipped) return;
    actions.review(card.id, r, (Date.now() - shownAt.current) / 1000);
    const rest = queue.slice(1);
    if (r === 'again') {
      setMissed(m => new Set(m).add(card.id));
      const pos = Math.min(rest.length, 3 + Math.floor(Math.random() * 3));
      rest.splice(pos, 0, card.id);
    } else {
      setDone(d => new Set(d).add(card.id));
      if (!missed.has(card.id)) setFirstTry(n => n + 1);
    }
    setFlipped(false);
    shownAt.current = Date.now();
    setTimeout(() => setQueue(rest), 120); // laisse la carte se retourner
  }, [card, flipped, queue, missed]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f); }
      const found = RATINGS.find(x => x.key === e.key);
      if (found) rate(found.r);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [rate, finished]);

  async function quit() {
    if (done.size + missed.size === 0) return go(deckId ? `/deck/${deckId}` : '/');
    if (await confirmAction({ title: 'Terminer la séance ?', message: 'Ta progression est déjà enregistrée.', confirmLabel: 'Voir le résumé' })) finish();
  }

  /* ----- Rien à réviser ----- */
  if (total === 0) {
    return (
      <div className="mx-auto max-w-xl pt-8">
        <Panel>
          <Empty icon={<PartyPopper />} title={mode === 'due' ? 'Rien à réviser pour le moment' : 'Aucune carte ici'}
            text={mode === 'due' ? 'Toutes tes cartes sont à jour. Reviens plus tard, ou révise quand même.' : 'Ajoute des cartes pour pouvoir réviser.'}
            action={<div className="flex flex-wrap justify-center gap-2">
              <Button variant="soft" onClick={() => go(deckId ? `/deck/${deckId}` : '/')}>Retour</Button>
              {mode === 'due' && getData().cards.some(c => !deckId || c.deckId === deckId) && <a href={`#/study?mode=all${deckId ? `&deck=${deckId}` : ''}`}><Button><Play size={16} fill="currentColor" /> Réviser quand même</Button></a>}
            </div>} />
        </Panel>
      </div>
    );
  }

  /* ----- Résumé ----- */
  if (finished) {
    const reviewed = new Set([...done, ...missed]).size;
    const pct = reviewed ? Math.round((firstTry / reviewed) * 100) : 0;
    const missedCards = getData().cards.filter(c => missed.has(c.id));
    const msg = pct >= 90 ? 'Excellent travail !' : pct >= 70 ? 'Très bonne séance !' : pct >= 50 ? 'Bien joué, continue !' : 'Chaque révision compte !';
    return (
      <div className="mx-auto max-w-xl pt-4 animate-rise">
        <Panel className="text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-lav-400 to-lav-600 text-white shadow-lg shadow-lav-500/40"><Trophy size={30} /></div>
          <h1 className="text-2xl font-extrabold">{msg}</h1>
          <p className="text-night-600/70 dark:text-lav-200/60">{mode === 'timed' ? `Mode chrono · ${minutes} min` : deck?.name ?? 'Tous les paquets'}</p>
          <div className="relative mx-auto my-6 h-36 w-36">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" className="stroke-lav-100 dark:stroke-night-700" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="url(#g)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${pct} 100`} className="transition-all duration-1000" />
              <defs><linearGradient id="g"><stop offset="0" stopColor="#ab8ffb" /><stop offset="1" stopColor="#7651db" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 grid place-items-center"><div><div className="text-3xl font-extrabold">{pct} %</div><div className="text-xs text-night-600/60 dark:text-lav-200/50">réussite</div></div></div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[{ v: reviewed, l: 'cartes' }, { v: firstTry, l: 'du 1er coup' }, { v: formatDuration(elapsed), l: 'de révision' }].map(x => (
              <div key={x.l} className="rounded-2xl bg-lav-50 py-3 dark:bg-night-800"><div className="text-xl font-extrabold">{x.v}</div><div className="text-xs text-night-600/60 dark:text-lav-200/50">{x.l}</div></div>
            ))}
          </div>
        </Panel>
        {missedCards.length > 0 && (
          <Panel className="mt-4">
            <h2 className="mb-3 font-bold">À retravailler ({missedCards.length})</h2>
            <ul className="space-y-2">
              {missedCards.slice(0, 6).map(c => <li key={c.id} className="rounded-2xl bg-rose-50 px-3 py-2 text-sm dark:bg-rose-500/10"><b>{c.front}</b><div className="mt-0.5 line-clamp-2 text-night-600/70 dark:text-lav-200/60">{c.back}</div></li>)}
            </ul>
          </Panel>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {missedCards.length > 0 && <a className="flex-1" href={`#/study?mode=all&ids=${missedCards.map(c => c.id).join(',')}${deckId ? `&deck=${deckId}` : ''}&r=${Date.now()}`}><Button className="w-full"><RotateCcw size={18} /> Revoir les cartes ratées</Button></a>}
          <Button variant="soft" className="flex-1" onClick={() => go(deckId ? `/deck/${deckId}` : '/')}>Terminer</Button>
        </div>
      </div>
    );
  }

  /* ----- Révision ----- */
  const progress = total ? (done.size / total) * 100 : 0;
  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={quit} aria-label="Quitter" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl hover:bg-lav-100 dark:hover:bg-night-800"><X size={22} /></button>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between gap-2 text-xs font-semibold text-night-600/60 dark:text-lav-200/50">
            <span className="min-w-0 truncate">{deck?.name ?? 'Tous les paquets'}</span>
            <span className="shrink-0">{queue.length} restante{queue.length > 1 ? 's' : ''}</span>
          </div>
          <Progress value={progress} />
        </div>
        <div className={cx('flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold tabular-nums',
          mode === 'timed' && remaining < 30 ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300' : 'bg-lav-100 text-lav-700 dark:bg-night-800 dark:text-lav-200')}>
          <Timer size={15} />{formatClock(mode === 'timed' ? remaining : elapsed)}
        </div>
      </div>

      {card && (
        <>
          <div className="flip-scene mb-5" key={card.id}>
            <div className={cx('flip-card relative h-[min(56vh,480px)] w-full cursor-pointer', flipped && 'is-flipped')} onClick={() => setFlipped(f => !f)} role="button" aria-label="Retourner la carte">
              <div className="flip-face absolute inset-0 flex flex-col rounded-[30px] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(63,43,119,.45)] ring-1 ring-lav-100 dark:bg-night-900 dark:ring-night-700">
                <span className="text-xs font-bold uppercase tracking-widest text-lav-500">Question</span>
                <div className="flex flex-1 items-center justify-center overflow-y-auto py-4">
                  <p className="text-center text-[22px] font-semibold leading-snug whitespace-pre-wrap sm:text-2xl">{card.front}</p>
                </div>
                <span className="flex items-center justify-center gap-1.5 text-sm text-night-600/50 dark:text-lav-200/40"><Hand size={15} /> Touche pour voir la réponse</span>
              </div>
              <div className="flip-face flip-back absolute inset-0 flex flex-col rounded-[30px] bg-gradient-to-br from-lav-50 to-white p-6 shadow-[0_20px_50px_-24px_rgba(63,43,119,.45)] ring-1 ring-lav-200 dark:from-night-800 dark:to-night-900 dark:ring-night-600">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-lav-500">Réponse</span>
                  {card.source && (
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-lav-100 px-3 py-1 text-[13px] font-bold text-lav-700 dark:bg-night-700 dark:text-lav-100" title="Où trouver la réponse dans le livre">
                      <BookOpen size={14} />{card.source}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-center gap-4 overflow-y-auto py-4">
                  {card.image && <img src={card.image} alt="" className="mx-auto max-h-48 rounded-2xl" />}
                  <p className="text-[18px] leading-relaxed whitespace-pre-wrap">{card.back || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {flipped ? (
            <div className="animate-rise">
              <div className="mb-1.5 grid grid-cols-4 gap-2 text-center text-[11px] font-semibold uppercase tracking-wide text-night-600/50 dark:text-lav-200/40">
                <span />
                <span className="col-span-3 border-b border-lav-200 pb-1 dark:border-night-600">Je connais</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {RATINGS.map(x => (
                  <button key={x.r} onClick={() => rate(x.r)} className={cx('flex flex-col items-center rounded-2xl py-3 font-bold shadow-sm transition active:scale-95', x.cls)}>
                    <span className="text-[15px]">{x.label}</span>
                    <span className="text-[11px] font-medium opacity-75">{previewLabel(card, x.r)}</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 hidden text-center text-xs text-night-600/40 sm:block dark:text-lav-200/30">Raccourcis : Espace pour retourner · 1 à 4 pour répondre</p>
            </div>
          ) : (
            <Button size="lg" variant="soft" className="w-full" onClick={() => setFlipped(true)}>Voir la réponse</Button>
          )}
        </>
      )}
    </div>
  );
}
