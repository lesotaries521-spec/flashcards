import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Star, Pencil, Plus, ListPlus, RotateCcw, Trash2, Play, Timer, Search, ImageIcon, Layers, Shuffle, BookOpen } from 'lucide-react';
import { actions, useData } from '../lib/store';
import { isDue, level, LEVEL_LABEL } from '../lib/srs';
import { relativeDay } from '../lib/utils';
import { back, go } from '../lib/router';
import type { Card } from '../lib/types';
import { Button, Chip, Empty, IconButton, Modal, Panel, inputCls, toast, confirmAction, cx } from '../components/ui';
import { CardEditor, BulkImport } from '../components/CardEditor';
import { DeckForm } from '../components/DeckForm';
import { PageHeader } from '../components/Layout';

const LEVEL_STYLE = {
  new: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  learning: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  review: 'bg-lav-100 text-lav-700 dark:bg-lav-500/20 dark:text-lav-200',
  mastered: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

export function DeckPage({ id }: { id: string }) {
  const { decks, cards: allCards, subjects } = useData();
  const deck = decks.find(d => d.id === id);
  const cards = useMemo(() => allCards.filter(c => c.deckId === id), [allCards, id]);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [editing, setEditing] = useState<Card | null>(null);
  const [adding, setAdding] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [editDeck, setEditDeck] = useState(false);
  const [timed, setTimed] = useState(false);

  useEffect(() => { if (deck) actions.openDeck(id); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deck) return <Panel><Empty icon={<Layers />} title="Paquet introuvable" action={<Button onClick={() => go('/library')}>Retour à la bibliothèque</Button>} /></Panel>;

  const subject = subjects.find(s => s.id === deck.subjectId);
  const due = cards.filter(c => isDue(c)).length;
  const hard = cards.filter(c => c.lapses > 0 && level(c) !== 'mastered').length;
  const tags = [...new Set(cards.flatMap(c => c.tags))].sort();
  const s = q.trim().toLowerCase();
  const shown = cards.filter(c => (!tag || c.tags.includes(tag)) && (!s || c.front.toLowerCase().includes(s) || c.back.toLowerCase().includes(s) || (c.source ?? '').toLowerCase().includes(s)));

  async function deleteDeck() {
    if (await confirmAction({ title: `Supprimer « ${deck!.name} » ?`, message: `Le paquet et ses ${cards.length} cartes seront supprimés définitivement.`, confirmLabel: 'Supprimer', danger: true })) {
      actions.deleteDeck(deck!.id); toast('Paquet supprimé'); go('/library');
    }
  }
  async function resetProgress() {
    if (await confirmAction({ title: 'Remettre la progression à zéro ?', message: 'Toutes les cartes de ce paquet redeviendront « nouvelles ».', confirmLabel: 'Réinitialiser' })) {
      actions.resetDeckProgress(deck!.id); toast('Progression réinitialisée');
    }
  }

  return (
    <div>
      <PageHeader
        backTo={<button onClick={() => back('/library')} className="-ml-2 mb-3 flex items-center gap-1 rounded-xl px-2 py-1 text-sm font-semibold text-night-600/70 hover:bg-lav-100 dark:text-lav-200/60 dark:hover:bg-night-800"><ArrowLeft size={16} /> Bibliothèque</button>}
        title={deck.name}
        subtitle={<span className="flex flex-wrap items-center gap-2">
          {subject && <span className="flex items-center gap-1.5 font-semibold" style={{ color: subject.color }}><span className="h-2 w-2 rounded-full" style={{ background: subject.color }} />{subject.name}</span>}
          {deck.category && <span>· {deck.category}</span>}
          <span>· {cards.length} carte{cards.length > 1 ? 's' : ''}</span>
        </span>}
        actions={<>
          <IconButton label={deck.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => actions.updateDeck(deck.id, { favorite: !deck.favorite })} className={deck.favorite ? '!text-amber-400' : ''}>
            <Star size={20} fill={deck.favorite ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton label="Modifier le paquet" onClick={() => setEditDeck(true)}><Pencil size={19} /></IconButton>
        </>} />
      {deck.description && <p className="-mt-3 mb-5 text-night-600/70 dark:text-lav-200/60">{deck.description}</p>}

      {/* Lancer une révision */}
      {cards.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 animate-rise">
          <a href={`#/study?deck=${deck.id}&mode=due`} className={cx(!due && 'pointer-events-none opacity-60')}>
            <div className="h-full rounded-3xl bg-gradient-to-br from-lav-500 to-lav-700 p-4 text-white shadow-lg shadow-lav-600/30">
              <Play size={20} fill="currentColor" />
              <div className="mt-3 font-bold">Réviser aujourd'hui</div>
              <div className="text-sm text-white/80">{due ? `${due} carte${due > 1 ? 's' : ''} prévue${due > 1 ? 's' : ''}` : 'Tout est à jour ✓'}</div>
            </div>
          </a>
          <a href={`#/study?deck=${deck.id}&mode=all`}>
            <Panel className="h-full !p-4 transition hover:ring-2 hover:ring-lav-300"><Shuffle size={20} className="text-lav-600 dark:text-lav-300" /><div className="mt-3 font-bold">Tout réviser</div><div className="text-sm text-night-600/60 dark:text-lav-200/50">Mélange aléatoire</div></Panel>
          </a>
          <button onClick={() => setTimed(true)} className="text-left">
            <Panel className="h-full !p-4 transition hover:ring-2 hover:ring-lav-300"><Timer size={20} className="text-lav-600 dark:text-lav-300" /><div className="mt-3 font-bold">Mode chrono</div><div className="text-sm text-night-600/60 dark:text-lav-200/50">Contre la montre</div></Panel>
          </button>
          <a href={`#/study?deck=${deck.id}&mode=again`} className={cx(!hard && 'pointer-events-none opacity-60')}>
            <Panel className="h-full !p-4 transition hover:ring-2 hover:ring-lav-300"><RotateCcw size={20} className="text-rose-500" /><div className="mt-3 font-bold">Cartes difficiles</div><div className="text-sm text-night-600/60 dark:text-lav-200/50">{hard ? `${hard} déjà ratée${hard > 1 ? 's' : ''}` : 'Aucune pour l’instant'}</div></Panel>
          </a>
        </div>
      )}

      {/* Cartes */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Cartes</h2>
        <div className="flex gap-2">
          <Button variant="soft" size="sm" onClick={() => setBulk(true)}><ListPlus size={16} /> Importer</Button>
          <Button size="sm" onClick={() => setAdding(true)}><Plus size={16} /> Carte</Button>
        </div>
      </div>

      {cards.length > 3 && (
        <div className="relative mb-3">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-night-600/40 dark:text-lav-200/40" />
          <input className={cx(inputCls, '!py-2.5 !pl-11 !bg-white dark:!bg-night-900')} value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher dans ce paquet" />
        </div>
      )}
      {tags.length > 0 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={!tag} onClick={() => setTag('')}>Tous</Chip>
          {tags.map(t => <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? '' : t)}>#{t}</Chip>)}
        </div>
      )}

      {cards.length === 0 ? (
        <Panel><Empty icon={<Layers />} title="Ce paquet est vide" text="Ajoute tes cartes une par une, ou colle-en plusieurs d'un coup."
          action={<div className="flex gap-2"><Button variant="soft" onClick={() => setBulk(true)}><ListPlus size={18} /> Importer</Button><Button onClick={() => setAdding(true)}><Plus size={18} /> Ajouter</Button></div>} /></Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map(c => {
            const lv = level(c);
            return (
              <button key={c.id} onClick={() => setEditing(c)} className="rounded-3xl bg-white p-4 text-left shadow-[0_2px_20px_-12px_rgba(63,43,119,.25)] transition hover:ring-2 hover:ring-lav-200 dark:bg-night-900 dark:ring-1 dark:ring-night-700 animate-rise">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 font-semibold whitespace-pre-wrap">{c.front}</div>
                    <div className="mt-1 line-clamp-2 text-sm whitespace-pre-wrap text-night-600/70 dark:text-lav-200/60">{c.back || '—'}</div>
                  </div>
                  {c.image && <ImageIcon size={18} className="mt-0.5 shrink-0 text-lav-400" />}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={cx('rounded-full px-2 py-0.5 font-bold', LEVEL_STYLE[lv])}>{LEVEL_LABEL[lv]}</span>
                  {c.source && <span className="flex items-center gap-1 rounded-full bg-lav-100 px-2 py-0.5 font-semibold text-lav-700 dark:bg-night-700 dark:text-lav-100"><BookOpen size={11} />{c.source}</span>}
                  {lv !== 'new' && <span className="text-night-600/50 dark:text-lav-200/40">Prochaine : {relativeDay(c.due)}</span>}
                  {c.tags.map(t => <span key={t} className="text-lav-600 dark:text-lav-300">#{t}</span>)}
                </div>
              </button>
            );
          })}
          {!shown.length && <p className="py-6 text-center text-night-600/60 md:col-span-2">Aucune carte ne correspond.</p>}
        </div>
      )}

      <div className="mt-10 flex flex-wrap gap-2 border-t border-lav-100 pt-5 dark:border-night-800">
        <Button variant="ghost" size="sm" onClick={resetProgress}><RotateCcw size={16} /> Réinitialiser la progression</Button>
        <Button variant="ghost" size="sm" className="!text-rose-500" onClick={deleteDeck}><Trash2 size={16} /> Supprimer le paquet</Button>
      </div>

      <CardEditor open={adding || !!editing} onClose={() => { setAdding(false); setEditing(null); }} deckId={deck.id} card={editing ?? undefined} />
      <BulkImport open={bulk} onClose={() => setBulk(false)} deckId={deck.id} />
      <DeckForm open={editDeck} onClose={() => setEditDeck(false)} deck={deck} />
      <Modal open={timed} onClose={() => setTimed(false)} title="Mode chrono">
        <p className="mb-4 text-night-600/70 dark:text-lav-200/60">Révise un maximum de cartes avant la fin du temps.</p>
        <div className="grid grid-cols-3 gap-3 pb-2">
          {[2, 5, 10].map(m => (
            <a key={m} href={`#/study?deck=${deck.id}&mode=timed&minutes=${m}`} className="rounded-3xl bg-lav-50 py-5 text-center ring-1 ring-lav-100 transition hover:bg-lav-100 dark:bg-night-800 dark:ring-night-700">
              <div className="text-3xl font-extrabold">{m}</div><div className="text-sm text-night-600/60 dark:text-lav-200/50">minutes</div>
            </a>
          ))}
        </div>
      </Modal>
    </div>
  );
}
