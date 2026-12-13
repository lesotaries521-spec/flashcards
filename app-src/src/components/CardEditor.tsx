import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { Card } from '../lib/types';
import { actions, newCard, useData } from '../lib/store';
import { compressImage } from '../lib/utils';
import { Button, Field, Modal, inputCls, toast, cx, confirmAction } from './ui';

export function CardEditor({ open, onClose, deckId, card }: { open: boolean; onClose: () => void; deckId: string; card?: Card }) {
  const { cards } = useData();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [source, setSource] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [count, setCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const frontRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setFront(card?.front ?? ''); setBack(card?.back ?? ''); setImage(card?.image ?? null); setSource(card?.source ?? '');
    setTags(card?.tags ?? []); setTagInput(''); setCount(0);
  }, [open, card]);

  const allTags = [...new Set(cards.flatMap(c => c.tags))].filter(t => !tags.includes(t)).slice(0, 8);

  function addTag(raw: string) {
    const t = raw.trim().replace(/^#/, '').toLowerCase();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  }

  async function onFile(f?: File) {
    if (!f) return;
    try { setImage(await compressImage(f)); }
    catch { toast("Impossible de lire l'image", 'error'); }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!front.trim()) return;
    const finalTags = tagInput.trim() ? [...new Set([...tags, tagInput.trim().toLowerCase()])] : tags;
    if (card) {
      actions.updateCard(card.id, { front: front.trim(), back: back.trim(), image, tags: finalTags, source: source.trim() || undefined });
      toast('Carte enregistrée');
      onClose();
    } else {
      actions.addCards([newCard(deckId, front.trim(), back.trim(), { image, tags: finalTags, source: source.trim() || undefined })]);
      setCount(n => n + 1);
      toast('Carte ajoutée');
      setFront(''); setBack(''); setImage(null); setTagInput('');
      frontRef.current?.focus();
    }
  }

  async function remove() {
    if (!card) return;
    if (await confirmAction({ title: 'Supprimer cette carte ?', message: 'Cette action est définitive.', confirmLabel: 'Supprimer', danger: true })) {
      actions.deleteCard(card.id); toast('Carte supprimée'); onClose();
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={card ? 'Modifier la carte' : 'Nouvelle carte'} wide
      footer={<>
        {card ? <Button variant="danger" onClick={remove}>Supprimer</Button> : <Button variant="soft" className="flex-1" onClick={onClose}>{count ? 'Terminer' : 'Annuler'}</Button>}
        <Button type="submit" form="card-form" className="flex-1" disabled={!front.trim()}>{card ? 'Enregistrer' : 'Ajouter la carte'}</Button>
      </>}>
      <form id="card-form" onSubmit={submit} className="space-y-4">
        <Field label="Recto — question">
          <textarea ref={frontRef} autoFocus className={cx(inputCls, 'min-h-24')} value={front} onChange={e => setFront(e.target.value)} placeholder="ex. Quelles sont les 3 conditions des activités routinières ?" />
        </Field>
        <Field label="Verso — réponse">
          <textarea className={cx(inputCls, 'min-h-32')} value={back} onChange={e => setBack(e.target.value)} placeholder="La réponse…" />
        </Field>
        <Field label="Page ou source (facultatif)">
          <input className={inputCls} value={source} onChange={e => setSource(e.target.value)} placeholder="ex. p. 73" />
        </Field>

        <div>
          <span className="mb-1.5 block text-sm font-semibold text-night-700 dark:text-lav-100">Image ou illustration</span>
          {image ? (
            <div className="relative inline-block">
              <img src={image} alt="" className="max-h-44 rounded-2xl ring-1 ring-lav-100 dark:ring-night-700" />
              <button type="button" aria-label="Retirer l'image" onClick={() => setImage(null)} className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-night-900 text-white shadow"><X size={16} /></button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-lav-200 py-5 font-semibold text-lav-600 transition hover:bg-lav-50 dark:border-night-600 dark:text-lav-300 dark:hover:bg-night-800">
              <ImagePlus size={20} /> Ajouter une image
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <p className="mt-1.5 text-xs text-night-600/60 dark:text-lav-200/50">Elle s'affiche au verso de la carte.</p>
        </div>

        <Field label="Tags">
          <div className={cx(inputCls, 'flex flex-wrap items-center gap-2 !py-2')}>
            {tags.map(t => (
              <span key={t} className="flex items-center gap-1 rounded-full bg-lav-100 px-2.5 py-1 text-sm font-medium text-lav-700 dark:bg-night-700 dark:text-lav-100">
                #{t}<button type="button" aria-label={`Retirer ${t}`} onClick={() => setTags(tags.filter(x => x !== t))}><X size={13} /></button>
              </span>
            ))}
            <input className="min-w-28 flex-1 bg-transparent py-1 outline-none" value={tagInput} placeholder={tags.length ? '' : 'ex. auteur, définition'}
              onChange={e => { const v = e.target.value; if (v.endsWith(',') || v.endsWith(' ')) addTag(v.slice(0, -1)); else setTagInput(v); }}
              onKeyDown={e => { if (e.key === 'Enter' && tagInput.trim()) { e.preventDefault(); addTag(tagInput); } if (e.key === 'Backspace' && !tagInput && tags.length) setTags(tags.slice(0, -1)); }} />
          </div>
          {allTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {allTags.map(t => <button type="button" key={t} onClick={() => addTag(t)} className="rounded-full px-2.5 py-1 text-xs font-medium text-night-600/70 ring-1 ring-lav-100 hover:bg-lav-50 dark:text-lav-200/60 dark:ring-night-700">+ #{t}</button>)}
            </div>
          )}
        </Field>
        {count > 0 && <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{count} carte{count > 1 ? 's' : ''} ajoutée{count > 1 ? 's' : ''} — tu peux continuer.</p>}
      </form>
    </Modal>
  );
}

export function BulkImport({ open, onClose, deckId }: { open: boolean; onClose: () => void; deckId: string }) {
  const [text, setText] = useState('');
  useEffect(() => { if (open) setText(''); }, [open]);
  const parsed = text.split(/\r?\n/).map(l => {
    if (!l.trim()) return null;
    let i = l.indexOf('\t'); if (i < 0) i = l.indexOf('|');
    const q = (i < 0 ? l : l.slice(0, i)).trim();
    const a = (i < 0 ? '' : l.slice(i + 1)).trim().replace(/\\n/g, '\n');
    return q ? { q, a } : null;
  }).filter((x): x is { q: string; a: string } => !!x);

  return (
    <Modal open={open} onClose={onClose} title="Importer plusieurs cartes" wide
      footer={<><Button variant="soft" className="flex-1" onClick={onClose}>Annuler</Button>
        <Button className="flex-1" disabled={!parsed.length} onClick={() => { actions.addCards(parsed.map(p => newCard(deckId, p.q, p.a))); toast(`${parsed.length} carte(s) importée(s)`); onClose(); }}>
          Importer {parsed.length || ''}
        </Button></>}>
      <p className="mb-3 text-sm text-night-600/70 dark:text-lav-200/60">Une carte par ligne : <b>question | réponse</b>. Tu peux aussi coller deux colonnes depuis Excel ou Google Sheets. Écris \n pour un retour à la ligne.</p>
      <textarea className={cx(inputCls, 'min-h-52 font-mono text-sm')} value={text} onChange={e => setText(e.target.value)} autoFocus
        placeholder={'Qui a écrit Outsiders ? | Howard Becker (1963)\nLes 4 éléments du lien social ? | Attachement, engagement, implication, croyance'} />
      {parsed.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-semibold">Aperçu ({parsed.length})</p>
          {parsed.slice(0, 4).map((p, i) => (
            <div key={i} className="rounded-2xl bg-lav-50 p-3 text-sm dark:bg-night-800"><b>{p.q}</b><div className="mt-1 whitespace-pre-wrap text-night-600/70 dark:text-lav-200/60">{p.a || '—'}</div></div>
          ))}
          {parsed.length > 4 && <p className="text-xs text-night-600/50">… et {parsed.length - 4} autre(s)</p>}
        </div>
      )}
    </Modal>
  );
}
