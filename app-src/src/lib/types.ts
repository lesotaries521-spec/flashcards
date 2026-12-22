export type Rating = 'again' | 'hard' | 'good' | 'easy';
export type StudyMode = 'due' | 'all' | 'again' | 'timed';
export type Theme = 'system' | 'light' | 'dark';

/** Une matière : sert de dossier pour ranger les paquets. */
export interface Subject {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

/** Un dossier rangé dans une matière (ex. un chapitre). */
export interface Folder {
  id: string;
  name: string;
  subjectId: string;
  order: number;
  createdAt: number;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  subjectId: string | null;
  /** Dossier de la matière ; null = à la racine de la matière. */
  folderId?: string | null;
  category: string;
  favorite: boolean;
  createdAt: number;
  lastOpenedAt: number | null;
}

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  image: string | null;
  tags: string[];
  /** Où trouver la réponse (ex. « p. 73 »). */
  source?: string;
  createdAt: number;
  // Répétition espacée
  due: number;
  interval: number; // en jours
  ease: number;
  reps: number;
  lapses: number;
  lastReviewed: number | null;
}

export interface Session {
  id: string;
  start: number;
  durationSec: number;
  deckIds: string[];
  mode: StudyMode;
  total: number;
  known: number;
  again: number;
}

export interface DayStat {
  reviews: number;
  correct: number;
  seconds: number;
}

export interface Profile {
  name: string;
  theme: Theme;
  dailyGoal: number;
  notifications: boolean;
  lastNotified: string | null;
}

export interface AppData {
  version: 1;
  profile: Profile;
  subjects: Subject[];
  folders: Folder[];
  /** Dossiers publiés déjà reçus (pour ne pas recréer ceux que l'on a supprimés). */
  remoteSeen: string[];
  decks: Deck[];
  cards: Card[];
  sessions: Session[];
  days: Record<string, DayStat>;
}
