import { useEffect } from 'react';
import { useRoute } from './lib/router';
import { getData, actions, setSaveErrorHandler, syncRemoteDecks, useData } from './lib/store';
import { isDue } from './lib/srs';
import { dayKey } from './lib/utils';
import { Layout } from './components/Layout';
import { ConfirmHost, ToastHost, toast } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Library } from './pages/Library';
import { DeckPage } from './pages/DeckPage';
import { Study } from './pages/Study';
import { Stats } from './pages/Stats';
import { Profile } from './pages/Profile';

function useTheme() {
  const { profile } = useData();
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = profile.theme === 'dark' || (profile.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0f26' : '#f7f5ff');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [profile.theme]);
}

async function maybeNotify() {
  const { profile, cards } = getData();
  const today = dayKey();
  if (!profile.notifications || profile.lastNotified === today) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const due = cards.filter(c => isDue(c)).length;
  if (!due) return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const body = `${due} carte${due > 1 ? 's' : ''} à réviser aujourd'hui. On s'y met ?`;
    if (reg) await reg.showNotification('Flashly', { body, icon: 'icon-512.png', tag: 'flashly-due' });
    else new Notification('Flashly', { body, icon: 'icon-512.png' });
    actions.setProfile({ lastNotified: today });
  } catch { /* notifications indisponibles */ }
}

export default function App() {
  const route = useRoute();
  useTheme();

  useEffect(() => {
    setSaveErrorHandler(msg => toast(msg, 'error'));
    syncRemoteDecks().then(n => { if (n) toast(`${n} nouvelle${n > 1 ? 's' : ''} carte${n > 1 ? 's' : ''} reçue${n > 1 ? 's' : ''}`, 'info'); });
    setTimeout(maybeNotify, 1500);
  }, []);

  const [section = '', id] = route.path;
  let page;
  switch (section) {
    case 'library': page = <Library route={route} />; break;
    case 'deck': page = <DeckPage key={id} id={id ?? ''} />; break;
    case 'study': page = <Study route={route} />; break;
    case 'stats': page = <Stats />; break;
    case 'profile': page = <Profile />; break;
    default: page = <Dashboard />;
  }

  return (
    <>
      {section === 'study'
        ? <div className="mx-auto min-h-full max-w-5xl px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+20px)] sm:px-6 lg:pt-8">{page}</div>
        : <Layout section={section}>{page}</Layout>}
      <ToastHost />
      <ConfirmHost />
    </>
  );
}
