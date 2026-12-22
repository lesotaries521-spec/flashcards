import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, FolderCog, Star, LibraryBig, Folder as FolderIcon, FolderPlus, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { actions, useData } from '../lib/store';
import { go, type Route } from '../lib/router';
import type { Card, Deck, Folder, Subject } from '../lib/types';
import { isDue } from '../lib/srs';
import { plural } from '../lib/utils';
import { Button, Chip, Empty, IconButton, Modal, Panel, inputCls, cx, toast, confirmAction } from '../components/ui';
import { DeckTile } from '../components/DeckTile';
import { DeckForm, SubjectsManager } from '../components/DeckForm';
import { PageHeader } from '../components/Layout';

const byOrder = (a: Folder, b: Folder) => a.order - b.order || a.name.localeCompare(b.name, 'fr', { numeric: true });

function FolderTile({ href, name, color, lines, due }: { href: string; name: string; color: string; lines: string[]; due: number }) {
  return (
    <a href={href}
      className="group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-white p-4 shadow-[0_2px_24px_-12px_rgba(63,43,119,.25)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-14px_rgba(63,43,119,.35)] dark:bg-night-900 dark:shadow-none dark:ring-1 dark:ring-night-700 animate-rise">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: `${color}26`, color }}>
        <FolderIcon size={28} fill="currentColor" fillOpacity={0.25} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-bold">{name}</span>
        <span className="mt-0.5 block text-sm text-night-600/60 dark:text-lav-200/50">{lines.join(', ')}</span>
      </span>
      {due > 0 && <span className="rounded-full bg-lav-100 px-2.5 py-0.5 text-xs font-bold text-lav-700 dark:bg-night-700 dark:text-lav-200">{due}</span>}
      <ChevronRight size={20} className="shrink-0 text-night-600/30 dark:text-lav-200/30" />
    </a>
  );
}

