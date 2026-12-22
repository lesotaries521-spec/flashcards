import { useEffect, useState, type FormEvent } from 'react';
import type { Deck } from '../lib/types';
import { actions, useData } from '../lib/store';
import { SUBJECT_COLORS } from '../lib/utils';
import { Button, Field, Modal, inputCls, toast, cx } from './ui';

export function DeckForm({ open, onClose, deck, onCreated, defaults }: { open: boolean; onClose: () => void; deck?: Deck; onCreated?: (d: Deck) => void; defaults?: { subjectId?: string; folderId?: string } }) {
  const { subjects, decks, folders } = useData();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [newSubject, setNewSubject] = useState('');
  const [category, setCategory] = useState('');
  const [folderId, setFolderId] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(deck?.name ?? '');
    setDescription(deck?.description ?? '');
    setSubjectId(deck?.subjectId ?? defaults?.subjectId ?? subjects[0]?.id ?? '__new');
    setFolderId(deck ? deck.folderId ?? '' : defaults?.folderId ?? '');
    setCategory(deck?.category ?? '');
    setNewSubject('');
  }, [open, deck, subjects, defaults?.subjectId, defaults?.folderId]);

  const subjectFolders = folders.filter(f => f.subjectId === subjectId).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'fr', { numeric: true }));

  const categories = [...new Set(decks.map(d => d.category).filter(Boolean))];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    let sid: string | null = subjectId || null;
    if (subjectId === '__new') {
      sid = newSubject.trim() ? actions.addSubject(newSubject.trim()).id : null;
    }
    const fid = sid && subjectFolders.some(f => f.id === folderId) ? folderId : null;
    const fields = { name: name.trim(), description: description.trim(), subjectId: sid, folderId: fid, category: category.trim() };
    if (deck) { actions.updateDeck(deck.id, fields); toast('Paquet modifié'); onClose(); }
    else { const d = actions.addDeck(fields.name, fields); toast('Paquet créé'); onClose(); onCreated?.(d); }
  }

  return (
    <Modal open={open} onClose={onClose} title={deck ? 'Modifier le paquet' : 'Nouveau paquet'}
      footer={<><Button variant="soft" className="flex-1" onClick={onClose}>Annuler</Button><Button className="flex-1" type="submit" form="deck-form" disabled={!name.trim()}>{deck ? 'Enregistrer' : 'Créer'}</Button></>}>
      <form id="deck-form" onSubmit={submit} className="space-y-4">
        <Field label="Nom du paquet"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="ex. Chapitre 3 – Théories sociologiques" autoFocus maxLength={80} /></Field>
        <Field label="Matière (dossier)">
          <div className="flex flex-wrap gap-2">
            {subjects.map(s => (
              <button type="button" key={s.id} onClick={() => setSubjectId(s.id)}
                className={cx('flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ring-1 transition', subjectId === s.id ? 'bg-night-900 text-white ring-night-900 dark:bg-lav-300 dark:text-night-950 dark:ring-lav-300' : 'ring-lav-200 dark:ring-night-600')}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}
              </button>
            ))}
            <button type="button" onClick={() => setSubjectId('__new')}
              className={cx('rounded-full px-3.5 py-2 text-sm font-medium ring-1 ring-dashed transition', subjectId === '__new' ? 'bg-lav-100 text-lav-700 ring-lav-400 dark:bg-night-700 dark:text-lav-100' : 'ring-lav-200 dark:ring-night-600')}>
              ＋ Nouvelle matière
            </button>
          </div>
          {subjectId === '__new' && <input className={cx(inputCls, 'mt-2')} value={newSubject} onChange={e => setNewSubject(e.target.value)} placeholder="Nom de la matière (ex. Criminologie)" maxLength={40} />}
        </Field>
        {subjectFolders.length > 0 && (
          <Field label="Dossier">
            <select className={inputCls} value={subjectFolders.some(f => f.id === folderId) ? folderId : ''} onChange={e => setFolderId(e.target.value)}>
              <option value="">Aucun (directement dans la matière)</option>
              {subjectFolders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Catégorie" hint="Facultatif — ex. Théories, Auteurs, Définitions">
          <input className={inputCls} value={category} onChange={e => setCategory(e.target.value)} list="cat-list" maxLength={40} />
          <datalist id="cat-list">{categories.map(c => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Description"><textarea className={cx(inputCls, 'min-h-20')} value={description} onChange={e => setDescription(e.target.value)} maxLength={300} placeholder="Facultatif" /></Field>
      </form>
    </Modal>
  );
}

export function SubjectsManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { subjects, decks } = useData();
  const [name, setName] = useState('');
  return (
    <Modal open={open} onClose={onClose} title="Mes matières">
      <div className="space-y-2">
        {subjects.map(s => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-3 dark:bg-night-800">
            <div className="flex gap-1">
              {SUBJECT_COLORS.slice(0, 6).map(c => (
                <button key={c} aria-label="Couleur" onClick={() => actions.updateSubject(s.id, { color: c })}
                  className={cx('h-5 w-5 rounded-full transition', s.color === c ? 'ring-2 ring-night-900 ring-offset-2 dark:ring-white dark:ring-offset-night-800' : '')} style={{ background: c }} />
              ))}
            </div>
            <input className="min-w-0 flex-1 bg-transparent font-semibold outline-none" defaultValue={s.name}
              onBlur={e => e.target.value.trim() && e.target.value !== s.name && actions.updateSubject(s.id, { name: e.target.value.trim() })} />
            <span className="text-xs text-night-600/50 dark:text-lav-200/50">{decks.filter(d => d.subjectId === s.id).length}</span>
            <button className="text-sm font-semibold text-rose-500" onClick={() => { actions.deleteSubject(s.id); toast('Matière supprimée (ses paquets sont conservés)'); }}>Suppr.</button>
          </div>
        ))}
        <form className="flex gap-2 pt-2" onSubmit={e => { e.preventDefault(); if (name.trim()) { actions.addSubject(name.trim()); setName(''); } }}>
          <input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Nouvelle matière" maxLength={40} />
          <Button type="submit" disabled={!name.trim()}>Ajouter</Button>
        </form>
      </div>
    </Modal>
  );
}
