import { useSyncExternalStore } from 'react';
import type { AppData, Card, Deck, DayStat, Folder, Profile, Rating, Session, Subject } from './types';
import { schedule } from './srs';
import { DAY, SUBJECT_COLORS, dayKey, startOfDay, uid } from './utils';

const KEY = 'flashly-v1';
const OLD_KEY = 'flashcards-v1'; // ancienne version de l'app

/* ---------- Création d'objets ---------- */
export function newCard(deckId: string, front: string, back: string, extra: Partial<Card> = {}): Card {
  const now = Date.now();
  return {
    id: uid(), deckId, front, back, image: null, tags: [], createdAt: now,
    due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0, lastReviewed: null,
    ...extra,
  };
}
export function newDeck(name: string, extra: Partial<Deck> = {}): Deck {
  return {
    id: uid(), name, description: '', subjectId: null, category: '', favorite: false,
    createdAt: Date.now(), lastOpenedAt: null, ...extra,
  };
}

const SAMPLE: [string, string][] = [
  ["Qui fonde l'école classique de criminologie, et avec quel ouvrage ?", "Cesare Beccaria, « Des délits et des peines » (1764).\nIdées clés : libre arbitre, peine proportionnée au délit, certaine et rapide plutôt que sévère."],
  ["Que soutient l'école positiviste italienne ?", "Le crime a des causes (biologiques, psychologiques, sociales) que l'on peut étudier scientifiquement.\nAuteurs : Lombroso, Ferri, Garofalo."],
  ["Qu'est-ce que le « criminel-né » de Lombroso ?", "Un individu qui porterait des stigmates physiques d'un retour à un stade primitif (atavisme). Théorie aujourd'hui abandonnée."],
  ["Pourquoi Durkheim dit-il que le crime est « normal » ?", "On le trouve dans toutes les sociétés, et il remplit une fonction : la réaction qu'il provoque réaffirme les normes collectives."],
  ["Théorie de la tension / anomie de Merton : idée centrale ?", "Décalage entre les buts valorisés (réussite) et l'accès aux moyens légitimes.\n5 adaptations : conformisme, innovation, ritualisme, évasion, rébellion."],
  ["Association différentielle (Sutherland) ?", "Le comportement délinquant s'apprend au contact de proches. On passe à l'acte quand les définitions favorables à la transgression l'emportent sur les défavorables."],
  ["Les 4 éléments du lien social chez Hirschi (1969) ?", "Attachement, engagement, implication, croyance.\nPlus le lien est fort, moins on transgresse."],
  ["Théorie de l'étiquetage : idée et auteurs ?", "La déviance naît en partie de la réaction sociale qui désigne quelqu'un comme déviant.\nBecker (« Outsiders », 1963) ; Lemert : déviance primaire / secondaire."],
  ["Les 3 conditions des activités routinières (Cohen & Felson, 1979) ?", "1. Un délinquant motivé\n2. Une cible appropriée\n3. L'absence d'un gardien capable\n…réunis au même endroit et au même moment."],
  ["Théorie du choix rationnel (Cornish & Clarke) ?", "Le délinquant décide en pesant coûts, risques et bénéfices attendus, avec une rationalité limitée."],
  ["Prévention situationnelle (Clarke) : principe ?", "Réduire les occasions plutôt que changer les personnes : augmenter l'effort et le risque, réduire les gains, réduire les provocations, supprimer les excuses."],
  ["Théorie de la « vitre brisée » ?", "Wilson & Kelling (1982) : un petit désordre laissé sans réponse signale l'absence de contrôle et favorise une délinquance plus grave."],
  ["Qu'est-ce que le « chiffre noir » ?", "Les infractions commises qui restent inconnues ou non enregistrées.\nOn l'estime avec les enquêtes de victimation et de délinquance autoreportée."],
];

function emptyData(): AppData {
  return {
    version: 1,
    profile: { name: '', theme: 'system', dailyGoal: 20, notifications: false, lastNotified: null },
    subjects: [], folders: [], remoteSeen: [], decks: [], cards: [], sessions: [], days: {},
  };
}

