import type { Card, Rating } from './types';
import { DAY, startOfDay } from './utils';

/**
 * Répétition espacée (variante simplifiée de SM-2).
 * - À revoir : la carte revient dans 10 minutes (et plus loin dans la séance)
 * - Difficile : intervalle court
 * - Moyen : intervalle normal
 * - Facile : intervalle long
 */
export function schedule(c: Card, r: Rating, now = Date.now()): Partial<Card> {
  let { interval, ease, reps, lapses } = c;
  if (r === 'again') {
    return {
      interval: 0,
      ease: Math.max(1.3, ease - 0.2),
      reps: 0,
      lapses: lapses + 1,
      due: now + 10 * 60_000,
      lastReviewed: now,
    };
  }
  if (r === 'hard') {
    interval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (r === 'good') {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(interval + 1, Math.round(interval * ease));
  } else {
    interval = reps === 0 ? 4 : reps === 1 ? 7 : Math.max(interval + 2, Math.round(interval * ease * 1.3));
    ease = ease + 0.15;
  }
  return { interval, ease, reps: reps + 1, lapses, due: startOfDay(now) + interval * DAY, lastReviewed: now };
}

export function previewLabel(c: Card, r: Rating): string {
  if (r === 'again') return '10 min';
  const d = schedule(c, r).interval ?? 1;
  if (d < 30) return `${d} j`;
  if (d < 365) return `${Math.round(d / 30)} mois`;
  return `${(d / 365).toFixed(1)} an`;
}

export const isDue = (c: Card, now = Date.now()) => c.due <= now;
export const isNew = (c: Card) => c.lastReviewed === null;
export const isMastered = (c: Card) => c.interval >= 21;

export type CardLevel = 'new' | 'learning' | 'review' | 'mastered';
export function level(c: Card): CardLevel {
  if (isNew(c)) return 'new';
  if (isMastered(c)) return 'mastered';
  if (c.interval >= 3) return 'review';
  return 'learning';
}
export const LEVEL_LABEL: Record<CardLevel, string> = {
  new: 'Nouvelle',
  learning: 'En cours',
  review: 'Acquise',
  mastered: 'Maîtrisée',
};
