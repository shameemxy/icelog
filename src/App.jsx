import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Link, Navigate, useLocation } from 'react-router-dom';
import { authClient } from './auth';
import { api } from './api';
import { openLog } from './lib/showcase';
import { Dial, Note, Plain } from './ui';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import RoutineBuilder from './pages/RoutineBuilder';
import Diet from './pages/Diet';
import Activities from './pages/Activities';
import IntelligenceHub from './pages/IntelligenceHub';
import Profile from './pages/Profile';

const NAV = [
  { to: '/', name: 'Today' },
  { to: '/diet', name: 'Food' },
  { to: '/workouts', name: 'Train' },
  { to: '/activities', name: 'Trends' },
  { to: '/ai', name: 'Coach' },
];

const navClass = ({ isActive }) =>
  `press grid min-h-11 flex-1 place-items-center rounded-full px-3 text-[15px] sm:px-5 ${isActive ? 'bg-white text-black' : 'text-mute hover:text-white'}`;

const Nav = ({ className }) => (
  <nav aria-label="Main" className={className}>
    {NAV.map(({ to, name }) => <NavLink key={to} to={to} end className={navClass}>{name}</NavLink>)}
  </nav>
);

function Shell({ name, children }) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1400px] flex-col px-3 pb-28 sm:px-6 lg:pb-6">
      <header className="grid shrink-0 grid-cols-[1fr_auto] items-center py-4 lg:grid-cols-[1fr_auto_1fr]">
        <Link to="/" className="justify-self-start px-2 text-[26px] font-medium tracking-[-0.045em]">icelog</Link>
        <Nav className="hidden rounded-full bg-key p-1 lg:flex" />
        <NavLink to="/profile" aria-label="Your profile"
          className={({ isActive }) => `press grid size-11 place-items-center justify-self-end rounded-full text-[15px] font-medium ${isActive ? 'bg-white text-black' : 'bg-key text-white hover:bg-key-up'}`}>
          {name.trim().charAt(0).toUpperCase() || 'Y'}
        </NavLink>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <Nav className="fixed inset-x-3 bottom-3 z-40 flex rounded-full bg-[#19191bf2] p-1 ring-1 ring-white/12 ring-inset lg:hidden" />
    </div>
  );
}

// Who is signed in and whether onboarding is done.
async function loadAccount() {
  const { data } = await authClient.getSession();
  if (!data?.user) return { user: null };
  try {
    const { profile } = await api('/api/profile');
    openLog(profile);
    return { user: data.user, hasProfile: Boolean(profile), name: profile?.full_name ?? '' };
  } catch (error) {
    if (error.status === 401) return { user: null };
    throw error;
  }
}

function App() {
  const [account, setAccount] = useState(null);
  const [loadError, setLoadError] = useState('');

  const refresh = () =>
    loadAccount()
      .then((next) => { setAccount(next); setLoadError(''); })
      .catch((error) => setLoadError(error.message));

  useEffect(() => { refresh(); }, []);

  if (loadError) return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-8 text-center">
      <Note>{loadError}</Note>
      <Plain onClick={async () => { await authClient.signOut().catch(() => {}); window.location.href = '/'; }}>Log out</Plain>
    </div>
  );

  if (!account) return (
    <div className="grid min-h-dvh place-items-center px-8">
      <Dial size={220} label="Opening your log"><span className="text-[15px] text-mute">Opening your log</span></Dial>
    </div>
  );

  const { user: session, hasProfile, name } = account;

  return (
    <Router>
      {!session ? (
        <Auth onSignedIn={refresh} />
      ) : !hasProfile ? (
        <Routes><Route path="*" element={<Onboarding />} /></Routes>
      ) : (
        <Shell name={name}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workouts" element={<RoutineBuilder />} />
            <Route path="/diet" element={<Diet />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/ai" element={<IntelligenceHub />} />
            <Route path="/profile" element={<Profile onRenamed={refresh} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Shell>
      )}
    </Router>
  );
}

export default App;
