import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, FolderCog, Star, LibraryBig } from 'lucide-react';
import { useData } from '../lib/store';
import { go, type Route } from '../lib/router';
import { Button, Chip, Empty, IconButton, Panel, inputCls, cx } from '../components/ui';
import { DeckTile } from '../components/DeckTile';
import { DeckForm, SubjectsManager } from '../components/DeckForm';
import { PageHeader } from '../components/Layout';

export function Library({ route }: { route: Route }) {
  const { decks, cards, subjects } = useData();
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState<string>('all');
  const [category, setCategory] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);

  useEffect(() => { if (route.query.get('new')) setCreating(true); }, [route]);

  const categories = useMemo(() => [...new Set(decks.map(d => d.category).filter(Boolean))].sort(), [decks]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return decks
      .filter(d => subject === 'all' || (subject === 'none' ? !d.subjectId : d.subjectId === subject))
      .filter(d => !category || d.category === category)
      .filter(d => !favOnly || d.favorite)
      .filter(d => {
        if (!s) return true;
        if (d.name.toLowerCase().includes(s) || d.description.toLowerCase().includes(s) || d.category.toLowerCase().includes(s)) return true;
        return cards.some(c => c.deckId === d.id && (c.front.toLowerCase().includes(s) || c.tags.some(t => t.toLowerCase().includes(s))));
      })
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || (b.lastOpenedAt ?? b.createdAt) - (a.lastOpenedAt ?? a.createdAt));
  }, [decks, cards, q, subject, category, favOnly]);

  return (
    <div>
      <PageHeader title="Bibliothèque" subtitle={`${decks.length} paquet${decks.length > 1 ? 's' : ''} · ${subjects.length} matière${subjects.length > 1 ? 's' : ''}`}
        actions={<>
          <IconButton label="Gérer les matières" onClick={() => setManaging(true)}><FolderCog size={20} /></IconButton>
          <Button onClick={() => setCreating(true)} className="hidden sm:inline-flex"><Plus size={18} /> Nouveau paquet</Button>
        </>} />

      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-night-600/40 dark:text-lav-200/40" />
        <input className={cx(inputCls, '!pl-11 !bg-white dark:!bg-night-900')} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un paquet, une carte, un tag…" />
      </div>

      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip active={subject === 'all'} onClick={() => setSubject('all')}>Toutes</Chip>
        {subjects.map(s => <Chip key={s.id} color={s.color} active={subject === s.id} onClick={() => setSubject(s.id)}>{s.name}</Chip>)}
        {decks.some(d => !d.subjectId) && <Chip active={subject === 'none'} onClick={() => setSubject('none')}>Sans matière</Chip>}
        <Chip active={favOnly} onClick={() => setFavOnly(v => !v)}><Star size={14} fill={favOnly ? 'currentColor' : 'none'} /> Favoris</Chip>
      </div>

      {categories.length > 0 && (
        <div className="mb-5 flex items-center gap-2 text-sm">
          <span className="text-night-600/60 dark:text-lav-200/50">Catégorie :</span>
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="rounded-xl border border-lav-100 bg-white px-3 py-1.5 font-medium outline-none dark:border-night-700 dark:bg-night-900">
            <option value="">Toutes</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}

      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(d => <DeckTile key={d.id} deck={d} cards={cards.filter(c => c.deckId === d.id)} subject={subjects.find(s => s.id === d.subjectId)} />)}
        </div>
      ) : (
        <Panel>
          {decks.length
            ? <Empty icon={<Search />} title="Aucun résultat" text="Essaie un autre mot-clé ou retire un filtre." />
            : <Empty icon={<LibraryBig />} title="Ta bibliothèque est vide" text="Crée un paquet par chapitre ou par thème." action={<Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button>} />}
        </Panel>
      )}

      <button onClick={() => setCreating(true)} aria-label="Nouveau paquet"
        className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 grid h-14 w-14 place-items-center rounded-2xl bg-lav-600 text-white shadow-xl shadow-lav-600/40 active:scale-95 sm:hidden">
        <Plus size={26} />
      </button>

      <DeckForm open={creating} onClose={() => { setCreating(false); if (route.query.get('new')) go('/library'); }} onCreated={d => go(`/deck/${d.id}`)} />
      <SubjectsManager open={managing} onClose={() => setManaging(false)} />
    </div>
  );
}
