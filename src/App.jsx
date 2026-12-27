import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { authClient } from './auth';
import { api } from './api';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import RoutineBuilder from './pages/RoutineBuilder';
import Diet from './pages/Diet';
import Activities from './pages/Activities';
import IntelligenceHub from './pages/IntelligenceHub';
import Profile from './pages/Profile';

// Component to handle active states on the bottom nav
const BottomNav = () => {
  const location = useLocation();
  const path = location.pathname;

  const navItems = [
    { to: '/', icon: <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>, name: 'Home' },
    { to: '/workouts', icon: <path d="M12 4v16m8-8H4"/>, name: 'Train' },
    { to: '/diet', icon: <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01"/>, name: 'Fuel' },
    { to: '/activities', icon: <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>, name: 'Data' },
    { to: '/ai', icon: <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>, name: 'AI' }
  ];

  return (
    <nav className="absolute bottom-6 left-6 right-6 bg-cardBlack/90 backdrop-blur-xl border border-white/10 rounded-3xl p-2 flex justify-between items-center shadow-2xl z-50">
      {navItems.map(item => {
        const isActive = path === item.to;
        return (
          <Link key={item.to} to={item.to} className={`flex-1 flex flex-col items-center justify-center py-2 transition-all ${isActive ? 'text-white' : 'text-white/30 hover:text-white/60'}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {item.icon}
            </svg>
            <span className="text-[9px] font-bold uppercase tracking-widest mt-1">{item.name}</span>
          </Link>
        )
      })}
    </nav>
  );
};

// Who is signed in and whether onboarding is done.
async function loadAccount() {
  const { data } = await authClient.getSession();
  if (!data?.user) return { user: null };
  try {
    const { profile } = await api('/api/profile');
    return { user: data.user, hasProfile: Boolean(profile) };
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
    <div className="min-h-screen bg-[#111] flex flex-col items-center justify-center gap-6 px-8 text-center text-white">
      <p className="text-neonOrange text-sm font-medium">{loadError}</p>
      <button onClick={async () => { await authClient.signOut().catch(() => {}); window.location.href = '/'; }}
        className="bg-white/10 hover:bg-white/20 font-semibold px-6 py-3 rounded-2xl">Log Out</button>
    </div>
  );

  if (!account) return <div className="min-h-screen bg-[#111] flex items-center justify-center text-white font-dot text-xl">LOADING SYSTEM...</div>;

  const { user: session, hasProfile } = account;

  return (
    <Router>
      <div className="font-sans antialiased flex justify-center items-center h-[100dvh] sm:min-h-screen sm:p-4 sm:bg-[#111] text-white">
        <main className="w-full h-full bg-appBlack overflow-hidden relative flex flex-col sm:max-w-[400px] sm:max-h-[850px] sm:h-full sm:rounded-[3rem] sm:border-[6px] sm:border-gray-900 sm:shadow-2xl">
          
          {/* Minimal Top Header */}
          {session && hasProfile && (
            <header className="flex justify-between items-center p-6 shrink-0 z-10">
              <h1 className="text-xl font-bold tracking-tight">icelog</h1>
              <Link to="/profile" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </Link>
            </header>
          )}

          {/* Dynamic Routing */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar relative">
            {!session ? (
              <Auth onSignedIn={refresh} />
            ) : !hasProfile ? (
              <Routes><Route path="*" element={<Onboarding />} /></Routes>
            ) : (
              <>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/workouts" element={<RoutineBuilder />} />
                  <Route path="/diet" element={<Diet />} />
                  <Route path="/activities" element={<Activities />} />
                  <Route path="/ai" element={<IntelligenceHub />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <BottomNav />
              </>
            )}
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;