function seed(): AppData {
  const d = emptyData();
  const subject: Subject = { id: uid(), name: 'Criminologie', color: SUBJECT_COLORS[0], createdAt: Date.now() };
  const deck = newDeck('Grandes théories', { subjectId: subject.id, category: 'Théories', description: 'Cartes d’exemple à adapter à ton livre.' });
  d.subjects.push(subject);
  d.decks.push(deck);
  d.cards = SAMPLE.map(([q, a]) => newCard(deck.id, q, a, { tags: ['théorie'] }));
  return d;
}

/** Reprend les cartes de la première version de l'app (si elles existent). */
function migrateOld(): AppData | null {
  try {
    const raw = localStorage.getItem(OLD_KEY);
    if (!raw) return null;
    const old = JSON.parse(raw) as { decks?: { id: string; name: string; cards: { id: string; q: string; a: string; status: string | null }[] }[] };
    if (!old?.decks?.length) return null;
    const d = emptyData();
    const subject: Subject = { id: uid(), name: 'Criminologie', color: SUBJECT_COLORS[0], createdAt: Date.now() };
    d.subjects.push(subject);
    const now = Date.now();
    for (const od of old.decks) {
      const deck = newDeck(String(od.name || 'Paquet'), { id: od.id || uid(), subjectId: subject.id });
      d.decks.push(deck);
      for (const oc of od.cards || []) {
        const known = oc.status === 'ok';
        d.cards.push(newCard(deck.id, String(oc.q ?? ''), String(oc.a ?? ''), {
          id: oc.id || uid(),
          reps: known ? 1 : 0, interval: known ? 1 : 0,
          due: known ? startOfDay(now) + DAY : now,
          lastReviewed: oc.status ? now : null,
        }));
      }
    }
    return d;
  } catch {
    return null;
  }
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as AppData;
      if (d && d.version === 1 && Array.isArray(d.cards)) return { ...emptyData(), ...d, profile: { ...emptyData().profile, ...d.profile } };
    }
  } catch { /* données illisibles : on repart proprement */ }
  return migrateOld() ?? seed();
}

/* ---------- Store global ---------- */
let data: AppData = load();
const listeners = new Set<() => void>();
let onSaveError: ((msg: string) => void) | null = null;
export const setSaveErrorHandler = (fn: (msg: string) => void) => { onSaveError = fn; };

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    onSaveError?.('Stockage plein : supprime quelques images ou exporte une sauvegarde.');
  }
}
persist();

export const getData = () => data;
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useData = () => useSyncExternalStore(subscribe, getData);

export function update(fn: (d: AppData) => void) {
  const draft = structuredClone(data);
  fn(draft);
  data = draft;
  persist();
  listeners.forEach(l => l());
}

