import { Star } from 'lucide-react';
import type { Card, Deck, Subject } from '../lib/types';
import { isDue, isMastered } from '../lib/srs';
import { plural } from '../lib/utils';
import { Progress, cx } from './ui';
import { actions } from '../lib/store';

export function DeckTile({ deck, cards, subject }: { deck: Deck; cards: Card[]; subject?: Subject }) {
  const due = cards.filter(c => isDue(c)).length;
  const mastered = cards.filter(isMastered).length;
  const pct = cards.length ? Math.round((mastered / cards.length) * 100) : 0;
  const color = subject?.color ?? '#a99bd6';
  return (
    <a href={`#/deck/${deck.id}`}
      className="group relative flex flex-col overflow-hidden rounded-3xl bg-white p-5 shadow-[0_2px_24px_-12px_rgba(63,43,119,.25)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-14px_rgba(63,43,119,.35)] dark:bg-night-900 dark:shadow-none dark:ring-1 dark:ring-night-700 animate-rise">
      <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold" style={{ color }}>
            {subject?.name ?? 'Sans matière'}{deck.category && <span className="text-night-600/50 dark:text-lav-200/40">· {deck.category}</span>}
          </div>
          <h3 className="truncate text-[17px] font-bold">{deck.name}</h3>
        </div>
        <button aria-label={deck.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          onClick={e => { e.preventDefault(); actions.updateDeck(deck.id, { favorite: !deck.favorite }); }}
          className={cx('-mr-1 -mt-1 grid h-9 w-9 place-items-center rounded-xl transition hover:bg-lav-50 dark:hover:bg-night-800', deck.favorite ? 'text-amber-400' : 'text-night-600/30 dark:text-lav-200/30')}>
          <Star size={19} fill={deck.favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-night-600/70 dark:text-lav-200/60">
        <span>{plural(cards.length, 'carte')}</span>
        {due > 0 ? <span className="rounded-full bg-lav-100 px-2.5 py-0.5 text-xs font-bold text-lav-700 dark:bg-night-700 dark:text-lav-200">{due} à réviser</span>
          : cards.length > 0 && <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">À jour ✓</span>}
      </div>
      <Progress value={pct} className="mt-3" />
      <div className="mt-1.5 text-xs text-night-600/50 dark:text-lav-200/40">{pct} % maîtrisé</div>
    </a>
  );
}
