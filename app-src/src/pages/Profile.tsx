import { useRef, useState } from 'react';
import { Sun, Moon, Monitor, Bell, Download, Upload, RefreshCw, Trash2, CloudOff, UserRound } from 'lucide-react';
import { actions, exportJson, importCardPack, isCardPack, parseImport, useData } from '../lib/store';
import type { Theme } from '../lib/types';
import { Button, Panel, inputCls, toast, confirmAction, cx } from '../components/ui';
import { PageHeader } from '../components/Layout';

export function Profile() {
  const { profile, cards, decks, sessions } = useData();
  const [name, setName] = useState(profile.name);
  const fileRef = useRef<HTMLInputElement>(null);
  const sizeKb = Math.round(new Blob([exportJson()]).size / 1024);

  function exportData() {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flashly-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Sauvegarde téléchargée');
  }

  async function importData(f?: File) {
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      if (isCardPack(raw)) {
        const decks = raw.decks ?? [];
        const nCards = decks.reduce((n, k) => n + k.cards.length, 0);
        if (await confirmAction({ title: 'Ajouter ces cartes ?', message: `Le fichier contient ${decks.length} paquets et ${nCards} cartes. Ils seront ajoutés à ta bibliothèque ; tes paquets actuels sont conservés.`, confirmLabel: 'Ajouter' })) {
          const added = importCardPack(raw);
          toast(added ? `${added} cartes ajoutées` : 'Cartes mises à jour');
        }
        return;
      }
      const next = parseImport(JSON.stringify(raw));
      if (await confirmAction({ title: 'Remplacer tes données ?', message: `La sauvegarde contient ${next.decks.length} paquets et ${next.cards.length} cartes. Tes données actuelles sur cet appareil seront remplacées.`, confirmLabel: 'Importer' })) {
        actions.replaceAll(next); toast('Sauvegarde importée');
      }
    } catch { toast('Fichier non reconnu', 'error'); }
  }

  async function toggleNotifications() {
    if (profile.notifications) { actions.setProfile({ notifications: false }); return; }
    if (!('Notification' in window)) { toast("Ton navigateur ne gère pas les notifications. Sur iPhone, ajoute d'abord l'app à l'écran d'accueil.", 'info'); return; }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') { actions.setProfile({ notifications: true }); toast('Rappels activés'); }
    else toast('Notifications refusées dans le navigateur', 'error');
  }

  const themes: { v: Theme; label: string; icon: typeof Sun }[] = [
    { v: 'light', label: 'Clair', icon: Sun }, { v: 'dark', label: 'Sombre', icon: Moon }, { v: 'system', label: 'Auto', icon: Monitor },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profil" subtitle="Réglages et sauvegarde" />

      <Panel className="mb-4 animate-rise">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-lav-400 to-lav-700 text-2xl font-extrabold text-white">
            {profile.name ? profile.name[0].toUpperCase() : <UserRound />}
          </div>
          <div className="min-w-0 flex-1">
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); actions.setProfile({ name: name.trim() }); toast('Prénom enregistré'); }}>
              <input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Ton prénom" maxLength={40} />
              <Button type="submit" variant="soft" disabled={name.trim() === profile.name}>OK</Button>
            </form>
            <p className="mt-2 text-sm text-night-600/60 dark:text-lav-200/50">{decks.length} paquets · {cards.length} cartes · {sessions.length} séances</p>
          </div>
        </div>
      </Panel>

      <Panel className="mb-4 space-y-6 animate-rise">
        <div>
          <h2 className="mb-3 font-bold">Apparence</h2>
          <div className="grid grid-cols-3 gap-2">
            {themes.map(t => (
              <button key={t.v} onClick={() => actions.setProfile({ theme: t.v })}
                className={cx('flex flex-col items-center gap-1.5 rounded-2xl py-3 text-sm font-semibold ring-1 transition', profile.theme === t.v ? 'bg-lav-100 text-lav-700 ring-lav-300 dark:bg-night-700 dark:text-lav-100 dark:ring-lav-400' : 'ring-lav-100 dark:ring-night-700')}>
                <t.icon size={20} />{t.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between"><h2 className="font-bold">Objectif quotidien</h2><span className="font-extrabold text-lav-600 dark:text-lav-300">{profile.dailyGoal} cartes</span></div>
          <input type="range" min={5} max={100} step={5} value={profile.dailyGoal} onChange={e => actions.setProfile({ dailyGoal: Number(e.target.value) })} className="w-full accent-lav-600" />
        </div>
        <div className="flex items-center gap-3">
          <Bell size={20} className="text-lav-600 dark:text-lav-300" />
          <div className="flex-1"><div className="font-bold">Rappels de révision</div><div className="text-sm text-night-600/60 dark:text-lav-200/50">Une notification quand des cartes t'attendent, à l'ouverture de l'app (une fois par jour).</div></div>
          <button role="switch" aria-checked={profile.notifications} onClick={toggleNotifications}
            className={cx('relative h-7 w-12 shrink-0 rounded-full transition', profile.notifications ? 'bg-lav-600' : 'bg-lav-200 dark:bg-night-600')}>
            <span className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', profile.notifications ? 'left-6' : 'left-1')} />
          </button>
        </div>
      </Panel>

      <Panel className="mb-4 animate-rise">
        <h2 className="mb-1 font-bold">Sauvegarde et synchronisation</h2>
        <p className="mb-4 text-sm text-night-600/70 dark:text-lav-200/60">Sauvegarde automatique sur cet appareil ({sizeKb} Ko). Pour passer d'un appareil à l'autre, exporte ta sauvegarde puis importe-la sur l'autre appareil. « Importer » accepte aussi un fichier de cartes : ses paquets sont ajoutés sans rien effacer.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="soft" onClick={exportData}><Download size={18} /> Exporter</Button>
          <Button variant="soft" onClick={() => fileRef.current?.click()}><Upload size={18} /> Importer</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { importData(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="mt-4 flex gap-3 rounded-2xl bg-lav-50 p-3 text-sm dark:bg-night-800">
          <CloudOff size={18} className="mt-0.5 shrink-0 text-lav-500" />
          <span className="text-night-600/70 dark:text-lav-200/60">Synchronisation automatique entre appareils et compte en ligne : bientôt disponible.</span>
        </div>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={() => window.location.reload()}><RefreshCw size={16} /> Recharger l'app</Button>
        <Button variant="ghost" size="sm" className="!text-rose-500" onClick={async () => {
          if (await confirmAction({ title: 'Tout effacer ?', message: 'Tous tes paquets, cartes et statistiques sur cet appareil seront supprimés. Exporte une sauvegarde avant si besoin.', confirmLabel: 'Tout effacer', danger: true })) { actions.resetAll(); toast('Données réinitialisées'); }
        }}><Trash2 size={16} /> Tout effacer</Button>
      </div>
    </div>
  );
}