/* ---------- Actions ---------- */
export const actions = {
  setProfile(p: Partial<Profile>) { update(d => { d.profile = { ...d.profile, ...p }; }); },

  addSubject(name: string, color?: string): Subject {
    const s: Subject = { id: uid(), name, color: color ?? SUBJECT_COLORS[data.subjects.length % SUBJECT_COLORS.length], createdAt: Date.now() };
    update(d => { d.subjects.push(s); });
    return s;
  },
  updateSubject(id: string, p: Partial<Subject>) { update(d => { const s = d.subjects.find(x => x.id === id); if (s) Object.assign(s, p); }); },
  deleteSubject(id: string) {
    update(d => {
      d.subjects = d.subjects.filter(s => s.id !== id);
      const gone = new Set(d.folders.filter(f => f.subjectId === id).map(f => f.id));
      d.folders = d.folders.filter(f => f.subjectId !== id);
      d.decks.forEach(dk => { if (dk.subjectId === id) dk.subjectId = null; if (dk.folderId && gone.has(dk.folderId)) dk.folderId = null; });
    });
  },

  addFolder(name: string, subjectId: string): Folder {
    const order = Math.max(0, ...data.folders.filter(f => f.subjectId === subjectId).map(f => f.order)) + 1;
    const f: Folder = { id: uid(), name, subjectId, order, createdAt: Date.now() };
    update(d => { d.folders.push(f); });
    return f;
  },
  updateFolder(id: string, p: Partial<Folder>) { update(d => { const f = d.folders.find(x => x.id === id); if (f) Object.assign(f, p); }); },
  deleteFolder(id: string) {
    update(d => {
      d.folders = d.folders.filter(f => f.id !== id);
      d.decks.forEach(dk => { if (dk.folderId === id) dk.folderId = null; }); // les paquets restent dans la matière
    });
  },

  addDeck(name: string, extra: Partial<Deck> = {}): Deck {
    const deck = newDeck(name, extra);
    update(d => { d.decks.push(deck); });
    return deck;
  },
  updateDeck(id: string, p: Partial<Deck>) { update(d => { const x = d.decks.find(k => k.id === id); if (x) Object.assign(x, p); }); },
  openDeck(id: string) { update(d => { const x = d.decks.find(k => k.id === id); if (x) x.lastOpenedAt = Date.now(); }); },
  deleteDeck(id: string) {
    update(d => {
      d.decks = d.decks.filter(k => k.id !== id);
      d.cards = d.cards.filter(c => c.deckId !== id);
    });
  },

  addCards(cards: Card[]) { update(d => { d.cards.push(...cards); }); },
  updateCard(id: string, p: Partial<Card>) { update(d => { const c = d.cards.find(x => x.id === id); if (c) Object.assign(c, p); }); },
  deleteCard(id: string) { update(d => { d.cards = d.cards.filter(c => c.id !== id); }); },
  resetDeckProgress(deckId: string) {
    update(d => {
      const now = Date.now();
      d.cards.forEach(c => {
        if (c.deckId === deckId) Object.assign(c, { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0, lastReviewed: null });
      });
    });
  },

  review(cardId: string, rating: Rating, seconds: number) {
    update(d => {
      const c = d.cards.find(x => x.id === cardId);
      if (!c) return;
      Object.assign(c, schedule(c, rating));
      const k = dayKey();
      const day: DayStat = d.days[k] ?? { reviews: 0, correct: 0, seconds: 0 };
      day.reviews += 1;
      if (rating !== 'again') day.correct += 1;
      day.seconds += Math.min(seconds, 300); // évite de compter une pause trop longue
      d.days[k] = day;
    });
  },

  logSession(s: Omit<Session, 'id'>) {
    update(d => {
      d.sessions.unshift({ ...s, id: uid() });
      d.sessions = d.sessions.slice(0, 300);
    });
  },

  replaceAll(next: AppData) { update(d => { Object.assign(d, emptyData(), next); }); },
  resetAll() { update(d => { Object.assign(d, seed()); }); },
};

/* ---------- Import / export ---------- */
export function exportJson(): string {
  return JSON.stringify(data, null, 2);
}
export function parseImport(text: string): AppData {
  const d = JSON.parse(text) as AppData;
  if (!d || d.version !== 1 || !Array.isArray(d.cards) || !Array.isArray(d.decks)) throw new Error('Fichier non reconnu');
  return { ...emptyData(), ...d, profile: { ...emptyData().profile, ...d.profile } };
}

/* ---------- Paquets publiés dans le dépôt GitHub (decks.json) ---------- */
interface RemoteSubject { id: string; name: string; color?: string }
interface RemoteFolder { id: string; name: string; subject: string; order?: number }
interface RemoteDeck { id: string; name: string; subject?: string; folder?: string; category?: string; description?: string; cards: { id: string; q: string; a: string; tags?: string[]; source?: string }[] }

export interface CardPack { subjects?: RemoteSubject[]; folders?: RemoteFolder[]; decks?: RemoteDeck[]; removedDecks?: string[] }

/** Ajoute ou met à jour les matières, dossiers, paquets et cartes d'un fichier de cartes.
 *  force = import manuel : recrée aussi les dossiers que tu avais supprimés. */