function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="mb-2 flex flex-wrap items-center gap-1 text-sm font-semibold text-night-600/60 dark:text-lav-200/50">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={14} />}
          {it.href ? <a href={it.href} className="hover:text-lav-600 dark:hover:text-lav-300">{it.label}</a> : <span>{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function DeckGrid({ decks, cards, subjects }: { decks: Deck[]; cards: Card[]; subjects: Subject[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map(d => <DeckTile key={d.id} deck={d} cards={cards.filter(c => c.deckId === d.id)} subject={subjects.find(s => s.id === d.subjectId)} />)}
    </div>
  );
}

const sortDecks = (a: Deck, b: Deck) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name, 'fr', { numeric: true });

export function Library({ route }: { route: Route }) {
  const { decks, cards, subjects, folders } = useData();
  const [q, setQ] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);
  const [folderForm, setFolderForm] = useState<{ mode: 'new' | 'rename'; name: string } | null>(null);

  const sid = route.query.get('s');
  const fid = route.query.get('f');
  const subject = subjects.find(s => s.id === sid) ?? null;
  const folder = subject ? folders.find(f => f.id === fid && f.subjectId === subject.id) ?? null : null;

  useEffect(() => { if (route.query.get('new')) setCreating(true); }, [route]);

  const dueIn = (ds: Deck[]) => { const ids = new Set(ds.map(d => d.id)); return cards.filter(c => ids.has(c.deckId) && isDue(c)).length; };
  const cardsIn = (ds: Deck[]) => { const ids = new Set(ds.map(d => d.id)); return cards.filter(c => ids.has(c.deckId)).length; };
  const validFolder = (d: Deck) => !!d.folderId && folders.some(f => f.id === d.folderId && f.subjectId === d.subjectId);

  const searched = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s && !favOnly) return null;
    return decks
      .filter(d => !favOnly || d.favorite)
      .filter(d => {
        if (!s) return true;
        if (d.name.toLowerCase().includes(s) || d.description.toLowerCase().includes(s) || d.category.toLowerCase().includes(s)) return true;
        return cards.some(c => c.deckId === d.id && (c.front.toLowerCase().includes(s) || c.tags.some(t => t.toLowerCase().includes(s))));
      })
      .sort(sortDecks);
  }, [decks, cards, q, favOnly]);

  function saveFolder(e: FormEvent) {
    e.preventDefault();
    const name = folderForm?.name.trim();
    if (!name || !subject) return;
    if (folderForm!.mode === 'new') { actions.addFolder(name, subject.id); toast('Dossier créé'); }
    else if (folder) { actions.updateFolder(folder.id, { name }); toast('Dossier renommé'); }
    setFolderForm(null);
  }
  async function removeFolder() {
    if (!folder || !subject) return;
    const n = decks.filter(d => d.folderId === folder.id).length;
    const ok = await confirmAction({ title: `Supprimer le dossier « ${folder.name} » ?`, message: n ? `Ses ${plural(n, 'paquet')} ne sont pas supprimés : ils restent dans ${subject.name}.` : 'Le dossier est vide.', confirmLabel: 'Supprimer', danger: true });
    if (!ok) return;
    actions.deleteFolder(folder.id); toast('Dossier supprimé');
    go(`/library?s=${subject.id}`);
  }

  const searchBar = (
    <>
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-night-600/40 dark:text-lav-200/40" />
        <input className={cx(inputCls, '!pl-11 !bg-white dark:!bg-night-900')} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un paquet, une carte, un tag…" />
      </div>
      <div className="mb-5 flex gap-2">
        <Chip active={favOnly} onClick={() => setFavOnly(v => !v)}><Star size={14} fill={favOnly ? 'currentColor' : 'none'} /> Favoris</Chip>
      </div>
    </>
  );

  let content;
  if (searched) {
    content = searched.length ? <DeckGrid decks={searched} cards={cards} subjects={subjects} />
      : <Panel><Empty icon={<Search />} title="Aucun résultat" text="Essaie un autre mot-clé ou retire un filtre." /></Panel>;
  } else if (folder && subject) {
    const inFolder = decks.filter(d => d.folderId === folder.id).sort(sortDecks);
    content = inFolder.length ? <DeckGrid decks={inFolder} cards={cards} subjects={subjects} />
      : <Panel><Empty icon={<FolderIcon />} title="Dossier vide" text={`Ajoute ici les paquets de ${folder.name}.`} action={<Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button>} /></Panel>;
  } else if (subject) {
    const subFolders = folders.filter(f => f.subjectId === subject.id).sort(byOrder);
    const loose = decks.filter(d => d.subjectId === subject.id && !validFolder(d)).sort(sortDecks);
    content = (
      <>
        {subFolders.length > 0 && (
          <div className="mb-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subFolders.map(f => {
              const ds = decks.filter(d => d.folderId === f.id);
              return <FolderTile key={f.id} href={`#/library?s=${subject.id}&f=${f.id}`} name={f.name} color={subject.color} due={dueIn(ds)}
                lines={ds.length ? [plural(ds.length, 'paquet'), plural(cardsIn(ds), 'carte')] : ['vide']} />;
            })}
          </div>
        )}
        {loose.length > 0 && <>
          {subFolders.length > 0 && <h2 className="mb-3 text-lg font-bold">Autres paquets</h2>}
          <DeckGrid decks={loose} cards={cards} subjects={subjects} />
        </>}
        {!subFolders.length && !loose.length && <Panel><Empty icon={<FolderIcon />} title="Matière vide" text="Crée un dossier par chapitre, puis tes paquets." action={<Button onClick={() => setFolderForm({ mode: 'new', name: '' })}><FolderPlus size={18} /> Nouveau dossier</Button>} /></Panel>}
      </>
    );
  } else {
    const loose = decks.filter(d => !d.subjectId || !subjects.some(s => s.id === d.subjectId)).sort(sortDecks);
    content = (
      <>
        {subjects.length > 0 && (
          <div className="mb-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(s => {
              const ds = decks.filter(d => d.subjectId === s.id), nf = folders.filter(f => f.subjectId === s.id).length;
              return <FolderTile key={s.id} href={`#/library?s=${s.id}`} name={s.name} color={s.color} due={dueIn(ds)}
                lines={[...(nf ? [plural(nf, 'dossier')] : []), plural(ds.length, 'paquet'), plural(cardsIn(ds), 'carte')]} />;
            })}
          </div>
        )}
        {loose.length > 0 && <><h2 className="mb-3 text-lg font-bold">Sans matière</h2><DeckGrid decks={loose} cards={cards} subjects={subjects} /></>}
        {!decks.length && !subjects.length && <Panel><Empty icon={<LibraryBig />} title="Ta bibliothèque est vide" text="Crée une matière, un dossier par chapitre, puis tes paquets." action={<Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button>} /></Panel>}
      </>
    );
  }

  const header = folder && subject ? (
    <PageHeader backTo={<Crumbs items={[{ label: 'Bibliothèque', href: '#/library' }, { label: subject.name, href: `#/library?s=${subject.id}` }, { label: folder.name }]} />}
      title={folder.name} subtitle={plural(decks.filter(d => d.folderId === folder.id).length, 'paquet')}
      actions={<>
        <IconButton label="Renommer le dossier" onClick={() => setFolderForm({ mode: 'rename', name: folder.name })}><Pencil size={19} /></IconButton>
        <IconButton label="Supprimer le dossier" onClick={removeFolder}><Trash2 size={19} /></IconButton>
        <span className="hidden sm:inline-flex"><Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button></span>
      </>} />
  ) : subject ? (
    <PageHeader backTo={<Crumbs items={[{ label: 'Bibliothèque', href: '#/library' }, { label: subject.name }]} />}
      title={<span className="flex items-center gap-3"><span className="h-3.5 w-3.5 rounded-full" style={{ background: subject.color }} />{subject.name}</span>}
      subtitle={`${plural(folders.filter(f => f.subjectId === subject.id).length, 'dossier')}, ${plural(decks.filter(d => d.subjectId === subject.id).length, 'paquet')}`}
      actions={<>
        <IconButton label="Nouveau dossier" onClick={() => setFolderForm({ mode: 'new', name: '' })}><FolderPlus size={20} /></IconButton>
        <span className="hidden sm:inline-flex"><Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button></span>
      </>} />
  ) : (
    <PageHeader title="Bibliothèque" subtitle={`${plural(decks.length, 'paquet')}, ${plural(subjects.length, 'matière')}`}
      actions={<>
        <IconButton label="Gérer les matières" onClick={() => setManaging(true)}><FolderCog size={20} /></IconButton>
        <span className="hidden sm:inline-flex"><Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau paquet</Button></span>
      </>} />
  );

  return (
    <div>
      {header}
      {!subject && searchBar}
      {content}

      <button onClick={() => setCreating(true)} aria-label="Nouveau paquet"
        className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 grid h-14 w-14 place-items-center rounded-2xl bg-lav-600 text-white shadow-xl shadow-lav-600/40 active:scale-95 sm:hidden">
        <Plus size={26} />
      </button>

      <DeckForm open={creating} defaults={{ subjectId: subject?.id, folderId: folder?.id }}
        onClose={() => { setCreating(false); if (route.query.get('new')) go('/library'); }} onCreated={d => go(`/deck/${d.id}`)} />
      <SubjectsManager open={managing} onClose={() => setManaging(false)} />
      <Modal open={!!folderForm} onClose={() => setFolderForm(null)} title={folderForm?.mode === 'rename' ? 'Renommer le dossier' : 'Nouveau dossier'}
        footer={<><Button variant="soft" className="flex-1" onClick={() => setFolderForm(null)}>Annuler</Button><Button className="flex-1" type="submit" form="folder-form" disabled={!folderForm?.name.trim()}>{folderForm?.mode === 'rename' ? 'Renommer' : 'Créer'}</Button></>}>
        <form id="folder-form" onSubmit={saveFolder}>
          <input className={inputCls} value={folderForm?.name ?? ''} onChange={e => setFolderForm(f => f && { ...f, name: e.target.value })} placeholder="ex. Chapitre 4" autoFocus maxLength={60} />
        </form>
      </Modal>
    </div>
  );
}