function applyPack(d: AppData, remote: CardPack, force = false): number {
  let added = 0;
  const subjectFor = (name: string) => {
    let s = d.subjects.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!s) {
      s = { id: uid(), name, color: SUBJECT_COLORS[d.subjects.length % SUBJECT_COLORS.length], createdAt: Date.now() };
      d.subjects.push(s);
    }
    return s;
  };
  // Matières publiées : créées une seule fois (une matière supprimée dans l'app ne revient pas)
  for (const rs of remote.subjects ?? []) {
    if (!rs?.id || !rs.name || (!force && d.remoteSeen.includes(rs.id))) continue;
    const known = d.subjects.some(x => x.name.toLowerCase() === rs.name.toLowerCase());
    const s = subjectFor(rs.name);
    if (!known && rs.color) s.color = rs.color;
    if (!d.remoteSeen.includes(rs.id)) d.remoteSeen.push(rs.id);
  }
  // Dossiers publiés : créés une seule fois (un dossier supprimé dans l'app ne revient pas)
  for (const rf of remote.folders ?? []) {
    if (!rf?.id || !rf.name || !rf.subject || (!force && d.remoteSeen.includes(rf.id))) continue;
    if (!d.folders.some(f => f.id === rf.id)) d.folders.push({ id: rf.id, name: rf.name, subjectId: subjectFor(rf.subject).id, order: rf.order ?? 0, createdAt: Date.now() });
    if (!d.remoteSeen.includes(rf.id)) d.remoteSeen.push(rf.id);
  }
  for (const rd of remote.decks ?? []) {
    if (!rd?.id || !Array.isArray(rd.cards)) continue;
    const subjectId: string | null = rd.subject ? subjectFor(rd.subject).id : null;
    const folderId = rd.folder && d.folders.some(f => f.id === rd.folder) ? rd.folder : null;
    let deck = d.decks.find(x => x.id === rd.id);
    if (!deck) {
      deck = newDeck(rd.name, { id: rd.id, subjectId, folderId, category: rd.category ?? '', description: rd.description ?? '' });
      d.decks.push(deck);
    } else if (deck.folderId === undefined && folderId && deck.subjectId === subjectId) {
      deck.folderId = folderId; // rangement initial ; si tu déplaces le paquet ensuite, il reste où tu l'as mis
    }
    for (const rc of rd.cards) {
      if (!rc?.id || rc.q == null) continue;
      const c = d.cards.find(x => x.id === rc.id);
      if (c) {
        c.front = String(rc.q); c.back = String(rc.a ?? ''); if (rc.tags) c.tags = rc.tags; c.source = rc.source ? String(rc.source) : undefined;
        c.deckId = deck.id; // carte publiée déplacée vers un autre paquet : la progression suit
      }
      else { d.cards.push(newCard(deck.id, String(rc.q), String(rc.a ?? ''), { id: rc.id, tags: rc.tags ?? [], source: rc.source ? String(rc.source) : undefined })); added++; }
    }
    // Retire les cartes publiées qui ne sont plus dans decks.json.
    // Les cartes créées dans l'app n'ont pas ce préfixe : elles ne sont jamais supprimées.
    const keep = new Set(rd.cards.map(rc => rc.id));
    const prefix = `${rd.id}-`;
    d.cards = d.cards.filter(c => !(c.id.startsWith(prefix) && !keep.has(c.id)));
  }
  // Paquets publiés retirés : supprimés seulement s'ils sont vides (tes propres cartes les gardent)
  for (const id of remote.removedDecks ?? []) {
    if (!d.cards.some(c => c.deckId === id)) d.decks = d.decks.filter(k => k.id !== id);
  }
  return added;
}

export async function syncRemoteDecks(): Promise<number> {
  try {
    const res = await fetch('decks.json', { cache: 'no-store' });
    if (!res.ok) return 0;
    const remote = (await res.json()) as CardPack;
    if (!remote?.decks?.length && !remote?.folders?.length && !remote?.subjects?.length && !remote?.removedDecks?.length) return 0;
    let added = 0;
    update(d => { added = applyPack(d, remote); });
    return added;
  } catch {
    return 0;
  }
}

/** Un fichier de cartes (même format que decks.json), à distinguer d'une sauvegarde complète. */
export function isCardPack(x: unknown): x is CardPack {
  const p = x as CardPack & { version?: number };
  return !!p && typeof p === 'object' && p.version === undefined && Array.isArray(p.decks)
    && p.decks.every(k => k && typeof k.id === 'string' && typeof k.name === 'string' && Array.isArray(k.cards));
}

/** Import manuel d'un fichier de cartes : ajoute sans rien remplacer. Renvoie le nombre de cartes ajoutées. */
export function importCardPack(pack: CardPack): number {
  let added = 0;
  update(d => { added = applyPack(d, pack, true); });
  return added;
}

/* ---------- Calculs ---------- */
export function streak(days: Record<string, DayStat>): number {
  let n = 0;
  let t = startOfDay();
  if (!days[dayKey(t)]?.reviews) t -= DAY; // la série n'est pas perdue tant que la journée n'est pas finie
  while (days[dayKey(t)]?.reviews) { n++; t -= DAY; }
  return n;
}
